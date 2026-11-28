import { change, int, money, pct, ratio } from "@/lib/format";
import type { Metrics } from "@/queries/dashboard";

type Kpi = { label: string; value: string; delta: ReturnType<typeof change>; better: "up" | "down" | "neutral"; key?: boolean };

/** Paper = good change, coral ▼ = a drop that hurts, muted = neutral or a cost going up. */
function deltaClass(k: Kpi) {
  if (!k.delta || k.better === "neutral" || k.delta.value === 0) return "text-muted";
  const good = k.better === "up" ? k.delta.value > 0 : k.delta.value < 0;
  if (good) return "text-paper";
  return k.delta.value < 0 ? "text-coral" : "text-muted";
}

export function KpiGrid({ now, prev, currency }: { now: Metrics; prev: Metrics; currency: string }) {
  const kpis: Kpi[] = [
    { label: "Spend", value: money(now.spend, currency, { compact: true }), delta: change(now.spend, prev.spend), better: "neutral" },
    { label: "Revenue", value: money(now.revenue, currency, { compact: true }), delta: change(now.revenue, prev.revenue), better: "up" },
    { label: "ROAS", value: ratio(now.roas), delta: change(now.roas, prev.roas), better: "up", key: true },
    { label: "Purchases", value: int(now.purchases), delta: change(now.purchases, prev.purchases), better: "up" },
    { label: "CPA", value: now.cpa == null ? "—" : money(now.cpa, currency), delta: change(now.cpa, prev.cpa), better: "down" },
    { label: "CTR", value: pct(now.ctr), delta: change(now.ctr, prev.ctr), better: "up" },
    { label: "CPM", value: now.cpm == null ? "—" : money(now.cpm, currency), delta: change(now.cpm, prev.cpm), better: "down" },
  ];
  return (
    <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] sm:gap-4">
      {kpis.map((k) => (
        <div
          key={k.label}
          className={`flex flex-col gap-2 rounded-md p-4 sm:gap-3 sm:p-5 ${k.key ? "col-span-2 bg-keycard sm:col-span-1" : "bg-graphite"}`}
        >
          <span className="label">{k.label}</span>
          <span
            className={`num font-medium tracking-[-0.02em] ${k.key ? "text-4xl text-key sm:text-[26px]" : "text-xl sm:text-[26px]"}`}
          >
            {k.value}
          </span>
          <span className={`num text-xs ${deltaClass(k)}`}>
            {k.delta ? k.delta.label : "—"} <span className="text-muted">vs prev.</span>
          </span>
        </div>
      ))}
    </section>
  );
}
