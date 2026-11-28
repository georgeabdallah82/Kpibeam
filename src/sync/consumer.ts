import { and, eq, inArray, sql } from "drizzle-orm";
import * as schema from "@/db/schema";
import { MetaApiError } from "@/meta/graph";
import { getConnectionToken } from "@/meta/store";
import { syncEntities } from "./entities";
import { fetchInsights, saveInsights, type Level } from "./insights";
import { dbFor, type SyncEnv, type SyncMessage } from "./plan";

const MAX_ATTEMPTS = 5;

/** Meta's usage is high: slow down before we get blocked. */
class SlowDown extends Error {
  constructor(public delaySeconds: number) {
    super("Meta usage high");
  }
}

type Outcome = { ack: true } | { retry: number };

export async function handleSyncMessage(env: SyncEnv, msg: SyncMessage): Promise<Outcome> {
  const db = dbFor(env);
  const job = await db.query.syncJobs.findFirst({ where: eq(schema.syncJobs.id, msg.jobId) });
  if (!job || job.status === "done" || job.status === "error") return { ack: true };

  const account = await db.query.adAccounts.findFirst({
    where: eq(schema.adAccounts.id, job.adAccountId),
    with: { connection: true },
  });
  const finishJob = async (status: "done" | "error", error?: string) => {
    await db.update(schema.syncJobs).set({ status, error: error ?? null, finishedAt: new Date() }).where(eq(schema.syncJobs.id, job.id));
    if (account) await finalizeBatch(env, job.batchId, account.id, job.kind);
  };
  if (!account || !account.enabled || account.connection.status !== "active") {
    await finishJob("error", "Account disabled or Meta disconnected");
    return { ack: true };
  }

  await db
    .update(schema.syncJobs)
    .set({ status: "running", attempts: sql`${schema.syncJobs.attempts} + 1` })
    .where(eq(schema.syncJobs.id, job.id));
  await db.update(schema.adAccounts).set({ syncState: "syncing" }).where(eq(schema.adAccounts.id, account.id));

  try {
    const token = await getConnectionToken(env, account.connection);
    if (job.task === "entities") {
      await syncEntities(db, env, token, account);
    } else {
      const level = job.level as Level;
      const { rows, usage } = await fetchInsights(env, token, account.metaAccountId, level, job.since!, job.until!);
      await saveInsights(db, account.id, level, account.metaAccountId, rows);
      if (usage.maxPct >= 90) {
        // Done, but tell the queue to pause the account's next jobs a little.
        await finishJob("done");
        throw new SlowDown(Math.max(60, usage.waitMinutes * 60));
      }
    }
    await finishJob("done");
    return { ack: true };
  } catch (err) {
    if (err instanceof SlowDown) return { ack: true };
    const attempts = job.attempts + 1;
    if (err instanceof MetaApiError && err.isAuthError) {
      await db
        .update(schema.metaConnections)
        .set({ status: "expired", lastError: err.message })
        .where(eq(schema.metaConnections.id, account.connectionId));
      await db.update(schema.adAccounts).set({ lastError: "Meta access expired. Reconnect in Settings." }).where(eq(schema.adAccounts.id, account.id));
      await finishJob("error", err.message);
      return { ack: true };
    }
    if (err instanceof MetaApiError && err.isRateLimit && attempts < MAX_ATTEMPTS * 2) {
      await db.update(schema.syncJobs).set({ status: "queued", error: `Rate limited: ${err.message}` }).where(eq(schema.syncJobs.id, job.id));
      return { retry: Math.min(3600, Math.max(300, (err.usage?.waitMinutes ?? 5) * 60)) };
    }
    const message = err instanceof Error ? err.message : String(err);
    if (attempts >= MAX_ATTEMPTS) {
      await db.update(schema.adAccounts).set({ lastError: message.slice(0, 500) }).where(eq(schema.adAccounts.id, account.id));
      await finishJob("error", message.slice(0, 500));
      return { ack: true };
    }
    await db.update(schema.syncJobs).set({ status: "queued", error: message.slice(0, 500) }).where(eq(schema.syncJobs.id, job.id));
    return { retry: 60 * attempts };
  }
}

/** When every job of a batch is finished, mark the account synced (and the backfill complete). */
async function finalizeBatch(env: SyncEnv, batchId: string, adAccountId: string, kind: string) {
  const db = dbFor(env);
  const open = await db.query.syncJobs.findFirst({
    where: and(eq(schema.syncJobs.batchId, batchId), inArray(schema.syncJobs.status, ["queued", "running"])),
  });
  if (open) return;
  const failed = await db.query.syncJobs.findFirst({
    where: and(eq(schema.syncJobs.batchId, batchId), eq(schema.syncJobs.status, "error")),
  });
  const now = new Date();
  await db
    .update(schema.adAccounts)
    .set({
      syncState: failed ? "error" : "idle",
      lastSyncedAt: now,
      ...(failed ? {} : { lastError: null }),
      ...(kind === "backfill" ? { backfillDoneAt: now } : {}),
    })
    .where(eq(schema.adAccounts.id, adAccountId));
}
