import { NavLink, useLocation } from "react-router-dom";
import { can, type ModuleKey } from "@vwg/shared";
import { useAuth } from "../../lib/auth";

const links: { to: string; label: string; module: ModuleKey | null }[] = [
  { to: "/cms/dashboard", label: "ภาพรวม", module: null },
  { to: "/cms/finance", label: "งบการเงิน", module: "finance" },
  { to: "/cms/announcements", label: "ประกาศ", module: "announcements" },
  { to: "/cms/repairs", label: "แจ้งซ่อม", module: "repairs" },
  { to: "/cms/booking", label: "จองพื้นที่", module: "booking" },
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
  const linkClass = (isActive: boolean, to: string) =>
    `min-h-11 border-l-[var(--rule-bar)] px-3 py-2.5 text-sm font-semibold ${isActive || location.pathname.startsWith(to)
      ? "cms-active-link border-[var(--color-ink)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
      : "border-transparent text-[var(--color-muted)] hover:border-[var(--color-rule)] hover:bg-[var(--color-paper)]"}`;

  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      <header className="app-header flex min-h-16 items-center justify-between border-b border-[var(--color-rule)] px-4 md:px-6">
        <div className="flex items-center gap-2">
          <img className="brand-logo" src="/brand/logo-horizontal-vn.png" alt="Niti Venue Westgate" />
          <span className="font-display text-sm font-normal">/ จัดการ</span>
        </div>
        <div className="cms-account flex items-center gap-3 text-sm">
          <div className="cms-account-avatar" aria-hidden="true">{user?.name?.slice(0, 1) ?? "แ"}</div>
          <span className="cms-account-name hidden font-semibold sm:inline">{user?.name}</span>
          <button type="button" className="cms-logout min-h-10 rounded-full px-4 font-bold" onClick={() => void logout()}>
            <span className="hidden sm:inline">ออกจากระบบ</span><span className="sm:hidden">ออก</span>
          </button>
        </div>
      </header>
      <nav aria-label="เมนูจัดการ" className="cms-mobile-nav flex gap-1 overflow-x-auto border-b-[var(--rule-bar)] border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2">
        {visibleLinks.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => `${linkClass(isActive, l.to)} shrink-0 border-l-0 border-b-[var(--rule-bar)]`}>{l.label}</NavLink>
        ))}
      </nav>
      <div className="flex min-h-[calc(100svh-4rem)]">
        <aside className="cms-sidebar w-60 shrink-0 flex-col border-r-[var(--rule-bar)] border-[var(--color-rule)] bg-[var(--color-paper-2)] p-3">
          <div className="mb-3 px-3 py-2 text-sm font-semibold text-[var(--color-muted)]">พื้นที่ทำงาน</div>
          <nav aria-label="เมนูจัดการ" className="flex flex-1 flex-col gap-1">
            {visibleLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => linkClass(isActive, l.to)}>{l.label}</NavLink>
            ))}
          </nav>
        </aside>
        <main className="admin-main flex-1 overflow-y-auto p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
