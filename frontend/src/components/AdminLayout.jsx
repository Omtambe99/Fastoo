import { Link, NavLink, Outlet } from "react-router-dom";

const adminNav = [
  { to: "/admin", label: "Inventory & Telemetry", icon: "admin_panel_settings", end: true },
  { to: "/catalog", label: "SKU Catalog", icon: "inventory_2" },
  { to: "/orders", label: "Fulfillment Logs", icon: "local_shipping" },
  { to: "/", label: "Public Store", icon: "storefront" }
];

export default function AdminLayout() {
  return (
    <div className="min-h-screen bg-surface-container-lowest text-on-surface flex">
      <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-lowest border-r border-outline-variant/30 z-50 flex flex-col justify-between py-5 px-4">
        <div className="flex flex-col gap-6">
          <Link to="/admin" className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center font-display font-bold">
              F
            </div>
            <div className="flex flex-col">
              <span className="font-display text-base font-bold leading-none">fastoo</span>
              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                Ops Console
              </span>
            </div>
          </Link>

          <nav className="flex flex-col gap-1.5">
            {adminNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-primary-container text-on-primary shadow-sm"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                  }`
                }
              >
                <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 rounded-xl bg-surface-container-low text-xs">
          <div className="font-semibold text-on-surface">Shop Owner</div>
          <div className="text-[11px] text-secondary">Admin Role Scaffold</div>
        </div>
      </aside>

      <div className="pl-64 flex-1 flex flex-col">
        <header className="h-16 bg-surface-container-lowest/90 backdrop-blur-xl border-b border-outline-variant/30 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-low">
            <span className="w-2 h-2 rounded-full bg-tertiary-container animate-pulse" />
            <span className="text-[10px] font-semibold text-tertiary uppercase tracking-wider">
              FASTOO OPS CONSOLE
            </span>
          </div>
        </header>

        <main className="p-6 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
