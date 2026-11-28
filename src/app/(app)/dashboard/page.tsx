import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adAccounts } from "@/db/schema";
import { requireWorkspace } from "@/lib/auth";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user, workspaceId } = await requireWorkspace();
  const tracked = await getDb().query.adAccounts.findMany({
    where: and(eq(adAccounts.workspaceId, workspaceId), eq(adAccounts.enabled, true)),
  });
  const first = user.name?.split(" ")[0] ?? "there";

  if (!tracked.length)
    return (
      <div className="flex max-w-xl flex-col gap-6">
        <p className="label">Overview</p>
        <h1 className="text-3xl font-semibold">Welcome, {first}.</h1>
        <p className="text-muted">Connect your Meta ad account to see spend, ROAS and CPA here. It takes about a minute.</p>
        <a href="/api/meta/connect" className={buttonClass("primary", "self-start")}>
          Connect Meta
        </a>
        <p className="text-xs text-muted">Read-only. KPIBEAM can never edit your ads or spend money.</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <p className="label">Overview</p>
      <h1 className="text-3xl font-semibold">Your numbers are on the way.</h1>
      <p className="max-w-prose text-muted">
        We&apos;re tracking {tracked.length} ad account{tracked.length > 1 ? "s" : ""}. The first sync pulls the last 90
        days.
      </p>
      <ul className="flex flex-col gap-2">
        {tracked.map((a) => (
          <li key={a.id} className="flex flex-col gap-1 rounded-md bg-graphite px-4 py-3">
            <span className="flex items-center justify-between gap-4">
              <span className="truncate">{a.name}</span>
              <span className="label">{a.backfillDoneAt && a.syncState === "idle" ? "synced" : a.syncState}</span>
            </span>
            {a.lastError && <span className="num text-xs text-coral">▼ {a.lastError}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
