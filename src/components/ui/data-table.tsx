"use client";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./base";

export interface Column<T> {
  key: string; head: string; cell: (row: T) => React.ReactNode;
  /** Value to sort by. Columns without it are not sortable. */
  sort?: (row: T) => string | number; right?: boolean; className?: string;
}
export function DataTable<T extends { id: string }>({ rows, columns, empty, onRow, mobile, pageSize = 12, initialSort, noun = "records" }: {
  rows: T[]; columns: Column<T>[]; empty: React.ReactNode; onRow?: (r: T) => void; mobile: (r: T) => React.ReactNode; pageSize?: number;
  initialSort?: { key: string; desc: boolean }; noun?: string;
}) {
  const [sort, setSort] = React.useState(initialSort);
  const [page, setPage] = React.useState(0);
  const sorted = React.useMemo(() => {
    const col = columns.find((c) => c.key === sort?.key);
    if (!col?.sort) return rows;
    const k = sort!.desc ? -1 : 1;
    return [...rows].sort((a, b) => { const x = col.sort!(a), y = col.sort!(b); return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * k; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const p = Math.min(page, pages - 1);
  const view = sorted.slice(p * pageSize, (p + 1) * pageSize);
  if (!rows.length) return <>{empty}</>;
  return (
    <>
      <div className="scroll-thin hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-y bg-[#fafcfc]">
              {columns.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined} className={cn("px-3 py-2.5 text-xs font-medium whitespace-nowrap text-muted first:pl-5 last:pr-5", c.right && "text-right", c.className)}>
                  {c.sort ? (
                    <button type="button" onClick={() => { setSort(sort?.key === c.key ? { key: c.key, desc: !sort.desc } : { key: c.key, desc: false }); setPage(0); }} className="inline-flex items-center gap-1 hover:text-ink">
                      {c.head}{sort?.key === c.key ? (sort.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />) : <ChevronsUpDown className="size-3 opacity-40" />}
                    </button>
                  ) : c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id} onClick={onRow && (() => onRow(r))} className={cn("border-b transition-colors last:border-0", onRow && "cursor-pointer hover:bg-[#f7fafb]")}>
                {columns.map((c) => <td key={c.key} className={cn("px-3 py-3 first:pl-5 last:pr-5", c.right && "text-right tabular-nums", c.className)}>{c.cell(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y border-t md:hidden">
        {view.map((r) => <li key={r.id} onClick={onRow && (() => onRow(r))} className={cn("px-4 py-3.5", onRow && "cursor-pointer active:bg-soft")}>{mobile(r)}</li>)}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t px-5 py-3 text-[13px] text-muted">
        <span className="tabular-nums">{p * pageSize + 1}–{Math.min(sorted.length, (p + 1) * pageSize)} of {sorted.length} {noun}</span>
        {pages > 1 && (
          <span className="flex items-center gap-1">
            <Button variant="outline" size="iconSm" aria-label="Previous page" disabled={p === 0} onClick={() => setPage(p - 1)}><ChevronLeft /></Button>
            <span className="px-2 tabular-nums">Page {p + 1} of {pages}</span>
            <Button variant="outline" size="iconSm" aria-label="Next page" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}><ChevronRight /></Button>
          </span>
        )}
      </div>
    </>
  );
}
