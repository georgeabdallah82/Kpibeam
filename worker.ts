// Custom Worker entry: the Next.js app (OpenNext) + background sync (Cron Trigger and Queue consumer).
// `npx opennextjs-cloudflare build` must run first so .open-next/worker.js exists.
// @ts-expect-error -- generated at build time, no types
import nextHandler from "./.open-next/worker.js";
import { handleSyncMessage } from "./src/sync/consumer";
import { runCron, type SyncEnv, type SyncMessage } from "./src/sync/plan";

export default {
  fetch: nextHandler.fetch,

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      runCron(env as unknown as SyncEnv).then(
        (r) => console.log("sync cron", r),
        (e) => console.error("sync cron failed", e),
      ),
    );
  },

  async queue(batch, env) {
    for (const msg of batch.messages) {
      try {
        const out = await handleSyncMessage(env as unknown as SyncEnv, msg.body);
        if ("retry" in out) msg.retry({ delaySeconds: out.retry });
        else msg.ack();
      } catch (e) {
        console.error("sync job crashed", msg.body, e);
        msg.retry({ delaySeconds: 120 });
      }
    }
  },
} satisfies ExportedHandler<CloudflareEnv, SyncMessage>;
