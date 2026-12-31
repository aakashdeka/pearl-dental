"use client";
import { ExternalLink, Info } from "lucide-react";
import * as React from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PatientPicker } from "@/components/patient-picker";
import { Button, Dialog, Field, Input, Select, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, today } from "@/lib/date";
import { fillTemplate, parseTeeth, totals } from "@/lib/domain";
import { cleanPhone, useZodForm, zDate, zNum, zText } from "@/lib/form";
import { actions, openUI, useDB, useUI, useUser } from "@/lib/store";
import type { PaymentMethod, ToothCondition } from "@/lib/types";
import { inr, uid } from "@/lib/utils";

/* ---------- Record payment ---------- */
export function PaymentDialog() {
  const s = useUI((x) => x.payment);
  return s ? <PaymentInner key={s.invoiceId} id={s.invoiceId} /> : null;
}
function PaymentInner({ id }: { id: string }) {
  const db = useDB();
  const inv = db.invoices.find((i) => i.id === id)!;
  const t = totals(inv);
  const close = () => openUI({ payment: null });
  const schema = z.object({ amount: zNum(1, "Enter an amount").max(t.balance, `The balance due is ${inr(t.balance)}`), method: z.string(), reference: z.string(), date: zDate });
  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useZodForm(schema, { amount: t.balance, method: db.settings.paymentMethods[0] ?? "Cash", reference: "", date: today() });
  const amount = watch("amount") || 0;
  const submit = handleSubmit((v) => {
    const e = actions.addPayment(id, { amount: v.amount, method: v.method as PaymentMethod, reference: v.reference || undefined, date: v.date });
    if (e) return void toast.error(e);
    toast.success(`${inr(v.amount)} recorded`, { description: v.amount >= t.balance ? `${id} is fully paid` : `${inr(t.balance - v.amount)} still due on ${id}` });
    close();
  });
  return (
    <Dialog open onClose={close} title="Record payment" description={`${id} · ${db.patients.find((p) => p.id === inv.patientId)?.name}`} footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit}>Record {amount > 0 ? inr(amount) : "payment"}</Button></>}>
      <div className="mb-5 grid grid-cols-3 rounded-xl border bg-soft/60 py-3 text-center">{[["Total", t.total], ["Paid", t.paid], ["Balance due", t.balance]].map(([l, v]) => <div key={l}><p className="text-xs text-muted">{l}</p><p className="font-semibold text-ink tabular-nums">{inr(v as number)}</p></div>)}</div>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div>
          <Field label="Amount (₹)" required error={errors.amount?.message}><Input type="number" inputMode="decimal" {...register("amount", { valueAsNumber: true })} /></Field>
          <div className="mt-1.5 flex gap-1.5"><Button size="sm" variant="soft" className="h-6 px-2 text-xs" onClick={() => setValue("amount", Math.round(t.balance / 2), { shouldValidate: true })}>Half</Button><Button size="sm" variant="soft" className="h-6 px-2 text-xs" onClick={() => setValue("amount", t.balance, { shouldValidate: true })}>Full balance</Button></div>
        </div>
        <Controller control={control} name="date" render={({ field }) => <Field label="Date" required error={errors.date?.message}><DatePicker value={field.value} onChange={field.onChange} max={today()} min={inv.date} /></Field>} />
        <Field label="Payment method"><Select {...register("method")}>{db.settings.paymentMethods.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Reference" hint="UPI or card reference, optional"><Input {...register("reference")} /></Field>
      </form>
    </Dialog>
  );
}

/* ---------- WhatsApp click-to-chat ---------- */
export function MessageDialog() {
  const s = useUI((x) => x.message);
  return s ? <MessageInner key={s.patientId + s.templateId} {...s} /> : null;
}
const WA_NUMBER = /^[6-9]\d{9}$/;
function MessageInner({ patientId, templateId }: { patientId: string; templateId?: string }) {
  const db = useDB();
  const p = db.patients.find((x) => x.id === patientId)!;
  const [tpl, setTpl] = React.useState(templateId ?? db.templates[0].id);
  const fill = (id: string) => fillTemplate(db.templates.find((t) => t.id === id)?.body ?? "", db, patientId, id === "M4" ? "last" : "next");
  const [text, setText] = React.useState(() => fill(tpl));
  // Sample patients have invented numbers that could belong to a stranger, so they are never pre-addressed.
  const [phone, setPhone] = React.useState(p.sample ? "" : p.phone);
  const n = cleanPhone(phone);
  const bad = !!phone && !WA_NUMBER.test(n);
  const close = () => openUI({ message: null });
  const open = () => { window.open(`https://wa.me/${phone ? `91${n}` : ""}?text=${encodeURIComponent(text)}`, "_blank", "noopener"); toast("WhatsApp opened in a new tab", { description: "Nothing is sent until you press send there." }); close(); };
  return (
    <Dialog open onClose={close} title={`Message ${p.name}`} description="Prepares the text and opens WhatsApp. You press send yourself." footer={<><Button variant="outline" onClick={() => { navigator.clipboard.writeText(text).then(() => toast.success("Message copied"), () => toast.error("Could not copy. Select the text and copy it.")); }}>Copy text</Button><Button disabled={bad || !text.trim()} onClick={open}>Open WhatsApp<ExternalLink /></Button></>}>
      <div className="space-y-4">
        <Field label="Template"><Select value={tpl} onChange={(e) => { setTpl(e.target.value); setText(fill(e.target.value)); }}>{db.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
        <Field label="Message"><Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <Field label="WhatsApp number" error={bad ? "Enter a 10-digit Indian mobile number" : undefined} hint={p.sample ? "This is a sample patient with an invented number. Leave blank to choose a contact in WhatsApp, or enter your own number to try it." : undefined}><Input inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Choose in WhatsApp" /></Field>
        <p className="flex gap-2 rounded-lg bg-navy-50 px-3 py-2.5 text-[13px] text-[#23478c]"><Info className="mt-0.5 size-4 shrink-0" />Automatic sending needs the WhatsApp Business API, which is not connected in this demo.</p>
      </div>
    </Dialog>
  );
}

/* ---------- New follow-up ---------- */
export function FollowUpDialog() {
  const s = useUI((x) => x.followUp);
  return s ? <FollowUpInner key={s.patientId ?? "new"} patientId={s.patientId} /> : null;
}
const fuSchema = z.object({ patientId: z.string().min(1, "Select a patient"), dentistId: z.string(), type: z.enum(["Post-treatment", "Routine check-up", "Treatment plan", "Payment"]), dueDate: zDate, reason: zText("a reason", 3) });
function FollowUpInner({ patientId }: { patientId?: string }) {
  const db = useDB();
  const close = () => openUI({ followUp: null });
  const dentists = db.staff.filter((s) => s.kind === "Dentist");
  const { register, control, handleSubmit, setValue, formState: { errors } } = useZodForm(fuSchema, { patientId: patientId ?? "", dentistId: dentists[0]?.id ?? "", type: "Post-treatment", dueDate: addDays(today(), 7), reason: "" });
  const submit = handleSubmit((v) => { actions.save("followUps", { ...v, id: uid("F"), status: "Pending", notes: [] }); toast.success("Follow-up scheduled"); close(); });
  return (
    <Dialog open onClose={close} title="Schedule follow-up" footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit}>Schedule follow-up</Button></>}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={errors.patientId?.message} className="sm:col-span-2"><PatientPicker value={field.value} onChange={field.onChange} /></Field>} />
        <Field label="Type"><Select {...register("type")}>{fuSchema.shape.type.options.map((x) => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Dentist"><Select {...register("dentistId")}>{dentists.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <div className="sm:col-span-2">
          <Controller control={control} name="dueDate" render={({ field }) => <Field label="Due date" required error={errors.dueDate?.message}><DatePicker value={field.value} onChange={field.onChange} min={today()} /></Field>} />
          <div className="mt-1.5 flex flex-wrap gap-1.5">{([["Tomorrow", 1], ["1 week", 7], ["1 month", 30], ["6 months", 182]] as const).map(([l, n]) => <Button key={l} size="sm" variant="soft" className="h-6 px-2 text-xs" onClick={() => setValue("dueDate", addDays(today(), n), { shouldValidate: true })}>{l}</Button>)}</div>
        </div>
        <Field label="Reason" required error={errors.reason?.message} className="sm:col-span-2"><Textarea rows={2} placeholder="What should staff check or discuss?" {...register("reason")} /></Field>
      </form>
    </Dialog>
  );
}

/* ---------- Treatment record ---------- */
export function RecordDialog() {
  const s = useUI((x) => x.record);
  return s ? <RecordInner key={JSON.stringify(s)} {...s} /> : null;
}
export const zTeeth = z.string().refine((s) => parseTeeth(s).bad.length === 0, "Use FDI numbers such as 16, 36 or 54");
const recSchema = z.object({ patientId: z.string().min(1, "Select a patient"), dentistId: z.string(), treatmentId: z.string().min(1, "Select a treatment"), date: zDate, teeth: zTeeth, notes: zText("clinical notes", 5), status: z.enum(["Completed", "In progress"]), cost: zNum(), chart: z.boolean() });
const CHART_AS: Record<string, ToothCondition> = { T04: "Root canal treated", T05: "Filled", T06: "Missing", T07: "Crown" };
function RecordInner({ patientId, appointmentId }: { patientId?: string; appointmentId?: string }) {
  const db = useDB();
  const user = useUser();
  const a = db.appointments.find((x) => x.id === appointmentId);
  const dentists = db.staff.filter((s) => s.kind === "Dentist");
  const close = () => openUI({ record: null });
  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useZodForm(recSchema, {
    patientId: patientId ?? "", dentistId: a?.dentistId ?? dentists.find((d) => d.id === user?.staffId)?.id ?? dentists[0]?.id ?? "", treatmentId: a?.treatmentId ?? "", date: a?.date ?? today(), teeth: "", notes: "", status: "Completed",
    cost: db.treatments.find((t) => t.id === a?.treatmentId)?.price ?? 0, chart: true,
  });
  const [tid, teeth, status, chart] = watch(["treatmentId", "teeth", "status", "chart"]);
  const as = CHART_AS[tid];
  const canChart = as && status === "Completed" && parseTeeth(teeth).teeth.length > 0;
  const submit = handleSubmit((v) => {
    const { chart: _c, teeth: txt, ...rest } = v;
    actions.addRecord({ ...rest, teeth: parseTeeth(txt).teeth, appointmentId, planId: a?.planId }, canChart && chart ? as : undefined);
    toast.success("Treatment record saved", { description: canChart && chart ? `Tooth chart updated to ${as.toLowerCase()}` : undefined });
    close();
  });
  return (
    <Dialog open onClose={close} title="Add treatment record" className="sm:max-w-xl" footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit}>Save record</Button></>}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={errors.patientId?.message} className="sm:col-span-2"><PatientPicker value={field.value} onChange={field.onChange} disabled={!!appointmentId} /></Field>} />
        <Field label="Treatment" required error={errors.treatmentId?.message}><Select {...register("treatmentId", { onChange: (e) => setValue("cost", db.treatments.find((t) => t.id === e.target.value)?.price ?? 0) })}><option value="">Select a treatment</option>{db.treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
        <Field label="Dentist"><Select {...register("dentistId")}>{dentists.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        <Controller control={control} name="date" render={({ field }) => <Field label="Date" required error={errors.date?.message}><DatePicker value={field.value} onChange={field.onChange} max={today()} /></Field>} />
        <Field label="Status"><Select {...register("status")}><option>Completed</option><option>In progress</option></Select></Field>
        <Field label="Teeth" error={errors.teeth?.message} hint="FDI numbers separated by commas"><Input placeholder="e.g. 36, 46" {...register("teeth")} /></Field>
        <Field label="Cost (₹)" error={errors.cost?.message}><Input type="number" {...register("cost", { valueAsNumber: true })} /></Field>
        <Field label="Clinical notes" required error={errors.notes?.message} className="sm:col-span-2"><Textarea placeholder="Findings, procedure and advice given" {...register("notes")} /></Field>
        {canChart && <label className="flex items-center gap-2.5 text-[13px] text-ink sm:col-span-2"><input type="checkbox" className="size-4 accent-teal-600" {...register("chart")} />Update the dental chart to “{as}” for these teeth</label>}
      </form>
    </Dialog>
  );
}
