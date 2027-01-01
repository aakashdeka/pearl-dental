"use client";
import { Camera, X } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHead } from "@/components/layout/shell";
import { Avatar, Badge, Button, Card, Field, Input, Select, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { ageOn, fmtDate, today } from "@/lib/date";
import { cleanPhone, useZodForm, zEmailOpt, zPhone, zPhoneOpt, zText } from "@/lib/form";
import { actions, nextPatientId, openUI, useDB } from "@/lib/store";
import { bookingFor } from "@/lib/domain";
import type { Patient, PatientRequest } from "@/lib/types";
import { cn, resizeImage, splitList } from "@/lib/utils";

const schema = z.object({
  name: zText("the patient’s full name", 2), dob: z.string().min(10, "Choose a date of birth").refine((d) => d <= today(), "Date of birth cannot be in the future"), gender: z.enum(["Male", "Female", "Other"], { error: "Select a gender" }),
  phone: zPhone, altPhone: zPhoneOpt, email: zEmailOpt, address: zText("an address", 5), city: zText("a city"), pincode: z.string().regex(/^[1-9]\d{5}$/, "Enter a 6-digit pincode"),
  allergies: z.string(), conditions: z.string(), medications: z.string(), previousDental: z.string(), medicalHistory: z.string(), alerts: z.string(),
  emergencyName: zText("a contact name", 2), emergencyPhone: zPhone, status: z.enum(["New", "Active", "Inactive"]),
});
const COMMON = { allergies: ["Penicillin", "Ibuprofen", "Latex", "Sulfa drugs"], conditions: ["Type 2 diabetes", "Hypertension", "Asthma", "Thyroid disorder", "Pregnancy"] };

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return <Card className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[220px_1fr]"><div><h2 className="text-[15px] font-semibold">{title}</h2><p className="mt-1 text-[13px] text-muted">{hint}</p></div><div className="grid gap-4 sm:grid-cols-2">{children}</div></Card>;
}
export function PatientForm({ patient, request }: { patient?: Patient; request?: PatientRequest }) {
  const db = useDB();
  const router = useRouter();
  const [photo, setPhoto] = React.useState(patient?.photo);
  const p = patient;
  const { register, control, handleSubmit, watch, setValue, formState: { errors, isDirty } } = useZodForm(schema, {
    name: p?.name ?? request?.name ?? "", dob: p?.dob ?? "", gender: p?.gender, phone: p?.phone ?? request?.phone ?? "", altPhone: p?.altPhone ?? "", email: p?.email ?? request?.email ?? "", address: p?.address ?? "", city: p?.city ?? "Chennai", pincode: p?.pincode ?? "",
    allergies: p?.allergies.join(", ") ?? "", conditions: p?.conditions.join(", ") ?? "", medications: p?.medications ?? "", previousDental: p?.previousDental ?? "", medicalHistory: p?.medicalHistory ?? "", alerts: p?.alerts.join(", ") ?? "",
    emergencyName: p?.emergencyName ?? "", emergencyPhone: p?.emergencyPhone ?? "", status: p?.status ?? "New",
  });
  const [name, dob, phone] = watch(["name", "dob", "phone"]);
  const twin = db.patients.find((x) => x.id !== p?.id && cleanPhone(phone).length === 10 && x.phone === cleanPhone(phone));
  const chips = (key: "allergies" | "conditions") => {
    const cur = splitList(watch(key));
    return <div className="mt-1.5 flex flex-wrap gap-1.5">{COMMON[key].map((c) => { const on = cur.includes(c); return <button key={c} type="button" aria-pressed={on} onClick={() => setValue(key, (on ? cur.filter((x) => x !== c) : [...cur, c]).join(", "), { shouldDirty: true })} className={cn("rounded-full border px-2.5 py-0.5 text-xs transition-colors", on ? "border-teal-600 bg-teal-50 text-teal-700" : "text-muted hover:border-teal-500 hover:text-ink")}>{c}</button>; })}</div>;
  };
  const save = (then?: "book") => handleSubmit((v) => {
    const alerts = splitList(v.alerts);
    const data = { ...v, phone: cleanPhone(v.phone), altPhone: cleanPhone(v.altPhone) || undefined, email: v.email || undefined, emergencyPhone: cleanPhone(v.emergencyPhone), allergies: splitList(v.allergies), conditions: splitList(v.conditions), alerts, medications: v.medications || undefined, previousDental: v.previousDental || undefined, medicalHistory: v.medicalHistory || undefined, photo };
    // Allergies are always worth an alert, even if nobody typed one.
    for (const a of data.allergies) if (!alerts.some((x) => x.toLowerCase().includes(a.toLowerCase()))) alerts.push(`${a} allergy`);
    if (p) { actions.save("patients", { ...p, ...data, sample: p.sample && p.phone === data.phone }); toast.success("Patient details saved"); router.push(`/patients/view?id=${p.id}`); }
    else { const { status: _s, ...rest } = data; const id = actions.addPatient({ ...rest, ...(request?.sample && request.phone === data.phone && { sample: true }) }); if (request) actions.patch("requests", request.id, { patientId: id }); toast.success(`${v.name} registered`, { description: `Patient ID ${id}` }); router.push(`/patients/view?id=${id}`); if (then) openUI({ booking: request?.kind === "Appointment" ? bookingFor(db, request, id) : { patientId: id } }); }
  }, () => { toast.error("Some details need attention", { description: "Check the fields marked in red." }); setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 50); })();
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="mx-auto max-w-5xl">
      <PageHead title={p ? "Edit patient" : "Register new patient"} sub={p ? `${p.name} · ${p.id}` : request ? `From website request ${request.id}. Fields marked with * are required` : "Fields marked with * are required"} />
      <div className="space-y-5">
        <Card className="flex flex-wrap items-center gap-5 p-5 sm:p-6">
          <Avatar name={name || "New Patient"} photo={photo} size={76} />
          <div className="flex-1"><p className="font-display text-base font-semibold text-ink">{name || "New patient"}</p><p className="mt-0.5 text-[13px] text-muted">Patient ID <b className="font-medium text-ink">{p?.id ?? nextPatientId(db)}</b>{!p && " (assigned automatically)"} · Registered {fmtDate(p?.registeredOn ?? today())}</p>
            {dob && dob <= today() && <Badge tone={ageOn(dob) < 18 ? "violet" : "grey"} className="mt-2">{ageOn(dob)} years{ageOn(dob) < 18 ? ", minor" : ""}</Badge>}</div>
          <div className="flex gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border bg-white px-4 text-sm font-medium text-ink focus-within:outline-2 focus-within:outline-teal-500 hover:bg-soft"><Camera className="size-4" />{photo ? "Change photo" : "Add photo"}<input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) try { setPhoto(await resizeImage(f, 240)); } catch (x) { toast.error((x as Error).message); } }} /></label>
            {photo && <Button variant="ghost" size="icon" aria-label="Remove photo" onClick={() => setPhoto(undefined)}><X /></Button>}
          </div>
        </Card>
        <Section title="Personal information" hint="Used on appointments, invoices and prescriptions.">
          <Field label="Full name" required error={errors.name?.message} className="sm:col-span-2"><Input autoComplete="off" {...register("name")} /></Field>
          <Controller control={control} name="dob" render={({ field }) => <Field label="Date of birth" required error={errors.dob?.message}><DatePicker value={field.value} onChange={field.onChange} max={today()} /></Field>} />
          <Field label="Gender" required error={errors.gender?.message}><Select defaultValue="" {...register("gender")}><option value="" disabled>Select</option><option>Female</option><option>Male</option><option>Other</option></Select></Field>
          <Field label="Mobile number" required error={errors.phone?.message} hint={twin ? `Also used by ${twin.name} (${twin.id})` : undefined}><Input inputMode="tel" placeholder="98765 43210" {...register("phone")} /></Field>
          <Field label="Alternate phone" error={errors.altPhone?.message}><Input inputMode="tel" {...register("altPhone")} /></Field>
          <Field label="Email" error={errors.email?.message} className="sm:col-span-2"><Input type="email" {...register("email")} /></Field>
          <Field label="Address" required error={errors.address?.message} className="sm:col-span-2"><Input placeholder="Door number, street and area" {...register("address")} /></Field>
          <Field label="City" required error={errors.city?.message}><Input {...register("city")} /></Field>
          <Field label="Pincode" required error={errors.pincode?.message}><Input inputMode="numeric" maxLength={6} {...register("pincode")} /></Field>
          {p && <Field label="Patient status"><Select {...register("status")}><option>New</option><option>Active</option><option>Inactive</option></Select></Field>}
        </Section>
        <Section title="Medical information" hint="Allergies are checked when a dentist writes a prescription.">
          <div><Field label="Known allergies" hint="Separate with commas"><Input {...register("allergies")} /></Field>{chips("allergies")}</div>
          <div><Field label="Existing conditions" hint="Separate with commas"><Input {...register("conditions")} /></Field>{chips("conditions")}</div>
          <Field label="Current medications"><Textarea rows={2} {...register("medications")} /></Field>
          <Field label="Previous dental treatments"><Textarea rows={2} {...register("previousDental")} /></Field>
          <Field label="Medical history" className="sm:col-span-2"><Textarea rows={3} {...register("medicalHistory")} /></Field>
          <Field label="Medical alerts" hint="Shown in red across the app. Separate with commas." className="sm:col-span-2"><Input placeholder="e.g. On blood thinners" {...register("alerts")} /></Field>
        </Section>
        <Section title="Emergency contact" hint="Someone we can call if needed. For children, use a parent.">
          <Field label="Contact name" required error={errors.emergencyName?.message}><Input placeholder="Name and relationship" {...register("emergencyName")} /></Field>
          <Field label="Contact number" required error={errors.emergencyPhone?.message}><Input inputMode="tel" {...register("emergencyPhone")} /></Field>
        </Section>
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 mt-5 flex flex-wrap justify-end gap-2 border-t bg-canvas/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
        <Button variant="outline" onClick={() => router.back()}>{isDirty ? "Discard" : "Cancel"}</Button>
        {!p && <Button variant="soft" onClick={() => save("book")}>Register and book</Button>}
        <Button type="submit">{p ? "Save changes" : "Register patient"}</Button>
      </div>
    </form>
  );
}
