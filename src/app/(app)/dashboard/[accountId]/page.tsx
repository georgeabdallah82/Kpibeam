import { requireWorkspace } from "@/lib/auth";
import { accountOr404, trackedAccounts } from "@/queries/accounts";
import { accountTotals, dailySeries, levelRows, resolveRange, sortRows, winnersAndWasters } from "@/queries/dashboard";
import { headline, parseSort, rangeQuery, type DashSearch } from "@/queries/page-params";
import { AccountHeader } from "@/components/dashboard/account-header";
import { KpiGrid } from "@/components/dashboard/kpis";
import { SpendRevenueChart } from "@/components/dashboard/chart";
import { WinnersWasters } from "@/components/dashboard/winners";
import { EntityTable } from "@/components/dashboard/entity-table";

export const metadata = { title: "Overview" };

export default async function AccountOverview({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string }>;
  searchParams: Promise<DashSearch>;
}) {
  const [{ accountId }, sp] = await Promise.all([params, searchParams]);
  const { workspaceId } = await requireWorkspace();
  const [account, accounts] = await Promise.all([accountOr404(workspaceId, accountId), trackedAccounts(workspaceId)]);
  const range = resolveRange(account.timezoneName, sp);
  const { sort, dir } = parseSort(sp);
  const currency = account.currency ?? "USD";
  const basePath = `/dashboard/${account.id}`;

  const [now, prev, series, campaigns, ads] = await Promise.all([
    accountTotals(account.id, range.since, range.until),
    accountTotals(account.id, range.prevSince, range.prevUntil),
    dailySeries(account.id, range.since, range.until),
    levelRows(account.id, "campaign", range.since, range.until),
    levelRows(account.id, "ad", range.since, range.until),
  ]);
  const { winners, wasters } = winnersAndWasters(ads, now.spend);
  const rq = rangeQuery(range);

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <AccountHeader account={account} accounts={accounts} range={range} basePath={basePath} headline={headline(now, prev, range)} />
      <KpiGrid now={now} prev={prev} currency={currency} />
      <div className="flex flex-wrap gap-4">
        <div className="min-w-0 flex-[2_1_520px]">
          <SpendRevenueChart series={series} currency={currency} />
        </div>
        <div className="min-w-0 flex-[1_1_300px]">
          <WinnersWasters winners={winners} wasters={wasters} currency={currency} />
        </div>
      </div>
      <EntityTable
        title="Campaigns"
        rows={sortRows(campaigns, sort, dir)}
        currency={currency}
        accountRoas={now.roas}
        baseHref={`${basePath}?${rq}`}
        sort={sort}
        dir={dir}
        hrefFor={(r) => `${basePath}/c/${encodeURIComponent(r.id)}?${rq}`}
      />
    </div>
  );
}
