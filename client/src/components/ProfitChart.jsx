import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { rupiah, rupiahShort } from "../lib/format";

// daily: [{ date: "yyyy-MM-dd", profit, total }] dari server
export default function ProfitChart({ daily, loading }) {
  const data = useMemo(() => {
    const byDate = new Map((daily || []).map((d) => [d.date, d]));
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const row = byDate.get(format(d, "yyyy-MM-dd"));
      out.push({
        label: format(d, "EEE", { locale: localeId }),
        fullDate: format(d, "EEEE, d MMM yyyy", { locale: localeId }),
        profit: row?.profit || 0,
        total: row?.total || 0,
      });
    }
    return out;
  }, [daily]);

  const max = Math.max(...data.map((d) => d.profit), 0);
  const sum = data.reduce((s, d) => s + d.profit, 0);

  return (
    <div className="rounded-2xl bg-white border border-stone-100 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="font-semibold text-stone-800">Perkembangan Laba</p>
          <p className="text-xs text-stone-500">7 hari terakhir</p>
        </div>
        <p className="text-sm font-bold text-emerald-600">{rupiah(sum)}</p>
      </div>
      {loading ? (
        <div className="h-44 flex items-center justify-center text-stone-400 text-sm">Memuat grafik...</div>
      ) : (
        <ResponsiveContainer width="100%" height={176}>
          <AreaChart data={data} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fontSize: 10, fill: "#a8a29e" }}
              axisLine={false}
              tickLine={false}
              width={48}
              allowDecimals={false}
              tickFormatter={rupiahShort}
              domain={[0, max > 0 ? "auto" : 1]}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #f0eeeb",
                fontSize: 12,
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              }}
              labelStyle={{ color: "#78716c", fontWeight: 600 }}
              formatter={(v) => [rupiah(v), "Laba"]}
              labelFormatter={(l, p) => (p && p[0] ? p[0].payload.fullDate : l)}
            />
            <Area
              type="monotone"
              dataKey="profit"
              stroke="#10b981"
              strokeWidth={2.5}
              fill="url(#profitGrad)"
              dot={{ r: 3, fill: "#10b981", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
