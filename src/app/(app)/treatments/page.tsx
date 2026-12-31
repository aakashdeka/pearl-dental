"use client";
import { Clock, Pencil, Plus, Search, Stethoscope } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { z } from "zod";
import { PageHead } from "@/components/layout/shell";
import { Badge, Button, Card, Dialog, Empty, Field, Input, Select, Switch, Textarea } from "@/components/ui/base";
import { useZodForm, zNum, zText } from "@/lib/form";
import { actions, useDB, useUser } from "@/lib/store";
import type { Treatment } from "@/lib/types";
import { cn, inr, uid } from "@/lib/utils";

const CATS = ["Diagnostic", "Preventive", "Restorative", "Endodontic", "Surgical", "Periodontal", "Orthodontic", "Cosmetic", "Prosthetic"];
const schema = z.object({ name: zText("a treatment name", 2), category: z.string(), description: zText("a short description", 5), price: zNum(), duration: zNum(5).max(480, "Use 480 minutes or less"), specialisation: zText("a specialisation", 2), gstRate: zNum().max(28, "Use 28% or less") });
function Editor({ t, onClose }: { t?: Treatment; onClose: () => void }) {
  const { register, handleSubmit, formState: { errors: e } } = useZodForm(schema, t ?? { name: "", category: CATS[0], description: "", price: 1000, duration: 30, specialisation: "General Dentistry", gstRate: 0 });
  const db = useDB();
  const submit = handleSubmit((v) => { actions.save("treatments", { ...v, id: t?.id ?? uid("T"), active: t?.active ?? true }); toast.success(t ? "Treatment updated" : "Treatment added", { description: `${v.name}, ${inr(v.price)}` }); onClose(); });
  return (
    <Dialog open onClose={onClose} title={t ? "Edit treatment" : "Add treatment"} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit}>{t ? "Save changes" : "Add treatment"}</Button></>}>
      <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Treatment name" required error={e.name?.message} className="sm:col-span-2"><Input {...register("name")} /></Field>
        <Field label="Category"><Select {...register("category")}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Specialisation" required error={e.specialisation?.message}><Input list="spec" {...register("specialisation")} /></Field><datalist id="spec">{[...new Set(db.staff.filter((s) => s.kind === "Dentist").map((s) => s.specialisation))].map((s) => <option key={s} value={s} />)}</datalist>
        <Field label="Default price (₹)" required error={e.price?.message}><Input type="number" {...register("price", { valueAsNumber: true })} /></Field>
        <Field label="Duration (minutes)" required error={e.duration?.message}><Input type="number" {...register("duration", { valueAsNumber: true })} /></Field>
        <Field label="Default GST rate (%)" error={e.gstRate?.message} hint="Demo setting. Confirm the correct treatment with your accountant." className="sm:col-span-2"><Input type="number" {...register("gstRate", { valueAsNumber: true })} /></Field>
        <Field label="Description" required error={e.description?.message} className="sm:col-span-2"><Textarea {...register("description")} /></Field>
      </form>
    </Dialog>
  );
}
export default function Treatments() {
  const db = useDB();
  const admin = useUser()!.role === "Administrator";
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [edit, setEdit] = React.useState<Treatment | "new" | null>(null);
  const s = q.trim().toLowerCase();
  const list = db.treatments.filter((t) => (!cat || t.category === cat) && (!s || `${t.name} ${t.description} ${t.specialisation}`.toLowerCase().includes(s)));
  const done = React.useMemo(() => { const m = new Map<string, number>(); for (const r of db.records) m.set(r.treatmentId, (m.get(r.treatmentId) ?? 0) + 1); return m; }, [db.records]);
  return (
    <>
      <PageHead title="Treatments" sub="Prices are illustrative demo prices and can be changed at any time">{admin && <Button onClick={() => setEdit("new")}><Plus />Add treatment</Button>}</PageHead>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="relative w-full sm:w-72"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search treatments" className="pl-9" placeholder="Search treatments" value={q} onChange={(e) => setQ(e.target.value)} /></span>
        <div className="scroll-thin flex gap-1.5 overflow-x-auto py-1">{["", ...CATS.filter((c) => db.treatments.some((t) => t.category === c))].map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn("rounded-full border px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors", cat === c ? "border-teal-600 bg-teal-600 text-white" : "bg-white hover:border-[#c6d3d8]")}>{c || "All"}</button>)}</div>
      </div>
      {list.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((t) => (
        <Card key={t.id} className={cn("flex flex-col p-5", !t.active && "bg-[#fafcfc]")}>
          <div className="flex items-start justify-between gap-3"><div className={t.active ? "" : "opacity-60"}><h2 className="text-[15px] font-semibold">{t.name}</h2><p className="text-[13px] text-muted">{t.specialisation}</p></div><Badge tone="teal">{t.category}</Badge></div>
          <p className="mt-3 flex-1 text-[13px] leading-relaxed">{t.description}</p>
          <div className="mt-4 flex items-end justify-between"><span className="text-xl font-semibold text-ink tabular-nums">{inr(t.price)}</span><span className="flex items-center gap-1.5 text-[13px] text-muted"><Clock className="size-3.5" />{t.duration} min</span></div>
          <div className="mt-4 flex items-center gap-3 border-t pt-3 text-xs text-muted"><span>{done.get(t.id) ?? 0} done</span><span>{t.gstRate ? `GST ${t.gstRate}% (demo)` : "No GST"}</span>
            {admin ? <span className="ml-auto flex items-center gap-1.5"><Button size="sm" variant="ghost" onClick={() => setEdit(t)}><Pencil />Edit</Button><Switch checked={t.active} aria-label={`${t.name} offered`} onCheckedChange={(v) => { actions.patch("treatments", t.id, { active: v }); toast.success(v ? `${t.name} is offered again` : `${t.name} hidden from new bookings`); }} /></span> : !t.active && <Badge className="ml-auto">Not offered</Badge>}</div>
        </Card>))}</div> : <Card><Empty icon={Stethoscope} title="No treatments match" action={<Button variant="outline" onClick={() => { setQ(""); setCat(""); }}>Clear search</Button>} /></Card>}
      {edit && <Editor t={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
