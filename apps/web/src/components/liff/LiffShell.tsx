import { Link } from "react-router-dom";

export function LiffShell({
  title,
  backTo,
  children,
}: {
  title: string;
  backTo?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="liff-scroll mx-auto flex min-h-[100svh] max-w-md flex-col bg-[var(--color-paper)]">
      <header className="sticky top-0 z-10 border-b border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-4">
        <div className="flex items-center gap-3">
          {backTo ? (
            <Link
              to={backTo}
              className="app-icon-button grid h-10 w-10 place-items-center text-lg hover:bg-[var(--color-accent)]"
              aria-label="กลับ"
            >
              ←
            </Link>
          ) : null}
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--color-muted)]">
              <img className="liff-brand-icon" src="/brand/icon-512.png" alt="" />
              <span>Niti Venue Westgate</span>
            </div>
            <h1 className="font-display text-lg font-bold">{title}</h1>
          </div>
        </div>
      </header>
      <div className="flex-1 px-4 py-5">{children}</div>
    </div>
  );
}

type TileProps = {
  to: string;
  title: string;
  subtitle: string;
};

export function MenuTile({ to, title, subtitle }: TileProps) {
  return (
    <Link
      to={to}
      className="resident-menu-link surface-tile flex min-w-0 flex-col justify-between"
    >
      <div className="min-w-0">
        <div className="font-display text-lg font-bold">{title}</div>
        <div className="mt-2 text-sm text-[var(--color-muted)]">{subtitle}</div>
      </div>
      <span className="mt-5 text-sm font-bold" aria-hidden="true">เปิดเมนู</span>
    </Link>
  );
}
