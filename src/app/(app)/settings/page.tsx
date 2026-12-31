"use client";
import { Info, Plus, Upload } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { z } from "zod";
import { LogoMark } from "@/components/logo";
import { PageHead } from "@/components/layout/shell";
import { DayPicker, TIMES } from "@/components/staff-form";
import { Avatar, Badge, Button, Card, CheckRow, confirm, Dialog, Field, Input, Select, Switch, Tabs, Textarea } from "@/components/ui/base";
import { fmtTime, fromMin, toMin } from "@/lib/date";
import { useZodForm, zNum, zText } from "@/lib/form";
import { useQueryState } from "@/lib/hooks";
import { MODULE_LABEL } from "@/lib/nav";
import { ALL_MODULES, DEFAULT_PERMISSIONS } from "@/lib/seed";
import { actions, useDB, useUser } from "@/lib/store";
import type { ModuleKey, PaymentMethod, Role, Settings, User } from "@/lib/types";
import { resizeImage, uid } from "@/lib/utils";

const saved = () => toast.success("Settings saved");
const Section = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => <Card className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[220px_1fr]"><div><h2 className="text-[15px] font-semibold">{title}</h2>{hint && <p className="mt-1 text-[13px] text-muted">{hint}</p>}</div><div className="grid min-w-0 gap-4 sm:grid-cols-2">{children}</div></Card>;
const TimeSelect = (p: React.ComponentProps<typeof Select>) => <Select {...p}>{TIMES.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Select>;

const clinicSchema = z.object({ clinicName: zText("the clinic name", 2), tagline: z.string(), address: zText("an address", 5), phone: zText("a phone number", 8), email: z.email("Enter a valid email address"), open: z.string(), close: z.string() }).refine((v) => v.close > v.open, { path: ["close"], message: "Must be after opening time" });
function Clinic({ s }: { s: Settings }) {
  const [logo, setLogo] = React.useState(s.logo);
  const { register, handleSubmit, formState: { errors: e } } = useZodForm(clinicSchema, s);
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit((v) => { actions.saveSettings({ ...v, logo }); saved(); })}>
      <Section title="Clinic profile" hint="Shown on invoices, prescriptions and messages.">
        <div className="flex items-center gap-4 sm:col-span-2"><LogoMark size={56} src={logo} /><label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[13px] font-medium text-ink focus-within:outline-2 focus-within:outline-teal-500 hover:bg-soft"><Upload className="size-4" />Upload logo<input type="file" accept="image/*" className="sr-only" onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) try { setLogo(await resizeImage(f, 256, "image/png")); } catch (x) { toast.error((x as Error).message); } }} /></label>{logo && <Button size="sm" variant="ghost" onClick={() => setLogo(undefined)}>Use default</Button>}</div>
        <Field label="Clinic name" required error={e.clinicName?.message}><Input {...register("clinicName")} /></Field><Field label="Tagline"><Input {...register("tagline")} /></Field>
        <Field label="Address" required error={e.address?.message} className="sm:col-span-2"><Textarea rows={2} {...register("address")} /></Field>
        <Field label="Phone number" required error={e.phone?.message}><Input {...register("phone")} /></Field><Field label="Email" required error={e.email?.message}><Input {...register("email")} /></Field>
      </Section>
      <Section title="Working hours" hint="Currency is INR (₹) and the clinic runs on Asia/Kolkata time."><Field label="Opens at"><TimeSelect {...register("open")} /></Field><Field label="Closes at" error={e.close?.message}><TimeSelect {...register("close")} /></Field></Section>
      <div className="flex justify-end"><Button type="submit">Save clinic profile</Button></div>
    </form>
  );
}
function AppointmentSettings({ s }: { s: Settings }) {
  const [v, set] = React.useState({ workingDays: s.workingDays, slotMinutes: s.slotMinutes, defaultDuration: s.defaultDuration, breakStart: s.breakStart, breakEnd: s.breakEnd });
  const slots: string[] = [];
  for (let m = toMin(s.open); m + v.slotMinutes <= toMin(s.close); m += v.slotMinutes) if (m + v.slotMinutes <= toMin(v.breakStart) || m >= toMin(v.breakEnd)) slots.push(fromMin(m));
  const bad = v.breakEnd < v.breakStart ? "Must be after the break starts" : undefined;
  return (
    <div className="space-y-5">
      <Section title="Working days" hint="Booking is blocked on other days. Each dentist also has their own days."><div className="sm:col-span-2"><DayPicker value={v.workingDays} onChange={(workingDays) => set({ ...v, workingDays })} /></div></Section>
      <Section title="Time slots" hint="Controls the times offered when booking.">
        <Field label="Slot interval"><Select value={v.slotMinutes} onChange={(e) => set({ ...v, slotMinutes: Number(e.target.value) })}>{[15, 20, 30, 60].map((n) => <option key={n} value={n}>Every {n} minutes</option>)}</Select></Field>
        <Field label="Default appointment duration"><Select value={v.defaultDuration} onChange={(e) => set({ ...v, defaultDuration: Number(e.target.value) })}>{[15, 30, 45, 60].map((n) => <option key={n} value={n}>{n} minutes</option>)}</Select></Field>
        <Field label="Break starts"><TimeSelect value={v.breakStart} onChange={(e) => set({ ...v, breakStart: e.target.value })} /></Field><Field label="Break ends" error={bad}><TimeSelect value={v.breakEnd} onChange={(e) => set({ ...v, breakEnd: e.target.value })} /></Field>
        <div className="sm:col-span-2"><p className="mb-2 text-[13px] text-muted">{slots.length} slots a day for each dentist</p><div className="scroll-thin flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">{slots.map((x) => <span key={x} className="rounded-md bg-soft px-2 py-1 text-xs tabular-nums">{fmtTime(x)}</span>)}</div></div>
      </Section>
      <div className="flex justify-end"><Button disabled={!!bad || !v.workingDays.length} onClick={() => { actions.saveSettings(v); saved(); }}>Save appointment settings</Button></div>
    </div>
  );
}
const billSchema = z.object({ invoicePrefix: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9-]{0,11}$/, "Letters, numbers and hyphens, up to 12"), dueDays: zNum().max(90, "Use 90 days or less"), taxLabel: zText("a tax name"), gstin: z.string(), invoiceFooter: z.string() });
function BillingSettings({ s }: { s: Settings }) {
  const db = useDB();
  const [methods, setMethods] = React.useState(s.paymentMethods), [tax, setTax] = React.useState(s.taxEnabled);
  const [rates, setRates] = React.useState<Record<string, number>>(Object.fromEntries(db.treatments.map((t) => [t.id, t.gstRate])));
  const { register, handleSubmit, formState: { errors: e } } = useZodForm(billSchema, s);
  const badRate = Object.values(rates).some((n) => !(n >= 0 && n <= 28));
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit((v) => { if (badRate) return void toast.error("GST rates must be between 0 and 28"); if (!methods.length) return void toast.error("Keep at least one payment method"); actions.saveSettings({ ...v, paymentMethods: methods, taxEnabled: tax }); for (const t of db.treatments) if (rates[t.id] !== t.gstRate) actions.patch("treatments", t.id, { gstRate: rates[t.id] }); saved(); })}>
      <Section title="Invoices"><Field label="Invoice prefix" error={e.invoicePrefix?.message} hint="Applies to new invoices"><Input {...register("invoicePrefix")} /></Field><Field label="Payment due after (days)" error={e.dueDays?.message}><Input type="number" {...register("dueDays", { valueAsNumber: true })} /></Field><Field label="Footer message" className="sm:col-span-2"><Textarea rows={2} {...register("invoiceFooter")} /></Field></Section>
      <Section title="Payment methods" hint="Offered when recording a payment."><div className="divide-y sm:col-span-2">{(["Cash", "UPI", "Card", "Bank Transfer"] as PaymentMethod[]).map((m) => <CheckRow key={m} label={m} checked={methods.includes(m)} onChange={(on) => setMethods(on ? [...methods, m] : methods.filter((x) => x !== m))} />)}</div></Section>
      <Section title="Tax" hint="Set a rate for each treatment. They are not all taxed alike.">
        <p className="flex gap-2 rounded-lg bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn sm:col-span-2"><Info className="mt-0.5 size-4 shrink-0" />These are sample rates for the demo, not tax advice. Confirm which services are taxable with the clinic’s accountant.</p>
        <div className="sm:col-span-2"><CheckRow label="Calculate tax on new invoices" checked={tax} onChange={setTax} /></div>
        <Field label="Tax name" error={e.taxLabel?.message}><Input {...register("taxLabel")} /></Field><Field label="Registration number (GSTIN)"><Input {...register("gstin")} /></Field>
        <ul className="grid gap-x-6 sm:col-span-2 sm:grid-cols-2">{db.treatments.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 border-b py-2"><label htmlFor={`g-${t.id}`} className="truncate text-ink">{t.name}</label><span className="flex items-center gap-1.5"><Input id={`g-${t.id}`} type="number" disabled={!tax} className="h-8 w-16 text-right" value={Number.isNaN(rates[t.id]) ? "" : rates[t.id]} onChange={(ev) => setRates({ ...rates, [t.id]: ev.target.valueAsNumber })} />%</span></li>)}</ul>
      </Section>
      <div className="flex justify-end"><Button type="submit">Save billing settings</Button></div>
    </form>
  );
}
const ROLES: Role[] = ["Administrator", "Receptionist", "Dentist"];
const userSchema = z.object({ name: zText("a name", 2), email: z.email("Enter a valid email address"), role: z.enum(["Administrator", "Receptionist", "Dentist"]), staffId: z.string() });
function UserForm({ u, onClose }: { u?: User; onClose: () => void }) {
  const db = useDB();
  const { register, handleSubmit, setValue, setError, formState: { errors: e } } = useZodForm(userSchema, { name: u?.name ?? "", email: u?.email ?? "", role: u?.role ?? "Receptionist", staffId: u?.staffId ?? "" });
  const submit = handleSubmit((v) => { if (db.users.some((x) => x.id !== u?.id && x.email.toLowerCase() === v.email.toLowerCase())) return setError("email", { message: "Another user has this email" }); actions.save("users", { ...v, staffId: v.staffId || undefined, id: u?.id ?? uid("U"), active: u?.active ?? true }); toast.success(u ? "User updated" : "User added", { description: u ? undefined : "They can sign in with the demo password." }); onClose(); });
  return <Dialog open onClose={onClose} title={u ? "Edit user" : "Add staff user"} description="Demo logins only. No invitation email is sent." footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit}>{u ? "Save changes" : "Add user"}</Button></>}><form noValidate onSubmit={submit} className="space-y-4"><Field label="Staff member" hint="Links the login to a staff profile"><Select {...register("staffId", { onChange: (ev) => { const s = db.staff.find((x) => x.id === ev.target.value); if (s) { setValue("name", s.name); if (!u) setValue("email", s.email); setValue("role", s.kind === "Dentist" ? "Dentist" : s.kind === "Administration" ? "Administrator" : "Receptionist"); } } })}><option value="">Not linked</option>{db.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field><Field label="Name" required error={e.name?.message}><Input {...register("name")} /></Field><Field label="Email" required error={e.email?.message}><Input type="email" {...register("email")} /></Field><Field label="Role"><Select {...register("role")}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field></form></Dialog>;
}
function Users({ s }: { s: Settings }) {
  const db = useDB();
  const me = useUser()!;
  const [edit, setEdit] = React.useState<User | "new" | null>(null);
  const toggle = (role: Role, m: ModuleKey, on: boolean) => actions.saveSettings({ permissions: { ...s.permissions, [role]: on ? [...s.permissions[role], m] : s.permissions[role].filter((x) => x !== m) } });
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden"><div className="flex items-center justify-between p-5"><div><h2 className="text-[15px] font-semibold">Users</h2><p className="text-[13px] text-muted">People who can sign in</p></div><Button size="sm" onClick={() => setEdit("new")}><Plus />Add user</Button></div>
        <ul className="divide-y border-t">{db.users.map((u) => <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"><Avatar name={u.name} photo={db.staff.find((x) => x.id === u.staffId)?.photo} /><div className="min-w-0 flex-1 basis-48"><p className="font-medium text-ink">{u.name}{u.id === me.id && <Badge tone="teal" className="ml-2">You</Badge>}</p><p className="truncate text-[13px] text-muted">{u.email}</p></div><Badge tone={u.role === "Administrator" ? "violet" : u.role === "Dentist" ? "teal" : "blue"}>{u.role}</Badge><Button size="sm" variant="ghost" onClick={() => setEdit(u)}>Edit</Button><Switch aria-label={`${u.name} can sign in`} disabled={u.id === me.id} checked={u.active} onCheckedChange={(on) => { actions.patch("users", u.id, { active: on }); toast.success(on ? "Access restored" : "Access removed"); }} /></li>)}</ul></Card>
      <Card className="overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2 p-5"><div><h2 className="text-[15px] font-semibold">Access by role</h2><p className="text-[13px] text-muted">Changes apply straight away. Administrators always have full access.</p></div><Button size="sm" variant="outline" onClick={() => confirm({ title: "Restore default access?", body: "Receptionist and Dentist access go back to the original settings.", action: "Restore defaults", onConfirm: () => { actions.saveSettings({ permissions: structuredClone(DEFAULT_PERMISSIONS) }); saved(); } })}>Restore defaults</Button></div>
        <div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><thead><tr className="border-y bg-[#fafcfc] text-xs text-muted"><th className="px-5 py-2.5 text-left font-medium">Module</th>{ROLES.map((r) => <th key={r} className="px-4 py-2.5 text-center font-medium">{r}</th>)}</tr></thead><tbody>{ALL_MODULES.map((m) => <tr key={m} className="border-b last:border-0"><td className="px-5 py-2.5 text-ink">{MODULE_LABEL[m]}</td>{ROLES.map((r) => <td key={r} className="px-4 py-2.5"><span className="flex justify-center"><Switch aria-label={`${r}: ${MODULE_LABEL[m]}`} checked={s.permissions[r].includes(m)} disabled={r === "Administrator" || m === "dashboard"} onCheckedChange={(on) => toggle(r, m, on)} /></span></td>)}</tr>)}</tbody></table></div></Card>
      {edit && <UserForm u={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
export default function SettingsPage() {
  const { settings: s } = useDB();
  const [tab, setTab] = useQueryState("tab", "clinic");
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="Settings" sub="Clinic details, scheduling, billing and access" />
      <Tabs value={tab} onChange={setTab} className="mb-5" tabs={[{ value: "clinic", label: "Clinic profile" }, { value: "appointments", label: "Appointments" }, { value: "billing", label: "Billing and tax" }, { value: "users", label: "Users and access" }]} />
      {tab === "clinic" && <Clinic s={s} />}{tab === "appointments" && <AppointmentSettings s={s} />}{tab === "billing" && <BillingSettings s={s} />}{tab === "users" && <Users s={s} />}
    </div>
  );
}
