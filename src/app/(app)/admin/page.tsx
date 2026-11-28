import { getCloudflareContext } from "@opennextjs/cloudflare";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Admin" };

type Count = { n: number };
const fmt = (ms: number | null) =>
  ms ? new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC" : "—";

export default async function AdminPage() {
  await requireAdmin();
  const DB = getCloudflareContext().env.DB;
  const dayAgo = Date.now() - 86_400_000;
  const weekAgo = Date.now() - 7 * 86_400_000;

  const [users, newUsers, workspaces, conns, expired, tracked, jobErrors, signups, problems, failedJobs] = await DB.batch([
    DB.prepare("select count(*) n from user"),
    DB.prepare("select count(*) n from user where created_at >= ?").bind(weekAgo),
    DB.prepare("select count(*) n from organization"),
    DB.prepare("select count(*) n from meta_connections where status='active'"),
    DB.prepare("select count(*) n from meta_connections where status<>'active'"),
    DB.prepare("select count(*) n from ad_accounts where enabled=1"),
    DB.prepare("select count(*) n from sync_jobs where status='error' and finished_at >= ?").bind(dayAgo),
    DB.prepare(
      `select u.name, u.email, u.created_at createdAt,
         (select count(*) from ad_accounts a join member m on m.organization_id=a.workspace_id where m.user_id=u.id and a.enabled=1) accounts,
         (select max(a.last_synced_at) from ad_accounts a join member m on m.organization_id=a.workspace_id where m.user_id=u.id) lastSync
       from user u order by u.created_at desc limit 25`,
    ),
    DB.prepare(
      `select a.name, a.meta_account_id metaId, a.sync_state state, a.last_error error, a.last_synced_at lastSync, o.name workspace, c.status connStatus
       from ad_accounts a join organization o on o.id=a.workspace_id join meta_connections c on c.id=a.connection_id
       where a.enabled=1 and (a.last_error is not null or c.status<>'active' or a.sync_state='error') order by a.updated_at desc limit 25`,
    ),
    DB.prepare(
      `select j.task, j.level, j.since, j.until, j.attempts, j.error, j.finished_at finishedAt, a.name account
       from sync_jobs j join ad_accounts a on a.id=j.ad_account_id where j.status='error' order by j.finished_at desc limit 20`,
    ),
  ]);
  const n = (r: D1Result) => (r.results[0] as Count | undefined)?.n ?? 0;
  const stats = [
    { label: "Users", value: n(users), sub: `+${n(newUsers)} this week` },
    { label: "Workspaces", value: n(workspaces) },
    { label: "Meta connections", value: n(conns), sub: n(expired) ? `▼ ${n(expired)} need reconnect` : "all active", bad: n(expired) > 0 },
    { label: "Tracked ad accounts", value: n(tracked) },
    { label: "Failed sync jobs (24h)", value: n(jobErrors), bad: n(jobErrors) > 0 },
  ];
  type SignupRow = { name: string; email: string; createdAt: number; accounts: number; lastSync: number | null };
  type ProblemRow = { name: string; metaId: string; state: string; error: string | null; lastSync: number | null; workspace: string; connStatus: string };
  type JobRow = { task: string; level: string | null; since: string | null; until: string | null; attempts: number; error: string | null; finishedAt: number | null; account: string };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="label">Owner only</p>
        <h1 className="text-3xl font-semibold">Admin</h1>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(170px,1fr))] sm:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-2 rounded-md bg-graphite p-4 sm:p-5">
            <span className="label">{s.label}</span>
            <span className="num text-2xl font-medium">{s.value}</span>
            {s.sub && <span className={`num text-xs ${s.bad ? "text-coral" : "text-muted"}`}>{s.sub}</span>}
          </div>
        ))}
      </section>

      <Panel title="Accounts with problems" empty="No problems. Every tracked account is syncing.">
        {(problems.results as ProblemRow[]).map((p, i) => (
          <li key={i} className="flex flex-col gap-1 py-3">
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium">{p.name}</span>
              <span className="num text-xs text-muted">
                {p.workspace} · {p.metaId}
              </span>
            </span>
            <span className="num text-xs text-coral">
              ▼ {p.connStatus !== "active" ? `Meta connection ${p.connStatus}` : p.error ?? `sync ${p.state}`}
            </span>
            <span className="num text-xs text-muted">Last sync {fmt(p.lastSync)}</span>
          </li>
        ))}
      </Panel>

      <Panel title="Latest sign-ups" empty="No users yet.">
        {(signups.results as SignupRow[]).map((u) => (
          <li key={u.email} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{u.name}</span>
              <span className="num truncate text-xs text-muted">{u.email}</span>
            </span>
            <span className="num text-right text-xs text-muted">
              joined {fmt(u.createdAt)}
              <br />
              {u.accounts} ad account{u.accounts === 1 ? "" : "s"} · synced {fmt(u.lastSync)}
            </span>
          </li>
        ))}
      </Panel>

      <Panel title="Recent failed sync jobs" empty="No failed jobs.">
        {(failedJobs.results as JobRow[]).map((j, i) => (
          <li key={i} className="flex flex-col gap-1 py-3">
            <span className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-medium">{j.account}</span>
              <span className="num text-xs text-muted">{fmt(j.finishedAt)}</span>
            </span>
            <span className="num text-xs text-muted">
              {j.task}
              {j.level ? ` · ${j.level}` : ""}
              {j.since ? ` · ${j.since} → ${j.until}` : ""} · {j.attempts} attempt{j.attempts === 1 ? "" : "s"}
            </span>
            {j.error && <span className="num break-words text-xs text-coral">▼ {j.error}</span>}
          </li>
        ))}
      </Panel>
    </div>
  );
}

function Panel({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2 rounded-lg bg-graphite p-5 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {children.length ? <ul className="flex flex-col divide-y divide-line">{children}</ul> : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
}
