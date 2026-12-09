export function rupiah(n) {
  return "Rp " + (Number(n) || 0).toLocaleString("id-ID");
}

export function rupiahShort(n) {
  const t = Number(n) || 0;
  if (Math.abs(t) >= 1e6) return "Rp " + (t / 1e6).toFixed(1).replace(".0", "") + "jt";
  if (Math.abs(t) >= 1e3) return "Rp " + (t / 1e3).toFixed(0) + "rb";
  return "Rp " + t;
}

export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}
