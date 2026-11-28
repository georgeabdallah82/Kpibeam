import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { int, money, pct, ratio } from "@/lib/format";
import type { Row, SortKey } from "@/queries/dashboard";

type Props = {
  title: string;
  rows: Row[];
  currency: string;
  accountRoas: number | null;
  /** Current URL path + query without sort params, e.g. "/dashboard/x?range=30" */
  baseHref: string;
  sort: SortKey;
  dir: "asc" | "desc";
  /** Link for drilling into a row, or undefined at ad level. */
  hrefFor?: (row: Row) => string;
  emptyText?: string;
};

const COLS: { key: SortKey; label: string }[] = [
  { key: "spend", label: "Spend" },
  { key: "revenue", label: "Revenue" },
  { key: "roas", label: "ROAS" },
  { key: "purchases", label: "Purch." },
  { key: "cpa", label: "CPA" },
  { key: "ctr", label: "CTR" },
];

function cell(r: Row, k: SortKey, currency: string) {
  switch (k) {
    case "spend":
      return money(r.spend, currency);
    case "revenue":
      return money(r.revenue, currency);
    case "roas":
      return ratio(r.roas);
    case "purchases":
      return int(r.purchases);
    case "cpa":
      return r.cpa == null ? "—" : money(r.cpa, currency);
    case "ctr":
      return pct(r.ctr);
    default:
      return r.name;
  }
}

/** Lime = clearly above the account's ROAS, coral = losing money (ROAS < 1) after real spend. */
function roasClass(r: Row, accountRoas: number | null) {
  if (r.roas == null) return "";
  if (r.roas < 1 && r.spend > 0) return "text-coral";
  if (accountRoas && r.roas >= accountRoas * 1.25) return "text-lime";
  return "";
}

const statusDot = (s: string | null) =>
  s === "ACTIVE" ? "bg-paper" : s && s !== "ACTIVE" ? "bg-[#4A4B51]" : "bg-[#4A4B51]";

export function EntityTable({ title, rows, currency, accountRoas, baseHref, sort, dir, hrefFor, emptyText }: Props) {
  const sep = baseHref.includes("?") ? "&" : "?";
  const sortHref = (k: SortKey) => `${baseHref}${sep}sort=${k}&dir=${sort === k && dir === "desc" ? "asc" : "desc"}`;
  const arrow = (k: SortKey) => (sort === k ? (dir === "desc" ? " ▾" : " ▴") : "");

  return (
    <section aria-label={title} className="flex flex-col gap-4 rounded-lg bg-graphite p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <span className="label">
          {rows.length} with spend · sorted by {COLS.find((c) => c.key === sort)?.label ?? "name"}
        </span>
      </div>

      {!rows.length && <p className="text-sm text-muted">{emptyText ?? "No data in this period."}</p>}

      {/* Phone: cards */}
      {rows.length > 0 && (
        <>
          <div className="num flex gap-2 overflow-x-auto text-[11px] sm:hidden">
            {COLS.map((c) => (
              <Link
                key={c.key}
                href={sortHref(c.key)}
                className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-3 ${sort === c.key ? "bg-paper text-ink" : "bg-raised text-muted"}`}
              >
                {c.label}
                {arrow(c.key)}
              </Link>
            ))}
          </div>
          <ul className="flex flex-col gap-2 sm:hidden">
            {rows.map((r) => {
              const inner = (
                <>
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 font-medium">
                      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDot(r.status)}`} />
                      <span className="truncate">{r.name}</span>
                    </span>
                    {hrefFor && <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-muted" aria-hidden="true" />}
                  </span>
                  <span className="num grid grid-cols-3 gap-2 text-[13px]">
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase text-muted">Spend</span>
                      {money(r.spend, currency)}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase text-muted">ROAS</span>
                      <span className={roasClass(r, accountRoas)}>{ratio(r.roas)}</span>
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase text-muted">CPA</span>
                      {r.cpa == null ? "—" : money(r.cpa, currency)}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={r.id}>
                  {hrefFor ? (
                    <Link href={hrefFor(r)} className="flex flex-col gap-3 rounded-md bg-raised p-4">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex flex-col gap-3 rounded-md bg-raised p-4">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Tablet/desktop: table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="num w-full min-w-[760px] border-collapse text-[13px]">
              <thead>
                <tr className="label text-right">
                  <th scope="col" className="px-2 py-3 text-left font-normal">
                    <Link href={sortHref("name")} className="hover:text-paper">
                      Name{arrow("name")}
                    </Link>
                  </th>
                  {COLS.map((c) => (
                    <th key={c.key} scope="col" aria-sort={sort === c.key ? (dir === "desc" ? "descending" : "ascending") : undefined} className="px-2 py-3 font-normal">
                      <Link href={sortHref(c.key)} className={sort === c.key ? "text-paper" : "hover:text-paper"}>
                        {c.label}
                        {arrow(c.key)}
                      </Link>
                    </th>
                  ))}
                  <th scope="col" className="w-6 px-2 py-3">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-line text-right">
                    <td className="max-w-[320px] px-2 py-4 text-left font-sans text-sm">
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDot(r.status)}`} />
                        {hrefFor ? (
                          <Link href={hrefFor(r)} className="truncate hover:underline">
                            {r.name}
                          </Link>
                        ) : (
                          <span className="truncate">{r.name}</span>
                        )}
                      </span>
                    </td>
                    {COLS.map((c) => (
                      <td key={c.key} className={`px-2 py-4 ${c.key === "roas" ? roasClass(r, accountRoas) : ""}`}>
                        {cell(r, c.key, currency)}
                      </td>
                    ))}
                    <td className="px-2 py-4">
                      {hrefFor && (
                        <Link href={hrefFor(r)} aria-label={`Open ${r.name}`} className="inline-flex text-muted hover:text-paper">
                          <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
