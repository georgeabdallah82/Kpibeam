import Link from "next/link";
import { ChevronsUpDown } from "lucide-react";
import type { Range } from "@/queries/dashboard";
import { RangePicker } from "./range-picker";

type Account = { id: string; name: string; currency: string | null; metaAccountId: string; lastSyncedAt: Date | null; backfillDoneAt: Date | null; lastError: string | null };

const ago = (d: Date | null) => {
  if (!d) return "not yet";
  const m = Math.round((Date.now() - d.getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** Account switcher, breadcrumb, headline sentence and date range. */
export function AccountHeader({
  account,
  accounts,
  range,
  basePath,
  crumbs,
  headline,
}: {
  account: Account;
  accounts: Account[];
  range: Range;
  basePath: string;
  crumbs?: { label: string; href?: string }[];
  headline: string;
}) {
  const q = range.preset ? `?range=${range.preset}` : `?range=custom&from=${range.since}&to=${range.until}`;
  return (
    <header className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <details className="relative">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-md bg-graphite px-3 py-2">
            <span className="flex flex-col">
              <span className="font-medium">{account.name}</span>
              <span className="num text-[11px] text-muted">
                {account.metaAccountId} · {account.currency ?? "—"}
              </span>
            </span>
            <ChevronsUpDown size={16} strokeWidth={1.5} className="text-muted" aria-hidden="true" />
          </summary>
          <div className="absolute left-0 z-20 mt-2 flex w-72 flex-col gap-1 rounded-md border border-line bg-graphite p-2">
            {accounts.map((a) => (
              <Link
                key={a.id}
                href={`/dashboard/${a.id}${q}`}
                aria-current={a.id === account.id ? "page" : undefined}
                className={`flex min-h-11 flex-col justify-center rounded-sm px-3 py-2 ${a.id === account.id ? "bg-raised" : "hover:bg-raised"}`}
              >
                <span className="truncate">{a.name}</span>
                <span className="num text-[11px] text-muted">{a.currency}</span>
              </Link>
            ))}
            <Link href="/settings/accounts" className="flex min-h-11 items-center rounded-sm px-3 text-sm text-signal hover:bg-raised">
              Manage ad accounts
            </Link>
          </div>
        </details>
        <span className="label flex items-center gap-2">
          <span aria-hidden="true" className={`size-1.5 rounded-full ${account.lastError ? "bg-coral" : "bg-muted"}`} />
          Synced {ago(account.lastSyncedAt)}
        </span>
      </div>

      {account.lastError && <p className="num text-xs text-coral">▼ {account.lastError}</p>}
      {!account.backfillDoneAt && (
        <p className="rounded-sm border border-line px-4 py-3 text-sm text-muted">
          Still pulling your last 90 days from Meta. Numbers fill in over the next few minutes.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2">
            <Link href={`/dashboard/${account.id}${q}`} className="hover:text-paper">
              Overview
            </Link>
            {crumbs?.map((c) => (
              <span key={c.label} className="flex items-center gap-2">
                <span aria-hidden="true">/</span>
                {c.href ? (
                  <Link href={c.href} className="hover:text-paper">
                    {c.label}
                  </Link>
                ) : (
                  <span className="max-w-[40ch] truncate normal-case tracking-normal text-paper">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
          <h1 className="text-2xl font-semibold leading-tight sm:text-[28px]">{headline}</h1>
        </div>
        <RangePicker basePath={basePath} range={range} />
      </div>
    </header>
  );
}
