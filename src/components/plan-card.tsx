"use client";
import { CalendarPlus, Check, CheckCircle2, Circle, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { fmtDate, today } from "@/lib/date";
import { actions, openUI, useDB } from "@/lib/store";
import type { PlanStatus, TreatmentPlan } from "@/lib/types";
import { cn, inr, pct, sum } from "@/lib/utils";
import { PLAN_STATUSES } from "./dialogs/plan";
import { Avatar, Badge, Button, Card, confirm, Menu, Select, StatusBadge } from "./ui/base";

export const planProgress = (p: TreatmentPlan) => {
  if (p.status === "Completed") return 100;
  const n = p.visits.length || p.items.length;
  return pct(p.visits.length ? p.visits.filter((v) => v.status === "Completed").length : p.items.filter((i) => i.done).length, n);
};
export function PlanCard({ plan, editable, showPatient }: { plan: TreatmentPlan; editable: boolean; showPatient?: boolean }) {
  const db = useDB();
  const p = db.patients.find((x) => x.id === plan.patientId), d = db.staff.find((x) => x.id === plan.dentistId);
  const visits = [...plan.visits].sort((a, b) => a.date.localeCompare(b.date));
  const setStatus = (status: PlanStatus) => { actions.patch("plans", plan.id, { status }); toast.success(`Plan marked ${status.toLowerCase()}`); };
  const toggle = (id: string) => actions.patch("plans", plan.id, { items: plan.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) });
  const toggleVisit = (id: string) => actions.patch("plans", plan.id, { visits: plan.visits.map((v) => (v.id === id ? { ...v, status: v.status === "Completed" ? "Planned" : "Completed" } : v)) });
  const closed = plan.status === "Completed" || plan.status === "Cancelled";
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3 p-5">
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold">{plan.title}</h3>{(plan.priority === "Urgent" || plan.priority === "High") && <Badge tone={plan.priority === "Urgent" ? "red" : "amber"}>{plan.priority} priority</Badge>}</div>
          <p className="mt-0.5 text-[13px] text-muted">{d?.name} · Created {fmtDate(plan.createdOn)} · Starts {fmtDate(plan.plannedDate)}</p>
          {showPatient && p && <Link href={`/patients/view?id=${p.id}&tab=records`} className="mt-2.5 inline-flex items-center gap-2 text-[13px] font-medium text-ink hover:text-teal-700"><Avatar name={p.name} photo={p.photo} size={24} />{p.name}</Link>}
        </div>
        <div className="flex items-center gap-2">
          {editable ? <Select aria-label="Plan status" wrapClass="w-56" className="h-9 text-[13px] font-medium" value={plan.status} onChange={(e) => setStatus(e.target.value as PlanStatus)}>{PLAN_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select> : <StatusBadge status={plan.status} />}
          {editable && <Menu trigger={<Button variant="ghost" size="iconSm" aria-label="Plan actions"><MoreHorizontal /></Button>} items={[{ label: "Edit plan", icon: Pencil, onSelect: () => openUI({ plan: { editId: plan.id } }) }, { label: "Delete plan", icon: Trash2, danger: true, onSelect: () => confirm({ title: "Delete this treatment plan?", body: `“${plan.title}” will be removed. Appointments and records stay in place.`, action: "Delete plan", danger: true, onConfirm: () => { actions.remove("plans", plan.id); toast.success("Treatment plan deleted"); } }) }]} />}
        </div>
      </div>
      <p className="px-5 pb-4 text-sm">{plan.observations}</p>
      {visits.length > 0 && (
        <div className="scroll-thin overflow-x-auto border-y bg-[#fafcfc] px-5 py-5">
          <ol className="flex min-w-max sm:min-w-0">
            {visits.map((v, i) => {
              const done = v.status === "Completed", next = !done && visits.findIndex((x) => x.status !== "Completed") === i && !closed;
              const appt = db.appointments.find((a) => a.id === v.appointmentId);
              return (
                <li key={v.id} className="relative w-44 shrink-0 pr-4 sm:w-auto sm:flex-1 sm:shrink">
                  {i < visits.length - 1 && <span className={cn("absolute top-[13px] left-7 h-0.5 w-[calc(100%-1.75rem)]", done ? "bg-teal-500" : "bg-line")} />}
                  <button type="button" disabled={!editable} aria-label={`Mark ${v.title} as ${done ? "planned" : "completed"}`} onClick={() => toggleVisit(v.id)} className={cn("relative flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold", done ? "border-teal-600 bg-teal-600 text-white" : next ? "border-teal-600 bg-white text-teal-700 ring-4 ring-teal-100" : "border-line bg-white text-muted")}>{done ? <Check className="size-4" /> : i + 1}</button>
                  <p className="mt-2.5 text-[13px] leading-snug font-medium text-ink">{v.title}</p>
                  <p className="text-xs text-muted tabular-nums">{fmtDate(v.date)}{v.date === today() && !done ? " · Today" : ""}</p>
                  {v.notes && <p className="mt-1 text-xs">{v.notes}</p>}
                  {!done && !closed && (appt ? <button type="button" className="mt-1.5 text-xs font-medium text-teal-700 hover:underline" onClick={() => openUI({ appointment: appt.id })}>{appt.status} at {appt.time}</button>
                    : <button type="button" className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline" onClick={() => openUI({ booking: { patientId: plan.patientId, dentistId: plan.dentistId, treatmentId: plan.items.find((x) => !x.done)?.treatmentId, planId: plan.id, visitId: v.id, date: v.date > today() ? v.date : undefined } })}><CalendarPlus className="size-3.5" />Book visit</button>)}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <ul className="divide-y px-5">
        {plan.items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-3 text-sm">
            <button type="button" disabled={!editable} onClick={() => toggle(i.id)} aria-label={i.done ? "Mark treatment as not done" : "Mark treatment as done"} className={i.done ? "text-good" : "text-[#b7c3c9] hover:text-teal-600"}>{i.done ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}</button>
            <span className="min-w-0 flex-1"><span className="font-medium text-ink">{db.treatments.find((t) => t.id === i.treatmentId)?.name}</span>{i.teeth.length > 0 && <Badge tone="blue" className="ml-2">Tooth {i.teeth.join(", ")}</Badge>}{i.description && <span className="block text-[13px] text-muted">{i.description}</span>}</span>
            <span className="text-ink tabular-nums">{inr(i.cost)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-4 border-t px-5 py-3.5 text-[13px]"><div className="flex max-w-56 flex-1 items-center gap-2.5"><div className="h-1.5 flex-1 rounded-full bg-soft"><div className="h-full rounded-full bg-teal-500 transition-[width]" style={{ width: `${planProgress(plan)}%` }} /></div><span className="tabular-nums">{planProgress(plan)}%</span></div><span className="ml-auto">Estimate <b className="font-semibold text-ink tabular-nums">{inr(sum(plan.items, (i) => i.cost))}</b></span></div>
    </Card>
  );
}
