"use client";
import { CalendarHeart, CalendarPlus, Check, ClipboardList, MessageCircle, MoreHorizontal, NotebookPen, Pencil, Phone, Plus, Search } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { PageHead } from "@/components/layout/shell";
import { Avatar, Badge, Button, Card, Dialog, Empty, Field, Input, Menu, Select, StatusBadge, Tabs, Textarea } from "@/components/ui/base";
import { diffDays, fmtDate, relativeDay, today } from "@/lib/date";
import { visitSummary } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { actions, openUI, useDB } from "@/lib/store";
import type { FollowUp, FollowUpStatus, ReminderTemplate } from "@/lib/types";
import { fmtPhone, inr, sum } from "@/lib/utils";

const TPL: Record<FollowUp["type"], string> = { "Post-treatment": "M4", "Routine check-up": "M5", "Treatment plan": "M7", Payment: "M6" };
export default function FollowUps() {
  const db = useDB();
  const t = today();
  const [tab, setTab] = useQueryState("tab", "upcoming");
  const [q, setQ] = React.useState("");
  const [note, setNote] = React.useState<FollowUp | null>(null), [text, setText] = React.useState(""), [st, setSt] = React.useState<FollowUpStatus>("Contacted");
  const [tpl, setTpl] = React.useState<ReminderTemplate | null>(null);
  const P = React.useMemo(() => new Map(db.patients.map((p) => [p.id, p])), [db.patients]);
  const visits = React.useMemo(() => visitSummary(db), [db]);
  const s = q.trim().toLowerCase(), hit = (id: string) => !s || `${P.get(id)?.name} ${id} ${P.get(id)?.phone}`.toLowerCase().includes(s);
  const open = db.followUps.filter((f) => f.status !== "Completed" && hit(f.patientId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const late = open.filter((f) => f.dueDate < t && f.status !== "Scheduled"), up = open.filter((f) => !late.includes(f)), done = db.followUps.filter((f) => f.status === "Completed" && hit(f.patientId));
  const routine = db.patients.filter((p) => { const v = visits.get(p.id); return hit(p.id) && v?.last && !v.next && diffDays(t, v.last.date) >= 180; }).sort((a, b) => visits.get(b.id)!.last!.date.localeCompare(visits.get(a.id)!.last!.date));
  const plans = db.plans.filter((p) => ["Proposed", "Awaiting patient approval", "Approved"].includes(p.status) && hit(p.patientId));
  const list = { upcoming: up, overdue: late, done }[tab];
  const person = (id: string, sub: React.ReactNode) => { const p = P.get(id)!; return <><Avatar name={p.name} photo={p.photo} size={40} /><div className="min-w-0 flex-1 basis-56"><Link href={`/patients/view?id=${id}`} className="font-medium text-ink hover:text-teal-700">{p.name}</Link><p className="flex items-center gap-1.5 text-xs text-muted tabular-nums"><Phone className="size-3" />{fmtPhone(p.phone)}</p><div className="mt-1 text-[13px]">{sub}</div></div></>; };
  const row = "flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4";
  return (
    <>
      <PageHead title="Follow-ups" sub="Keep patients on track after they leave the chair"><Button onClick={() => openUI({ followUp: {} })}><Plus />Schedule follow-up</Button></PageHead>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-3"><Tabs value={tab} onChange={setTab} className="max-w-full [&>div]:border-b-0" tabs={[{ value: "upcoming", label: "Upcoming", count: up.length }, { value: "overdue", label: "Overdue", count: late.length }, { value: "routine", label: "Check-ups due", count: routine.length }, { value: "plans", label: "Pending plans", count: plans.length }, { value: "done", label: "Completed", count: done.length }, { value: "templates", label: "Message templates" }]} />
          {tab !== "templates" && <span className="relative mb-2 w-full sm:w-56"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search follow-ups" className="pl-9" placeholder="Search patient" value={q} onChange={(e) => setQ(e.target.value)} /></span>}</div>
        <div className="border-t">
          {list && (list.length ? <ul className="divide-y">{list.map((f) => (
            <li key={f.id} className={row}>
              {person(f.patientId, <>{f.reason}{f.notes.length > 0 && <span className="mt-1 block text-xs text-muted">{fmtDate(f.notes.at(-1)!.date)}, {f.notes.at(-1)!.by}: {f.notes.at(-1)!.text}</span>}</>)}
              <Badge tone={f.type === "Payment" ? "amber" : f.type === "Treatment plan" ? "blue" : "violet"}>{f.type}</Badge>
              <div className="w-28 text-[13px] text-ink tabular-nums">{fmtDate(f.dueDate)}<span className={`block text-xs ${f.dueDate < t && f.status !== "Completed" ? "text-bad" : "text-muted"}`}>{relativeDay(f.dueDate)}</span></div>
              <StatusBadge status={f.status} />
              <div className="flex gap-1.5 max-sm:w-full"><Button size="sm" variant="outline" onClick={() => openUI({ message: { patientId: f.patientId, templateId: TPL[f.type] } })}><MessageCircle />Message</Button>
                <Menu trigger={<Button size="iconSm" variant="ghost" aria-label="Follow-up actions"><MoreHorizontal /></Button>} items={[{ label: "Add note or update status", icon: NotebookPen, onSelect: () => { setNote(f); setText(""); setSt(f.status === "Pending" ? "Contacted" : f.status); } }, f.status !== "Completed" && { label: "Book appointment", icon: CalendarPlus, onSelect: () => openUI({ booking: { patientId: f.patientId, dentistId: f.dentistId, followUpId: f.id } }) }, f.status !== "Completed" && { label: "Mark completed", icon: Check, onSelect: () => { actions.noteFollowUp(f.id, "", "Completed"); toast.success("Follow-up completed"); } }]} /></div>
            </li>))}</ul> : <Empty icon={CalendarHeart} title={tab === "overdue" ? "Nothing overdue" : "No follow-ups here"} />)}
          {tab === "routine" && (routine.length ? <ul className="divide-y">{routine.slice(0, 40).map((p) => { const l = visits.get(p.id)!.last!; return <li key={p.id} className={row}>{person(p.id, `Last seen ${fmtDate(l.date)} for ${db.treatments.find((x) => x.id === l.treatmentId)?.name.toLowerCase()}`)}<Badge tone="amber">{Math.floor(diffDays(t, l.date) / 30)} months ago</Badge><div className="flex gap-1.5"><Button size="sm" variant="outline" onClick={() => openUI({ message: { patientId: p.id, templateId: "M5" } })}><MessageCircle />Message</Button><Button size="sm" variant="soft" onClick={() => openUI({ booking: { patientId: p.id, treatmentId: "T02" } })}><CalendarPlus />Book</Button></div></li>; })}</ul> : <Empty icon={CalendarHeart} title="No check-ups due" />)}
          {tab === "routine" && routine.length > 40 && <p className="border-t px-5 py-3 text-[13px] text-muted">Showing the 40 most recently seen. Search to find others.</p>}
          {tab === "plans" && (plans.length ? <ul className="divide-y">{plans.map((p) => <li key={p.id} className={row}>{person(p.patientId, <>{p.title} · <span className="tabular-nums">{inr(sum(p.items, (i) => i.cost))}</span></>)}<StatusBadge status={p.status} /><div className="flex gap-1.5"><Button size="sm" variant="outline" onClick={() => openUI({ followUp: { patientId: p.patientId } })}><CalendarHeart />Follow up</Button><Button size="sm" variant="soft" onClick={() => openUI({ booking: { patientId: p.patientId, dentistId: p.dentistId, treatmentId: p.items[0]?.treatmentId } })}><CalendarPlus />Book</Button></div></li>)}</ul> : <Empty icon={ClipboardList} title="No plans waiting" />)}
          {tab === "templates" && <div className="grid gap-4 p-5 md:grid-cols-2">{db.templates.map((x) => <div key={x.id} className="rounded-xl border p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">{x.name}</h2><Button size="sm" variant="ghost" onClick={() => setTpl(x)}><Pencil />Edit</Button></div><p className="mt-2 rounded-lg rounded-tl-none bg-[#e9f6ef] px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">{x.body.split(/(\{\w+\})/).map((b, i) => (b.startsWith("{") ? <span key={i} className="font-medium text-teal-700">{b}</span> : b))}</p></div>)}</div>}
        </div>
      </Card>
      <Dialog open={!!note} onClose={() => setNote(null)} title="Update follow-up" description={note ? `${P.get(note.patientId)?.name} · ${note.reason}` : undefined} footer={<><Button variant="outline" onClick={() => setNote(null)}>Cancel</Button><Button onClick={() => { actions.noteFollowUp(note!.id, text.trim(), st); toast.success("Follow-up updated"); setNote(null); }}>Save update</Button></>}>
        <div className="space-y-4"><Field label="Status"><Select value={st} onChange={(e) => setSt(e.target.value as FollowUpStatus)}>{["Pending", "Contacted", "Scheduled", "Completed"].map((x) => <option key={x}>{x}</option>)}</Select></Field><Field label="Note"><Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What did the patient say?" /></Field>
          {note && note.notes.length > 0 && <ul className="space-y-2 border-t pt-4 text-[13px]">{[...note.notes].reverse().map((n, i) => <li key={i}><p className="text-ink">{n.text}</p><p className="text-xs text-muted">{fmtDate(n.date)} · {n.by}</p></li>)}</ul>}</div>
      </Dialog>
      <Dialog open={!!tpl} onClose={() => setTpl(null)} title={tpl?.name ?? ""} description="Words in braces are filled in for each patient" footer={<><Button variant="outline" onClick={() => setTpl(null)}>Cancel</Button><Button disabled={!tpl?.body.trim()} onClick={() => { actions.save("templates", tpl!); toast.success("Template saved"); setTpl(null); }}>Save template</Button></>}>
        {tpl && <><Field label="Message"><Textarea rows={6} value={tpl.body} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} /></Field><div className="mt-2 flex flex-wrap gap-1.5">{["patient", "clinic", "date", "time", "dentist", "treatment", "amount", "phone"].map((k) => <button key={k} type="button" onClick={() => setTpl({ ...tpl, body: `${tpl.body} {${k}}` })} className="rounded-full border px-2.5 py-0.5 text-xs hover:border-teal-500 hover:bg-teal-50">{`{${k}}`}</button>)}</div></>}
      </Dialog>
    </>
  );
}
