"use client";
import { ChevronsUpDown, Search } from "lucide-react";
import * as React from "react";
import { useDB } from "@/lib/store";
import { cn, fmtPhone } from "@/lib/utils";
import { Avatar, Popover } from "./ui/base";

export function PatientPicker({ value, onChange, id, disabled, className, ...aria }: { value?: string; onChange: (id: string) => void; id?: string; disabled?: boolean; className?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) {
  const db = useDB();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [i, setI] = React.useState(0);
  const cur = db.patients.find((p) => p.id === value);
  const s = q.trim().toLowerCase(), d = s.replace(/\D/g, "");
  const list = [...db.patients].reverse().filter((p) => !s || p.name.toLowerCase().includes(s) || p.id.toLowerCase().includes(s) || (d.length > 2 && p.phone.includes(d))).slice(0, 30);
  const choose = (pid: string) => { onChange(pid); setOpen(false); setQ(""); };
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); setI(0); }} className="w-[min(22rem,calc(100vw-2rem))] overflow-hidden" trigger={
      <button type="button" id={id} disabled={disabled} {...aria} className={cn("field flex items-center gap-2 text-left", className)}>
        {cur ? <><Avatar name={cur.name} photo={cur.photo} size={24} /><span className="truncate">{cur.name}</span><span className="ml-auto text-xs whitespace-nowrap text-muted">{cur.id}</span></> : <span className="flex-1 text-muted">Select a patient</span>}
        <ChevronsUpDown className={cn("size-4 shrink-0 text-muted", !cur && "ml-auto")} />
      </button>}>
      <div className="flex items-center gap-2 border-b px-3"><Search className="size-4 text-muted" />
        <input autoFocus aria-label="Search patients" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Name, phone or ID" className="h-10 flex-1 bg-transparent text-sm text-ink outline-none"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(i + 1, list.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(i - 1, 0)); } if (e.key === "Enter") { e.preventDefault(); if (list[i]) choose(list[i].id); } }} />
      </div>
      <ul className="scroll-thin max-h-64 overflow-y-auto p-1.5">
        {list.map((p, k) => <li key={p.id}><button type="button" onMouseEnter={() => setI(k)} onClick={() => choose(p.id)} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left", k === i && "bg-soft")}><Avatar name={p.name} photo={p.photo} size={28} /><span className="min-w-0"><span className="block truncate text-[13px] font-medium text-ink">{p.name}</span><span className="block text-xs text-muted tabular-nums">{p.id} · {fmtPhone(p.phone)}</span></span></button></li>)}
        {!list.length && <li className="px-3 py-6 text-center text-[13px] text-muted">No matching patient</li>}
      </ul>
    </Popover>
  );
}
