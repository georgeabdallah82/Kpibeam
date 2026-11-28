import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { graphGet, graphGetAll, type MetaEnv } from "@/meta/graph";
import { toMicros } from "./insights";

type Db = DrizzleD1Database<typeof schema>;
type Entity = {
  id: string;
  name: string;
  status?: string;
  effective_status?: string;
  objective?: string;
  campaign_id?: string;
  adset_id?: string;
  daily_budget?: string;
  lifetime_budget?: string;
};

// Meta budgets are in the currency's minor unit (cents); store micros of the major unit like other money.
const budget = (v?: string) => (v == null ? null : toMicros(Number(v) / 100));

/** Refresh account details plus campaign / ad set / ad names, statuses and budgets. */
export async function syncEntities(db: Db, env: MetaEnv, token: string, account: { id: string; metaAccountId: string }) {
  const { data: acc } = await graphGet<{ name?: string; currency?: string; timezone_name?: string; account_status?: number }>(
    env,
    account.metaAccountId,
    { fields: "name,currency,timezone_name,account_status" },
    token,
  );
  await db
    .update(schema.adAccounts)
    .set({
      ...(acc.name ? { name: acc.name } : {}),
      currency: acc.currency ?? null,
      timezoneName: acc.timezone_name ?? null,
      accountStatus: acc.account_status ?? null,
    })
    .where(eq(schema.adAccounts.id, account.id));

  const get = (edge: string, fields: string) =>
    graphGetAll<Entity>(env, `${account.metaAccountId}/${edge}`, { fields, limit: "500" }, token);

  const [camps, sets, adList] = [
    await get("campaigns", "id,name,status,effective_status,objective,daily_budget,lifetime_budget"),
    await get("adsets", "id,name,status,effective_status,campaign_id,daily_budget,lifetime_budget"),
    await get("ads", "id,name,status,effective_status,campaign_id,adset_id"),
  ];

  const a = account.id;
  const stmts = [
    ...camps.map((c) => {
      const v = { name: c.name, status: c.status, effectiveStatus: c.effective_status, objective: c.objective, dailyBudgetMicros: budget(c.daily_budget), lifetimeBudgetMicros: budget(c.lifetime_budget), updatedAt: new Date() };
      return db.insert(schema.campaigns).values({ adAccountId: a, id: c.id, ...v }).onConflictDoUpdate({ target: [schema.campaigns.adAccountId, schema.campaigns.id], set: v });
    }),
    ...sets.map((s) => {
      const v = { name: s.name, status: s.status, effectiveStatus: s.effective_status, campaignId: s.campaign_id, dailyBudgetMicros: budget(s.daily_budget), lifetimeBudgetMicros: budget(s.lifetime_budget), updatedAt: new Date() };
      return db.insert(schema.adSets).values({ adAccountId: a, id: s.id, ...v }).onConflictDoUpdate({ target: [schema.adSets.adAccountId, schema.adSets.id], set: v });
    }),
    ...adList.map((x) => {
      const v = { name: x.name, status: x.status, effectiveStatus: x.effective_status, campaignId: x.campaign_id, adsetId: x.adset_id, updatedAt: new Date() };
      return db.insert(schema.ads).values({ adAccountId: a, id: x.id, ...v }).onConflictDoUpdate({ target: [schema.ads.adAccountId, schema.ads.id], set: v });
    }),
  ];
  for (let i = 0; i < stmts.length; i += 40) {
    const part = stmts.slice(i, i + 40);
    await db.batch(part as [(typeof part)[0], ...typeof part]);
  }
  return { campaigns: camps.length, adSets: sets.length, ads: adList.length };
}
