import { money } from "@/lib/format";
import type { DayPoint } from "@/queries/dashboard";

const W = 640;
const H = 220;

const shortDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Server-rendered SVG: spend as neutral bars, revenue as the lime line (the series that matters). */
export function SpendRevenueChart({ series, currency }: { series: DayPoint[]; currency: string }) {
  const max = Math.max(1, ...series.map((p) => Math.max(p.spend, p.revenue))) * 1.1;
  const n = series.length;
  const slot = W / n;
  const barW = Math.max(1, Math.min(18, slot * 0.6));
  const y = (v: number) => H - (v / max) * H;
  const line = series.map((p, i) => `${(i * slot + slot / 2).toFixed(1)},${y(p.revenue).toFixed(1)}`).join(" ");
  const ticks = [0, Math.floor((n - 1) / 3), Math.floor((2 * (n - 1)) / 3), n - 1].filter((v, i, a) => a.indexOf(v) === i);
  const totalSpend = series.reduce((s, p) => s + p.spend, 0);
  const totalRev = series.reduce((s, p) => s + p.revenue, 0);

  return (
    <section aria-label="Spend vs revenue" className="flex min-w-0 flex-col gap-4 rounded-lg bg-graphite p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Spend vs revenue</h2>
        <div className="label flex gap-4">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-bar" />
            Spend
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-3.5 bg-lime outline outline-1 outline-paper/40" />
            Revenue
          </span>
        </div>
      </div>
      <svg
        role="img"
        aria-label={`Daily spend and revenue, ${shortDate(series[0].date)} to ${shortDate(series[n - 1].date)}. Total spend ${money(totalSpend, currency)}, revenue ${money(totalRev, currency)}.`}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="block h-44 w-full sm:h-60"
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="var(--color-line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        {series.map((p, i) => (
          <rect key={p.date} x={i * slot + (slot - barW) / 2} y={y(p.spend)} width={barW} height={H - y(p.spend)} rx={2} fill="var(--color-bar)">
            <title>{`${shortDate(p.date)}: spend ${money(p.spend, currency)}, revenue ${money(p.revenue, currency)}`}</title>
          </rect>
        ))}
        <polyline className="chart-key-outline" points={line} fill="none" stroke="#0A0A0B" strokeWidth={5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <polyline points={line} fill="none" stroke="#C6F432" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="num flex justify-between text-[11px] text-muted">
        {ticks.map((i) => (
          <span key={i}>{shortDate(series[i].date)}</span>
        ))}
      </div>
    </section>
  );
}
