import { and, eq, inArray, lt } from "drizzle-orm";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import type { MetaEnv } from "@/meta/graph";
import { chunkRange, dayInTz, addDays } from "./dates";
import { LEVELS } from "./insights";

export type SyncMessage = { jobId: string };
export type SyncEnv = MetaEnv & { DB: D1Database; SYNC_QUEUE: Queue<SyncMessage> };
type Db = DrizzleD1Database<typeof schema>;
type Account = typeof schema.adAccounts.$inferSelect;

export const BACKFILL_DAYS = 90;
const CHUNK_DAYS = 30;
const REFRESH_EVERY_MS = 3 * 3600_000;
const STALE_JOB_MS = 2 * 3600_000;

export const dbFor = (env: { DB: D1Database }) => drizzle(env.DB, { schema });

/** Create the jobs for one sync of an account and put them on the queue. */
async function plan(db: Db, queue: Queue<SyncMessage>, account: Account, kind: "backfill" | "refresh", days: number) {
  const until = dayInTz(account.timezoneName, 0);
  const since = addDays(until, -(days - 1));
  const batchId = crypto.randomUUID();
  const jobs: (typeof schema.syncJobs.$inferInsert)[] = [
    { id: crypto.randomUUID(), adAccountId: account.id, batchId, kind, task: "entities" },
  ];
  for (const r of chunkRange(since, until, CHUNK_DAYS)) {
    for (const level of LEVELS) {
      jobs.push({ id: crypto.randomUUID(), adAccountId: account.id, batchId, kind, task: "insights", level, since: r.since, until: r.until });
    }
  }
  const inserts = jobs.map((j) => db.insert(schema.syncJobs).values(j));
  await db.batch(inserts as [(typeof inserts)[0], ...typeof inserts]);
  await db.update(schema.adAccounts).set({ syncState: "queued" }).where(eq(schema.adAccounts.id, account.id));
  await queue.sendBatch(jobs.map((j) => ({ body: { jobId: j.id! } })));
  return jobs.length;
}

async function hasOpenJobs(db: Db, adAccountId: string) {
  const open = await db.query.syncJobs.findFirst({
    where: and(eq(schema.syncJobs.adAccountId, adAccountId), inArray(schema.syncJobs.status, ["queued", "running"])),
  });
  return Boolean(open);
}

/** Queue the 90-day backfill for accounts that were just enabled (called after the user picks accounts). */
export async function planBackfillsFor(env: Pick<SyncEnv, "DB" | "SYNC_QUEUE">, accountIds: string[]) {
  const db = dbFor(env);
  if (!accountIds.length) return;
  const accounts = await db.query.adAccounts.findMany({ where: inArray(schema.adAccounts.id, accountIds) });
  for (const a of accounts) {
    if (a.enabled && !a.backfillDoneAt && !(await hasOpenJobs(db, a.id))) await plan(db, env.SYNC_QUEUE, a, "backfill", BACKFILL_DAYS);
  }
}

/** Cron: expire tokens, clear stuck jobs, then queue a backfill or refresh for every account that is due. */
export async function runCron(env: SyncEnv, now = new Date()) {
  const db = dbFor(env);

  await db
    .update(schema.metaConnections)
    .set({ status: "expired" })
    .where(and(eq(schema.metaConnections.status, "active"), lt(schema.metaConnections.expiresAt, now)));

  await db
    .update(schema.syncJobs)
    .set({ status: "error", error: "Timed out", finishedAt: now })
    .where(and(inArray(schema.syncJobs.status, ["queued", "running"]), lt(schema.syncJobs.createdAt, new Date(now.getTime() - STALE_JOB_MS))));

  const rows = await db
    .select({ account: schema.adAccounts })
    .from(schema.adAccounts)
    .innerJoin(schema.metaConnections, eq(schema.metaConnections.id, schema.adAccounts.connectionId))
    .where(and(eq(schema.adAccounts.enabled, true), eq(schema.metaConnections.status, "active")));

  // Late conversions keep changing recent days: refresh 7 days normally, 28 days once a night (03:xx UTC).
  const refreshDays = now.getUTCHours() === 3 ? 28 : 7;
  let planned = 0;
  for (const { account } of rows) {
    if (await hasOpenJobs(db, account.id)) continue;
    if (!account.backfillDoneAt) {
      await plan(db, env.SYNC_QUEUE, account, "backfill", BACKFILL_DAYS);
      planned++;
    } else if (!account.lastSyncedAt || now.getTime() - account.lastSyncedAt.getTime() >= REFRESH_EVERY_MS) {
      await plan(db, env.SYNC_QUEUE, account, "refresh", refreshDays);
      planned++;
    }
  }
  return { accounts: rows.length, planned };
}
