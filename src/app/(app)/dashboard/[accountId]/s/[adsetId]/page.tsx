import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { accountOr404, trackedAccounts } from "@/queries/accounts";
import { levelRows, metrics, resolveRange, sortRows } from "@/queries/dashboard";
import { headline, parseSort, rangeQuery, type DashSearch } from "@/queries/page-params";
import { AccountHeader } from "@/components/dashboard/account-header";
import { KpiGrid } from "@/components/dashboard/kpis";
import { EntityTable } from "@/components/dashboard/entity-table";

export const metadata = { title: "Ad set" };

export default async function AdSetPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string; adsetId: string }>;
  searchParams: Promise<DashSearch>;
}) {
  const [{ accountId, adsetId: rawId }, sp] = await Promise.all([params, searchParams]);
  const adsetId = decodeURIComponent(rawId);
  const { workspaceId } = await requireWorkspace();
  const [account, accounts] = await Promise.all([accountOr404(workspaceId, accountId), trackedAccounts(workspaceId)]);
  const range = resolveRange(account.timezoneName, sp);
  const { sort, dir } = parseSort(sp);
  const currency = account.currency ?? "USD";
  const rq = rangeQuery(range);
  const basePath = `/dashboard/${account.id}/s/${encodeURIComponent(adsetId)}`;

  const [self, selfPrev, ads] = await Promise.all([
    levelRows(account.id, "adset", range.since, range.until, { adsetId }),
    levelRows(account.id, "adset", range.prevSince, range.prevUntil, { adsetId }),
    levelRows(account.id, "ad", range.since, range.until, { adsetId }),
  ]);
  if (!self.length && !ads.length) notFound();
  const zero = metrics({ spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0, linkClicks: 0 });
  const now = self[0] ?? zero;
  const prev = selfPrev[0] ?? zero;

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <AccountHeader
        account={account}
        accounts={accounts}
        range={range}
        basePath={basePath}
        crumbs={[
          ...(self[0]?.parentName ? [{ label: self[0].parentName }] : []),
          { label: self[0]?.name ?? adsetId },
        ]}
        headline={headline(now, prev, range, "This ad set's ROAS")}
      />
      <KpiGrid now={now} prev={prev} currency={currency} />
      <EntityTable
        title="Ads"
        rows={sortRows(ads, sort, dir)}
        currency={currency}
        accountRoas={now.roas}
        baseHref={`${basePath}?${rq}`}
        sort={sort}
        dir={dir}
      />
    </div>
  );
}
