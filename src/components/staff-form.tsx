"use client";
import * as React from "react";
import { Controller } from "react-hook-form";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { SERIES } from "@/components/charts";
import { dayClosed } from "@/lib/domain";
import { today, WEEKDAYS } from "@/lib/date";
import { cleanPhone, useZodForm, zNum, zPhone, zText } from "@/lib/form";
import { actions, useDB } from "@/lib/store";
import type { DB, Staff } from "@/lib/types";
import { cn, resizeImage, uid } from "@/lib/utils";
import { Avatar, Button, Dialog, Field, Input, Select, Textarea } from "./ui/base";

export const TIMES = Array.from({ length: 33 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return <div className="flex gap-1.5">{[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} type="button" aria-label={WEEKDAYS[d]} aria-pressed={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())} className={cn("h-9 flex-1 rounded-lg border text-[13px] font-medium", value.includes(d) ? "border-teal-600 bg-teal-600 text-white" : "bg-white hover:bg-soft")}>{WEEKDAYS[d].slice(0, 3)}</button>)}</div>;
}
export const availability = (db: DB, s: Staff) => (s.status !== "Active" ? s.status : s.workingDays.includes(new Date(`${today()}T00:00:00Z`).getUTCDay()) && !dayClosed(db, s.id, today()) ? "Working today" : "Off today");
const schema = z.object({
  name: zText("a name", 2), kind: z.enum(["Dentist", "Reception", "Administration", "Clinical support"]), designation: zText("a designation", 2), specialisation: zText("a specialisation", 2), phone: zPhone, email: z.email("Enter a valid email address"),
  qualifications: zText("qualifications", 2), registrationNo: z.string(), experience: zNum(), start: z.string(), end: z.string(), workingDays: z.array(z.number()).min(1, "Choose at least one day"), status: z.enum(["Active", "On leave", "Inactive"]), bio: z.string(),
}).refine((v) => v.end > v.start, { path: ["end"], message: "Must be after the start time" });
export function StaffForm({ staff, onClose }: { staff?: Staff; onClose: () => void }) {
  const db = useDB();
  const [photo, setPhoto] = React.useState(staff?.photo);
  const { register, control, handleSubmit, watch, formState: { errors: e } } = useZodForm(schema, staff ? { ...staff, registrationNo: staff.registrationNo ?? "", bio: staff.bio ?? "" } : { name: "", kind: "Dentist", designation: "", specialisation: "General Dentistry", phone: "", email: "", qualifications: "", registrationNo: "", experience: 0, start: "09:00", end: "18:00", workingDays: [1, 2, 3, 4, 5, 6], status: "Active", bio: "" });
  const kind = watch("kind");
  const submit = handleSubmit((v) => {
    actions.save("staff", { ...v, phone: cleanPhone(v.phone), registrationNo: v.registrationNo || undefined, bio: v.bio || undefined, photo, id: staff?.id ?? uid("S"), joinedOn: staff?.joinedOn ?? today(), color: staff?.color ?? SERIES[db.staff.length % SERIES.length] });
    toast.success(staff ? "Staff profile saved" : `${v.name} added to staff`); onClose();
  });
  const times = (n: "start" | "end") => <Select {...register(n)}>{[...new Set([...TIMES, staff?.[n] ?? "09:00"])].sort().map((t) => <option key={t}>{t}</option>)}</Select>;
  return (
    <Dialog open onClose={onClose} title={staff ? "Edit staff profile" : "Add staff member"} className="sm:max-w-2xl" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit}>{staff ? "Save changes" : "Add staff member"}</Button></>}>
      <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 sm:col-span-2"><Avatar name={watch("name") || "New Staff"} photo={photo} size={60} /><label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[13px] font-medium text-ink focus-within:outline-2 focus-within:outline-teal-500 hover:bg-soft"><Camera className="size-4" />{photo ? "Change photo" : "Add photo"}<input type="file" accept="image/*" className="sr-only" onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) try { setPhoto(await resizeImage(f, 240)); } catch (x) { toast.error((x as Error).message); } }} /></label></div>
        <Field label="Full name" required error={e.name?.message}><Input {...register("name")} /></Field><Field label="Team"><Select {...register("kind")}>{schema.shape.kind.options.map((k) => <option key={k}>{k}</option>)}</Select></Field>
        <Field label="Designation" required error={e.designation?.message}><Input {...register("designation")} /></Field><Field label="Specialisation" required error={e.specialisation?.message}><Input {...register("specialisation")} /></Field>
        <Field label="Contact number" required error={e.phone?.message}><Input inputMode="tel" {...register("phone")} /></Field><Field label="Email" required error={e.email?.message}><Input type="email" {...register("email")} /></Field>
        <Field label="Qualifications" required error={e.qualifications?.message}><Input {...register("qualifications")} /></Field><Field label="Experience (years)" error={e.experience?.message}><Input type="number" {...register("experience", { valueAsNumber: true })} /></Field>
        {kind === "Dentist" && <Field label="Registration number"><Input {...register("registrationNo")} /></Field>}<Field label="Status"><Select {...register("status")}><option>Active</option><option>On leave</option><option>Inactive</option></Select></Field>
        <Field label="Starts at">{times("start")}</Field><Field label="Finishes at" error={e.end?.message}>{times("end")}</Field>
        <Controller control={control} name="workingDays" render={({ field }) => <div className="sm:col-span-2"><p className="mb-1.5 text-[13px] font-medium text-ink">Working days</p><DayPicker value={field.value} onChange={field.onChange} />{e.workingDays && <p className="mt-1 text-xs text-bad">{e.workingDays.message}</p>}</div>} />
        <Field label="About" className="sm:col-span-2"><Textarea rows={2} {...register("bio")} /></Field>
      </form>
    </Dialog>
  );
}
