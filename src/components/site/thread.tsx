import { fmtDate, fmtTime } from "@/lib/date";
import type { PatientRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

/** One conversation. The reader's own messages sit on the right. */
export function RequestThread({ r, side }: { r: PatientRequest; side: "patient" | "clinic" }) {
  const all = [{ from: "patient" as const, by: r.name, date: r.createdOn, time: r.createdAt, text: r.text }, ...r.replies];
  return <ul className="space-y-2.5">{all.map((m, i) => { const own = m.from === side; return (
    <li key={i} className={cn("flex flex-col", own ? "items-end" : "items-start")}><p className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap break-words text-ink", own ? "rounded-br-md bg-teal-50" : "rounded-bl-md bg-soft")}>{m.text}</p><p className="mt-1 text-xs text-muted">{own && side === "patient" ? "You" : m.by}, {fmtDate(m.date)} {fmtTime(m.time)}</p></li>); })}</ul>;
}
