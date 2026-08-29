import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  children: ReactNode;
};

export function Button({
  variant = "secondary",
  className = "",
  children,
  ...rest
}: Props) {
  const base =
    "inline-flex min-h-[var(--touch)] items-center justify-center gap-2 rounded-[var(--radius-md)] px-4 text-sm font-bold transition duration-[var(--dur-fast)] ease-[var(--ease-out)] disabled:cursor-not-allowed disabled:opacity-50";
  const styles =
    variant === "primary"
      ? "border border-[var(--color-brand)] bg-[var(--color-brand)] text-[var(--color-on-brand)] hover:opacity-90"
      : variant === "ghost"
        ? "border border-transparent bg-transparent text-[var(--color-muted)] hover:bg-[var(--color-line)]"
        : "border border-[var(--color-line)] bg-[var(--color-panel)] text-[var(--color-ink)] hover:border-[var(--color-muted)]";
  return (
    <button className={`${base} ${styles} ${className}`} {...rest}>
      {children}
    </button>
  );
}
