"use client";
import { IndianRupee, MessageCircle } from "lucide-react";
import { useRecordId } from "@/lib/hooks";
import { NotFoundCard } from "@/components/not-found-card";
import { PrintDoc } from "@/components/print-doc";
import { Button, StatusBadge } from "@/components/ui/base";
import { ageOn, fmtDate } from "@/lib/date";
import { lineNet, lineTax, totals } from "@/lib/domain";
import { openUI, useDB } from "@/lib/store";
import { fmtPhone, inr, inrExact, sum } from "@/lib/utils";

export default function InvoicePage() {
  const id = useRecordId();
  const db = useDB();
  const inv = db.invoices.find((i) => i.id === id);
  if (!inv) return <NotFoundCard what="invoice" back="/billing" />;
  const p = db.patients.find((x) => x.id === inv.patientId)!, t = totals(inv), st = db.settings;
  const rates = [...new Set(inv.items.filter((i) => i.gstRate).map((i) => i.gstRate))].sort((a, b) => a - b);
  const th = "py-2.5 text-xs font-medium text-muted", num = "py-3 pl-3 text-right tabular-nums whitespace-nowrap";
  return (
    <PrintDoc file={inv.id} kind="Invoice" number={inv.id} meta={<><p>Date: {fmtDate(inv.date)}</p><p>Due: {fmtDate(inv.dueDate)}</p>{rates.length > 0 && <p>{st.taxLabel}IN: {st.gstin}</p>}</>}
      actions={<>{t.balance > 0 && <><Button variant="outline" onClick={() => openUI({ message: { patientId: p.id, templateId: "M6" } })}><MessageCircle />Remind</Button><Button variant="soft" onClick={() => openUI({ payment: { invoiceId: inv.id } })}><IndianRupee />Record payment</Button></>}</>}>
      <div className="flex flex-wrap items-start justify-between gap-5 py-6">
        <div><p className="text-xs text-muted">Billed to</p><p className="mt-1 text-[15px] font-semibold text-ink">{p.name}</p><p>{p.id} · {ageOn(p.dob, inv.date)} yrs · {p.gender}</p><p>{p.address}, {p.city} {p.pincode}</p><p className="tabular-nums">{fmtPhone(p.phone)}</p></div>
        <div className="text-right max-sm:text-left"><StatusBadge status={t.status} className="text-[13px]" />{inv.dentistId && <p className="mt-2">Treated by <span className="text-ink">{db.staff.find((s) => s.id === inv.dentistId)?.name}</span></p>}</div>
      </div>
      <div className="scroll-thin overflow-x-auto"><table className="w-full min-w-[540px]">
        <thead><tr className="border-y bg-[#f7fafb]"><th className={`${th} pl-3 text-left`}>Description</th><th className={`${th} pl-3 text-right`}>Qty</th><th className={`${th} pl-3 text-right`}>Unit price</th><th className={`${th} pl-3 text-right`}>Discount</th>{rates.length > 0 && <th className={`${th} pl-3 text-right`}>{st.taxLabel}</th>}<th className={`${th} px-3 text-right`}>Amount</th></tr></thead>
        <tbody>{inv.items.map((i, k) => <tr key={k} className="border-b"><td className="py-3 pl-3 text-ink">{i.description}</td><td className={num}>{i.qty}</td><td className={num}>{inr(i.unitPrice)}</td><td className={num}>{i.discount ? `−${inr(i.discount)}` : "–"}</td>{rates.length > 0 && <td className={num}>{i.gstRate ? `${i.gstRate}%` : "Nil"}</td>}<td className={`${num} pr-3 font-medium text-ink`}>{inrExact(lineNet(i))}</td></tr>)}</tbody>
      </table></div>
      <div className="mt-5 flex flex-wrap justify-between gap-8">
        <div className="min-w-56 flex-1">
          {inv.payments.length > 0 && <><p className="mb-2 text-xs text-muted">Payments received</p><ul className="space-y-1.5">{inv.payments.map((y) => <li key={y.id} className="flex max-w-xs justify-between gap-4 tabular-nums"><span>{fmtDate(y.date)} · {y.method}{y.reference && <span className="block text-xs text-muted">Ref {y.reference}</span>}</span><span className="text-ink">{inr(y.amount)}</span></li>)}</ul></>}
          {inv.notes && <p className="mt-4"><span className="block text-xs text-muted">Notes</span>{inv.notes}</p>}
        </div>
        <dl className="w-full space-y-2 tabular-nums sm:w-72">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="text-ink">{inrExact(t.subtotal)}</dd></div>
          {t.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd className="text-ink">−{inrExact(t.discount)}</dd></div>}
          {rates.map((r) => <div key={r} className="flex justify-between"><dt>{st.taxLabel} at {r}% (demo rate)</dt><dd className="text-ink">{inrExact(sum(inv.items.filter((i) => i.gstRate === r), lineTax))}</dd></div>)}
          <div className="flex justify-between border-t pt-2 text-[15px] font-semibold text-ink"><dt>Total</dt><dd>{inr(t.total)}</dd></div>
          <div className="flex justify-between"><dt>Amount paid</dt><dd className="text-ink">{inr(t.paid)}</dd></div>
          <div className={`flex justify-between rounded-lg px-3 py-2.5 text-[15px] font-semibold ${t.balance ? "bg-bad-soft text-bad" : "bg-good-soft text-good"}`}><dt>Balance due</dt><dd>{inr(t.balance)}</dd></div>
        </dl>
      </div>
      <p className="mt-8 text-ink">{st.invoiceFooter}</p>
      {rates.length > 0 && <p className="mt-1 text-xs text-muted">{st.taxLabel} shown is a sample calculation. Rates differ between treatments and must be confirmed before real use.</p>}
    </PrintDoc>
  );
}
