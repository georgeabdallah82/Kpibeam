import { sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { graphGet, type MetaEnv, type MetaUsage } from "@/meta/graph";

export type Level = "account" | "campaign" | "adset" | "ad";
export const LEVELS: Level[] = ["account", "campaign", "adset", "ad"];
type Db = DrizzleD1Database<typeof schema>;

type ActionStat = { action_type: string; value: string };
export type InsightRow = {
  date_start: string;
  account_id?: string;
  campaign_id?: string;
  campaign_name?: string;
  adset_id?: string;
  adset_name?: string;
  ad_id?: string;
  ad_name?: string;
  spend?: string;
  impressions?: string;
  reach?: string;
  clicks?: string;
  inline_link_clicks?: string;
  actions?: ActionStat[];
  action_values?: ActionStat[];
};

const BASE_FIELDS = "spend,impressions,reach,clicks,inline_link_clicks,actions,action_values";
const LEVEL_FIELDS: Record<Level, string> = {
  account: "account_id",
  campaign: "campaign_id,campaign_name",
  adset: "campaign_id,adset_id,adset_name",
  ad: "campaign_id,adset_id,ad_id,ad_name",
};

// Meta reports purchases under several action types; take the first present, in this order (never sum them).
const PURCHASE_TYPES = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase", "onsite_web_purchase"];

export function pickPurchase(list?: ActionStat[]) {
  if (!list?.length) return 0;
  for (const t of PURCHASE_TYPES) {
    const hit = list.find((a) => a.action_type === t);
    if (hit) return Number(hit.value) || 0;
  }
  return 0;
}

export const toMicros = (v?: string | number) => Math.round((Number(v) || 0) * 1_000_000);
const toInt = (v?: string) => Math.round(Number(v) || 0);

export function parseInsight(level: Level, metaAccountId: string, r: InsightRow) {
  const entityId =
    level === "account" ? metaAccountId : level === "campaign" ? r.campaign_id : level === "adset" ? r.adset_id : r.ad_id;
  return {
    level,
    entityId: entityId ?? "unknown",
    date: r.date_start,
    campaignId: r.campaign_id ?? null,
    adsetId: r.adset_id ?? null,
    spendMicros: toMicros(r.spend),
    impressions: toInt(r.impressions),
    reach: toInt(r.reach),
    clicks: toInt(r.clicks),
    linkClicks: toInt(r.inline_link_clicks),
    purchases: Math.round(pickPurchase(r.actions)),
    purchaseValueMicros: toMicros(pickPurchase(r.action_values)),
  };
}

/** Fetch daily insights for one level and date range, following pagination. Reports the worst usage seen. */
export async function fetchInsights(env: MetaEnv, token: string, metaAccountId: string, level: Level, since: string, until: string) {
  const rows: InsightRow[] = [];
  let worst: MetaUsage = { maxPct: 0, waitMinutes: 0 };
  let next: string | undefined;
  const params = {
    level,
    time_increment: "1",
    time_range: JSON.stringify({ since, until }),
    fields: `${LEVEL_FIELDS[level]},${BASE_FIELDS}`,
    use_unified_attribution_setting: "true", // same attribution as Ads Manager
    limit: "500",
  };
  for (let page = 0; page < 200; page++) {
    const { data, usage } = await graphGet<{ data: InsightRow[]; paging?: { next?: string } }>(
      env,
      next ?? `${metaAccountId}/insights`,
      next ? {} : params,
      token,
    );
    rows.push(...(data.data ?? []));
    if (usage.maxPct > worst.maxPct) worst = usage;
    next = data.paging?.next;
    if (!next) break;
  }
  return { rows, usage: worst };
}

const CHUNK = 40; // statements per D1 batch

/** Upsert parsed rows and keep entity names fresh (names also cover deleted ads that still have spend). */
export async function saveInsights(db: Db, adAccountId: string, level: Level, metaAccountId: string, raw: InsightRow[]) {
  const t = schema.insightsDaily;
  const stmts: BatchItem<"sqlite">[] = raw.map((r) => {
    const p = parseInsight(level, metaAccountId, r);
    return db
      .insert(t)
      .values({ adAccountId, ...p })
      .onConflictDoUpdate({
        target: [t.adAccountId, t.level, t.entityId, t.date],
        set: {
          campaignId: p.campaignId,
          adsetId: p.adsetId,
          spendMicros: p.spendMicros,
          impressions: p.impressions,
          reach: p.reach,
          clicks: p.clicks,
          linkClicks: p.linkClicks,
          purchases: p.purchases,
          purchaseValueMicros: p.purchaseValueMicros,
          syncedAt: sql`(cast(unixepoch('subsecond') * 1000 as integer))`,
        },
      });
  });

  // Entity names from the insights rows (one per entity).
  const seen = new Set<string>();
  for (const r of raw) {
    if (level === "campaign" && r.campaign_id && !seen.has(r.campaign_id)) {
      seen.add(r.campaign_id);
      stmts.push(
        db
          .insert(schema.campaigns)
          .values({ adAccountId, id: r.campaign_id, name: r.campaign_name ?? r.campaign_id })
          .onConflictDoUpdate({ target: [schema.campaigns.adAccountId, schema.campaigns.id], set: { name: r.campaign_name ?? r.campaign_id } }),
      );
    } else if (level === "adset" && r.adset_id && !seen.has(r.adset_id)) {
      seen.add(r.adset_id);
      stmts.push(
        db
          .insert(schema.adSets)
          .values({ adAccountId, id: r.adset_id, name: r.adset_name ?? r.adset_id, campaignId: r.campaign_id })
          .onConflictDoUpdate({ target: [schema.adSets.adAccountId, schema.adSets.id], set: { name: r.adset_name ?? r.adset_id } }),
      );
    } else if (level === "ad" && r.ad_id && !seen.has(r.ad_id)) {
      seen.add(r.ad_id);
      stmts.push(
        db
          .insert(schema.ads)
          .values({ adAccountId, id: r.ad_id, name: r.ad_name ?? r.ad_id, campaignId: r.campaign_id, adsetId: r.adset_id })
          .onConflictDoUpdate({ target: [schema.ads.adAccountId, schema.ads.id], set: { name: r.ad_name ?? r.ad_id } }),
      );
    }
  }

  for (let i = 0; i < stmts.length; i += CHUNK) {
    const part = stmts.slice(i, i + CHUNK);
    if (part.length) await db.batch(part as [(typeof part)[0], ...typeof part]);
  }
  return raw.length;
}
