"use client";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { PageHead } from "@/components/layout/shell";
import { Avatar, Button, Card, Empty, Input, Segmented, Select, StatusBadge } from "@/components/ui/base";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, addMonths, endOfMonth, fmtDate, fmtDay, fmtLong, fmtMonth, fmtTime, fromMin, startOfMonth, startOfWeek, today, toMin, weekday, WEEKDAYS } from "@/lib/date";
import { byTime, dayClosed, STATUSES } from "@/lib/domain";
import { useMedia, useQueryState } from "@/lib/hooks";
import { openUI, useDB } from "@/lib/store";
import type { Appointment, AppointmentStatus, DB } from "@/lib/types";
import { cn, download, fmtPhone, toCSV } from "@/lib/utils";

const BLOCK: Record<AppointmentStatus, string> = {
  Scheduled: "border-[#2b56a8] bg-navy-50 text-[#1d3c77]", Confirmed: "border-teal-500 bg-teal-50 text-teal-700", "Checked-in": "border-[#7d5bbf] bg-violet-soft text-violet", "In progress": "border-[#e0962e] bg-warn-soft text-[#7a4c05]",
  Completed: "border-[#1b7f4d] bg-good-soft text-[#14613a]", Cancelled: "border-[#b7c3c9] bg-soft text-muted line-through", "No-show": "border-[#cf4a45] bg-bad-soft text-bad line-through",
};
const DOT: Record<AppointmentStatus, string> = { Scheduled: "#2b56a8", Confirmed: "#0c8f86", "Checked-in": "#7d5bbf", "In progress": "#e0962e", Completed: "#1b7f4d", Cancelled: "#b7c3c9", "No-show": "#cf4a45" };
const PX = 1.55; // pixels per minute

/** Places overlapping appointments side by side. */
function lanes(list: Appointment[]) {
  const out: { a: Appointment; lane: number; of: number }[] = [];
  let group: typeof out = [], ends: number[] = [];
  const close = () => { for (const g of group) g.of = ends.length; out.push(...group); group = []; ends = []; };
  for (const a of [...list].sort(byTime)) {
    const s = toMin(a.time);
    if (ends.length && s >= Math.max(...ends)) close();
    let lane = ends.findIndex((e) => e <= s);
    if (lane < 0) lane = ends.length;
    ends[lane] = s + a.duration;
    group.push({ a, lane, of: 1 });
  }
  close();
  return out;
}
function Block({ a, db, lane, of, start, compact }: { a: Appointment; db: DB; lane: number; of: number; start: number; compact?: boolean }) {
  const p = db.patients.find((x) => x.id === a.patientId), h = a.duration * PX - 3;
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); openUI({ appointment: a.id }); }} title={`${a.time} ${p?.name}, ${db.treatments.find((t) => t.id === a.treatmentId)?.name}, ${a.status}`}
      className={cn("absolute z-[1] flex flex-col overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-left leading-tight transition-shadow hover:z-[2] hover:shadow-pop", BLOCK[a.status])}
      style={{ top: (toMin(a.time) - start) * PX + 1, height: h, left: `calc(${(lane / of) * 100}% + 2px)`, width: `calc(${100 / of}% - 5px)` }}>
      <span className="block truncate text-xs font-semibold">{!compact && <span className="mr-1.5 font-normal tabular-nums">{a.time}</span>}{p?.name}</span>
      {h > 30 && <span className="block truncate text-[11px] opacity-85">{db.treatments.find((t) => t.id === a.treatmentId)?.name}</span>}
    </button>
  );
}
interface Lane { key: string; head: React.ReactNode; list: Appointment[]; closed: string | null; book: (time: string) => void }
function TimeGrid({ db, cols, min, compact }: { db: DB; cols: Lane[]; min: number; compact?: boolean }) {
  const { open, close, breakStart, breakEnd, slotMinutes: step } = db.settings;
  // Older bookings may sit outside today's opening hours; stretch the grid rather than hide them.
  const all = cols.flatMap((c) => c.list);
  const s0 = Math.min(toMin(open), ...all.map((a) => Math.floor(toMin(a.time) / 60) * 60)), e0 = Math.max(toMin(close), ...all.map((a) => toMin(a.time) + a.duration));
  const slots = Array.from({ length: Math.ceil((e0 - s0) / step) }, (_, i) => s0 + i * step);
  return (
    <div className="scroll-thin max-h-[calc(100dvh-19rem)] min-h-[420px] overflow-auto border-t">
      <div style={{ minWidth: min }}>
        <div className="sticky top-0 z-10 flex border-b bg-white"><div className="sticky left-0 z-10 w-16 shrink-0 bg-white" />{cols.map((c) => <div key={c.key} className="min-w-0 flex-1 border-l px-3 py-2.5">{c.head}</div>)}</div>
        <div className="flex">
          <div className="sticky left-0 z-[3] w-16 shrink-0 bg-white">{slots.map((m) => <div key={m} style={{ height: step * PX }} className="relative">{m % 60 === 0 && <span className="absolute -top-2 right-2.5 text-[11px] text-muted tabular-nums first:top-0">{m === s0 ? "" : fmtTime(fromMin(m)).replace(":00", "")}</span>}</div>)}</div>
          {cols.map((c) => (
            <div key={c.key} className="relative min-w-0 flex-1 border-l">
              {slots.map((m) => {
                const rest = m >= toMin(breakStart) && m < toMin(breakEnd);
                return <button key={m} type="button" tabIndex={-1} disabled={!!c.closed || rest} aria-label={`Book at ${fromMin(m)}`} onClick={() => c.book(fromMin(m))} style={{ height: step * PX }}
                  className={cn("group block w-full border-b text-left", (m + step) % 60 ? "border-dashed border-[#edf2f4]" : "", rest || c.closed ? "cursor-default bg-[repeating-linear-gradient(135deg,#f5f8f9_0_6px,#fff_6px_12px)]" : "hover:bg-teal-50/60")}>{!rest && !c.closed && <span className="invisible pl-2 text-xs font-medium text-teal-700 group-hover:visible">+ {fmtTime(fromMin(m))}</span>}</button>;
              })}
              {c.closed && !c.list.length && <p className="pointer-events-none absolute inset-x-2 top-24 text-center text-xs text-muted">{c.closed}</p>}
              {lanes(c.list).map((l) => <Block key={l.a.id} {...l} db={db} start={s0} compact={compact} />)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Appointments() {
  const db = useDB();
  const router = useRouter();
  const t = today();
  const small = useMedia("(max-width: 640px)");
  const [view, setView] = useQueryState("view", "day");
  const [date, setDate] = useQueryState("date", t);
  const [doc, setDoc] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [q, setQ] = React.useState("");
  const [span, setSpan] = React.useState("upcoming");
  const [from, setFrom] = React.useState(""), [to, setTo] = React.useState("");
  const P = React.useMemo(() => new Map(db.patients.map((p) => [p.id, p])), [db.patients]);
  const dentists = db.staff.filter((s) => s.kind === "Dentist" && s.status !== "Inactive");
  const tn = (id: string) => db.treatments.find((x) => x.id === id)?.name ?? "", dn = (id: string) => db.staff.find((x) => x.id === id)?.name ?? "";
  const s = q.trim().toLowerCase();
  const digits = s.replace(/\D/g, "");
  const base = React.useMemo(() => db.appointments.filter((a) => { const p = P.get(a.patientId); return p && (!doc || a.dentistId === doc) && (!status || a.status === status) && (!s || p.name.toLowerCase().includes(s) || p.id.toLowerCase().includes(s) || (digits.length > 2 && p.phone.includes(digits))); }), [db.appointments, P, doc, status, s, digits]);
  const on = (d: string) => base.filter((a) => a.date === d).sort(byTime);
  const step = (n: number) => setDate(view === "month" ? addMonths(date, n) : addDays(date, view === "week" ? n * 7 : n));
  const openDay = (d: string) => router.replace(`/appointments?date=${d}`, { scroll: false });
  const ws = startOfWeek(date), ms = startOfMonth(date);
  const title = view === "day" ? fmtLong(date) : view === "week" ? `${fmtDay(ws)} to ${fmtDay(addDays(ws, 6))} ${addDays(ws, 6).slice(0, 4)}` : fmtMonth(date);
  const list = base.filter((a) => (span === "all" || (span === "upcoming" ? a.date >= t : span === "today" ? a.date === t : span === "past" ? a.date < t : (!from || a.date >= from) && (!to || a.date <= to))));
  const day = db.appointments.filter((a) => a.date === date && (!doc || a.dentistId === doc));
  const cols: Column<Appointment>[] = [
    { key: "date", head: "Date and time", sort: (a) => a.date + a.time, cell: (a) => <span className="whitespace-nowrap text-ink tabular-nums">{fmtDate(a.date)}<span className="block text-xs text-muted">{fmtTime(a.time)} · {a.duration} min</span></span> },
    { key: "p", head: "Patient", sort: (a) => P.get(a.patientId)!.name, cell: (a) => { const p = P.get(a.patientId)!; return <span className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} size={32} /><span><span className="block font-medium text-ink">{p.name}</span><span className="block text-xs text-muted tabular-nums">{fmtPhone(p.phone)}</span></span></span>; } },
    { key: "t", head: "Treatment", sort: (a) => tn(a.treatmentId), cell: (a) => tn(a.treatmentId) }, { key: "d", head: "Dentist", sort: (a) => dn(a.dentistId), cell: (a) => dn(a.dentistId) },
    { key: "s", head: "Status", sort: (a) => STATUSES.indexOf(a.status), cell: (a) => <StatusBadge status={a.status} /> },
  ];
  return (
    <>
      <PageHead title="Appointments" sub="Select an empty slot to book, or an appointment to manage it">
        {view === "list" && <Button variant="outline" onClick={() => download(`appointments-${t}.csv`, toCSV(["Date", "Time", "Patient", "Patient ID", "Treatment", "Dentist", "Status"], [...list].sort(byTime).map((a) => [fmtDate(a.date), a.time, P.get(a.patientId)!.name, a.patientId, tn(a.treatmentId), dn(a.dentistId), a.status])))}><Download />Export</Button>}
        <Button onClick={() => openUI({ booking: { date: date > t ? date : undefined, dentistId: doc || undefined } })}><CalendarPlus />Book appointment</Button>
      </PageHead>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-4">
          <Segmented label="Calendar view" value={view} onChange={setView} options={["day", "week", "month", "list"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
          {view !== "list" ? <>
            <Button variant="outline" className="h-9" onClick={() => setDate(t)}>Today</Button>
            <span className="flex"><Button variant="ghost" size="icon" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft /></Button><Button variant="ghost" size="icon" aria-label="Next" onClick={() => step(1)}><ChevronRight /></Button></span>
            <h2 className="mr-auto text-[15px] font-semibold">{title}</h2>
            <DatePicker aria-label="Go to date" className="w-36 max-sm:hidden" value={date} onChange={(d) => d && setDate(d)} />
          </> : <><Select aria-label="Period" wrapClass="w-40" value={span} onChange={(e) => setSpan(e.target.value)}><option value="upcoming">Upcoming</option><option value="today">Today</option><option value="past">Past</option><option value="all">All dates</option><option value="range">Date range</option></Select>
            {span === "range" && <><DatePicker aria-label="From date" className="w-36" value={from} onChange={setFrom} max={to || undefined} /><DatePicker aria-label="To date" className="w-36" value={to} onChange={setTo} min={from || undefined} /></>}<span className="mr-auto" /></>}
          <span className="relative max-sm:w-full sm:w-48"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search appointments" placeholder="Search patient" className="pl-9" value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value && view !== "list") { setView("list"); setSpan("all"); } }} /></span>
          <Select aria-label="Dentist" wrapClass="w-44 max-sm:flex-1" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">All dentists</option>{dentists.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
          <Select aria-label="Status" wrapClass="w-36 max-sm:flex-1" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</Select>
        </div>
        {view === "day" && <div className="flex flex-wrap gap-x-5 gap-y-1.5 border-t px-5 py-2.5 text-[13px]">{STATUSES.map((x) => { const n = day.filter((a) => a.status === x).length; return <button key={x} type="button" aria-pressed={status === x} onClick={() => setStatus(status === x ? "" : x)} className={cn("flex items-center gap-1.5 hover:text-ink", !n && "opacity-45", status === x && "font-semibold text-ink")}><span className="size-2 rounded-full" style={{ background: DOT[x] }} />{x}<b className="font-semibold text-ink tabular-nums">{n}</b></button>; })}</div>}
        {view === "day" && (small ? (on(date).length ? <ul className="divide-y border-t">{on(date).map((a) => <li key={a.id}><button type="button" onClick={() => openUI({ appointment: a.id })} className="flex w-full items-center gap-3 px-4 py-3 text-left"><span className="w-[70px] shrink-0 text-[13px] whitespace-nowrap font-semibold text-ink tabular-nums">{fmtTime(a.time)}<span className="block text-xs font-normal text-muted">{a.duration} min</span></span><span className="min-w-0 flex-1 border-l-[3px] pl-3" style={{ borderColor: DOT[a.status] }}><span className="block truncate font-medium text-ink">{P.get(a.patientId)!.name}</span><span className="block truncate text-xs text-muted">{tn(a.treatmentId)} · {dn(a.dentistId)}</span></span><StatusBadge status={a.status} /></button></li>)}</ul> : <Empty icon={CalendarDays} title="No appointments on this day" action={<Button onClick={() => openUI({ booking: { date: date > t ? date : undefined } })}>Book appointment</Button>} />)
          : <TimeGrid db={db} min={640} cols={dentists.filter((d) => !doc || d.id === doc).map((d) => ({ key: d.id, closed: dayClosed(db, d.id, date), list: on(date).filter((a) => a.dentistId === d.id), book: (time) => openUI({ booking: { dentistId: d.id, date: date >= t ? date : undefined, time: date >= t ? time : undefined } }), head: <span className="flex items-center gap-2.5"><Avatar name={d.name} photo={d.photo} size={30} /><span className="min-w-0"><span className="block truncate text-[13px] font-semibold text-ink">{d.name}</span><span className="block truncate text-xs text-muted">{d.specialisation}</span></span></span> }))} />)}
        {view === "week" && <TimeGrid db={db} min={900} compact cols={Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map((d) => ({ key: d, closed: doc ? dayClosed(db, doc, d) : db.settings.workingDays.includes(weekday(d)) ? null : "Clinic closed", list: on(d), book: (time) => openUI({ booking: { dentistId: doc || undefined, date: d >= t ? d : undefined, time: d >= t ? time : undefined } }), head: <button type="button" onClick={() => openDay(d)} className="w-full text-center"><span className="block text-xs text-muted">{WEEKDAYS[weekday(d)].slice(0, 3)}</span><span className={cn("mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums", d === t ? "bg-teal-600 text-white" : "text-ink")}>{Number(d.slice(8))}</span></button> }))} />}
        {view === "month" && (
          <div className="scroll-thin overflow-x-auto border-t"><div className="min-w-[680px]">
            <div className="grid grid-cols-7 border-b text-center text-xs text-muted">{[1, 2, 3, 4, 5, 6, 0].map((d) => <span key={d} className="py-2">{WEEKDAYS[d].slice(0, 3)}</span>)}</div>
            <div className="grid grid-cols-7">
              {Array.from({ length: Math.ceil(((weekday(ms) + 6) % 7 + Number(endOfMonth(ms).slice(8))) / 7) * 7 }, (_, i) => addDays(startOfWeek(ms), i)).map((d) => {
                const l = on(d), out = d.slice(0, 7) !== date.slice(0, 7);
                return (
                  <div key={d} className={cn("min-h-[116px] border-r border-b p-1.5 nth-[7n]:border-r-0", out && "bg-[#fafcfc]")}>
                    <button type="button" aria-label={`Open ${fmtLong(d)}`} onClick={() => openDay(d)} className={cn("mb-1 flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums hover:bg-soft", d === t ? "bg-teal-600 text-white hover:bg-teal-700" : out ? "text-muted/60" : "text-ink")}>{Number(d.slice(8))}</button>
                    {l.slice(0, 3).map((a) => <button key={a.id} type="button" onClick={() => openUI({ appointment: a.id })} className="flex w-full items-center gap-1.5 rounded px-1 py-0.5 text-left text-[11px] hover:bg-soft"><span className="size-1.5 shrink-0 rounded-full" style={{ background: DOT[a.status] }} /><span className="text-muted tabular-nums">{a.time}</span><span className="truncate text-ink">{P.get(a.patientId)!.name}</span></button>)}
                    {l.length > 3 && <button type="button" onClick={() => openDay(d)} className="px-1 text-[11px] font-medium text-teal-700 hover:underline">{l.length - 3} more</button>}
                  </div>
                );
              })}
            </div>
          </div></div>
        )}
        {view === "list" && <DataTable key={[span, doc, status, q, from, to].join()} rows={list} columns={cols} noun="appointments" initialSort={{ key: "date", desc: span === "past" || span === "all" }} onRow={(a) => openUI({ appointment: a.id })}
          mobile={(a) => <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{P.get(a.patientId)!.name}</p><p className="text-xs text-muted">{fmtDate(a.date)}, {fmtTime(a.time)} · {tn(a.treatmentId)}</p></div><StatusBadge status={a.status} /></div>}
          empty={<div className="border-t"><Empty icon={CalendarDays} title="No appointments match" body="Change the period or clear the filters." action={<Button variant="outline" onClick={() => { setQ(""); setDoc(""); setStatus(""); setSpan("all"); }}>Clear filters</Button>} /></div>} />}
      </Card>
    </>
  );
}
