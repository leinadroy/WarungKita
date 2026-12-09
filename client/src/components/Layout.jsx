import { NavLink, Outlet } from "react-router-dom";
import { Home, Package, ShoppingCart, ReceiptText, ShieldCheck } from "lucide-react";
import { useAuth } from "../lib/auth.jsx";
import { cn } from "../lib/format";

const NAV = [
  { to: "/", label: "Beranda", icon: Home },
  { to: "/produk", label: "Barang", icon: Package },
  { to: "/jual", label: "Jual", icon: ShoppingCart },
  { to: "/riwayat", label: "Riwayat", icon: ReceiptText },
];
const ADMIN_NAV = { to: "/admin", label: "Admin", icon: ShieldCheck };

export default function Layout() {
  const { user } = useAuth();
  const items = user?.role === "admin" ? [...NAV, ADMIN_NAV] : NAV;
  return (
    <div className="min-h-screen bg-amber-50/40 flex flex-col">
      <main className="flex-1 max-w-md mx-auto w-full px-4 pb-28 pt-6">
        <Outlet />
      </main>
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-amber-100 shadow-[0_-2px_12px_rgba(0,0,0,0.04)]">
        <div className={cn("max-w-md mx-auto grid", items.length === 5 ? "grid-cols-5" : "grid-cols-4")}>
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors",
                  isActive ? "text-amber-600" : "text-stone-400 hover:text-stone-600"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn("w-6 h-6", to === "/jual" && !isActive && "text-amber-500")}
                    strokeWidth={to === "/jual" ? 2.4 : 2}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
