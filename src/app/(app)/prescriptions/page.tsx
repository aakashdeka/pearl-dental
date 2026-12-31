"use client";
import { Pill, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { PageHead } from "@/components/layout/shell";
import { Badge, Button, Card, Empty, Input, Select } from "@/components/ui/base";
import { DataTable, type Column } from "@/components/ui/data-table";
import { fmtDate } from "@/lib/date";
import { useDB } from "@/lib/store";
import type { Prescription } from "@/lib/types";

export default function Prescriptions() {
  const db = useDB();
  const router = useRouter();
  const [q, setQ] = React.useState(""), [doc, setDoc] = React.useState("");
  const pn = (id: string) => db.patients.find((p) => p.id === id)?.name ?? "", dn = (id: string) => db.staff.find((p) => p.id === id)?.name ?? "";
  const s = q.trim().toLowerCase();
  const rows = db.prescriptions.filter((x) => (!doc || x.dentistId === doc) && (!s || `${x.id} ${pn(x.patientId)} ${x.diagnosis} ${x.medicines.map((m) => m.name).join(" ")}`.toLowerCase().includes(s)));
  const cols: Column<Prescription>[] = [
    { key: "id", head: "Prescription", sort: (x) => x.id, cell: (x) => <Link href={`/prescriptions/view?id=${x.id}`} className="font-medium whitespace-nowrap text-ink hover:text-teal-700">{x.id}{x.sample && <Badge tone="amber" className="ml-2">Sample</Badge>}</Link> },
    { key: "date", head: "Date", sort: (x) => x.date + x.id, cell: (x) => <span className="tabular-nums">{fmtDate(x.date)}</span> },
    { key: "p", head: "Patient", sort: (x) => pn(x.patientId), cell: (x) => <span className="text-ink">{pn(x.patientId)}</span> },
    { key: "dx", head: "Diagnosis", cell: (x) => x.diagnosis }, { key: "m", head: "Medicines", className: "max-xl:hidden", cell: (x) => <span className="block max-w-72 truncate">{x.medicines.map((m) => m.name).join(", ")}</span> },
    { key: "d", head: "Dentist", sort: (x) => dn(x.dentistId), cell: (x) => dn(x.dentistId) },
  ];
  return (
    <>
      <PageHead title="Prescriptions" sub="Checked against each patient’s allergies as you write"><Button asChild><Link href="/prescriptions/new"><Plus />Write prescription</Link></Button></PageHead>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 p-4"><span className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search prescriptions" className="pl-9" placeholder="Search patient, diagnosis or medicine" value={q} onChange={(e) => setQ(e.target.value)} /></span><Select aria-label="Dentist" wrapClass="w-44" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">All dentists</option>{db.staff.filter((x) => x.kind === "Dentist").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></div>
        <DataTable rows={rows} columns={cols} noun="prescriptions" initialSort={{ key: "date", desc: true }} onRow={(x) => router.push(`/prescriptions/view?id=${x.id}`)} mobile={(x) => <div><p className="font-medium text-ink">{pn(x.patientId)}</p><p className="text-[13px]">{x.diagnosis}</p><p className="text-xs text-muted">{x.id} · {fmtDate(x.date)}</p></div>} empty={<div className="border-t"><Empty icon={Pill} title="No prescriptions match" /></div>} />
      </Card>
    </>
  );
}
