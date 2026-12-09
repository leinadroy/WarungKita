import { useEffect } from "react";
import { X } from "lucide-react";

// Dialog sederhana bergaya shadcn/ui
export default function Dialog({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 shadow-lg">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-sm opacity-70 hover:opacity-100 transition"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <h2 className="text-lg font-semibold leading-none tracking-tight mb-4">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function Label({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium leading-none">
      {children}
    </label>
  );
}

export function Input({ className = "", ...props }) {
  return (
    <input
      {...props}
      className={
        "flex h-9 w-full rounded-md border border-stone-200 bg-transparent px-3 py-1 text-base shadow-sm outline-none placeholder:text-stone-400 focus:ring-1 focus:ring-stone-400 md:text-sm " +
        className
      }
    />
  );
}
