import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { PRESETS, type Range } from "@/queries/dashboard";

/** No client JS: presets are links, custom is a GET form inside <details>. */
export function RangePicker({ basePath, range }: { basePath: string; range: Range }) {
  const pill = "inline-flex min-h-10 items-center rounded-full px-3.5 sm:px-4";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="Date range" className="num flex gap-1 rounded-full bg-raised p-1 text-xs">
        {PRESETS.map((d) => (
          <Link
            key={d}
            href={`${basePath}?range=${d}`}
            aria-current={range.preset === d ? "page" : undefined}
            className={`${pill} ${range.preset === d ? "bg-paper text-ink" : "text-muted hover:text-paper"}`}
          >
            {d}D
          </Link>
        ))}
      </nav>
      <details className="relative">
        <summary
          className={`${pill} num cursor-pointer list-none gap-2 bg-raised text-xs ${range.preset ? "text-muted" : "bg-paper text-ink"}`}
        >
          <CalendarDays size={14} strokeWidth={1.5} aria-hidden="true" />
          {range.preset ? "Custom" : `${range.since} → ${range.until}`}
        </summary>
        <form
          action={basePath}
          className="absolute right-0 z-10 mt-2 flex w-72 flex-col gap-3 rounded-md border border-line bg-graphite p-4"
        >
          <input type="hidden" name="range" value="custom" />
          <label className="flex flex-col gap-1">
            <span className="label">From</span>
            <input type="date" name="from" defaultValue={range.since} required className="min-h-11 rounded-sm border border-line bg-raised px-3 text-paper" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="label">To</span>
            <input type="date" name="to" defaultValue={range.until} required className="min-h-11 rounded-sm border border-line bg-raised px-3 text-paper" />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-paper text-sm font-semibold text-ink">
            Apply
          </button>
        </form>
      </details>
    </div>
  );
}
