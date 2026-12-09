import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-6xl font-bold text-stone-200">404</p>
      <p className="text-stone-600">Halaman tidak ditemukan.</p>
      <Link to="/" className="px-4 py-2 rounded-xl bg-amber-500 text-white font-semibold text-sm">
        Kembali ke Beranda
      </Link>
    </div>
  );
}
