"use client";
import { CalendarDays, Pencil, Users } from "lucide-react";
import Link from "next/link";
import { useRecordId } from "@/lib/hooks";
import * as React from "react";
import { NotFoundCard } from "@/components/not-found-card";
import { availability, StaffForm } from "@/components/staff-form";
import { Avatar, Badge, Button, Card, CardHead, Detail, Empty, StatusBadge } from "@/components/ui/base";
import { addDays, fmtDate, fmtTime, relativeDay, startOfMonth, today, WEEKDAYS } from "@/lib/date";
import { byTime } from "@/lib/domain";
import { openUI, useDB, useUser } from "@/lib/store";
import { cn, fmtPhone } from "@/lib/utils";

export default function StaffProfile() {
  const id = useRecordId();
  const db = useDB();
  const admin = useUser()!.role === "Administrator";
  const [edit, setEdit] = React.useState(false), [more, setMore] = React.useState(false);
  const s = db.staff.find((x) => x.id === id);
  if (!s) return <NotFoundCard what="staff profile" back="/staff" />;
  const t = today(), mine = db.appointments.filter((a) => a.dentistId === s.id);
  const next = mine.filter((a) => a.date >= t && a.date <= addDays(t, 7) && a.status !== "Cancelled").sort(byTime);
  const seen = new Map<string, { last: string; n: number }>();
  for (const a of mine) if (a.status === "Completed") { const e = seen.get(a.patientId); seen.set(a.patientId, { last: e && e.last > a.date ? e.last : a.date, n: (e?.n ?? 0) + 1 }); }
  const pts = [...seen].sort((a, b) => b[1].last.localeCompare(a[1].last));
  const doc = s.kind === "Dentist", user = db.users.find((u) => u.staffId === s.id);
  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-5 p-5 sm:p-6"><Avatar name={s.name} photo={s.photo} size={76} /><div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2.5"><h1 className="text-xl font-semibold">{s.name}</h1><StatusBadge status={s.status} /><Badge tone={availability(db, s) === "Working today" ? "teal" : "grey"}>{availability(db, s)}</Badge></div><p className="mt-1">{s.designation} · {s.specialisation}</p>{s.bio && <p className="mt-1 text-[13px] text-muted">{s.bio}</p>}</div>{admin && <Button variant="outline" onClick={() => setEdit(true)}><Pencil />Edit profile</Button>}</Card>
      {doc && <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[["Today", mine.filter((a) => a.date === t && a.status !== "Cancelled").length, "appointments"], ["Next 7 days", next.length, "appointments"], ["This month", mine.filter((a) => a.date >= startOfMonth(t) && a.date <= t && a.status === "Completed").length, "completed visits"], ["Patients treated", pts.length, "in clinic records"]].map(([l, v, n]) => <Card key={l} className="p-4 sm:p-5"><p className="text-[13px] text-muted">{l}</p><p className="text-2xl font-semibold text-ink tabular-nums">{v}</p><p className="text-xs text-muted">{n}</p></Card>)}</div>}
      <div className="grid items-start gap-5 xl:grid-cols-3">
        <div className="space-y-5">
          <Card className="p-5"><h2 className="mb-4 text-[15px] font-semibold">Personal information</h2><dl className="grid grid-cols-2 gap-4"><Detail label="Contact number">{fmtPhone(s.phone)}</Detail><Detail label="Joined">{fmtDate(s.joinedOn)}</Detail><Detail label="Email" className="col-span-2">{s.email}</Detail><Detail label="Qualifications" className="col-span-2">{s.qualifications}</Detail><Detail label="Experience">{s.experience} years</Detail>{doc && <Detail label="Registration no.">{s.registrationNo}</Detail>}<Detail label="App access">{user ? (user.active ? user.role : "Deactivated") : "No login"}</Detail></dl></Card>
          <Card className="p-5"><h2 className="mb-3 text-[15px] font-semibold">Working hours</h2><ul className="space-y-1.5">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const on = s.workingDays.includes(d); return <li key={d} className={cn("flex justify-between text-[13px]", on ? "text-ink" : "text-muted")}><span>{WEEKDAYS[d]}</span><span className="tabular-nums">{on ? `${s.start} to ${s.end}` : "Day off"}</span></li>; })}</ul></Card>
        </div>
        {doc ? <>
          <Card><CardHead title="Schedule" hint="Next 7 days" action={<Button size="sm" variant="soft" onClick={() => openUI({ booking: { dentistId: s.id } })}>Book</Button>} />{next.length ? <ul className="scroll-thin max-h-[520px] divide-y overflow-y-auto border-t">{next.map((a, i) => <li key={a.id}>{(i === 0 || next[i - 1].date !== a.date) && <p className="bg-[#fafcfc] px-5 py-1.5 text-xs font-medium text-muted">{relativeDay(a.date)}, {fmtDate(a.date)}</p>}<button type="button" onClick={() => openUI({ appointment: a.id })} className="flex w-full items-center gap-3 px-5 py-2.5 text-left hover:bg-[#f7fafb]"><span className="w-16 shrink-0 text-[13px] text-ink tabular-nums">{fmtTime(a.time)}</span><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-ink">{db.patients.find((p) => p.id === a.patientId)?.name}</span><span className="block truncate text-xs text-muted">{db.treatments.find((x) => x.id === a.treatmentId)?.name}</span></span><StatusBadge status={a.status} /></button></li>)}</ul> : <Empty icon={CalendarDays} title="Nothing booked" />}</Card>
          <Card><CardHead title="Assigned patients" hint="Most recently treated first" />{pts.length ? <ul className="divide-y border-t">{pts.slice(0, more ? 60 : 9).map(([pid, e]) => { const p = db.patients.find((x) => x.id === pid); return p && <li key={pid}><Link href={`/patients/view?id=${pid}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-[#f7fafb]"><Avatar name={p.name} photo={p.photo} size={32} /><span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">{p.name}</span><span className="text-right text-xs text-muted tabular-nums">{fmtDate(e.last)}<span className="block">{e.n} visit{e.n > 1 ? "s" : ""}</span></span></Link></li>; })}</ul> : <Empty icon={Users} title="No patients yet" />}{pts.length > 9 && <div className="border-t p-2"><Button variant="ghost" className="w-full" onClick={() => setMore(!more)}>{more ? "Show fewer" : "Show more patients"}</Button></div>}</Card>
        </> : <Card className="xl:col-span-2"><Empty icon={CalendarDays} title="No appointment schedule" body="Appointments and patients are assigned to dentists." /></Card>}
      </div>
      {edit && <StaffForm staff={s} onClose={() => setEdit(false)} />}
    </div>
  );
}
