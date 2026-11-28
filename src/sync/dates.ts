/** YYYY-MM-DD for "today + offsetDays" in an IANA timezone (falls back to UTC). */
export function dayInTz(timeZone: string | null | undefined, offsetDays = 0, now = new Date()) {
  const d = new Date(now.getTime() + offsetDays * 86_400_000);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "UTC", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** Add days to a YYYY-MM-DD string (calendar math, timezone-free). */
export function addDays(ymd: string, days: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Split [since, until] (inclusive) into chunks of at most `size` days. */
export function chunkRange(since: string, until: string, size: number) {
  const out: { since: string; until: string }[] = [];
  for (let s = since; s <= until; s = addDays(s, size)) {
    const e = addDays(s, size - 1);
    out.push({ since: s, until: e < until ? e : until });
  }
  return out;
}
