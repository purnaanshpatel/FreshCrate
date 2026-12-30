const HOUR = 3_600_000;

export function clock(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true });
}

export function hoursAgo(fromIso: string, now: Date): number {
  return Math.max(0, (now.getTime() - Date.parse(fromIso)) / HOUR);
}

export function hoursLabel(h: number | null): string {
  if (h === null) return "Not shown";
  if (h <= 0) return "0 h";
  if (h >= 48) return `${(h / 24).toFixed(1)} days`;
  return `${h < 10 ? h.toFixed(1) : Math.round(h)} h`;
}

export function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

export function rupees(n: number, digits = 0): string {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
