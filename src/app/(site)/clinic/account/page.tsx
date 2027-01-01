"use client";
import { CalendarClock, CalendarPlus, FileText, MessageSquare, Pill } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { ContactForm } from "@/components/site/contact-form";
import { Button, Card, CardHead, confirm, Dialog, Empty, StatusBadge, Tabs, Textarea } from "@/components/ui/base";
import { RequestThread } from "@/components/site/thread";
import { fmtDate, fmtLong, fmtTime, relativeDay, today } from "@/lib/date";
import { isOpen, patientAppts, patientBalance, totals } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { actions, useDB, usePatient } from "@/lib/store";
import type { PatientRequest } from "@/lib/types";
import { inr } from "@/lib/utils";

export default function Account() {
  const p = usePatient(), router = useRouter();
  React.useEffect(() => { if (!p) router.replace("/clinic/login"); }, [p, router]);
  return p ? <Inner key={p.id} /> : null;
}
function Inner() {
  const db = useDB(), p = usePatient()!, t = today();
  const [tab, setTab] = useQueryState("tab", "visits");
  const [msg, setMsg] = React.useState<null | { subject?: string; text?: string }>(null);
  const [reply, setReply] = React.useState<PatientRequest | null>(null), [text, setText] = React.useState("");
  const tr = (id?: string) => db.treatments.find((x) => x.id === id)?.name ?? "Appointment", doc = (id?: string) => db.staff.find((x) => x.id === id)?.name ?? "Any suitable dentist";
  const appts = patientAppts(db, p.id), up = appts.filter((a) => isOpen(a) && a.date >= t), past = appts.filter((a) => !up.includes(a)).reverse();
  const reqs = db.requests.filter((r) => r.patientId === p.id).reverse();
  // Once booked, a request is shown as the appointment itself.
  const asks = reqs.filter((r) => r.kind === "Appointment" && ["New", "Declined"].includes(r.status)), msgs = reqs.filter((r) => r.kind === "Message");
  const bills = db.invoices.filter((i) => i.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date)), due = patientBalance(db, p.id);
  const rx = db.prescriptions.filter((x) => x.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const next = up[0];
  const row = "flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4";
  const change = (a: (typeof appts)[number]) => setMsg({ subject: "Change or cancel an appointment", text: `About my ${tr(a.treatmentId)} on ${fmtDate(a.date)} at ${fmtTime(a.time)}: ` });
  return (
    <div className="flex-1 bg-canvas px-4 py-8 sm:px-6"><div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-semibold">Hello, {p.name.split(" ")[0]}</h1><p className="mt-0.5 text-muted">Patient ID {p.id}</p></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setMsg({})}><MessageSquare />Message the clinic</Button><Button asChild><Link href="/clinic/book"><CalendarPlus />Request appointment</Link></Button></div></div>
      <div className="mt-6 grid gap-4 md:grid-cols-[1.7fr_1fr]">
        <Card className="p-5"><p className="text-[13px] text-muted">Next appointment</p>
          {next ? <><p className="mt-1.5 font-display text-lg font-semibold text-ink">{fmtLong(next.date)}, {fmtTime(next.time)}</p><p className="mt-0.5">{tr(next.treatmentId)} with {doc(next.dentistId)}</p><div className="mt-3 flex flex-wrap items-center gap-3"><StatusBadge status={next.status} /><span className="text-[13px] text-muted">{relativeDay(next.date)}</span>{["Scheduled", "Confirmed"].includes(next.status) && <button type="button" onClick={() => change(next)} className="text-[13px] font-medium text-teal-700 hover:underline">Ask to change or cancel</button>}</div></> : <p className="mt-1.5 text-ink">Nothing booked. {asks.some((r) => r.status === "New") ? "Your request is with reception." : "Request a time that suits you."}</p>}</Card>
        <Card className="p-5"><p className="text-[13px] text-muted">Balance to pay</p><p className="mt-1.5 text-lg font-semibold text-ink tabular-nums">{inr(due)}</p><p className="mt-0.5 text-[13px]">{due ? "Pay at reception. Online payment is not part of this demo." : "You are all paid up."}</p></Card>
      </div>
      <Card className="mt-5">
        <Tabs value={tab} onChange={setTab} className="px-3 pt-2" tabs={[{ value: "visits", label: "Appointments", count: up.length + asks.length }, { value: "messages", label: "Messages", count: msgs.length }, { value: "bills", label: "Bills", count: bills.length }, { value: "prescriptions", label: "Prescriptions", count: rx.length }]} />
        {tab === "visits" && <>
          {asks.length > 0 && <><CardHead title="Requests" hint="Not booked until the clinic confirms" /><ul className="divide-y border-t">{asks.map((r) => <li key={r.id} className={row}><div className="min-w-0 flex-1 basis-56"><p className="font-medium text-ink">{tr(r.treatmentId)}</p><p className="text-[13px]">{r.date && `${fmtDate(r.date)} at ${fmtTime(r.time!)}`} · {doc(r.dentistId)}</p>{r.replies.at(-1) && <p className="mt-1 text-[13px]">Clinic: {r.replies.at(-1)!.text}</p>}</div><StatusBadge status={r.status === "New" ? "Waiting for clinic" : r.status} />{r.status === "New" ? <Button size="sm" variant="outline" onClick={() => confirm({ title: "Withdraw this request?", body: "The clinic will no longer see it as waiting.", action: "Withdraw request", danger: true, onConfirm: () => { actions.patch("requests", r.id, { status: "Withdrawn" }); toast.success("Request withdrawn"); } })}>Withdraw</Button> : <Button asChild size="sm" variant="outline"><Link href={`/clinic/book?treatment=${r.treatmentId}&dentist=${r.dentistId ?? ""}`}>Choose another time</Link></Button>}</li>)}</ul></>}
          <CardHead title="Upcoming" className={asks.length ? "border-t" : ""} />
          {up.length ? <ul className="divide-y border-t">{up.map((a) => <li key={a.id} className={row}><div className="min-w-0 flex-1 basis-56"><p className="font-medium text-ink">{tr(a.treatmentId)}</p><p className="text-[13px]">{fmtDate(a.date)} at {fmtTime(a.time)} · {doc(a.dentistId)}</p></div><StatusBadge status={a.status} /></li>)}</ul> : <div className="border-t"><Empty icon={CalendarClock} title="No upcoming appointments" /></div>}
          {past.length > 0 && <><CardHead title="Past visits" className="border-t" /><ul className="divide-y border-t">{past.slice(0, 15).map((a) => <li key={a.id} className={row}><div className="min-w-0 flex-1 basis-56"><p className="font-medium text-ink">{tr(a.treatmentId)}</p><p className="text-[13px]">{fmtDate(a.date)} · {doc(a.dentistId)}</p></div><StatusBadge status={a.status} /></li>)}</ul></>}
        </>}
        {tab === "messages" && (msgs.length ? <ul className="divide-y">{msgs.map((r) => <li key={r.id} className="px-5 py-5"><div className="mb-3 flex items-center justify-between gap-3"><p className="font-medium text-ink">{r.subject}</p><StatusBadge status={r.status === "New" ? "Waiting for clinic" : r.status} /></div><RequestThread r={r} side="patient" /><Button size="sm" variant="outline" className="mt-3" onClick={() => { setReply(r); setText(""); }}>Reply</Button></li>)}</ul> : <Empty icon={MessageSquare} title="No messages yet" body="Ask about treatment, prices or an appointment." action={<Button variant="outline" onClick={() => setMsg({})}>Message the clinic</Button>} />)}
        {tab === "bills" && (bills.length ? <ul className="divide-y">{bills.map((i) => { const x = totals(i); return <li key={i.id} className={row}><div className="min-w-0 flex-1 basis-56"><p className="font-medium text-ink">{i.items.map((y) => y.description).join(", ")}</p><p className="text-[13px] text-muted">{i.id} · {fmtDate(i.date)}</p></div><p className="text-right text-ink tabular-nums">{inr(x.total)}{x.balance > 0 && <span className="block text-xs text-bad">{inr(x.balance)} due</span>}</p><StatusBadge status={x.status} /></li>; })}</ul> : <Empty icon={FileText} title="No bills yet" />)}
        {tab === "prescriptions" && (rx.length ? <ul className="divide-y">{rx.map((x) => <li key={x.id} className="px-5 py-5"><p className="font-medium text-ink">{fmtDate(x.date)} · {doc(x.dentistId)}</p>{x.sample && <p className="text-xs text-warn">Sample prescription. Not valid for dispensing.</p>}<ul className="mt-3 space-y-2.5">{x.medicines.map((m, k) => <li key={k}><p className="text-ink">{m.name}</p><p className="text-[13px] text-muted">{[m.dosage, m.frequency, m.duration, m.instructions].filter(Boolean).join(" · ")}</p></li>)}</ul>{x.advice && <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-[13px]">{x.advice}</p>}</li>)}</ul> : <Empty icon={Pill} title="No prescriptions yet" />)}
      </Card>
      <Dialog open={!!msg} onClose={() => setMsg(null)} title="Message the clinic" description="For severe pain, swelling or bleeding, call the clinic instead.">{msg && <ContactForm {...msg} onCancel={() => setMsg(null)} onSent={() => { setMsg(null); setTab("messages"); toast.success("Message received by the clinic"); }} />}</Dialog>
      <Dialog open={!!reply} onClose={() => setReply(null)} title="Reply to the clinic" description={reply?.subject} footer={<><Button variant="outline" onClick={() => setReply(null)}>Cancel</Button><Button disabled={!text.trim()} onClick={() => { actions.replyRequest(reply!.id, "patient", text.trim()); setReply(null); toast.success("Reply received by the clinic"); }}>Send reply</Button></>}><Textarea aria-label="Your reply" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} /></Dialog>
    </div></div>
  );
}
