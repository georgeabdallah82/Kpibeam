import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { addDays, dayInTz } from "@/sync/dates";

export type Level = "campaign" | "adset" | "ad";

export type Sums = {
  spend: number; // micros
  revenue: number; // micros
  purchases: number;
  impressions: number;
  clicks: number;
  linkClicks: number;
};

export type Metrics = Sums & {
  roas: number | null;
  cpa: number | null; // micros
  ctr: number | null; // link CTR, 0..1
  cpm: number | null; // micros
};

export function metrics(s: Sums): Metrics {
  return {
    ...s,
    roas: s.spend > 0 ? s.revenue / s.spend : null,
    cpa: s.purchases > 0 ? s.spend / s.purchases : null,
    ctr: s.impressions > 0 ? s.linkClicks / s.impressions : null,
    cpm: s.impressions > 0 ? (s.spend / s.impressions) * 1000 : null,
  };
}

// ---------- date ranges ----------

export const PRESETS = [7, 14, 30, 90] as const;
export type Range = { since: string; until: string; days: number; prevSince: string; prevUntil: string; preset: number | null };
const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Range ending today (account timezone), or a custom from/to (max 366 days). Previous period = same length before. */
export function resolveRange(tz: string | null, q: { range?: string; from?: string; to?: string }): Range {
  const today = dayInTz(tz, 0);
  let since: string;
  let until: string;
  let preset: number | null = null;
  if (q.range === "custom" && q.from && q.to && YMD.test(q.from) && YMD.test(q.to) && q.from <= q.to) {
    since = q.from;
    until = q.to > today ? today : q.to;
    if (since > until) since = until;
    const span = daysBetween(since, until);
    if (span > 366) since = addDays(until, -365);
  } else {
    preset = PRESETS.includes(Number(q.range) as (typeof PRESETS)[number]) ? Number(q.range) : 30;
    until = today;
    since = addDays(today, -(preset - 1));
  }
  const days = daysBetween(since, until);
  return { since, until, days, prevUntil: addDays(since, -1), prevSince: addDays(since, -days), preset };
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1;
}

// ---------- queries ----------

const db = () => getCloudflareContext().env.DB;
const SUMS = `coalesce(sum(spend_micros),0) spend, coalesce(sum(purchase_value_micros),0) revenue,
  coalesce(sum(purchases),0) purchases, coalesce(sum(impressions),0) impressions,
  coalesce(sum(clicks),0) clicks, coalesce(sum(link_clicks),0) linkClicks`;

export async function accountTotals(adAccountId: string, since: string, until: string) {
  const row = await db()
    .prepare(`select ${SUMS} from insights_daily where ad_account_id=? and level='account' and date between ? and ?`)
    .bind(adAccountId, since, until)
    .first<Sums>();
  return metrics(row ?? { spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0, linkClicks: 0 });
}

export type DayPoint = { date: string; spend: number; revenue: number };

/** One point per day in the range (missing days filled with zeros). */
export async function dailySeries(adAccountId: string, since: string, until: string): Promise<DayPoint[]> {
  const { results } = await db()
    .prepare(
      `select date, sum(spend_micros) spend, sum(purchase_value_micros) revenue from insights_daily
       where ad_account_id=? and level='account' and date between ? and ? group by date`,
    )
    .bind(adAccountId, since, until)
    .all<DayPoint>();
  const byDate = new Map(results.map((r) => [r.date, r]));
  const out: DayPoint[] = [];
  for (let d = since; d <= until; d = addDays(d, 1)) out.push(byDate.get(d) ?? { date: d, spend: 0, revenue: 0 });
  return out;
}

export type Row = Metrics & { id: string; name: string; status: string | null; parentName?: string | null };

const ENTITY_TABLE: Record<Level, string> = { campaign: "campaigns", adset: "ad_sets", ad: "ads" };

/** Rows for one level, optionally inside a campaign or ad set. Only entities with data in the range. */
export async function levelRows(
  adAccountId: string,
  level: Level,
  since: string,
  until: string,
  parent?: { campaignId?: string; adsetId?: string },
): Promise<Row[]> {
  const filters: string[] = [];
  const binds: string[] = [adAccountId, level, since, until];
  if (parent?.campaignId) {
    filters.push("and i.campaign_id=?");
    binds.push(parent.campaignId);
  }
  if (parent?.adsetId) {
    filters.push("and i.adset_id=?");
    binds.push(parent.adsetId);
  }
  const t = ENTITY_TABLE[level];
  // Aggregate first, then join names (parent name helps on the winners/wasters list).
  const { results } = await db()
    .prepare(
      `with agg as (
         select i.entity_id id, max(i.campaign_id) campaign_id, max(i.adset_id) adset_id, ${SUMS}
         from insights_daily i where i.ad_account_id=? and i.level=? and i.date between ? and ? ${filters.join(" ")}
         group by i.entity_id)
       select agg.*, coalesce(e.name, agg.id) name, e.effective_status status, ${level === "campaign" ? "null" : "p.name"} parentName
       from agg
       left join ${t} e on e.ad_account_id=? and e.id=agg.id
       ${level === "ad" ? "left join ad_sets p on p.ad_account_id=? and p.id=agg.adset_id" : level === "adset" ? "left join campaigns p on p.ad_account_id=? and p.id=agg.campaign_id" : ""}`,
    )
    .bind(...binds, adAccountId, ...(level === "campaign" ? [] : [adAccountId]))
    .all<Sums & { id: string; name: string; status: string | null; parentName: string | null }>();
  return results.map((r) => ({ ...metrics(r), id: r.id, name: r.name, status: r.status, parentName: r.parentName }));
}

/**
 * Winners: best ROAS among ads that spent at least 2% of the period's spend and bought something.
 * Wasters: ads with that much spend and the worst ROAS (zero purchases first), largest spend breaking ties.
 */
export function winnersAndWasters(ads: Row[], totalSpend: number) {
  const floor = Math.max(totalSpend * 0.02, 1_000_000);
  const eligible = ads.filter((a) => a.spend >= floor);
  const winners = eligible
    .filter((a) => a.purchases > 0)
    .sort((a, b) => (b.roas ?? 0) - (a.roas ?? 0))
    .slice(0, 3);
  const winnerIds = new Set(winners.map((w) => w.id));
  const wasters = eligible
    .filter((a) => !winnerIds.has(a.id))
    .sort((a, b) => (a.roas ?? 0) - (b.roas ?? 0) || b.spend - a.spend)
    .slice(0, 3);
  return { winners, wasters };
}

export const SORT_KEYS = ["name", "spend", "revenue", "roas", "purchases", "cpa", "ctr"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export function sortRows(rows: Row[], key: SortKey, dir: "asc" | "desc") {
  const m = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (key === "name") return a.name.localeCompare(b.name) * m;
    const av = a[key] ?? -Infinity;
    const bv = b[key] ?? -Infinity;
    return (av === bv ? b.spend - a.spend : (av > bv ? 1 : -1) * m) as number;
  });
}
