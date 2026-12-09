import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, Minus, Trash2, Check } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";
import { rupiah } from "../lib/format";
import { Input } from "../components/Dialog.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";

export default function Sell() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState({});
  const [query, setQuery] = useState("");
  const [paidInput, setPaidInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedSale, setSavedSale] = useState(null);

  async function loadProducts() {
    try {
      setProducts(await api.products.list());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  const lines = Object.entries(cart)
    .map(([id, qty]) => {
      const p = products.find((x) => String(x.id) === id);
      return p ? { ...p, qty, subtotal: (p.price || 0) * qty, profit: ((p.price || 0) - (p.cost || 0)) * qty } : null;
    })
    .filter(Boolean);
  const total = lines.reduce((s, l) => s + l.subtotal, 0);
  const costTotal = lines.reduce((s, l) => s + (l.cost || 0) * l.qty, 0);
  const profit = total - costTotal;
  const paid = Number(paidInput) || 0;
  const change = paid - total;
  const underpaid = paid > 0 && paid < total;

  function add(p) {
    setError("");
    setCart((c) => {
      const qty = (c[p.id] || 0) + 1;
      if (qty > (p.stock || 0)) {
        setError(`Stok ${p.name} tinggal ${p.stock || 0} ${p.unit || "pcs"}.`);
        return c;
      }
      return { ...c, [p.id]: qty };
    });
  }

  function sub(id) {
    setError("");
    setCart((c) => {
      const next = { ...c };
      const qty = next[id] || 0;
      if (qty <= 1) delete next[id];
      else next[id] = qty - 1;
      return next;
    });
  }

  async function save() {
    if (!lines.length || underpaid) return;
    setSaving(true);
    setError("");
    try {
      const sale = await api.sales.create({
        items: lines.map((l) => ({ product_id: l.id, qty: l.qty })),
        paid,
      });
      setCart({});
      setPaidInput("");
      setSavedSale(sale);
      loadProducts();
    } catch (e) {
      setError(e.message);
      loadProducts();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <h1 className="text-2xl font-bold text-stone-800">Catat Penjualan</h1>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari barang..." className="pl-9 rounded-xl h-10 bg-white" />
      </div>

      {loading ? (
        <p className="text-stone-500 text-center py-10">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-stone-400 text-center py-10">
          {products.length === 0 ? "Belum ada barang. Tambahkan dulu di menu Barang." : "Barang tidak ditemukan."}
        </p>
      ) : (
        <div className={`grid grid-cols-2 gap-2.5 ${lines.length ? "pb-80" : ""}`}>
          {filtered.map((p) => {
            const qty = cart[p.id] || 0;
            const out = (p.stock || 0) <= 0;
            return (
              <div
                key={p.id}
                className={`rounded-2xl p-3 border shadow-sm transition ${qty > 0 ? "bg-amber-50 border-amber-300" : "bg-white border-stone-100"} ${out && !qty ? "opacity-50" : ""}`}
              >
                <p className="font-semibold text-stone-800 text-sm leading-tight line-clamp-2 min-h-[2.5rem]">{p.name}</p>
                <p className="text-amber-600 font-bold text-sm mt-1">{rupiah(p.price)}</p>
                <p className={`text-[11px] ${(p.stock || 0) <= 5 ? "text-red-500" : "text-stone-400"}`}>
                  Stok {p.stock || 0} {p.unit || "pcs"}
                </p>
                {qty > 0 ? (
                  <div className="flex items-center justify-between mt-2">
                    <button
                      onClick={() => sub(p.id)}
                      className="w-8 h-8 rounded-lg bg-white border border-amber-300 flex items-center justify-center text-amber-600 active:scale-90 transition"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-bold text-stone-800">{qty}</span>
                    <button
                      onClick={() => add(p)}
                      className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center active:scale-90 transition"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => add(p)}
                    disabled={out}
                    className="w-full mt-2 py-2 rounded-lg bg-stone-100 text-stone-600 font-medium text-sm active:scale-95 transition disabled:cursor-not-allowed"
                  >
                    {out ? "Habis" : "Tambah"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {error && !lines.length && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

      {lines.length > 0 && (
        <div className="fixed bottom-16 inset-x-0 px-4 z-20">
          <div className="max-w-md mx-auto rounded-3xl bg-white shadow-2xl shadow-stone-300 border border-stone-100 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-stone-800">Pesanan ({lines.length})</p>
              <button onClick={() => setCart({})} className="text-xs text-red-400 flex items-center gap-1">
                <Trash2 className="w-3 h-3" /> Kosongkan
              </button>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1.5">
              {lines.map((l) => (
                <div key={l.id} className="flex justify-between text-sm text-stone-600">
                  <span className="truncate pr-2">
                    {l.qty}× {l.name}
                  </span>
                  <span className="font-medium whitespace-nowrap">{rupiah(l.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-stone-100 pt-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-stone-500 text-sm">Total</span>
                <span className="text-xl font-bold text-stone-800">{rupiah(total)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-emerald-600 text-sm">Estimasi Laba</span>
                <span className="text-base font-semibold text-emerald-600">{rupiah(profit)}</span>
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={paidInput}
                  onChange={(e) => setPaidInput(e.target.value)}
                  placeholder="Uang dibayar"
                  className="rounded-xl flex-1 h-10"
                />
                {paid > 0 && (
                  <div
                    className={`flex items-center px-3 rounded-xl text-sm font-medium whitespace-nowrap ${
                      underpaid ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"
                    }`}
                  >
                    {underpaid ? `Kurang ${rupiah(-change)}` : `Kembali ${rupiah(Math.max(0, change))}`}
                  </div>
                )}
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                onClick={save}
                disabled={saving || underpaid}
                className="w-full py-3.5 rounded-2xl bg-stone-900 text-white font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-50"
              >
                <Check className="w-5 h-5" />
                {saving ? "Menyimpan..." : "Simpan Penjualan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {savedSale && (
        <ReceiptModal
          sale={savedSale}
          shopName={user?.shop_name}
          onClose={() => {
            setSavedSale(null);
            navigate("/");
          }}
        />
      )}
    </div>
  );
}
