"use client";
import { Info, Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHead } from "@/components/layout/shell";
import { PatientPicker } from "@/components/patient-picker";
import { Badge, Button, Card, Field, Input, Select, Switch, Textarea } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, today } from "@/lib/date";
import { lineNet, lineTax, patientBalance, totals } from "@/lib/domain";
import { useZodForm, zDate, zNum, zText } from "@/lib/form";
import { actions, nextInvoiceId, useDB } from "@/lib/store";
import type { PaymentMethod } from "@/lib/types";
import { inr, inrExact, sum, uid } from "@/lib/utils";

const schema = z.object({
  patientId: z.string().min(1, "Select a patient"), dentistId: z.string(), date: zDate, dueDate: zDate, notes: z.string(), tax: z.boolean(), discount: zNum(),
  items: z.array(z.object({ treatmentId: z.string(), description: zText("a description"), qty: z.number({ error: "Enter a quantity" }).int("Whole numbers only").min(1, "At least 1"), unitPrice: zNum(), discount: zNum(), gstRate: zNum().max(28, "Use 28% or less") }).refine((i) => i.discount <= i.qty * i.unitPrice, { path: ["discount"], message: "More than the line total" })).min(1, "Add at least one item"),
  payNow: zNum(), method: z.string(), reference: z.string(),
}).refine((v) => v.dueDate >= v.date, { path: ["dueDate"], message: "Due date is before the invoice date" });

export default function NewInvoice() {
  const db = useDB();
  const st = db.settings;
  const router = useRouter();
  const sp = useSearchParams();
  const line = (id = "") => { const t = db.treatments.find((x) => x.id === id); return { treatmentId: id, description: t?.name ?? "", qty: 1, unitPrice: t?.price ?? 0, discount: 0, gstRate: t?.gstRate ?? 0 }; };
  const { register, control, handleSubmit, watch, setValue, setError, formState: { errors: e } } = useZodForm(schema, {
    patientId: sp.get("patient") ?? "", dentistId: sp.get("dentist") ?? db.staff.find((s) => s.kind === "Dentist")?.id ?? "", date: today(), dueDate: addDays(today(), st.dueDays), notes: "", tax: st.taxEnabled, discount: 0, items: [line(sp.get("treatment") ?? "")], payNow: 0, method: st.paymentMethods[0] ?? "Cash", reference: "",
  });
  const items = useFieldArray({ control, name: "items" });
  const v = watch();
  /** Spreads the invoice-level discount over lines by value so GST is worked out on the discounted amount. */
  const priced = (x: typeof v) => {
    const net = sum(x.items, (i) => lineNet({ ...i, qty: i.qty || 0, unitPrice: i.unitPrice || 0, discount: i.discount || 0 }));
    const extra = Math.min(x.discount || 0, net);
    let left = extra;
    return x.items.map((i, n) => {
      const l = { treatmentId: i.treatmentId || undefined, description: i.description, qty: i.qty || 0, unitPrice: i.unitPrice || 0, discount: i.discount || 0, gstRate: x.tax ? i.gstRate || 0 : 0 };
      const share = n === x.items.length - 1 ? left : Math.min(left, Math.round(net ? (extra * lineNet(l)) / net : 0));
      left -= share;
      return { ...l, discount: l.discount + share };
    });
  };
  const lines = priced(v), t = totals({ items: lines, payments: [] });
  const rates = [...new Set(lines.filter((i) => i.gstRate && lineNet(i)).map((i) => i.gstRate))].sort((a, b) => a - b);
  const old = v.patientId ? patientBalance(db, v.patientId) : 0;
  const submit = handleSubmit((x) => {
    const net = sum(x.items, lineNet);
    if (x.discount > net) return setError("discount", { message: `Cannot be more than ${inr(net)}` });
    const its = priced(x), total = totals({ items: its, payments: [] }).total;
    if (x.payNow > total) return setError("payNow", { message: `Cannot be more than ${inr(total)}` });
    const id = actions.addInvoice({ patientId: x.patientId, dentistId: x.dentistId || undefined, date: x.date, dueDate: x.dueDate, notes: x.notes || undefined, items: its, payments: x.payNow > 0 ? [{ id: uid("Y"), date: x.date, amount: x.payNow, method: x.method as PaymentMethod, reference: x.reference || undefined }] : [] });
    toast.success(`Invoice ${id} created`, { description: inr(total) });
    router.push(`/billing/view?id=${encodeURIComponent(id)}`);
  }, () => toast.error("Some details need attention", { description: "Check the fields marked in red." }));
  return (
    <form noValidate onSubmit={submit}>
      <PageHead title="Create invoice" sub={`Next number: ${nextInvoiceId(db)}`} />
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card className="grid gap-4 p-5 sm:grid-cols-2">
            <Controller control={control} name="patientId" render={({ field }) => <Field label="Patient" required error={e.patientId?.message} hint={old ? <span className="text-bad">{inr(old)} is still due on earlier invoices</span> : undefined}><PatientPicker value={field.value} onChange={field.onChange} /></Field>} />
            <Field label="Dentist"><Select {...register("dentistId")}>{db.staff.filter((s) => s.kind === "Dentist").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Controller control={control} name="date" render={({ field }) => <Field label="Invoice date" required error={e.date?.message}><DatePicker value={field.value} onChange={field.onChange} max={today()} /></Field>} />
            <Controller control={control} name="dueDate" render={({ field }) => <Field label="Due date" required error={e.dueDate?.message}><DatePicker value={field.value} onChange={field.onChange} /></Field>} />
          </Card>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-5 pb-3"><h2 className="text-[15px] font-semibold">Items</h2><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => items.append({ ...line("T01"), description: "Consultation charge", unitPrice: db.treatments.find((x) => x.id === "T01")?.price ?? 500 })}><Plus />Consultation</Button><Button size="sm" variant="soft" onClick={() => items.append(line())}><Plus />Add item</Button></div></div>
            {e.items?.message && <p className="px-5 pb-2 text-xs text-bad">{e.items.message}</p>}
            <ul className="divide-y border-t">
              {items.fields.map((f, i) => { const er = e.items?.[i]; return (
                <li key={f.id} className="grid grid-cols-2 gap-3 px-5 py-4 md:grid-cols-[1.4fr_1.6fr_0.6fr_1fr_1fr_0.7fr_auto]">
                  <Field label="Treatment"><Select {...register(`items.${i}.treatmentId`, { onChange: (ev) => { const l = line(ev.target.value); if (l.treatmentId) (["description", "unitPrice", "gstRate"] as const).forEach((k) => setValue(`items.${i}.${k}`, l[k], { shouldValidate: true })); } })}><option value="">Custom item</option>{db.treatments.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
                  <Field label="Description" error={er?.description?.message}><Input {...register(`items.${i}.description`)} /></Field>
                  <Field label="Qty" error={er?.qty?.message}><Input type="number" {...register(`items.${i}.qty`, { valueAsNumber: true })} /></Field>
                  <Field label="Unit price (₹)" error={er?.unitPrice?.message}><Input type="number" {...register(`items.${i}.unitPrice`, { valueAsNumber: true })} /></Field>
                  <Field label="Discount (₹)" error={er?.discount?.message}><Input type="number" {...register(`items.${i}.discount`, { valueAsNumber: true })} /></Field>
                  <Field label={`${st.taxLabel} %`} error={er?.gstRate?.message}><Input type="number" disabled={!v.tax} {...register(`items.${i}.gstRate`, { valueAsNumber: true })} /></Field>
                  <Button variant="dangerGhost" size="icon" aria-label="Remove item" className="self-start md:mt-[25px]" disabled={items.fields.length === 1} onClick={() => items.remove(i)}><Trash2 /></Button>
                </li>); })}
            </ul>
          </Card>
          <Card className="p-5"><Field label="Notes on invoice"><Textarea rows={2} {...register("notes")} /></Field></Card>
        </div>
        <div className="space-y-5 xl:sticky xl:top-21">
          <Card className="p-5">
            <h2 className="mb-4 text-[15px] font-semibold">Summary</h2>
            <Field label="Extra discount (₹)" error={e.discount?.message}><Input type="number" {...register("discount", { valueAsNumber: true })} /></Field>
            <Controller control={control} name="tax" render={({ field }) => <label className="mt-4 flex items-center justify-between text-ink"><span>Apply {st.taxLabel} where set <Badge tone="amber" className="ml-1">Demo</Badge></span><Switch checked={field.value} onCheckedChange={field.onChange} /></label>} />
            <dl className="mt-4 space-y-2 border-t pt-4 tabular-nums">
              <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-ink">{inrExact(t.subtotal)}</dd></div>
              {t.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="text-good">−{inrExact(t.discount)}</dd></div>}
              {rates.map((r) => <div key={r} className="flex justify-between"><dt>{st.taxLabel} at {r}%</dt><dd className="text-ink">{inrExact(sum(lines.filter((i) => i.gstRate === r), lineTax))}</dd></div>)}
              <div className="flex justify-between border-t pt-3 text-base font-semibold text-ink"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
            </dl>
            <p className="mt-3 flex gap-2 text-xs text-muted"><Info className="mt-px size-3.5 shrink-0" />Rates vary by treatment. Sample rates only, not tax advice.</p>
          </Card>
          <Card className="space-y-4 p-5">
            <h2 className="text-[15px] font-semibold">Payment now</h2>
            <div><Field label="Amount received (₹)" error={e.payNow?.message} hint="Leave at 0 to collect later"><Input type="number" {...register("payNow", { valueAsNumber: true })} /></Field><Button size="sm" variant="soft" className="mt-1.5 h-6 px-2 text-xs" onClick={() => setValue("payNow", t.total, { shouldValidate: true })}>Full amount</Button></div>
            {v.payNow > 0 && <div className="grid grid-cols-2 gap-3"><Field label="Method"><Select {...register("method")}>{st.paymentMethods.map((m) => <option key={m}>{m}</option>)}</Select></Field><Field label="Reference"><Input {...register("reference")} /></Field></div>}
            <Button type="submit" className="w-full">Create invoice</Button>
          </Card>
        </div>
      </div>
    </form>
  );
}
