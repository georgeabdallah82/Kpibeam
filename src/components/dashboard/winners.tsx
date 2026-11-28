import { money, ratio } from "@/lib/format";
import type { Row } from "@/queries/dashboard";

function List({ title, rows, currency, bad, empty }: { title: string; rows: Row[]; currency: string; bad?: boolean; empty: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-lg bg-graphite p-5 sm:p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {!rows.length && <p className="text-sm text-muted">{empty}</p>}
      <ol className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.id} className="flex items-baseline justify-between gap-3">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate">{r.name}</span>
              <span className="num truncate text-[11px] text-muted">
                {money(r.spend, currency)} spent · {r.purchases} purchase{r.purchases === 1 ? "" : "s"}
                {r.parentName ? ` · ${r.parentName}` : ""}
              </span>
            </span>
            <span className={`num shrink-0 ${bad ? "text-coral" : ""}`}>{ratio(r.roas ?? 0)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function WinnersWasters({ winners, wasters, currency }: { winners: Row[]; wasters: Row[]; currency: string }) {
  return (
    <section aria-label="Winners and money wasters" className="flex min-w-0 flex-col gap-4">
      <List title="Top 3 winners" rows={winners} currency={currency} empty="No ad has enough spend and purchases yet." />
      <List title="Top 3 money wasters" rows={wasters} currency={currency} bad empty="No ad is wasting money in this period." />
    </section>
  );
}
