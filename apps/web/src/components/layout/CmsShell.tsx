import { NavLink, useLocation } from "react-router-dom";
import { can, type ModuleKey } from "@vwg/shared";
import { useAuth } from "../../lib/auth";

const links: { to: string; label: string; module: ModuleKey | null }[] = [
  { to: "/cms/dashboard", label: "ภาพรวม", module: null },
  { to: "/cms/finance", label: "งบการเงิน", module: "finance" },
  { to: "/cms/announcements", label: "ประกาศ", module: "announcements" },
  { to: "/cms/repairs", label: "แจ้งซ่อม", module: "repairs" },
  { to: "/cms/booking", label: "จองพื้นที่", module: "booking" },
  { to: "/cms/payment", label: "ชำระเงิน", module: "payment" },
  { to: "/cms/contacts", label: "ติดต่อ", module: "contacts" },
  { to: "/cms/residents", label: "ลูกบ้าน", module: "residents" },
  { to: "/cms/users", label: "ผู้ใช้", module: "users" },
];

export function CmsShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const visibleLinks = links.filter(
    (l) => !l.module || (user?.role && can(user.role, l.module, "read")),
  );

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-[var(--color-line)] bg-[var(--color-panel)] p-4 md:flex">
        <div className="mb-6 font-display text-lg font-extrabold">Venue Westgate CMS</div>
        <nav className="flex flex-1 flex-col gap-1">
          {visibleLinks.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-semibold ${
                    isActive || location.pathname.startsWith(l.to)
                      ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
                      : "text-[var(--color-muted)] hover:bg-[var(--color-paper)]"
                  }`
                }
              >
                {l.label}
              </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-[var(--color-line)] pt-4 text-xs text-[var(--color-muted)]">
          <div className="font-semibold text-[var(--color-ink)]">{user?.name}</div>
          <button
            type="button"
            className="mt-2 font-bold text-[var(--color-brand)]"
            onClick={() => void logout()}
          >
            ออกจากระบบ
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-4 md:p-8">{children}</main>
    </div>
  );
}
