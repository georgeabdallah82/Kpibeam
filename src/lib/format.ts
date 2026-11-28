// Number formatting. Money arrives as integer micros of the account currency.

export function money(micros: number, currency = "USD", opts: { compact?: boolean } = {}) {
  const v = micros / 1_000_000;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: opts.compact && Math.abs(v) >= 10_000 ? "compact" : "standard",
      maximumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2,
      minimumFractionDigits: Math.abs(v) >= 1000 ? 0 : 2,
    }).format(v);
  } catch {
    return `${v.toFixed(2)} ${currency}`;
  }
}

export const int = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
export const ratio = (n: number | null) => (n == null ? "—" : `${n.toFixed(2)}×`);
export const pct = (n: number | null, digits = 2) => (n == null ? "—" : `${(n * 100).toFixed(digits)}%`);

/** "▲ 18%" / "▼ 4%" / "0%" for a relative change, or null when there's nothing to compare. */
export function change(now: number | null, prev: number | null) {
  if (now == null || prev == null || prev === 0) return null;
  const d = (now - prev) / Math.abs(prev);
  const rounded = Math.round(d * 100);
  if (rounded === 0) return { value: 0, label: "0%" };
  return { value: d, label: `${rounded > 0 ? "▲" : "▼"} ${Math.abs(rounded)}%` };
}
