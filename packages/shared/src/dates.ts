export function nowIso(): string {
  return new Date().toISOString();
}

const TZ = "Asia/Bangkok";

export function businessDate(from = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(from);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00+07:00`);
  d.setDate(d.getDate() + days);
  return businessDate(d);
}

export function formatThaiDate(iso: string): string {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(`${iso.slice(0, 10)}T12:00:00+07:00`));
}

export function formatThaiWeekday(dateStr: string): string {
  return new Intl.DateTimeFormat("th-TH", {
    weekday: "short",
    timeZone: TZ,
  }).format(new Date(`${dateStr.slice(0, 10)}T12:00:00+07:00`));
}

export function formatThaiDayMonth(dateStr: string): string {
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    timeZone: TZ,
  }).format(new Date(`${dateStr.slice(0, 10)}T12:00:00+07:00`));
}

export function formatTimeRange(start: string, end: string): string {
  return `${start.slice(0, 5)}–${end.slice(0, 5)} น.`;
}

export function formatBaht(amount: number): string {
  return new Intl.NumberFormat("th-TH").format(Math.round(amount));
}

export function nextDays(fromDate: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(fromDate, i));
}
