"use client";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";
import { addDays, addMonths, fmtDate, MONTHS, parseDMY, startOfMonth, startOfWeek, today } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Button, Popover } from "./base";

/** Date field that always reads DD/MM/YYYY. The browser's own control would follow the device locale. */
export function DatePicker({ value, onChange, min, max, className, id, disabled, ...aria }: {
  value?: string; onChange: (v: string) => void; min?: string; max?: string; className?: string; id?: string; disabled?: boolean;
  "aria-invalid"?: boolean; "aria-describedby"?: string; "aria-label"?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState<string | null>(null);
  const [month, setMonth] = React.useState(startOfMonth(value || today()));
  const ok = (d: string) => (!min || d >= min) && (!max || d <= max);
  const commit = () => {
    if (text === null) return;
    const d = parseDMY(text);
    if (d && ok(d)) { onChange(d); setText(null); }
    // Leave a bad date on screen, with no value behind it, so the form can point at it.
    else { onChange(""); if (!text.trim()) setText(null); }
  };
  const start = startOfWeek(month);
  const y = Number(month.slice(0, 4));
  const thisY = Number(today().slice(0, 4));
  const years = Array.from({ length: thisY + 10 - 1920 + 1 }, (_, i) => 1920 + i).filter((n) => (!min || n >= Number(min.slice(0, 4))) && (!max || n <= Number(max.slice(0, 4))));
  return (
    <span className={cn("relative block", className)}>
      <input id={id} disabled={disabled} className="field pr-10 tabular-nums" inputMode="numeric" placeholder="DD/MM/YYYY" value={text ?? (value ? fmtDate(value) : "")}
        onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } }} {...aria} />
      <Popover open={open} align="end" className="w-72 p-3" onOpenChange={(o) => { setOpen(o); if (o) setMonth(startOfMonth(value || (max && max < today() ? max : today()))); }}
        trigger={<button type="button" disabled={disabled} aria-label="Open calendar" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted hover:text-teal-600"><CalendarDays className="size-4" /></button>}>
        <div className="mb-2 flex items-center gap-1">
          <Button variant="ghost" size="iconSm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft /></Button>
          <select aria-label="Month" className="h-8 flex-1 rounded-md bg-transparent px-1 text-center text-sm font-medium text-ink hover:bg-soft" value={Number(month.slice(5, 7)) - 1} onChange={(e) => setMonth(`${month.slice(0, 5)}${String(Number(e.target.value) + 1).padStart(2, "0")}-01`)}>
            {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
          <select aria-label="Year" className="h-8 rounded-md bg-transparent px-1 text-sm font-medium text-ink hover:bg-soft" value={y} onChange={(e) => setMonth(`${e.target.value}${month.slice(4)}`)}>
            {(years.includes(y) ? years : [y, ...years]).map((n) => <option key={n}>{n}</option>)}
          </select>
          <Button variant="ghost" size="iconSm" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight /></Button>
        </div>
        <div className="grid grid-cols-7 text-center text-xs text-muted">{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="py-1">{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-0.5">
          {Array.from({ length: 42 }, (_, i) => addDays(start, i)).map((d) => (
            <button key={d} type="button" disabled={!ok(d)} aria-label={fmtDate(d)} aria-pressed={d === value} onClick={() => { onChange(d); setText(null); setOpen(false); }}
              className={cn("h-8 rounded-md text-[13px] tabular-nums transition-colors hover:bg-teal-50 disabled:pointer-events-none disabled:opacity-30", d.slice(0, 7) !== month.slice(0, 7) ? "text-muted/60" : "text-ink", d === today() && "font-semibold text-teal-600", d === value && "bg-teal-600 text-white hover:bg-teal-700")}>{Number(d.slice(8))}</button>
          ))}
        </div>
      </Popover>
    </span>
  );
}
