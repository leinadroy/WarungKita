import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp, ShoppingCart, Package, ReceiptText, AlertTriangle, LogOut } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";
import { rupiah } from "../lib/format";
import ProfitChart from "../components/ProfitChart.jsx";
import Dialog from "../components/Dialog.jsx";

export default function Dashboard() {
  const { user, setUser, logout, logoutAll } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  async function onLogoutAll() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logoutAll();
    } catch (e) {
      setLogoutError(e.message);
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    api
      .dashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function renameShop() {
    const name = prompt("Nama toko:", user?.shop_name || "Warung Ibu");
    if (name && name.trim()) setUser(await api.updateMe({ shop_name: name.trim() }));
  }

  const today = data?.today || { total: 0, profit: 0, count: 0, items: 0 };
  const lowStock = data?.low_stock || [];

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-stone-500 text-sm">Selamat datang kembali 👋</p>
          <h1 className="text-2xl font-bold text-stone-800 mt-0.5">
            <button onClick={renameShop} title="Ubah nama toko" className="text-left">
              {user?.shop_name || "Warung Ibu"}
            </button>
          </h1>
        </div>
        <button
          onClick={() => {
            setLogoutError("");
            setLogoutOpen(true);
          }}
          className="p-2 rounded-full text-stone-400 hover:bg-stone-100 active:scale-90 transition"
          aria-label="Keluar"
          title="Keluar"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

      <div className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-lg shadow-amber-200">
        <div className="flex items-center gap-2 text-amber-50 text-sm font-medium">
          <TrendingUp className="w-4 h-4" />
          Penjualan Hari Ini
        </div>
        <p className="text-4xl font-bold mt-2 tracking-tight">{loading ? "..." : rupiah(today.total)}</p>
        <div className="flex gap-4 mt-4 text-sm">
          <div>
            <p className="text-amber-100">Transaksi</p>
            <p className="font-semibold">{today.count} kali</p>
          </div>
          <div className="w-px bg-amber-200/40" />
          <div>
            <p className="text-amber-100">Barang Terjual</p>
            <p className="font-semibold">{today.items} item</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <p className="text-emerald-700 text-sm font-medium">Laba Hari Ini</p>
          <p className="text-2xl font-bold text-emerald-700">{loading ? "..." : rupiah(today.profit)}</p>
        </div>
      </div>

      <ProfitChart daily={data?.daily} loading={loading} />

      <Link
        to="/jual"
        className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl bg-stone-900 text-white font-semibold text-lg shadow-md active:scale-[0.98] transition-transform"
      >
        <ShoppingCart className="w-6 h-6" />
        Catat Penjualan Baru
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/produk"
          className="flex flex-col items-start gap-2 p-4 rounded-2xl bg-white border border-stone-100 shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
            <Package className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="font-semibold text-stone-800">Daftar Barang</p>
            <p className="text-xs text-stone-500">{data?.product_count ?? 0} barang terdaftar</p>
          </div>
        </Link>
        <Link
          to="/riwayat"
          className="flex flex-col items-start gap-2 p-4 rounded-2xl bg-white border border-stone-100 shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
            <ReceiptText className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="font-semibold text-stone-800">Riwayat Jual</p>
            <p className="text-xs text-stone-500">{data?.sale_count ?? 0} transaksi</p>
          </div>
        </Link>
      </div>

      <Dialog open={logoutOpen} onClose={() => setLogoutOpen(false)} title="Keluar dari akun?">
        <div className="space-y-3">
          <p className="text-sm text-stone-500">
            Pilih <span className="font-semibold text-stone-700">semua perangkat</span> jika HP hilang atau akun pernah
            dipakai di perangkat orang lain.
          </p>
          {logoutError && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{logoutError}</p>}
          <button
            onClick={logout}
            className="w-full py-2.5 rounded-xl bg-stone-900 text-white font-semibold text-sm active:scale-[0.98] transition"
          >
            Keluar dari perangkat ini
          </button>
          <button
            onClick={onLogoutAll}
            disabled={loggingOut}
            className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 font-semibold text-sm active:scale-[0.98] transition disabled:opacity-50"
          >
            {loggingOut ? "Memproses..." : "Keluar dari semua perangkat"}
          </button>
          <button onClick={() => setLogoutOpen(false)} className="w-full py-2 text-sm text-stone-500">
            Batal
          </button>
        </div>
      </Dialog>

      {!loading && lowStock.length > 0 && (
        <div className="rounded-2xl bg-red-50 border border-red-100 p-4">
          <div className="flex items-center gap-2 text-red-600 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4" />
            Stok menipis
          </div>
          <ul className="mt-2 space-y-1">
            {lowStock.slice(0, 4).map((p) => (
              <li key={p.id} className="flex justify-between text-sm text-stone-700">
                <span>{p.name}</span>
                <span className="font-medium text-red-500">
                  sisa {p.stock} {p.unit || "pcs"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
