import { Check, Printer } from "lucide-react";
import { format } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { rupiah } from "../lib/format";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function receiptHtml(sale, shopName) {
  const rows = (sale.items || [])
    .map(
      (i) => `
      <tr>
        <td style="padding:4px 0;vertical-align:top;">${i.qty}× ${esc(i.name)}</td>
        <td style="padding:4px 0;text-align:right;white-space:nowrap;">${rupiah(i.subtotal)}</td>
      </tr>`
    )
    .join("");
  const profit = sale.profit != null ? `<div style="margin-top:6px;font-size:11px;color:#666;">Laba: ${rupiah(sale.profit)}</div>` : "";
  return `
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Struk</title>
    <style>
      * { box-sizing: border-box; }
      body { font-family: ui-monospace, "Courier New", monospace; width: 280px; margin: 0 auto; padding: 8px; color: #111; }
      .center { text-align: center; }
      .title { font-size: 16px; font-weight: 700; }
      .sub { font-size: 11px; color: #444; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; margin: 8px 0; }
      .divider { border-top: 1px dashed #999; margin: 6px 0; }
      .row { display: flex; justify-content: space-between; font-size: 12px; padding: 2px 0; }
      .total { font-size: 15px; font-weight: 700; }
      .thanks { font-size: 11px; margin-top: 10px; }
    </style>
  </head>
  <body>
    <div class="center">
      <div class="title">${esc(shopName)}</div>
      <div class="sub">${format(new Date(sale.created_date), "EEEE, d MMM yyyy - HH:mm", { locale: localeId })}</div>
    </div>
    <div class="divider"></div>
    <table>${rows}</table>
    <div class="divider"></div>
    <div class="row"><span>Total</span><span class="total">${rupiah(sale.total)}</span></div>
    ${
      sale.paid > 0
        ? `<div class="row"><span>Dibayar</span><span>${rupiah(sale.paid)}</span></div>
           <div class="row"><span>Kembalian</span><span>${rupiah(sale.change)}</span></div>`
        : ""
    }
    ${profit}
    <div class="divider"></div>
    <div class="center thanks">Terima kasih atas kunjungan Anda 🙏</div>
  </body>
  </html>`;
}

export function printReceipt(sale, shopName) {
  const w = window.open("", "_blank", "width=340,height=600");
  if (!w) return;
  w.document.open();
  w.document.write(receiptHtml(sale, shopName));
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}

export default function ReceiptModal({ sale, shopName = "Warung Ibu", onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden">
        <div className="bg-emerald-500 text-white px-5 py-5 flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-2">
            <Check className="w-7 h-7" strokeWidth={3} />
          </div>
          <p className="font-semibold text-lg">Penjualan Tersimpan</p>
          <p className="text-emerald-50 text-sm">Total {rupiah(sale.total)}</p>
        </div>
        <div className="p-5">
          <div className="font-mono text-xs text-stone-600 bg-stone-50 rounded-xl p-3 border border-dashed border-stone-200">
            <div className="text-center font-bold text-stone-800">{shopName}</div>
            <div className="text-center text-[10px] text-stone-500 mt-0.5">
              {format(new Date(sale.created_date), "d MMM yyyy, HH:mm", { locale: localeId })}
            </div>
            <div className="border-t border-dashed border-stone-300 my-2" />
            {(sale.items || []).map((i, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {i.qty}× {i.name}
                </span>
                <span>{rupiah(i.subtotal)}</span>
              </div>
            ))}
            <div className="border-t border-dashed border-stone-300 my-2" />
            <div className="flex justify-between font-bold text-stone-800">
              <span>Total</span>
              <span>{rupiah(sale.total)}</span>
            </div>
            {sale.paid > 0 && (
              <>
                <div className="flex justify-between">
                  <span>Dibayar</span>
                  <span>{rupiah(sale.paid)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span>{rupiah(sale.change)}</span>
                </div>
              </>
            )}
            <div className="text-center mt-2 text-[10px] text-stone-400">Terima kasih 🙏</div>
          </div>
        </div>
        <div className="p-4 pt-0 flex gap-2">
          <button onClick={onClose} className="flex-1 py-3 rounded-2xl border border-stone-200 text-stone-600 font-semibold active:scale-95 transition">
            Selesai
          </button>
          <button
            onClick={() => printReceipt(sale, shopName)}
            className="flex-[2] py-3 rounded-2xl bg-stone-900 text-white font-semibold flex items-center justify-center gap-2 active:scale-95 transition"
          >
            <Printer className="w-5 h-5" />
            Cetak Struk
          </button>
        </div>
      </div>
    </div>
  );
}
