"use client";
import { AlertTriangle, CalendarX2 } from "lucide-react";
import * as React from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PatientPicker } from "@/components/patient-picker";
import { Button, Dialog, Field, Select, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { fmtLong, fmtTime, today } from "@/lib/date";
import { dayClosed, findConflict, getSlots, nextFreeDate } from "@/lib/domain";
import { useZodForm, zDate } from "@/lib/form";
import { actions, openUI, useDB, useUI, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const schema = z.object({
  patientId: z.string().min(1, "Select a patient"), dentistId: z.string().min(1, "Select a dentist"), treatmentId: z.string().min(1, "Select a treatment"),
  date: zDate, time: z.string().min(1, "Choose a time slot"), duration: z.number(), notes: z.string(),
});
export function BookingDialog() {
  const b = useUI((s) => s.booking);
  return b ? <Inner key={JSON.stringify(b)} b={b} /> : null;
}
function Inner({ b }: { b: NonNullable<ReturnType<typeof useUI.getState>["booking"]> }) {
  const db = useDB();
  const edit = db.appointments.find((a) => a.id === b.editId);
  const dentists = db.staff.filter((s) => s.kind === "Dentist" && s.status !== "Inactive");
  const firstDentist = b.dentistId ?? edit?.dentistId ?? dentists[0]?.id ?? "";
  const close = () => openUI({ booking: null });
  const { control, register, handleSubmit, watch, setValue, setError, formState: { errors } } = useZodForm(schema, {
    patientId: b.patientId ?? edit?.patientId ?? "", dentistId: firstDentist, treatmentId: b.treatmentId ?? edit?.treatmentId ?? "",
    date: b.date ?? (edit && edit.date >= today() ? edit.date : nextFreeDate(db, firstDentist, db.settings.defaultDuration)),
    time: b.time ?? (edit && edit.date >= today() ? edit.time : ""), duration: edit?.duration ?? db.treatments.find((t) => t.id === b.treatmentId)?.duration ?? db.settings.defaultDuration, notes: edit?.notes ?? b.notes ?? "",
  });
  const [patientId, dentistId, date, time, duration] = watch(["patientId", "dentistId", "date", "time", "duration"]);
  const q = { dentistId, date, duration, patientId, excludeId: edit?.id };
  const slots = getSlots(db, q);
  const closed = date && dentistId ? dayClosed(db, dentistId, date) : null;
  const conflict = time ? slots.find((s) => s.time === time)?.reason ?? (closed || findConflict(db, { ...q, time })) : null;
  const free = slots.filter((s) => !s.reason).length;
  const submit = handleSubmit((v) => {
    const fresh = useStore.getState().db;
    const c = findConflict(fresh, { ...v, excludeId: edit?.id }) ?? dayClosed(fresh, v.dentistId, v.date) ?? getSlots(fresh, { ...v, excludeId: edit?.id }).find((s) => s.time === v.time)?.reason;
    if (c) return setError("time", { message: c });
    const name = db.patients.find((p) => p.id === v.patientId)?.name;
    const when = `${fmtLong(v.date)} at ${fmtTime(v.time)}`;
    if (edit) { actions.reschedule(edit.id, v); toast.success("Appointment updated", { description: `${name}, ${when}`, action: { label: "Message", onClick: () => openUI({ message: { patientId: v.patientId, templateId: "M3" } }) } }); }
    else {
      const id = actions.addAppointment({ ...v, planId: b.planId, ...(b.requestId && { status: "Confirmed" as const }) });
      if (b.requestId) actions.patch("requests", b.requestId, { status: "Confirmed", appointmentId: id, patientId: v.patientId });
      if (b.planId) {
        const plan = fresh.plans.find((p) => p.id === b.planId);
        if (plan) actions.patch("plans", plan.id, { visits: plan.visits.map((x) => (x.id === b.visitId ? { ...x, appointmentId: id, date: v.date } : x)) });
      }
      if (b.followUpId) actions.noteFollowUp(b.followUpId, `Appointment booked for ${v.date.split("-").reverse().join("/")}.`, "Scheduled");
      toast.success("Appointment booked", { description: `${name}, ${when}`, action: { label: "Message", onClick: () => openUI({ message: { patientId: v.patientId, templateId: "M1" } }) } });
    }
    close();
  });
  return (
    <Dialog open onClose={close} title={edit ? "Reschedule appointment" : "Book appointment"} className="sm:max-w-2xl"
      footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit}>{edit ? "Save changes" : "Book appointment"}</Button></>}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={errors.patientId?.message} className="sm:col-span-2"><PatientPicker value={field.value} onChange={field.onChange} disabled={!!edit || !!b.requestId} /></Field>} />
        <Field label="Treatment" required error={errors.treatmentId?.message}>
          <Select {...register("treatmentId", { onChange: (e) => { const t = db.treatments.find((x) => x.id === e.target.value); if (t) { setValue("duration", t.duration); if (!b.dentistId && !edit) { const d = dentists.find((s) => s.specialisation === t.specialisation && s.status === "Active"); if (d && d.id !== dentistId) { setValue("dentistId", d.id); if (dayClosed(db, d.id, date)) setValue("date", nextFreeDate(db, d.id, t.duration)); } } } } })}>
            <option value="">Select a treatment</option>{db.treatments.filter((t) => t.active || t.id === edit?.treatmentId).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </Field>
        <Field label="Dentist" required error={errors.dentistId?.message}><Select {...register("dentistId")}>{dentists.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.specialisation})</option>)}</Select></Field>
        <Controller control={control} name="date" render={({ field }) => <Field label="Date" required error={errors.date?.message}><DatePicker value={field.value} onChange={field.onChange} min={today()} /></Field>} />
        <Controller control={control} name="duration" render={({ field }) => <Field label="Duration"><Select value={field.value} onChange={(e) => field.onChange(Number(e.target.value))}>{[...new Set([15, 30, 45, 60, 90, 120, field.value])].sort((x, y) => x - y).map((m) => <option key={m} value={m}>{m} minutes</option>)}</Select></Field>} />
        <Controller control={control} name="time" render={({ field }) => (
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 flex w-full justify-between text-[13px] font-medium text-ink"><span>Available slots<span className="ml-0.5 text-bad">*</span></span>{!closed && <span className="font-normal text-muted">{free} free on this day</span>}</legend>
            {closed || !free ? (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-[13px]"><CalendarX2 className="size-5 text-muted" /><span className="flex-1">{closed ?? "No free slots left on this day."}</span>
                <Button size="sm" variant="soft" onClick={() => { setValue("date", nextFreeDate(db, dentistId, duration, date > today() ? date : today())); setValue("time", ""); }}>Next available day</Button></div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                {slots.map((s) => <button key={s.time} type="button" disabled={!!s.reason} title={s.reason ?? undefined} aria-pressed={field.value === s.time} onClick={() => field.onChange(s.time)}
                  className={cn("h-9 rounded-lg border text-[13px] tabular-nums transition-colors", field.value === s.time ? "border-teal-600 bg-teal-600 text-white" : s.reason ? "cursor-not-allowed border-transparent bg-soft text-muted/60 line-through" : "bg-white text-ink hover:border-teal-500 hover:bg-teal-50")}>{fmtTime(s.time)}</button>)}
              </div>
            )}
            {(conflict || errors.time) && <p role="alert" className="mt-2 flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-[13px] text-bad"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{conflict ?? errors.time?.message}</p>}
          </fieldset>
        )} />
        <Field label="Notes" className="sm:col-span-2"><Textarea rows={2} placeholder="Reason for visit, preferences or reminders" {...register("notes")} /></Field>
      </form>
    </Dialog>
  );
}
