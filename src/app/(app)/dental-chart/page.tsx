"use client";
import { AlertTriangle, UserRound } from "lucide-react";
import Link from "next/link";
import { DentalChart } from "@/components/dental-chart";
import { PageHead } from "@/components/layout/shell";
import { PatientPicker } from "@/components/patient-picker";
import { Avatar, Button, Card } from "@/components/ui/base";
import { ageOn, today } from "@/lib/date";
import { byTime, isOpen } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { useDB, useUser } from "@/lib/store";

export default function ChartPage() {
  const db = useDB();
  const user = useUser()!;
  // Opens on whoever is in the chair now, which is who the dentist wants to chart.
  const now = db.appointments.filter((a) => a.date === today() && isOpen(a)).sort((a, b) => Number(b.status === "In progress") - Number(a.status === "In progress") || Number(b.dentistId === user.staffId) - Number(a.dentistId === user.staffId) || byTime(a, b));
  const [pid, setPid] = useQueryState("patient", now[0]?.patientId ?? db.scenarios[1].patientId);
  const p = db.patients.find((x) => x.id === pid) ?? db.patients[0];
  return (
    <>
      <PageHead title="Dental chart" sub="Record the condition of every tooth" />
      <Card className="mb-5 flex flex-wrap items-center gap-4 p-4">
        <Avatar name={p.name} photo={p.photo} size={44} />
        <div className="min-w-40"><p className="font-display font-semibold text-ink">{p.name}</p><p className="text-[13px] text-muted">{p.id} · {ageOn(p.dob)} yrs · {p.gender}</p></div>
        {p.alerts.length > 0 && <p className="flex items-center gap-2 rounded-lg bg-bad-soft px-3 py-1.5 text-[13px] text-bad"><AlertTriangle className="size-4 shrink-0" />{p.alerts.join(" · ")}</p>}
        <div className="flex w-full gap-2 sm:ml-auto sm:w-auto"><PatientPicker value={p.id} onChange={setPid} className="min-w-0 flex-1 sm:w-72 sm:flex-none" /><Button asChild variant="outline"><Link href={`/patients/view?id=${p.id}`}><UserRound />Profile</Link></Button></div>
      </Card>
      <DentalChart key={p.id} patient={p} editable />
    </>
  );
}
