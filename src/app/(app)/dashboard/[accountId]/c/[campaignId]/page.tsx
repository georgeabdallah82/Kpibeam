import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { accountOr404, trackedAccounts } from "@/queries/accounts";
import { levelRows, metrics, resolveRange, sortRows } from "@/queries/dashboard";
import { headline, parseSort, rangeQuery, type DashSearch } from "@/queries/page-params";
import { AccountHeader } from "@/components/dashboard/account-header";
import { KpiGrid } from "@/components/dashboard/kpis";
import { EntityTable } from "@/components/dashboard/entity-table";

export const metadata = { title: "Campaign" };

export default async function CampaignPage({
  params,
  searchParams,
}: {
  params: Promise<{ accountId: string; campaignId: string }>;
  searchParams: Promise<DashSearch>;
}) {
  const [{ accountId, campaignId: rawId }, sp] = await Promise.all([params, searchParams]);
  const campaignId = decodeURIComponent(rawId);
  const { workspaceId } = await requireWorkspace();
  const [account, accounts] = await Promise.all([accountOr404(workspaceId, accountId), trackedAccounts(workspaceId)]);
  const range = resolveRange(account.timezoneName, sp);
  const { sort, dir } = parseSort(sp);
  const currency = account.currency ?? "USD";
  const rq = rangeQuery(range);
  const basePath = `/dashboard/${account.id}/c/${encodeURIComponent(campaignId)}`;

  const [self, selfPrev, adsets] = await Promise.all([
    levelRows(account.id, "campaign", range.since, range.until, { campaignId }),
    levelRows(account.id, "campaign", range.prevSince, range.prevUntil, { campaignId }),
    levelRows(account.id, "adset", range.since, range.until, { campaignId }),
  ]);
  const zero = metrics({ spend: 0, revenue: 0, purchases: 0, impressions: 0, clicks: 0, linkClicks: 0 });
  const now = self[0] ?? zero;
  const prev = selfPrev[0] ?? zero;
  const name = self[0]?.name ?? adsets[0]?.parentName;
  if (!name && !adsets.length && !self.length) notFound();

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <AccountHeader
        account={account}
        accounts={accounts}
        range={range}
        basePath={basePath}
        crumbs={[{ label: name ?? campaignId }]}
        headline={headline(now, prev, range, "This campaign's ROAS")}
      />
      <KpiGrid now={now} prev={prev} currency={currency} />
      <EntityTable
        title="Ad sets"
        rows={sortRows(adsets, sort, dir)}
        currency={currency}
        accountRoas={now.roas}
        baseHref={`${basePath}?${rq}`}
        sort={sort}
        dir={dir}
        hrefFor={(r) => `/dashboard/${account.id}/s/${encodeURIComponent(r.id)}?${rq}`}
      />
    </div>
  );
}
