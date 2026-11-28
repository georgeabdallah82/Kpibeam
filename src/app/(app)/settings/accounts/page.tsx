import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { metaConnections } from "@/db/schema";
import { requireWorkspace } from "@/lib/auth";
import { getMetaEnv, metaConfigured } from "@/meta/env";
import { buttonClass } from "@/components/ui/button";
import { disconnectMeta } from "../../actions";
import { SettingsTabs } from "@/components/settings-tabs";

export const metadata = { title: "Connected accounts" };

const notices: Record<string, string> = {
  cancelled: "Connection cancelled. Nothing was changed.",
  "invalid-state": "That login link expired. Try connecting again.",
  "missing-permission": "KPIBEAM needs permission to read ads data (ads_read). Connect again and allow it.",
  error: "Meta didn't respond as expected. Try again in a minute.",
  "not-configured": "Meta connection isn't set up yet on this server.",
};

const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

const stepHelp: Record<string, string> = {
  key: "TOKEN_ENCRYPTION_KEY is missing or shorter than 32 characters in Cloudflare.",
  exchange: "Meta rejected the login code. Check META_APP_SECRET and the App ID.",
  debug: "Couldn't verify the Meta token. Check META_APP_SECRET.",
  me: "Couldn't read your Facebook profile.",
  save: "Couldn't save the connection.",
  adaccounts: "Couldn't list your ad accounts.",
};

export default async function ConnectedAccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ meta?: string; step?: string; code?: string; msg?: string }>;
}) {
  const { meta, step, code, msg } = await searchParams;
  const { workspaceId } = await requireWorkspace();
  const connections = await getDb().query.metaConnections.findMany({
    where: eq(metaConnections.workspaceId, workspaceId),
    with: { adAccounts: true },
  });
  const configured = metaConfigured(getMetaEnv());

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="label">Settings</p>
          <h1 className="text-3xl font-semibold">Connected accounts</h1>
          <SettingsTabs active="accounts" />
        </div>
        {configured && (
          <a href="/api/meta/connect" className={buttonClass(connections.length ? "secondary" : "primary")}>
            {connections.length ? "Connect another profile" : "Connect Meta"}
          </a>
        )}
      </div>

      {meta && notices[meta] && (
        <p role="status" className="rounded-sm border border-line px-4 py-3 text-sm">
          {notices[meta]}
          {step && (
            <span className="num mt-2 block text-xs text-muted">
              Details: step {step}
              {code ? `, Meta code ${code}` : ""}. {stepHelp[step] ?? ""}
              {msg ? ` Meta says: "${msg}"` : ""}
            </span>
          )}
        </p>
      )}

      {!connections.length && (
        <p className="text-muted">No Meta profile connected yet. Connect one to start seeing your numbers.</p>
      )}

      {connections.map((c) => {
        const expiringSoon = c.expiresAt && c.expiresAt.getTime() - Date.now() < 7 * 86400_000;
        const needsReconnect = c.status !== "active" || expiringSoon;
        const enabled = c.adAccounts.filter((a) => a.enabled);
        return (
          <section key={c.id} className="flex flex-col gap-4 rounded-lg bg-graphite p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">{c.fbName ?? "Facebook profile"}</h2>
                <p className="num text-xs text-muted">
                  {enabled.length} of {c.adAccounts.length} ad accounts tracked · access until {fmtDate(c.expiresAt)}
                </p>
                {needsReconnect && (
                  <p className="num text-xs text-coral">
                    ▼ {c.status === "active" ? "Access expires soon. Reconnect to keep syncing." : "Access lost. Reconnect to resume syncing."}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <a href="/api/meta/connect" className={buttonClass(needsReconnect ? "primary" : "secondary")}>
                  Reconnect
                </a>
                <Link href="/connect/accounts" className={buttonClass("secondary")}>
                  Choose accounts
                </Link>
                <form action={disconnectMeta}>
                  <input type="hidden" name="connectionId" value={c.id} />
                  <button type="submit" className={buttonClass("ghost")}>
                    Disconnect
                  </button>
                </form>
              </div>
            </div>
            {enabled.length > 0 && (
              <ul className="flex flex-col divide-y divide-line border-t border-line">
                {enabled.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                    <span className="truncate">{a.name}</span>
                    <span className="num shrink-0 text-xs text-muted">{a.currency}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
