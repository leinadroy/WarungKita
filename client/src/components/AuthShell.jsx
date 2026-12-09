import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

// Tampilan halaman login/daftar meniru gaya Base44 (putih, kartu bergaris, tombol hitam)
export function AuthShell({ icon: Icon, title, subtitle, children, footer, backTo }) {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[350px]">
        {backTo && (
          <Link
            to={backTo}
            replace
            className="inline-flex items-center gap-1.5 -ml-2 mb-4 px-2 py-1.5 rounded-lg text-sm font-medium text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 active:scale-95 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </Link>
        )}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-11 h-11 rounded-xl bg-neutral-900 text-white flex items-center justify-center mb-5">
            <Icon className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-neutral-900">{title}</h1>
          <p className="text-sm text-neutral-500 mt-2">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 p-6">{children}</div>
        <p className="text-center text-sm text-neutral-500 mt-6">{footer}</p>
      </div>
    </div>
  );
}

export function Field({ label, icon: Icon, right, ...props }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={props.id} className="text-sm font-medium text-neutral-900">
          {label}
        </label>
        {right}
      </div>
      <div className="relative">
        {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />}
        <input
          {...props}
          className="w-full h-11 rounded-lg border border-neutral-200 pl-10 pr-3 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400 focus:ring-2 focus:ring-neutral-100"
        />
      </div>
    </div>
  );
}

export function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full h-11 rounded-lg bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 transition disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{children}</p>;
}

export function FooterLink({ to, children }) {
  return (
    <Link to={to} className="font-semibold text-neutral-900 hover:underline">
      {children}
    </Link>
  );
}
