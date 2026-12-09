import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { rupiah } from "../lib/format";
import Dialog, { Input, Label } from "../components/Dialog.jsx";

const EMPTY = { name: "", price: "", cost: "", stock: "", unit: "pcs" };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      setProducts(await api.products.list());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setForm(EMPTY);
    setError("");
    setOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({ name: p.name || "", price: p.price || "", cost: p.cost ?? "", stock: p.stock ?? "", unit: p.unit || "pcs" });
    setError("");
    setOpen(true);
  }

  async function save() {
    if (!form.name || !form.price) {
      setError("Nama dan harga jual wajib diisi.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const data = {
        name: form.name,
        price: Number(form.price),
        cost: Number(form.cost) || 0,
        stock: Number(form.stock) || 0,
        unit: form.unit || "pcs",
      };
      if (editing) await api.products.update(editing.id, data);
      else await api.products.create(data);
      setOpen(false);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(p) {
    if (!confirm(`Hapus barang "${p.name}"?`)) return;
    try {
      await api.products.delete(p.id);
      await load();
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-800">Daftar Barang</h1>
        <button
          onClick={openNew}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white font-semibold text-sm shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </div>

      {loading ? (
        <p className="text-stone-500 text-center py-10">Memuat...</p>
      ) : products.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-stone-400">Belum ada barang.</p>
          <p className="text-stone-400 text-sm mt-1">Tambahkan barang yang dijual beserta harganya.</p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {products.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-stone-100 shadow-sm">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-stone-800 truncate">{p.name}</p>
                <p className="text-sm text-stone-500">
                  {rupiah(p.price)} / {p.unit || "pcs"}
                </p>
                {(p.cost || 0) > 0 && (
                  <p className="text-xs text-emerald-600">
                    Laba {rupiah((p.price || 0) - (p.cost || 0))} / {p.unit || "pcs"}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className={`text-sm font-medium ${(p.stock || 0) <= 5 ? "text-red-500" : "text-stone-600"}`}>
                  Stok: {p.stock || 0}
                </p>
              </div>
              <button onClick={() => openEdit(p)} className="p-2 rounded-lg text-stone-400 hover:bg-stone-100 active:scale-90 transition">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => remove(p)} className="p-2 rounded-lg text-red-400 hover:bg-red-50 active:scale-90 transition">
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title={editing ? "Ubah Barang" : "Tambah Barang"}>
        <div className="space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="pname">Nama Barang</Label>
            <Input id="pname" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mis. Bawang Merah" autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pprice">Harga Jual (Rp)</Label>
            <Input id="pprice" type="number" inputMode="numeric" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Mis. 5000" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pcost">Harga Beli / Modal (Rp)</Label>
            <Input id="pcost" type="number" inputMode="numeric" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="Mis. 4000" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pstock">Stok</Label>
              <Input id="pstock" type="number" inputMode="numeric" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="punit">Satuan</Label>
              <Input id="punit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pcs" />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setOpen(false)} className="flex-1 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-semibold text-sm">
              Batal
            </button>
            <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white font-semibold text-sm disabled:opacity-50">
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
