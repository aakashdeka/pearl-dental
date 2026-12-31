"use client";
import { useRecordId } from "@/lib/hooks";
import { NotFoundCard } from "@/components/not-found-card";
import { PrintDoc } from "@/components/print-doc";
import { Badge, Detail } from "@/components/ui/base";
import { ageOn, fmtDate } from "@/lib/date";
import { useDB } from "@/lib/store";

export default function PrescriptionPage() {
  const id = useRecordId();
  const db = useDB();
  const rx = db.prescriptions.find((x) => x.id === id);
  if (!rx) return <NotFoundCard what="prescription" back="/prescriptions" />;
  const p = db.patients.find((x) => x.id === rx.patientId)!, d = db.staff.find((x) => x.id === rx.dentistId);
  return (
    <PrintDoc file={rx.id} kind="Prescription" number={rx.id} meta={<p>Date: {fmtDate(rx.date)}</p>}>
      {rx.sample && <p className="mt-5 rounded-lg bg-warn-soft px-3.5 py-2 text-center font-medium text-warn">Sample prescription for a fictional patient. Not valid for dispensing.</p>}
      <dl className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-4"><Detail label="Patient"><b className="font-semibold">{p.name}</b></Detail><Detail label="Patient ID">{p.id}</Detail><Detail label="Age and gender">{ageOn(p.dob, rx.date)} years, {p.gender}</Detail><Detail label="Allergies">{p.allergies.length ? p.allergies.map((a) => <Badge key={a} tone="red" className="mr-1">{a}</Badge>) : "None known"}</Detail><Detail label="Diagnosis" className="col-span-full">{rx.diagnosis}</Detail></dl>
      <p className="mb-3 font-display text-3xl font-semibold text-teal-700" aria-label="Medicines">℞</p>
      <ol className="divide-y border-y">{rx.medicines.map((m, i) => <li key={i} className="grid break-inside-avoid gap-x-5 gap-y-1 py-3.5 sm:grid-cols-[24px_1.5fr_2fr]"><span className="text-muted max-sm:hidden">{i + 1}.</span><div><p className="text-[15px] font-semibold text-ink">{m.name}</p>{m.instructions && <p>{m.instructions}</p>}</div><p className="text-ink">{m.dosage}, {m.frequency.toLowerCase()}<span className="block text-body">for {m.duration}</span></p></li>)}</ol>
      {rx.advice && <div className="mt-5"><p className="text-xs text-muted">Advice</p><p className="mt-1 text-ink">{rx.advice}</p></div>}
      <div className="mt-16 flex justify-end"><div className="w-60 border-t border-ink pt-2 text-center"><p className="font-semibold text-ink">{d?.name}</p><p>{d?.qualifications}</p><p>Reg. no. {d?.registrationNo ?? "–"}</p><p className="mt-1 text-xs text-muted">Signature</p></div></div>
    </PrintDoc>
  );
}
