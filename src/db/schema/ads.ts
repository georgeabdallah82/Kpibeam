import { sqliteTable, text, integer, index, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { adAccounts } from "./meta";

const now = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;
const accountFk = () =>
  text("ad_account_id")
    .notNull()
    .references(() => adAccounts.id, { onDelete: "cascade" });

// Entity metadata. Keyed by (our ad account id, Meta id): the same Meta account can live in two workspaces.
const entityCols = {
  adAccountId: accountFk(),
  id: text("id").notNull(), // Meta id
  name: text("name").notNull(),
  status: text("status"),
  effectiveStatus: text("effective_status"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(now).notNull(),
};

export const campaigns = sqliteTable(
  "campaigns",
  {
    ...entityCols,
    objective: text("objective"),
    dailyBudgetMicros: integer("daily_budget_micros"),
    lifetimeBudgetMicros: integer("lifetime_budget_micros"),
  },
  (t) => [primaryKey({ columns: [t.adAccountId, t.id] })],
);

export const adSets = sqliteTable(
  "ad_sets",
  {
    ...entityCols,
    campaignId: text("campaign_id"),
    dailyBudgetMicros: integer("daily_budget_micros"),
    lifetimeBudgetMicros: integer("lifetime_budget_micros"),
  },
  (t) => [primaryKey({ columns: [t.adAccountId, t.id] }), index("ad_sets_campaign_idx").on(t.adAccountId, t.campaignId)],
);

export const ads = sqliteTable(
  "ads",
  {
    ...entityCols,
    campaignId: text("campaign_id"),
    adsetId: text("adset_id"),
  },
  (t) => [primaryKey({ columns: [t.adAccountId, t.id] }), index("ads_adset_idx").on(t.adAccountId, t.adsetId)],
);

/**
 * One row per (account, level, entity, day). Day is in the ad account's timezone (as Meta reports it).
 * Money in micros of the account currency. Ratios (ROAS, CPA, CTR, CPM) are computed from sums at query time.
 */
export const insightsDaily = sqliteTable(
  "insights_daily",
  {
    adAccountId: accountFk(),
    level: text("level").notNull(), // account | campaign | adset | ad
    entityId: text("entity_id").notNull(), // Meta id at that level (account level: act_...)
    date: text("date").notNull(), // YYYY-MM-DD
    campaignId: text("campaign_id"),
    adsetId: text("adset_id"),
    spendMicros: integer("spend_micros").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    reach: integer("reach").notNull().default(0),
    clicks: integer("clicks").notNull().default(0),
    linkClicks: integer("link_clicks").notNull().default(0),
    purchases: integer("purchases").notNull().default(0),
    purchaseValueMicros: integer("purchase_value_micros").notNull().default(0),
    syncedAt: integer("synced_at", { mode: "timestamp_ms" }).default(now).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.adAccountId, t.level, t.entityId, t.date] }),
    index("insights_account_level_date_idx").on(t.adAccountId, t.level, t.date),
  ],
);

/** Every unit of sync work. Drives retries, the "Syncing…" state, and debugging. */
export const syncJobs = sqliteTable(
  "sync_jobs",
  {
    id: text("id").primaryKey(),
    adAccountId: accountFk(),
    batchId: text("batch_id").notNull(), // jobs planned together (one backfill / one refresh)
    kind: text("kind").notNull(), // backfill | refresh
    task: text("task").notNull(), // entities | insights
    level: text("level"), // for insights
    since: text("since"),
    until: text("until"),
    status: text("status").notNull().default("queued"), // queued | running | done | error
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(now).notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
  },
  (t) => [index("sync_jobs_account_status_idx").on(t.adAccountId, t.status), index("sync_jobs_batch_idx").on(t.batchId)],
);
