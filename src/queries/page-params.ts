import { SORT_KEYS, type Metrics, type Range, type SortKey } from "./dashboard";

export type DashSearch = { range?: string; from?: string; to?: string; sort?: string; dir?: string };

export function parseSort(sp: DashSearch, fallback: SortKey = "spend") {
  const sort = (SORT_KEYS as readonly string[]).includes(sp.sort ?? "") ? (sp.sort as SortKey) : fallback;
  const dir: "asc" | "desc" = sp.dir === "asc" ? "asc" : "desc";
  return { sort, dir };
}

export const rangeQuery = (r: Range) => (r.preset ? `range=${r.preset}` : `range=custom&from=${r.since}&to=${r.until}`);

const periodLabel = (r: Range) => (r.preset ? `the last ${r.preset} days` : `${r.since} to ${r.until}`);

/** "Your ROAS is 3.4× for the last 30 days, up 18%." — numbers first, no hype. */
export function headline(now: Metrics, prev: Metrics, r: Range, subject = "Your ROAS") {
  if (now.spend === 0) return `No spend in ${periodLabel(r)}.`;
  if (now.roas == null) return `${subject} is not available for ${periodLabel(r)}.`;
  const base = `${subject} is ${now.roas.toFixed(1)}× for ${periodLabel(r)}`;
  if (!prev.roas) return `${base}.`;
  const d = Math.round(((now.roas - prev.roas) / prev.roas) * 100);
  return d === 0 ? `${base}, flat.` : `${base}, ${d > 0 ? "up" : "down"} ${Math.abs(d)}%.`;
}
