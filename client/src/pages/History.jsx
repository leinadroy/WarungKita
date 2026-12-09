import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronUp, Printer } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";
import { rupiah } from "../lib/format";
import { printReceipt } from "../components/ReceiptModal.jsx";

const PAGE = 100;

export default function History() {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    api.sales
      .list(PAGE, 0)
      .then((rows) => {
        setSales(rows);
        setHasMore(rows.length === PAGE);
      })
      .finally(() => setLoading(false));
  }, []);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const rows = await api.sales.list(PAGE, sales.length);
      setSales((s) => [...s, ...rows]);
      setHasMore(rows.length === PAGE);
    } finally {
      setLoadingMore(false);
    }
  }

  const groups = {};
  sales.forEach((s) => {
    const k = format(new Date(s.created_date), "yyyy-MM-dd");
    (groups[k] = groups[k] || []).push(s);
  });
  const days = Object.keys(groups).sort().reverse();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          to="/"
          className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-stone-500 hover:bg-stone-100 active:scale-90 transition"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-6 h-6" />
        </Link>
        <h1 className="text-2xl font-bold text-stone-800">Riwayat Penjualan</h1>
      </div>

      {loading ? (
        <p className="text-stone-500 text-center py-10">Memuat...</p>
      ) : sales.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-stone-400">Belum ada penjualan.</p>
          <p className="text-stone-400 text-sm mt-1">Catat penjualan pertama Anda.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {days.map((day) => {
            const list = groups[day];
            const dayTotal = list.reduce((s, x) => s + (x.total || 0), 0);
            const dayProfit = list.reduce((s, x) => s + (x.profit || 0), 0);
            return (
              <div key={day}>
                <div className="flex items-center justify-between px-1 mb-2">
                  <p className="text-sm font-semibold text-stone-500">
                    {format(new Date(day + "T00:00:00"), "EEEE, d MMM yyyy", { locale: localeId })}
                  </p>
                  <div className="text-right">
                    <p className="text-sm font-bold text-amber-600">{rupiah(dayTotal)}</p>
                    <p className="text-xs font-medium text-emerald-600">Laba {rupiah(dayProfit)}</p>
                  </div>
                </div>
                <ul className="space-y-2">
                  {list.map((s) => {
                    const open = openId === s.id;
                    const count = (s.items || []).reduce((a, i) => a + i.qty, 0);
                    return (
                      <li key={s.id} className="rounded-2xl bg-white border border-stone-100 shadow-sm overflow-hidden">
                        <button onClick={() => setOpenId(open ? null : s.id)} className="w-full flex items-center gap-3 p-3.5 text-left">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-stone-800 text-sm">
                              {format(new Date(s.created_date), "HH:mm")} • {count} item
                            </p>
                            <p className="text-xs text-stone-500 truncate">
                              {s.items && s.items.length > 0
                                ? s.items.slice(0, 2).map((i) => i.name).join(", ") + (s.items.length > 2 ? "..." : "")
                                : "-"}
                            </p>
                          </div>
                          <p className="font-bold text-stone-800 whitespace-nowrap">{rupiah(s.total)}</p>
                          {open ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                        </button>
                        {open && (
                          <div className="px-3.5 pb-3.5 border-t border-stone-50 pt-2 space-y-1.5">
                            {(s.items || []).map((i, idx) => (
                              <div key={idx} className="flex justify-between text-sm text-stone-600">
                                <span>
                                  {i.qty}× {i.name}
                                </span>
                                <span>{rupiah(i.subtotal)}</span>
                              </div>
                            ))}
                            <div className="flex justify-between text-sm pt-1.5 border-t border-stone-100 mt-1.5">
                              <span className="text-stone-500">Total</span>
                              <span className="font-bold text-stone-800">{rupiah(s.total)}</span>
                            </div>
                            {(s.profit || 0) !== 0 && (
                              <div className="flex justify-between text-sm">
                                <span className="text-emerald-600">Laba</span>
                                <span className="font-semibold text-emerald-600">{rupiah(s.profit)}</span>
                              </div>
                            )}
                            {s.paid > 0 && (
                              <>
                                <div className="flex justify-between text-xs text-stone-500">
                                  <span>Dibayar</span>
                                  <span>{rupiah(s.paid)}</span>
                                </div>
                                <div className="flex justify-between text-xs text-stone-500">
                                  <span>Kembalian</span>
                                  <span>{rupiah(s.change)}</span>
                                </div>
                              </>
                            )}
                            <button
                              onClick={() => printReceipt(s, user?.shop_name)}
                              className="mt-2 w-full py-2 rounded-xl border border-stone-200 text-stone-600 text-sm font-medium flex items-center justify-center gap-2 active:scale-95 transition"
                            >
                              <Printer className="w-4 h-4" /> Cetak Ulang Struk
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {hasMore && (
            <button
              onClick={loadMore}
              disabled={loadingMore}
              className="w-full py-3 rounded-2xl bg-white border border-stone-200 text-stone-600 font-semibold text-sm disabled:opacity-50"
            >
              {loadingMore ? "Memuat..." : "Muat lebih banyak"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
