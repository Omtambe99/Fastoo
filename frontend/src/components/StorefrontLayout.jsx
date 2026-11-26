import { Link, NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/", label: "Flagship Store" },
  { to: "/catalog", label: "Catalog & Search" },
  { to: "/product/fastoo-one-gen-2", label: "Product PDP" },
  { to: "/checkout", label: "Cart & Checkout" },
  { to: "/orders", label: "My Orders" },
  { to: "/admin", label: "Admin Console" }
];

export default function StorefrontLayout() {
  return (
    <div className="min-h-screen bg-surface-container-lowest text-on-surface">
      <header className="fixed top-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-xl border-b border-outline-variant/30">
        <div className="max-w-[1440px] mx-auto px-4 md:px-12 h-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center font-display font-bold">
                F
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base font-bold tracking-tight leading-none">
                  fastoo
                </span>
                <span className="text-[10px] font-semibold text-secondary uppercase tracking-widest">
                  Electronics & Gadgets
                </span>
              </div>
            </Link>

            <nav className="hidden xl:flex items-center gap-5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={({ isActive }) =>
                    `text-xs font-semibold transition-colors ${
                      isActive
                        ? "text-primary font-bold"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden md:flex items-center flex-1 max-w-md bg-surface-container-low px-4 py-2 rounded-full">
            <span className="material-symbols-outlined text-secondary text-[18px] mr-2">
              search
            </span>
            <input
              type="text"
              placeholder="Search smartphones, laptops, ANC audio..."
              className="w-full bg-transparent text-xs text-on-surface placeholder:text-secondary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/checkout"
              className="flex items-center gap-2 bg-surface-container-low hover:bg-surface-container-high px-4 py-2 rounded-full transition-colors"
            >
              <span className="material-symbols-outlined text-primary text-[18px]">
                shopping_bag
              </span>
              <span className="text-xs font-semibold tabular-nums">Cart (0)</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-20">
        <Outlet />
      </main>
    </div>
  );
}
