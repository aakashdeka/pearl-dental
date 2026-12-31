"use client";
import { ArrowDownRight, ArrowUpRight, CalendarCheck2, CalendarClock, CalendarDays, CalendarHeart, CalendarPlus, CheckCircle2, ClipboardPlus, FolderOpen, IndianRupee, MessageCircle, MoreHorizontal, Phone, ReceiptIndianRupee, UserPlus, Users, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { BarsChart, Donut, OUTCOME, RankBars, SERIES, Spark, TrendChart } from "@/components/charts";
import { changeStatus } from "@/components/dialogs/appointment-sheet";
import { Avatar, Badge, Button, Card, CardHead, Empty, Menu, Segmented, Select, StatusBadge } from "@/components/ui/base";
import { addDays, addMonths, ageOn, diffDays, endOfMonth, fmtDate, fmtLong, fmtTime, MONTHS, nowTime, range, relativeDay, startOfMonth, today, weekday, WEEKDAYS } from "@/lib/date";
import { byTime, isOpen, OPEN_STATUSES, paymentsBetween, revenueBetween, totals } from "@/lib/domain";
import { openUI, useCan, useDB, useUser } from "@/lib/store";
import { cn, fmtPhone, inr, inrShort, pct, sum } from "@/lib/utils";

function Kpi({ icon: Icon, label, value, note, tone = "teal", spark, href, className, bar }: { icon: LucideIcon; label: string; value: string; note: React.ReactNode; tone?: "teal" | "navy" | "amber" | "green" | "violet"; spark?: number[]; href: string; className?: string; bar?: number }) {
  const tones = { teal: "bg-teal-50 text-teal-600", navy: "bg-navy-50 text-navy-600", amber: "bg-warn-soft text-warn", green: "bg-good-soft text-good", violet: "bg-violet-soft text-violet" };
  return (
    <Link href={href} className={cn("group rounded-2xl border bg-white p-4 shadow-card transition-[border-color,box-shadow] hover:border-[#c6d3d8] sm:p-5", className)}>
      <div className="flex items-center gap-2.5"><span className={cn("flex size-8 items-center justify-center rounded-lg", tones[tone])}><Icon className="size-4" /></span><span className="text-[13px] font-medium text-body">{label}</span></div>
      <div className="mt-3 flex items-end justify-between gap-2"><span className="text-[26px] leading-none font-semibold tracking-tight text-ink tabular-nums">{value}</span>{spark && <span className="max-2xl:hidden"><Spark values={spark} /></span>}</div>
      {bar !== undefined && <div className="mt-3 h-1.5 rounded-full bg-soft"><div className="h-full rounded-full bg-teal-500" style={{ width: `${bar}%` }} /></div>}
      <p className="mt-2.5 text-xs text-muted">{note}</p>
    </Link>
  );
}
const Delta = ({ now, before, vs }: { now: number; before: number; vs: string }) => {
  if (!before) return <>No earlier figure to compare</>;
  const d = Math.round(((now - before) / before) * 100);
  const Icon = d >= 0 ? ArrowUpRight : ArrowDownRight;
  return <span className="inline-flex items-center gap-1"><span className={cn("inline-flex items-center font-semibold", d >= 0 ? "text-good" : "text-bad")}><Icon className="size-3.5" />{Math.abs(d)}%</span>{vs}</span>;
};

export default function Dashboard() {
  const db = useDB();
  const user = useUser()!;
  const can = useCan();
  const router = useRouter();
  const t = today();
  const money = can("billing");
  const [doc, setDoc] = React.useState(user.role === "Dentist" ? user.staffId ?? "" : "");
  const [view, setView] = React.useState<"7d" | "12m">("7d");
  const P = React.useMemo(() => new Map(db.patients.map((p) => [p.id, p])), [db.patients]);
  const S = React.useMemo(() => new Map(db.staff.map((s) => [s.id, s])), [db.staff]);
  const T = React.useMemo(() => new Map(db.treatments.map((x) => [x.id, x])), [db.treatments]);

  const d = React.useMemo(() => {
    const ms = startOfMonth(t), pm = addMonths(ms, -1);
    const week = range(addDays(t, -6), t).map((x) => ({ x: x === t ? "Today" : `${WEEKDAYS[weekday(x)].slice(0, 3)} ${Number(x.slice(8))}`, v: revenueBetween(db, x, x) }));
    const months = Array.from({ length: 12 }, (_, i) => addMonths(ms, i - 11)).map((m) => ({ x: `${MONTHS[Number(m.slice(5, 7)) - 1].slice(0, 3)} ${m.slice(2, 4)}`, v: revenueBetween(db, m, endOfMonth(m)) }));
    const byT = new Map<string, number>();
    // Payments cover whole invoices, so each payment is split across its lines by value.
    for (const p of paymentsBetween(db, addDays(t, -89), t)) { const g = sum(p.invoice.items, (i) => i.qty * i.unitPrice) || 1; for (const i of p.invoice.items) { const n = T.get(i.treatmentId ?? "")?.category ?? "Other"; byT.set(n, (byT.get(n) ?? 0) + (p.amount * i.qty * i.unitPrice) / g); } }
    const cats = [...byT].sort((a, b) => b[1] - a[1]);
    const top = cats.slice(0, 6), rest = sum(cats.slice(6), (c) => c[1]);
    const mix = [...top.map(([label, value]) => ({ label, value: Math.round(value) })), ...(rest ? [{ label: "Other", value: Math.round(rest) }] : [])];
    const a30 = db.appointments.filter((a) => a.date > addDays(t, -30) && a.date <= t);
    const count = (f: (s: string) => boolean) => a30.filter((a) => f(a.status)).length;
    return {
      week, months, mix,
      newNow: db.patients.filter((p) => p.registeredOn >= ms).length, newPrev: db.patients.filter((p) => p.registeredOn >= pm && p.registeredOn < ms).length,
      due: sum(db.invoices, (i) => totals(i).balance), dueN: db.invoices.filter((i) => totals(i).balance > 0).length,
      mtd: revenueBetween(db, ms, t), prevSame: revenueBetween(db, pm, addDays(pm, diffDays(t, ms))),
      last7: revenueBetween(db, addDays(t, -6), t), prev7: revenueBetween(db, addDays(t, -13), addDays(t, -7)),
      outcome: [{ label: "Completed", value: count((s) => s === "Completed"), color: OUTCOME.Completed }, { label: "Pending", value: count((s) => (OPEN_STATUSES as string[]).includes(s)), color: OUTCOME.Pending }, { label: "Cancelled", value: count((s) => s === "Cancelled"), color: OUTCOME.Cancelled }, { label: "No-show", value: count((s) => s === "No-show"), color: OUTCOME["No-show"] }],
      total30: a30.length,
    };
  }, [db, t, T]);

  const all = db.appointments.filter((a) => a.date === t).sort(byTime);
  const sched = all.filter((a) => !doc || a.dentistId === doc);
  const mineOnly = user.role === "Dentist";
  const base = mineOnly ? all.filter((a) => a.dentistId === user.staffId) : all;
  const done = base.filter((a) => a.status === "Completed").length, pending = base.filter(isOpen).length;
  const live = base.filter((a) => a.status !== "Cancelled").length;
  const hour = Number(nowTime().slice(0, 2));
  const todayRev = d.week[6].v;
  const recent = [...db.patients].sort((a, b) => b.registeredOn.localeCompare(a.registeredOn) || b.id.localeCompare(a.id)).slice(0, 5);
  const fus = db.followUps.filter((f) => f.status !== "Completed" && f.dueDate >= addDays(t, -7)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);

  const quick = [
    can("patients") && { label: "Register patient", icon: UserPlus, go: () => router.push("/patients/new") },
    can("appointments") && { label: "Book appointment", icon: CalendarPlus, go: () => openUI({ booking: {} }) },
    money && { label: "Create invoice", icon: ReceiptIndianRupee, go: () => router.push("/billing/new") },
    can("treatment-plans") && { label: "Add treatment record", icon: ClipboardPlus, go: () => openUI({ record: {} }) },
    can("patients") && { label: "View patient records", icon: FolderOpen, go: () => router.push("/patients") },
  ].filter((x) => !!x);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-[22px] font-semibold">Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, {user.name.replace(/^Dr\. /, "Dr. ").split(" ").slice(0, user.name.startsWith("Dr.") ? 2 : 1).join(" ")}</h1><p className="mt-0.5 text-muted">{fmtLong(t)} · {pending ? `${pending} ${pending === 1 ? "patient" : "patients"} still to be seen today` : "No patients waiting"}</p></div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">{quick.map((q, i) => <Button key={q.label} className="max-sm:px-2 max-sm:text-[13px] max-sm:last:odd:col-span-2" variant={i === 0 ? "primary" : "outline"} onClick={q.go}><q.icon />{q.label}</Button>)}</div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
        <Kpi className={money ? "lg:col-span-3" : "lg:col-span-6"} icon={Users} label="Total patients" value={db.patients.length.toLocaleString("en-IN")} note={`${db.patients.filter((p) => p.status !== "Inactive").length} active in the last 10 months`} tone="navy" href="/patients" />
        <Kpi className={money ? "lg:col-span-3" : "lg:col-span-6"} icon={UserPlus} label="New this month" value={String(d.newNow)} note={`${d.newPrev} in all of last month`} tone="violet" href="/patients" />
        {money && <Kpi className="lg:col-span-3" icon={IndianRupee} label="Today’s revenue" value={inr(todayRev)} note={<>{inr(d.week[5].v)} collected yesterday</>} spark={d.week.map((w) => w.v)} href="/billing" />}
        {money && <Kpi className="lg:col-span-3" icon={Wallet} label="Outstanding" value={inr(d.due)} note={`Across ${d.dueN} invoices`} tone="amber" href="/billing?status=due" />}
        <Kpi className="max-lg:col-span-2 lg:col-span-4" icon={CalendarDays} label={mineOnly ? "Your appointments today" : "Today’s appointments"} value={String(base.length)} bar={pct(done, live)} note={`${pct(done, live)}% of today’s visits finished`} href="/appointments" />
        <Kpi className="lg:col-span-4" icon={CheckCircle2} label="Completed today" value={String(done)} note={`${base.filter((a) => a.status === "In progress").length} in the chair right now`} tone="green" href="/appointments" />
        <Kpi className="lg:col-span-4" icon={CalendarClock} label="Pending today" value={String(pending)} note={`${base.filter((a) => a.status === "Checked-in").length} checked in and waiting`} tone="amber" href="/appointments" />
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHead title="Today’s schedule" hint="Select a visit to check in, reschedule or message" action={<div className="flex gap-2"><Select aria-label="Dentist" className="h-8 text-[13px]" wrapClass="w-44" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">All dentists</option>{db.staff.filter((s) => s.kind === "Dentist").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select><Button asChild size="sm" variant="outline"><Link href="/appointments">Calendar</Link></Button></div>} />
          {sched.length ? (
            <ul className="scroll-thin max-h-[468px] overflow-y-auto border-t">
              {sched.map((a) => {
                const p = P.get(a.patientId), s = S.get(a.dentistId);
                if (!p) return null;
                const next = { Scheduled: "Confirmed", Confirmed: "Checked-in", "Checked-in": "In progress", "In progress": "Completed" }[a.status as string] as "Confirmed" | undefined;
                return (
                  <li key={a.id} className={cn("flex items-center gap-3 border-b px-4 py-3 transition-colors last:border-0 hover:bg-[#f7fafb] sm:gap-4 sm:px-5", a.status === "In progress" && "bg-warn-soft/40", a.status === "Cancelled" && "opacity-60")}>
                    <span className="w-[70px] shrink-0 text-[13px] whitespace-nowrap font-semibold text-ink tabular-nums">{fmtTime(a.time)}<span className="block text-xs font-normal text-muted">{a.duration} min</span></span>
                    <span className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: s?.color }} />
                    <button type="button" onClick={() => openUI({ appointment: a.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <Avatar name={p.name} photo={p.photo} size={36} className="max-sm:hidden" />
                      <span className="grid min-w-0 flex-1 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-4"><span className="min-w-0"><span className="block truncate font-medium text-ink">{p.name}</span><span className="flex items-center gap-1 text-xs whitespace-nowrap text-muted tabular-nums"><Phone className="size-3 shrink-0 max-sm:hidden" />{fmtPhone(p.phone)}</span></span><span className="min-w-0"><span className="block truncate text-[13px] text-ink">{T.get(a.treatmentId)?.name}</span><span className="block truncate text-xs text-muted">{s?.name}</span></span></span>
                    </button>
                    <StatusBadge status={a.status} className="max-sm:px-2" />
                    <Menu trigger={<Button variant="ghost" size="iconSm" aria-label={`Actions for ${p.name}`}><MoreHorizontal /></Button>} items={[next && { label: `Mark ${next.toLowerCase()}`, icon: CalendarCheck2, onSelect: () => changeStatus(a.id, next, p.name) }, isOpen(a) && { label: "Reschedule", icon: CalendarClock, onSelect: () => openUI({ booking: { editId: a.id } }) }, { label: "Message patient", icon: MessageCircle, onSelect: () => openUI({ message: { patientId: p.id, templateId: "M2" } }) }, { label: "Open patient record", icon: FolderOpen, onSelect: () => router.push(`/patients/view?id=${p.id}`) }]} />
                  </li>
                );
              })}
            </ul>
          ) : <Empty icon={CalendarDays} title="No appointments for this view" action={<Button onClick={() => openUI({ booking: {} })}><CalendarPlus />Book appointment</Button>} />}
        </Card>
        <div className="grid gap-5 md:max-xl:grid-cols-2 xl:col-span-4">
          <Card className="self-start"><CardHead title="Appointment outcomes" hint="Last 30 days, including today" /><div className="px-5 pb-6"><Donut rows={d.outcome} center={String(d.total30)} caption="appointments" size={148} /></div></Card>
          <Card>
            <CardHead title="Follow-ups due" action={<Button asChild size="sm" variant="ghost"><Link href="/follow-ups">View all</Link></Button>} className="pb-2" />
            <ul className="pb-2">{fus.slice(0, 4).map((f) => { const p = P.get(f.patientId); return p && (
              <li key={f.id}><button type="button" onClick={() => router.push(`/patients/view?id=${p.id}`)} className="flex w-full items-center gap-3 px-5 py-2.5 text-left hover:bg-[#f7fafb]"><Avatar name={p.name} photo={p.photo} size={32} /><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-ink">{p.name}</span><span className="block truncate text-xs text-muted">{f.reason}</span></span><Badge tone={f.dueDate < t ? "red" : f.dueDate === t ? "amber" : "grey"}>{f.dueDate < t ? "Overdue" : relativeDay(f.dueDate)}</Badge></button></li>); })}</ul>
            {!fus.length && <Empty icon={CalendarHeart} title="No follow-ups due" />}
          </Card>
        </div>
      </div>

      {money && (
        <div className="grid gap-5 xl:grid-cols-12">
          <Card className="xl:col-span-8">
            <CardHead title="Revenue collected" hint={view === "7d" ? <><b className="font-semibold text-ink tabular-nums">{inr(d.last7)}</b> in 7 days · <Delta now={d.last7} before={d.prev7} vs="on the 7 days before" /></> : <><b className="font-semibold text-ink tabular-nums">{inr(d.mtd)}</b> this month · <Delta now={d.mtd} before={d.prevSame} vs="on the same days last month" /></>} action={<Segmented label="Period" value={view} onChange={setView} options={[{ value: "7d", label: "7 days" }, { value: "12m", label: "12 months" }]} />} />
            <div className="px-3 pb-4 sm:px-5">{view === "7d" ? <BarsChart label="Revenue for the last seven days" data={d.week} highlight="Today" series={[{ key: "v", label: "collected", color: SERIES[0] }]} fmt={inr} axisFmt={inrShort} height={260} /> : <TrendChart label="Revenue for the last twelve months" data={d.months} series={[{ key: "v", label: "collected", color: SERIES[0] }]} fmt={inr} axisFmt={inrShort} height={260} />}</div>
          </Card>
          <Card className="xl:col-span-4"><CardHead title="Revenue by treatment type" hint="Payments in the last 90 days" /><div className="px-5 pb-6"><RankBars rows={d.mix} fmt={inrShort} /></div></Card>
        </div>
      )}

      <Card>
        <CardHead title="Recently registered" action={<Button asChild size="sm" variant="ghost"><Link href="/patients">All patients</Link></Button>} className="pb-3" />
        <ul className="grid border-t sm:grid-cols-2 xl:grid-cols-5">{recent.map((p) => (
          <li key={p.id} className="border-b last:border-0 sm:border-r xl:border-b-0"><Link href={`/patients/view?id=${p.id}`} className="flex h-full items-center gap-3 px-5 py-4 hover:bg-[#f7fafb]"><Avatar name={p.name} photo={p.photo} size={38} /><span className="min-w-0"><span className="block truncate font-medium text-ink">{p.name}</span><span className="block truncate text-xs text-muted">{ageOn(p.dob)} yrs · {p.registeredOn === t ? "Registered today" : fmtDate(p.registeredOn)}</span></span></Link></li>
        ))}</ul>
      </Card>
    </div>
  );
}
