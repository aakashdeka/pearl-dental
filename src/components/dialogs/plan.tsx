"use client";
import { Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { Controller, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PatientPicker } from "@/components/patient-picker";
import { Button, Dialog, Field, Input, Select, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, today } from "@/lib/date";
import { parseTeeth } from "@/lib/domain";
import { useZodForm, zDate, zNum, zText } from "@/lib/form";
import { actions, openUI, useDB, useUI, useUser } from "@/lib/store";
import { inr, sum, uid } from "@/lib/utils";
import { zTeeth } from "./small";

export const PLAN_STATUSES = ["Proposed", "Awaiting patient approval", "Approved", "In progress", "Completed", "Cancelled"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;
const schema = z.object({
  patientId: z.string().min(1, "Select a patient"), dentistId: z.string(), title: zText("a plan title", 3), observations: zText("clinical observations", 5),
  priority: z.enum(PRIORITIES), status: z.enum(PLAN_STATUSES), plannedDate: zDate,
  items: z.array(z.object({ id: z.string(), treatmentId: z.string().min(1, "Select a treatment"), teeth: zTeeth, description: z.string(), cost: zNum(), done: z.boolean() })).min(1, "Add at least one treatment"),
  visits: z.array(z.object({ id: z.string(), title: zText("a visit title"), date: zDate, notes: z.string(), status: z.enum(["Planned", "Completed"]), appointmentId: z.string().optional() })),
});
export function PlanDialog() {
  const s = useUI((x) => x.plan);
  return s ? <Inner key={JSON.stringify(s)} {...s} /> : null;
}
function Inner({ patientId, editId }: { patientId?: string; editId?: string }) {
  const db = useDB();
  const user = useUser();
  const edit = db.plans.find((p) => p.id === editId);
  const dentists = db.staff.filter((s) => s.kind === "Dentist");
  const close = () => openUI({ plan: null });
  const { register, control, handleSubmit, setValue, watch, formState: { errors } } = useZodForm(schema, edit
    ? { ...edit, items: edit.items.map((i) => ({ ...i, teeth: i.teeth.join(", "), description: i.description ?? "" })), visits: edit.visits.map((v) => ({ ...v, notes: v.notes ?? "" })) }
    : { patientId: patientId ?? "", dentistId: dentists.find((d) => d.id === user?.staffId)?.id ?? dentists[0]?.id ?? "", title: "", observations: "", priority: "Medium", status: "Proposed", plannedDate: addDays(today(), 7), items: [{ id: uid("i"), treatmentId: "", teeth: "", description: "", cost: 0, done: false }], visits: [{ id: uid("v"), title: "First visit", date: addDays(today(), 7), notes: "", status: "Planned" }] });
  const items = useFieldArray({ control, name: "items", keyName: "key" });
  const visits = useFieldArray({ control, name: "visits", keyName: "key" });
  const total = sum(watch("items"), (i) => i.cost || 0);
  const submit = handleSubmit((v) => {
    const plan = { ...v, id: edit?.id ?? uid("PL"), createdOn: edit?.createdOn ?? today(), items: v.items.map((i) => ({ ...i, teeth: parseTeeth(i.teeth).teeth, description: i.description || undefined })), visits: v.visits.map((x) => ({ ...x, notes: x.notes || undefined })) };
    actions.save("plans", plan);
    toast.success(edit ? "Treatment plan updated" : "Treatment plan created", { description: `${plan.title} · ${inr(total)}` });
    close();
  });
  return (
    <Dialog open onClose={close} title={edit ? "Edit treatment plan" : "New treatment plan"} className="sm:max-w-3xl" footer={<><span className="mr-auto self-center text-sm">Estimated cost <b className="font-semibold text-ink tabular-nums">{inr(total)}</b></span><Button variant="outline" onClick={close}>Cancel</Button><Button onClick={submit}>{edit ? "Save plan" : "Create plan"}</Button></>}>
      <form onSubmit={submit} noValidate className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={errors.patientId?.message}><PatientPicker value={field.value} onChange={field.onChange} disabled={!!edit} /></Field>} />
          <Field label="Plan title" required error={errors.title?.message}><Input placeholder="e.g. Restore lower molars" {...register("title")} /></Field>
          <Field label="Dentist"><Select {...register("dentistId")}>{dentists.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Controller control={control} name="plannedDate" render={({ field }) => <Field label="Planned start" required error={errors.plannedDate?.message}><DatePicker value={field.value} onChange={field.onChange} /></Field>} />
          <Field label="Priority"><Select {...register("priority")}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
          <Field label="Status"><Select {...register("status")}>{PLAN_STATUSES.map((x) => <option key={x}>{x}</option>)}</Select></Field>
          <Field label="Clinical observations" required error={errors.observations?.message} className="sm:col-span-2"><Textarea rows={2} {...register("observations")} /></Field>
        </div>
        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Treatments</h3><Button size="sm" variant="soft" onClick={() => items.append({ id: uid("i"), treatmentId: "", teeth: "", description: "", cost: 0, done: false })}><Plus />Add treatment</Button></div>
          {errors.items?.message && <p className="mb-2 text-xs text-bad">{errors.items.message}</p>}
          <ul className="space-y-2.5">
            {items.fields.map((f, i) => (
              <li key={f.key} className="grid gap-3 rounded-xl border p-3.5 sm:grid-cols-[1.6fr_1fr_0.8fr_auto]">
                <Field label="Treatment" error={errors.items?.[i]?.treatmentId?.message}><Select {...register(`items.${i}.treatmentId`, { onChange: (e) => setValue(`items.${i}.cost`, db.treatments.find((t) => t.id === e.target.value)?.price ?? 0) })}><option value="">Select</option>{db.treatments.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
                <Field label="Teeth (FDI)" error={errors.items?.[i]?.teeth?.message}><Input placeholder="36, 37" {...register(`items.${i}.teeth`)} /></Field>
                <Field label="Cost (₹)" error={errors.items?.[i]?.cost?.message}><Input type="number" {...register(`items.${i}.cost`, { valueAsNumber: true })} /></Field>
                <Button variant="dangerGhost" size="icon" aria-label="Remove treatment" className="self-start sm:mt-[25px]" onClick={() => items.remove(i)}><Trash2 /></Button>
                <Field label="Description" className="sm:col-span-4"><Input placeholder="Optional details for the patient" {...register(`items.${i}.description`)} /></Field>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Visits</h3><Button size="sm" variant="soft" onClick={() => visits.append({ id: uid("v"), title: `Visit ${visits.fields.length + 1}`, date: addDays(watch("visits").at(-1)?.date || today(), 7), notes: "", status: "Planned" })}><Plus />Add visit</Button></div>
          <ul className="space-y-2.5">
            {visits.fields.map((f, i) => (
              <li key={f.key} className="grid gap-3 rounded-xl border p-3.5 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
                <Field label="Visit" error={errors.visits?.[i]?.title?.message}><Input {...register(`visits.${i}.title`)} /></Field>
                <Controller control={control} name={`visits.${i}.date`} render={({ field }) => <Field label="Date" error={errors.visits?.[i]?.date?.message}><DatePicker value={field.value} onChange={field.onChange} /></Field>} />
                <Field label="Status"><Select {...register(`visits.${i}.status`)}><option>Planned</option><option>Completed</option></Select></Field>
                <Button variant="dangerGhost" size="icon" aria-label="Remove visit" className="self-start sm:mt-[25px]" onClick={() => visits.remove(i)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        </section>
      </form>
    </Dialog>
  );
}
