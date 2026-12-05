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
    "inline-flex min-h-[var(--touch)] items-center justify-center gap-2 rounded-[var(--radius-control)] border-[var(--rule-hair)] border-[var(--color-rule)] px-4 text-sm font-bold transition-colors duration-[var(--dur-fast)] disabled:cursor-not-allowed disabled:opacity-50 active:translate-y-px";
  const styles =
    variant === "primary"
      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
      : variant === "ghost"
        ? "border-transparent bg-transparent text-[var(--color-muted)] hover:bg-[var(--color-accent)] hover:text-[var(--color-accent-ink)]"
        : "bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-accent)]";
  return (
    <button data-variant={variant} className={`${base} ${styles} ${className}`} {...rest}>
      {children}
    </button>
  );
}
