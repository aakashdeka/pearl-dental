"use client";
import { CalendarCheck2, CalendarClock, Check, ExternalLink, Inbox, Link2, MessageSquare, MoreHorizontal, Phone, Reply, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { PageHead } from "@/components/layout/shell";
import { RequestThread } from "@/components/site/thread";
import { Avatar, Badge, Button, Card, Dialog, Empty, Field, Menu, Select, StatusBadge, Tabs, Textarea } from "@/components/ui/base";
import { fmtDate, fmtTime, relativeDay, today } from "@/lib/date";
import { bookingFor, openTimes } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { actions, openUI, useCan, useDB } from "@/lib/store";
import type { PatientRequest } from "@/lib/types";
import { fmtPhone } from "@/lib/utils";

const DECLINE = "Sorry, that time is not available. Please choose another time or call us and we will help.";
export default function Requests() {
  const db = useDB(), can = useCan(), router = useRouter();
  const [tab, setTab] = useQueryState("tab", "waiting");
  const [kind, setKind] = React.useState("");
  const [act, setAct] = React.useState<null | { r: PatientRequest; decline?: boolean }>(null), [text, setText] = React.useState("");
  const shown = [...db.requests].reverse().filter((r) => !kind || r.kind === kind);
  const waiting = shown.filter((r) => r.status === "New"), handled = shown.filter((r) => r.status !== "New");
  const list = tab === "handled" ? handled : waiting;
  const open = (r: PatientRequest, decline = false) => { setAct({ r, decline }); setText(decline ? DECLINE : ""); };
  const register = (r: PatientRequest) => router.push(`/patients/new?request=${r.id}`);
  const whatsapp = (r: PatientRequest) => {
    const body = `Hello ${r.name}, this is ${db.settings.clinicName} about your request ${r.id}. `;
    // Sample senders have invented numbers that could belong to a stranger, so they are never pre-addressed.
    window.open(`https://wa.me/${r.sample ? "" : `91${r.phone}`}?text=${encodeURIComponent(body)}`, "_blank", "noopener");
    toast("WhatsApp opened in a new tab", { description: "Nothing is sent until you press send there." });
  };
  return (
    <>
      <PageHead title="Patient requests" sub="Appointment requests and messages from the patient website"><Button asChild variant="outline"><Link href="/clinic" target="_blank">Open patient website<ExternalLink /></Link></Button></PageHead>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 pt-3"><Tabs value={tab} onChange={setTab} className="[&>div]:border-b-0" tabs={[{ value: "waiting", label: "Waiting for you", count: waiting.length }, { value: "handled", label: "Handled", count: handled.length }]} />
          <Select aria-label="Type" wrapClass="mb-2 w-full sm:w-48" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All types</option><option value="Appointment">Appointments</option><option value="Message">Messages</option></Select></div>
        <div className="border-t">{list.length ? <ul className="divide-y">{list.map((r) => {
          const p = db.patients.find((x) => x.id === r.patientId), twin = p ? undefined : db.patients.find((x) => x.phone === r.phone);
          const appt = r.kind === "Appointment", isNew = r.status === "New", made = db.appointments.find((a) => a.id === r.appointmentId);
          const free = appt && isNew && !!r.date && r.date >= today() && openTimes(db, { ...r, date: r.date }).some((s) => s.time === r.time);
          return (
            <li key={r.id} className="grid gap-x-6 gap-y-4 px-5 py-5 lg:grid-cols-[230px_1fr_auto]">
              <div className="flex gap-3"><Avatar name={r.name} photo={p?.photo} size={40} /><div className="min-w-0">
                {p && can("patients") ? <Link href={`/patients/view?id=${p.id}`} className="font-medium text-ink hover:text-teal-700">{r.name}</Link> : <p className="font-medium text-ink">{r.name}</p>}
                <p className="flex items-center gap-1.5 text-xs text-muted tabular-nums"><Phone className="size-3" />{fmtPhone(r.phone)}</p>
                {p ? <p className="mt-1 text-xs text-muted">{p.id}</p> : <Badge tone="violet" className="mt-1.5">Not registered</Badge>}</div></div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">{appt ? <CalendarClock className="size-4 text-teal-600" /> : <MessageSquare className="size-4 text-navy-600" />}<span className="font-medium text-ink">{r.subject}</span>{r.id} · {relativeDay(r.createdOn)}, {fmtTime(r.createdAt)}{!isNew && <StatusBadge status={r.status} />}</div>
                {appt ? <>
                  <p className="mt-2 text-ink">{db.treatments.find((t) => t.id === r.treatmentId)?.name ?? "Appointment"} with {db.staff.find((s) => s.id === r.dentistId)?.name ?? "any suitable dentist"}</p>
                  {r.date && <p className="mt-1 flex flex-wrap items-center gap-2"><span>Prefers {fmtDate(r.date)} at {fmtTime(r.time!)}</span>{isNew && <Badge tone={free ? "green" : "amber"}>{free ? "Time is free" : "Time no longer free"}</Badge>}</p>}
                  {r.text && <p className="mt-2 max-w-2xl rounded-lg bg-soft px-3 py-2 text-[13px] whitespace-pre-wrap break-words">{r.text}</p>}
                  {made && <p className="mt-2 text-[13px]">Booked for {fmtDate(made.date)} at {fmtTime(made.time)}. Appointment is {made.status.toLowerCase()}.</p>}
                  {r.replies.map((x, i) => <p key={i} className="mt-2 text-[13px]">{x.by}: {x.text}</p>)}
                </> : <div className="mt-3 max-w-2xl"><RequestThread r={r} side="clinic" /></div>}
                {twin && <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-navy-50 px-3 py-2 text-[13px] text-[#23478c]"><Link2 className="size-4" /><span className="flex-1">This number belongs to {twin.name} ({twin.id}). Check it is the same person.</span><Button size="sm" variant="outline" onClick={() => { actions.patch("requests", r.id, { patientId: twin.id }); toast.success(`Linked to ${twin.name}`); }}>Link to patient</Button></p>}
              </div>
              <div className="flex flex-wrap items-start gap-1.5 lg:justify-end">
                {isNew && !p && !appt && <Button size="sm" onClick={() => whatsapp(r)}>Reply on WhatsApp<ExternalLink /></Button>}
                {isNew && !p && can("patients") && <Button size="sm" variant={twin || !appt ? "outline" : "primary"} onClick={() => register(r)}><UserPlus />Register patient</Button>}
                {isNew && appt && p && can("appointments") && <Button size="sm" onClick={() => openUI({ booking: bookingFor(db, r) })}><CalendarCheck2 />Review and book</Button>}
                {!appt && p && <Button size="sm" variant={isNew ? "primary" : "outline"} onClick={() => open(r)}><Reply />Reply</Button>}
                <Menu trigger={<Button size="iconSm" variant="ghost" aria-label={`Actions for ${r.id}`}><MoreHorizontal /></Button>} items={[
                  (p || appt || !isNew) && { label: "Message on WhatsApp", icon: ExternalLink, onSelect: () => whatsapp(r) },
                  isNew && !appt && { label: "Mark as handled", icon: Check, onSelect: () => { actions.patch("requests", r.id, { status: "Closed" }); toast.success("Marked as handled"); } },
                  isNew && appt && { label: "Decline request", icon: X, danger: true, onSelect: () => open(r, true) },
                  !isNew && !["Confirmed", "Withdrawn"].includes(r.status) && { label: "Move back to waiting", icon: Inbox, onSelect: () => { actions.patch("requests", r.id, { status: "New" }); toast.success("Moved back to waiting"); } },
                ]} />
              </div>
            </li>);
        })}</ul> : <Empty icon={Inbox} title={tab === "handled" ? "Nothing handled yet" : "Nothing is waiting"} body={tab === "handled" ? undefined : "New requests from the patient website appear here."} />}</div>
      </Card>
      <Dialog open={!!act} onClose={() => setAct(null)} title={act?.decline ? "Decline request" : `Reply to ${act?.r.name ?? ""}`}
        description={act ? (act.r.patientId ? "The patient sees this in their account. No text or email is sent." : "This person has no account yet, so contact them by phone or WhatsApp as well.") : undefined}
        footer={<><Button variant="outline" onClick={() => setAct(null)}>Cancel</Button><Button variant={act?.decline ? "danger" : "primary"} disabled={!text.trim()} onClick={() => { actions.replyRequest(act!.r.id, "clinic", text.trim(), act!.decline ? "Declined" : "Replied"); toast.success(act!.decline ? "Request declined" : "Reply added to the patient’s account"); setAct(null); }}>{act?.decline ? "Decline request" : "Post reply"}</Button></>}>
        <div className="space-y-4">{act && !act.decline && <RequestThread r={act.r} side="clinic" />}<Field label={act?.decline ? "Message to the patient" : "Your reply"}><Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field></div>
      </Dialog>
    </>
  );
}
