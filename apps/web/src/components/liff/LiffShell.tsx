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
      <header className="sticky top-0 z-10 border-b border-[var(--color-line)] bg-[var(--color-paper)]/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {backTo ? (
            <Link
              to={backTo}
              className="grid h-9 w-9 place-items-center rounded-full bg-[var(--color-panel)] text-lg"
              aria-label="กลับ"
            >
              ←
            </Link>
          ) : null}
          <div>
            <div className="text-xs text-[var(--color-muted)]">Venue Westgate</div>
            <h1 className="font-display text-lg font-extrabold">{title}</h1>
          </div>
        </div>
      </header>
      <div className="flex-1 px-4 py-4">{children}</div>
    </div>
  );
}

type TileProps = {
  to: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
};

export function MenuTile({ to, title, subtitle, icon, color }: TileProps) {
  return (
    <Link
      to={to}
      className="flex min-h-[120px] min-w-0 flex-col justify-between rounded-[var(--radius-lg)] p-4 transition active:scale-[0.98]"
      style={{ background: color }}
    >
      <span className="text-2xl" aria-hidden>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="truncate font-display text-base font-extrabold">{title}</div>
        <div className="truncate text-xs opacity-75">{subtitle}</div>
      </div>
    </Link>
  );
}

export function FinanceCard({
  label,
  amount,
  updatedAt,
}: {
  label: string;
  amount: number;
  updatedAt?: string | null;
}) {
  const negative = amount < 0;
  return (
    <div
      className="rounded-[var(--radius-lg)] p-4"
      style={{ background: "var(--color-deficit-bg)" }}
    >
      <div className="text-sm font-semibold">{label}</div>
      <div
        className="mt-1 font-display text-3xl font-extrabold"
        style={{ color: negative ? "var(--color-deficit)" : "var(--color-brand)" }}
      >
        {amount.toLocaleString("th-TH")} บาท
      </div>
      {updatedAt ? (
        <div className="mt-2 text-xs text-[var(--color-muted)]">
          อัปเดตล่าสุด: {new Date(updatedAt).toLocaleDateString("th-TH")}
        </div>
      ) : null}
    </div>
  );
}
