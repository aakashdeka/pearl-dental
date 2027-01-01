"use client";
import { CalendarX2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { Controller } from "react-hook-form";
import { z } from "zod";
import { Button, Card, Detail, Field, Input, Select, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, fmtLong, fmtTime, today } from "@/lib/date";
import { activeDentists, nextOpenDate, openTimes } from "@/lib/domain";
import { cleanPhone, useZodForm, zDate, zEmailOpt, zPhone, zText } from "@/lib/form";
import { actions, useDB, usePatient, useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";

const schema = z.object({ name: zText("your name", 2), phone: zPhone, email: zEmailOpt, treatmentId: z.string().min(1, "Choose a treatment"), dentistId: z.string(), date: zDate, time: z.string().min(1, "Choose a time"), text: z.string().max(1000, "Keep it under 1,000 characters") });
export default function RequestAppointment() {
  const sp = useSearchParams(), p = usePatient();
  // A new sign-in or a new link starts the form again with the right details.
  return <Form key={`${p?.id}${sp}`} />;
}
function Form() {
  const db = useDB(), p = usePatient(), sp = useSearchParams();
  const [sent, setSent] = React.useState<{ id: string; treatment: string; dentist: string; when: string } | null>(null);
  const treatments = db.treatments.filter((t) => t.active), dentists = activeDentists(db);
  const t0 = treatments.find((t) => t.id === sp.get("treatment"))?.id ?? treatments[0]?.id ?? "", d0 = dentists.find((d) => d.id === sp.get("dentist"))?.id ?? "";
  const asked = sp.get("date") ?? "";
  const { register, control, handleSubmit, watch, setValue, setError, formState: { errors } } = useZodForm(schema, {
    name: p?.name ?? "", phone: p?.phone ?? "", email: p?.email ?? "", treatmentId: t0, dentistId: d0, text: "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked >= today() ? asked : nextOpenDate(db, { treatmentId: t0, dentistId: d0 || undefined, patientId: p?.id }) ?? today(), time: sp.get("time") ?? "",
  });
  const [treatmentId, dentistId, date, time] = watch(["treatmentId", "dentistId", "date", "time"]);
  const q = { treatmentId, dentistId: dentistId || undefined, patientId: p?.id };
  const times = date ? openTimes(db, { ...q, date }) : [];
  const gone = !!time && !!date && !times.some((s) => s.time === time);
  const jump = () => { const d = nextOpenDate(db, q, date && date > today() ? date : today()); if (d) { setValue("date", d, { shouldValidate: true }); setValue("time", ""); } };
  const submit = handleSubmit((v) => {
    const fresh = useStore.getState().db;
    if (!openTimes(fresh, { ...q, date: v.date }).some((s) => s.time === v.time)) return setError("time", { message: "That time has just been taken. Please choose another." });
    const id = actions.addRequest({ kind: "Appointment", subject: "Appointment request", ...(p ? { patientId: p.id, name: p.name, phone: p.phone, email: p.email, sample: p.sample } : { name: v.name, phone: cleanPhone(v.phone), email: v.email || undefined }), treatmentId: v.treatmentId, dentistId: v.dentistId || undefined, date: v.date, time: v.time, text: v.text });
    setSent({ id, treatment: treatments.find((t) => t.id === v.treatmentId)?.name ?? "", dentist: dentists.find((d) => d.id === v.dentistId)?.name ?? "Any suitable dentist", when: `${fmtLong(v.date)} at ${fmtTime(v.time)}` });
    window.scrollTo(0, 0);
  });
  const t = treatments.find((x) => x.id === treatmentId);
  if (sent) return (
    <div className="flex-1 bg-canvas px-4 py-10 sm:py-16"><Card className="mx-auto max-w-lg p-6 sm:p-8"><div role="status">
      <CheckCircle2 className="size-9 text-good" /><h1 className="mt-3 text-xl font-semibold">Request received</h1>
      <p className="mt-1.5">This is not a confirmed booking yet. {p ? "Reception will check the time and confirm it in your account." : "Reception will check the time and contact you on the number you gave."}</p>
      <dl className="mt-5 grid gap-4 rounded-xl bg-soft p-4 sm:grid-cols-2"><Detail label="Reference">{sent.id}</Detail><Detail label="Treatment">{sent.treatment}</Detail><Detail label="Preferred time">{sent.when}</Detail><Detail label="Dentist">{sent.dentist}</Detail></dl>
      <div className="mt-6 flex flex-wrap gap-2">{p ? <Button asChild><Link href="/clinic/account">Go to my account</Link></Button> : <Button asChild><Link href="/clinic">Back to the website</Link></Button>}<Button variant="outline" onClick={() => setSent(null)}>Make another request</Button></div>
    </div></Card></div>
  );
  return (
    <div className="flex-1 bg-canvas px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-semibold">Request an appointment</h1>
        <p className="mt-1.5 text-muted">Choose a time that is free now. Reception confirms it before it is booked.</p>
        <Card className="mt-6 p-5 sm:p-7">
          <form noValidate onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
            <Field label="Treatment" required error={errors.treatmentId?.message} hint={t && `From ${inr(t.price)}, about ${t.duration} minutes`}><Select {...register("treatmentId")}>{treatments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
            <Field label="Dentist"><Select {...register("dentistId")}><option value="">Any suitable dentist</option>{dentists.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.specialisation})</option>)}</Select></Field>
            <Controller control={control} name="date" render={({ field }) => <Field label="Date" required error={errors.date?.message}><DatePicker value={field.value} onChange={(v) => { field.onChange(v); setValue("time", ""); }} min={today()} max={addDays(today(), 60)} /></Field>} />
            <Controller control={control} name="time" render={({ field }) => (
              <fieldset className="sm:col-span-2"><legend className="mb-1.5 text-[13px] font-medium text-ink">Preferred time<span className="ml-0.5 text-bad" aria-hidden>*</span></legend>
                {times.length ? <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">{times.map((s) => <button key={s.time} type="button" aria-pressed={field.value === s.time} onClick={() => field.onChange(s.time)} className={cn("h-10 rounded-lg border text-[13px] tabular-nums transition-colors", field.value === s.time ? "border-teal-600 bg-teal-600 text-white" : "bg-white text-ink hover:border-teal-500 hover:bg-teal-50")}>{fmtTime(s.time)}</button>)}</div>
                  : <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-[13px]"><CalendarX2 className="size-5 text-muted" /><span className="flex-1">{date ? "No free times on this day." : "Choose a date to see free times."}</span><Button size="sm" variant="soft" onClick={jump}>Next available day</Button></div>}
                {(errors.time || (gone && times.length > 0)) && <p role="alert" className="mt-1.5 text-xs text-bad">{gone ? `${fmtTime(time)} is no longer free. Please choose another time.` : errors.time?.message}</p>}
              </fieldset>)} />
            <div className="border-t pt-5 sm:col-span-2">{p ? <p className="text-[13px]">Requesting as <b className="font-semibold text-ink">{p.name}</b> ({p.id})</p> : <p className="text-[13px]">Already a patient? <Link href={`/clinic/login?next=${encodeURIComponent(`/clinic/book?treatment=${treatmentId}&dentist=${dentistId}&date=${date}&time=${time}`)}`} className="font-medium text-teal-700 hover:underline">Sign in</Link> and skip these details.</p>}</div>
            {!p && <>
              <Field label="Your name" required error={errors.name?.message} className="sm:col-span-2"><Input autoComplete="name" {...register("name")} /></Field>
              <Field label="Mobile number" required error={errors.phone?.message}><Input inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...register("phone")} /></Field>
              <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
            </>}
            <Field label="Anything we should know?" error={errors.text?.message} className="sm:col-span-2"><Textarea rows={3} placeholder="Symptoms, or times that suit you better" {...register("text")} /></Field>
            <div className="sm:col-span-2"><Button type="submit" className="h-11 w-full sm:w-auto sm:px-6">Send request</Button></div>
          </form>
        </Card>
      </div>
    </div>
  );
}
