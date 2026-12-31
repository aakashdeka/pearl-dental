"use client";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHead } from "@/components/layout/shell";
import { PatientPicker } from "@/components/patient-picker";
import { Button, Card, confirm, Field, Input, Select, Textarea } from "@/components/ui/base";
import { ageOn, today } from "@/lib/date";
import { allergyWarning } from "@/lib/domain";
import { useZodForm, zText } from "@/lib/form";
import { actions, useDB, useUser } from "@/lib/store";

const COMMON = [
  { name: "Paracetamol 650 mg", dosage: "1 tablet", frequency: "Three times daily", duration: "3 days", instructions: "After food, if in pain" },
  { name: "Amoxicillin 500 mg", dosage: "1 capsule", frequency: "Three times daily", duration: "5 days", instructions: "Complete the full course" },
  { name: "Ibuprofen 400 mg", dosage: "1 tablet", frequency: "Twice daily", duration: "3 days", instructions: "After food" },
  { name: "Metronidazole 400 mg", dosage: "1 tablet", frequency: "Three times daily", duration: "5 days", instructions: "After food. Avoid alcohol." },
  { name: "Clindamycin 300 mg", dosage: "1 capsule", frequency: "Three times daily", duration: "5 days", instructions: "With plenty of water" },
  { name: "Chlorhexidine Mouthwash 0.2%", dosage: "10 ml", frequency: "Twice daily", duration: "7 days", instructions: "Rinse for 30 seconds. Do not swallow." },
];
const FREQ = ["Once daily", "Twice daily", "Three times daily", "Four times daily", "Every 6 hours", "At bedtime", "Only when needed"];
const blank = { name: "", dosage: "", frequency: "Twice daily", duration: "", instructions: "" };
const schema = z.object({ patientId: z.string().min(1, "Select a patient"), dentistId: z.string(), diagnosis: zText("a diagnosis", 3), advice: z.string(), medicines: z.array(z.object({ name: zText("a medicine"), dosage: zText("a dosage"), frequency: z.string(), duration: zText("a duration"), instructions: z.string() })).min(1, "Add at least one medicine") });

export default function NewPrescription() {
  const db = useDB();
  const user = useUser()!;
  const router = useRouter();
  const sp = useSearchParams();
  const dentists = db.staff.filter((s) => s.kind === "Dentist");
  const { register, control, handleSubmit, watch, setValue, formState: { errors: e } } = useZodForm(schema, { patientId: sp.get("patient") ?? "", dentistId: dentists.find((d) => d.id === user.staffId)?.id ?? dentists[0]?.id ?? "", diagnosis: "", advice: "", medicines: [blank] });
  const meds = useFieldArray({ control, name: "medicines" });
  const v = watch();
  const p = db.patients.find((x) => x.id === v.patientId);
  const warns = v.medicines.map((m) => allergyWarning(p, m.name));
  const submit = handleSubmit((x) => {
    const save = () => {
      const n = db.prescriptions.reduce((m, r) => Math.max(m, Number(r.id.slice(3)) || 0), 0) + 1, id = `RX-${String(n).padStart(4, "0")}`;
      actions.save("prescriptions", { ...x, id, date: today(), advice: x.advice || undefined, medicines: x.medicines.map((m) => ({ ...m, instructions: m.instructions || undefined })) });
      toast.success(`Prescription ${id} saved`); router.push(`/prescriptions/view?id=${id}`);
    };
    const hit = warns.find(Boolean);
    if (hit) confirm({ title: "Prescribe despite an allergy?", body: `${hit} Only continue if this has been clinically confirmed.`, action: "Prescribe anyway", danger: true, onConfirm: save }); else save();
  });
  const add = (m: (typeof COMMON)[number]) => { const i = v.medicines.findIndex((x) => !x.name); if (i >= 0) setValue(`medicines.${i}`, m, { shouldValidate: true }); else meds.append(m); };
  return (
    <form noValidate onSubmit={submit} className="mx-auto max-w-5xl">
      <PageHead title="Write prescription" sub="Sample medicine list for demonstration. Dentists must check every entry." />
      <div className="space-y-5">
        <Card className="grid gap-4 p-5 sm:grid-cols-2">
          <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={e.patientId?.message} hint={p ? `${ageOn(p.dob)} years · Medicines: ${p.medications ?? "none recorded"}` : undefined}><PatientPicker value={field.value} onChange={field.onChange} /></Field>} />
          <Field label="Dentist"><Select {...register("dentistId")}>{dentists.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
          <Field label="Diagnosis" required error={e.diagnosis?.message} className="sm:col-span-2"><Input placeholder="e.g. Post extraction, tooth 38" {...register("diagnosis")} /></Field>
          {p && p.allergies.length > 0 && <p className="flex items-center gap-2 rounded-lg bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad sm:col-span-2"><AlertTriangle className="size-4 shrink-0" />Known allergies: {p.allergies.join(", ")}</p>}
        </Card>
        <Card>
          <div className="px-5 pt-5 pb-4"><h2 className="text-[15px] font-semibold">Medicines</h2><div className="mt-2.5 flex flex-wrap gap-1.5">{COMMON.map((m) => <button key={m.name} type="button" onClick={() => add(m)} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs hover:border-teal-500 hover:bg-teal-50"><Plus className="size-3" />{m.name}</button>)}</div>{e.medicines?.message && <p className="mt-2 text-xs text-bad">{e.medicines.message}</p>}</div>
          <ul className="divide-y border-t">{meds.fields.map((f, i) => (
            <li key={f.id} className="grid grid-cols-2 gap-3 px-5 py-4 lg:grid-cols-[1.7fr_1fr_1.2fr_0.9fr_auto]">
              <Field label="Medicine" required error={e.medicines?.[i]?.name?.message} className="max-lg:col-span-2"><Input {...register(`medicines.${i}.name`)} /></Field>
              <Field label="Dosage" required error={e.medicines?.[i]?.dosage?.message}><Input placeholder="1 tablet" {...register(`medicines.${i}.dosage`)} /></Field>
              <Field label="Frequency"><Select {...register(`medicines.${i}.frequency`)}>{FREQ.map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Duration" required error={e.medicines?.[i]?.duration?.message}><Input placeholder="5 days" {...register(`medicines.${i}.duration`)} /></Field>
              <Button variant="dangerGhost" size="icon" aria-label="Remove medicine" className="self-end lg:mt-[25px] lg:self-start" disabled={meds.fields.length === 1} onClick={() => meds.remove(i)}><Trash2 /></Button>
              <Field label="Instructions" className="col-span-2 lg:col-span-5"><Input {...register(`medicines.${i}.instructions`)} /></Field>
              {warns[i] && <p role="alert" className="col-span-2 flex items-start gap-2 rounded-lg bg-bad-soft px-3 py-2 text-[13px] text-bad lg:col-span-5"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{warns[i]}</p>}
            </li>))}</ul>
          <div className="border-t p-3"><Button variant="ghost" size="sm" onClick={() => meds.append(blank)}><Plus />Add another medicine</Button></div>
        </Card>
        <Card className="p-5"><Field label="Additional advice"><Textarea placeholder="Diet, oral care and when to return" {...register("advice")} /></Field></Card>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => router.back()}>Cancel</Button><Button type="submit">Save prescription</Button></div>
      </div>
    </form>
  );
}
