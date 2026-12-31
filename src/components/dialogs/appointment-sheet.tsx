"use client";
import { CalendarClock, Check, ClipboardPlus, IndianRupee, MessageCircle, Phone, UserRound, XCircle } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { Avatar, Badge, Button, Detail, Dialog, Field, Select, StatusBadge, Textarea } from "@/components/ui/base";
import { ageOn, fmtLong, fmtTime, fromMin, toMin } from "@/lib/date";
import { findConflict, isOpen } from "@/lib/domain";
import { actions, openUI, useCan, useDB, useStore, useUI } from "@/lib/store";
import type { AppointmentStatus } from "@/lib/types";
import { cn, fmtPhone } from "@/lib/utils";

const FLOW: AppointmentStatus[] = ["Scheduled", "Confirmed", "Checked-in", "In progress", "Completed"];
const NEXT_LABEL: Partial<Record<AppointmentStatus, string>> = { Scheduled: "Confirm appointment", Confirmed: "Check in patient", "Checked-in": "Start treatment", "In progress": "Mark completed" };
export function changeStatus(id: string, status: AppointmentStatus, name: string) {
  const db = useStore.getState().db;
  const a = db.appointments.find((x) => x.id === id);
  // A cancelled slot may have been given away, so check before reviving it.
  if (a && ["Cancelled", "No-show"].includes(a.status) && !["Cancelled", "No-show"].includes(status)) {
    const clash = findConflict(db, { ...a, excludeId: a.id });
    if (clash) return void toast.error("That slot is taken now", { description: clash });
  }
  actions.setAppointmentStatus(id, status);
  toast.success(`${name}: ${status.toLowerCase()}`);
}
export function AppointmentSheet() {
  const id = useUI((s) => s.appointment);
  const db = useDB();
  const can = useCan();
  const [cancelling, setCancelling] = React.useState(false);
  const [reason, setReason] = React.useState("Patient asked to cancel");
  const [other, setOther] = React.useState("");
  const a = db.appointments?.find((x) => x.id === id);
  const p = db.patients?.find((x) => x.id === a?.patientId);
  const close = () => { setCancelling(false); openUI({ appointment: null }); };
  if (!a || !p) return null;
  const t = db.treatments.find((x) => x.id === a.treatmentId), d = db.staff.find((x) => x.id === a.dentistId);
  const step = FLOW.indexOf(a.status);
  const hasRecord = db.records.some((r) => r.appointmentId === a.id);
  return (
    <Dialog side open onClose={close} title={t?.name ?? "Appointment"} description={`${fmtLong(a.date)}, ${fmtTime(a.time)} to ${fmtTime(fromMin(toMin(a.time) + a.duration))}`}
      footer={cancelling ? <><Button variant="outline" onClick={() => setCancelling(false)}>Keep appointment</Button><Button variant="danger" onClick={() => { actions.setAppointmentStatus(a.id, "Cancelled", reason === "Other" ? other || "Other" : reason); setCancelling(false); toast.success("Appointment cancelled", { description: "The slot is free to book again." }); }}>Cancel appointment</Button></>
        : isOpen(a) ? <Button className="w-full" onClick={() => changeStatus(a.id, FLOW[step + 1], p.name)}><Check />{NEXT_LABEL[a.status]}</Button>
        : a.status !== "Completed" ? <Button className="w-full" onClick={() => { close(); openUI({ booking: { editId: a.id } }); }}><CalendarClock />Book a new time</Button> : undefined}>
      <div className="flex items-center gap-3">
        <Avatar name={p.name} photo={p.photo} size={48} />
        <div className="min-w-0 flex-1"><p className="truncate font-display text-base font-semibold text-ink">{p.name}</p><p className="text-[13px] text-muted">{p.id} · {ageOn(p.dob)} yrs · {p.gender}</p></div>
        <Button asChild size="sm" variant="outline"><Link href={`/patients/view?id=${p.id}`} onClick={close}><UserRound />Profile</Link></Button>
      </div>
      {p.alerts.length > 0 && <ul className="mt-4 space-y-1 rounded-xl bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad">{p.alerts.map((x) => <li key={x}>{x}</li>)}</ul>}
      {step >= 0 ? (
        <ol className="mt-6 flex" aria-label="Visit progress">
          {FLOW.map((s, i) => (
            <li key={s} className="flex flex-1 flex-col items-center text-center">
              <div className="flex w-full items-center"><span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : i <= step ? "bg-teal-500" : "bg-line")} /><span className={cn("flex size-6 items-center justify-center rounded-full border-2 text-[11px]", i <= step ? "border-teal-600 bg-teal-600 text-white" : "border-line bg-white text-muted")}>{i <= step ? <Check className="size-3.5" /> : i + 1}</span><span className={cn("h-0.5 flex-1", i === 4 ? "bg-transparent" : i < step ? "bg-teal-500" : "bg-line")} /></div>
              <span className={cn("mt-1.5 text-[11px]", i === step ? "font-semibold text-ink" : "text-muted")}>{s}</span>
            </li>
          ))}
        </ol>
      ) : <div className="mt-5 flex items-center gap-2"><StatusBadge status={a.status} />{a.cancelReason && <span className="text-[13px] text-muted">{a.cancelReason}</span>}</div>}
      {cancelling ? (
        <div className="mt-6 space-y-3">
          <Field label="Reason for cancelling"><Select value={reason} onChange={(e) => setReason(e.target.value)}>{["Patient asked to cancel", "Patient unwell", "Dentist unavailable", "Booked by mistake", "Other"].map((x) => <option key={x}>{x}</option>)}</Select></Field>
          {reason === "Other" && <Field label="Details"><Textarea value={other} onChange={(e) => setOther(e.target.value)} /></Field>}
        </div>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border p-4">
            <Detail label="Dentist">{d?.name}</Detail><Detail label="Duration">{a.duration} minutes</Detail>
            <Detail label="Mobile"><span className="inline-flex items-center gap-1.5 tabular-nums"><Phone className="size-3.5 text-muted" />{fmtPhone(p.phone)}</span></Detail>
            <Detail label="Email">{p.email}</Detail><Detail label="Notes" className="col-span-2">{a.notes || "No notes added"}</Detail>
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {isOpen(a) && <Button variant="outline" onClick={() => { close(); openUI({ booking: { editId: a.id } }); }}><CalendarClock />Reschedule</Button>}
            <Button variant="outline" onClick={() => openUI({ message: { patientId: p.id, templateId: a.status === "Completed" ? "M4" : "M2" } })}><MessageCircle />Message</Button>
            {can("treatment-plans") && (hasRecord ? <Badge tone="green" className="justify-center rounded-lg">Clinical record added</Badge> : (a.status === "Completed" || a.status === "In progress") && <Button variant="outline" onClick={() => { close(); openUI({ record: { patientId: p.id, appointmentId: a.id } }); }}><ClipboardPlus />Add record</Button>)}
            {can("billing") && a.status === "Completed" && <Button asChild variant="outline"><Link href={`/billing/new?patient=${p.id}&treatment=${a.treatmentId}&dentist=${a.dentistId}`} onClick={close}><IndianRupee />Create invoice</Link></Button>}
          </div>
          <div className="mt-5 border-t pt-4">
            <Field label="Set status directly" hint="Use this to correct a mistake."><Select value={a.status} onChange={(e) => { const s = e.target.value as AppointmentStatus; if (s === "Cancelled") setCancelling(true); else changeStatus(a.id, s, p.name); }}>{[...FLOW, "Cancelled", "No-show"].map((s) => <option key={s}>{s}</option>)}</Select></Field>
            {isOpen(a) && <div className="mt-3 flex gap-2"><Button size="sm" variant="ghost" onClick={() => changeStatus(a.id, "No-show", p.name)}>Mark as no-show</Button><Button size="sm" variant="dangerGhost" onClick={() => setCancelling(true)}><XCircle />Cancel appointment</Button></div>}
          </div>
        </>
      )}
    </Dialog>
  );
}
