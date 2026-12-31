"use client";
import { useRecordId } from "@/lib/hooks";
import { NotFoundCard } from "@/components/not-found-card";
import { PrintDoc } from "@/components/print-doc";
import { Detail } from "@/components/ui/base";
import { ageOn, fmtDate, fmtTime, today } from "@/lib/date";
import { currentChart, patientBalance, toothName, visitSummary } from "@/lib/domain";
import { useCan, useDB } from "@/lib/store";
import { fmtPhone, inr } from "@/lib/utils";

const H = ({ children }: { children: string }) => <h2 className="mt-6 mb-2.5 text-sm font-semibold text-teal-700">{children}</h2>;
export default function Summary() {
  const id = useRecordId();
  const db = useDB();
  const can = useCan();
  const p = db.patients.find((x) => x.id === id);
  if (!p) return <NotFoundCard what="patient" back="/patients" />;
  const v = visitSummary(db).get(p.id);
  const teeth = [...currentChart(db, p.id).values()].filter((t) => t.condition !== "Healthy").sort((a, b) => a.tooth - b.tooth);
  const recs = db.records.filter((r) => r.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const plans = db.plans.filter((x) => x.patientId === p.id && !["Completed", "Cancelled"].includes(x.status));
  const th = "border-b py-2 pr-3 text-left font-medium text-muted", td = "border-b py-2 pr-3 align-top";
  return (
    <PrintDoc file={`${p.id}-summary`} kind="Patient summary" number={p.id} meta={<p>Printed {fmtDate(today())}</p>}>
      <H>Patient</H>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3"><Detail label="Name">{p.name}</Detail><Detail label="Age and gender">{ageOn(p.dob)} years, {p.gender}</Detail><Detail label="Date of birth">{fmtDate(p.dob)}</Detail><Detail label="Mobile">{fmtPhone(p.phone)}</Detail><Detail label="Registered">{fmtDate(p.registeredOn)}</Detail><Detail label="Next appointment">{v?.next ? `${fmtDate(v.next.date)}, ${fmtTime(v.next.time)}` : "Not booked"}</Detail><Detail label="Address" className="col-span-2">{p.address}, {p.city} {p.pincode}</Detail>{can("billing") && <Detail label="Balance due">{inr(patientBalance(db, p.id))}</Detail>}</dl>
      <H>Medical</H>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3"><Detail label="Allergies">{p.allergies.join(", ") || "None known"}</Detail><Detail label="Conditions">{p.conditions.join(", ") || "None reported"}</Detail><Detail label="Medications">{p.medications || "None"}</Detail><Detail label="Alerts">{p.alerts.join(", ") || "None"}</Detail></dl>
      <H>Dental findings</H>
      {teeth.length ? <table className="w-full"><thead><tr><th className={th}>Tooth</th><th className={th}>Condition</th><th className={th}>Notes</th></tr></thead><tbody>{teeth.map((t) => <tr key={t.id}><td className={td}><b className="font-semibold text-ink">{t.tooth}</b> {toothName(t.tooth).toLowerCase()}</td><td className={td}>{t.condition}</td><td className={td}>{t.notes}</td></tr>)}</tbody></table> : <p>No abnormal findings recorded.</p>}
      {plans.length > 0 && <><H>Current treatment plans</H><ul className="space-y-1.5">{plans.map((x) => <li key={x.id}><b className="font-semibold text-ink">{x.title}</b> ({x.status.toLowerCase()}): {x.items.map((i) => `${db.treatments.find((t) => t.id === i.treatmentId)?.name}${i.teeth.length ? ` on ${i.teeth.join(", ")}` : ""}`).join("; ")}</li>)}</ul></>}
      <H>Recent treatment</H>
      {recs.length ? <table className="w-full"><thead><tr><th className={th}>Date</th><th className={th}>Treatment</th><th className={th}>Dentist</th></tr></thead><tbody>{recs.map((r) => <tr key={r.id} className="break-inside-avoid"><td className={td}>{fmtDate(r.date)}</td><td className={td}>{db.treatments.find((t) => t.id === r.treatmentId)?.name}{r.teeth.length ? `, tooth ${r.teeth.join(", ")}` : ""}<span className="block text-muted">{r.notes}</span></td><td className={td}>{db.staff.find((s) => s.id === r.dentistId)?.name}</td></tr>)}</tbody></table> : <p>No treatment recorded yet.</p>}
    </PrintDoc>
  );
}
