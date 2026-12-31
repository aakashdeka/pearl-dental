"use client";
import { CalendarPlus, Download, Eye, MessageCircle, MoreHorizontal, Pencil, Search, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { PageHead } from "@/components/layout/shell";
import { Avatar, Button, Card, Empty, Input, Menu, Select, StatusBadge } from "@/components/ui/base";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ageOn, fmtDate, today } from "@/lib/date";
import { totals, visitSummary } from "@/lib/domain";
import { openUI, useCan, useDB } from "@/lib/store";
import type { Patient } from "@/lib/types";
import { download, fmtPhone, inr, toCSV } from "@/lib/utils";

export default function Patients() {
  const db = useDB();
  const can = useCan();
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [gender, setGender] = React.useState("");
  const [age, setAge] = React.useState("");
  const [extra, setExtra] = React.useState("");
  const visits = React.useMemo(() => visitSummary(db), [db]);
  const due = React.useMemo(() => { const m = new Map<string, number>(); for (const i of db.invoices) { const b = totals(i).balance; if (b) m.set(i.patientId, (m.get(i.patientId) ?? 0) + b); } return m; }, [db.invoices]);
  const s = q.trim().toLowerCase(), digits = s.replace(/\D/g, "");
  const rows = db.patients.filter((p) => {
    const a = ageOn(p.dob);
    return (!s || p.name.toLowerCase().includes(s) || p.id.toLowerCase().includes(s) || (digits.length > 2 && p.phone.includes(digits)))
      && (!status || p.status === status) && (!gender || p.gender === gender)
      && (!age || (age === "child" ? a < 13 : age === "teen" ? a >= 13 && a < 20 : age === "adult" ? a >= 20 && a < 60 : a >= 60))
      && (!extra || (extra === "due" ? due.has(p.id) : extra === "alert" ? p.alerts.length > 0 : extra === "upcoming" ? !!visits.get(p.id)?.next : !visits.get(p.id)?.next));
  });
  const menu = (p: Patient) => <Menu trigger={<Button variant="ghost" size="iconSm" aria-label={`Actions for ${p.name}`}><MoreHorizontal /></Button>} items={[{ label: "View profile", icon: Eye, onSelect: () => router.push(`/patients/view?id=${p.id}`) }, { label: "Edit details", icon: Pencil, onSelect: () => router.push(`/patients/edit?id=${p.id}`) }, { label: "Book appointment", icon: CalendarPlus, onSelect: () => openUI({ booking: { patientId: p.id } }) }, { label: "Message on WhatsApp", icon: MessageCircle, onSelect: () => openUI({ message: { patientId: p.id } }) }]} />;
  const cols: Column<Patient>[] = [
    { key: "name", head: "Patient", sort: (p) => p.name, cell: (p) => <span className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} /><span className="min-w-0"><Link href={`/patients/view?id=${p.id}`} onClick={(e) => e.stopPropagation()} className="block max-w-48 truncate font-medium text-ink hover:text-teal-700">{p.name}</Link><span className="block text-xs text-muted tabular-nums">{p.id}</span></span></span> },
    { key: "age", head: "Age / gender", sort: (p) => ageOn(p.dob), cell: (p) => <span className="whitespace-nowrap">{ageOn(p.dob)} · {p.gender}</span> },
    { key: "phone", head: "Mobile", cell: (p) => <span className="whitespace-nowrap tabular-nums">{fmtPhone(p.phone)}</span> },
    { key: "email", head: "Email", className: "max-xl:hidden", cell: (p) => <span className="block max-w-52 truncate">{p.email ?? "–"}</span> },
    { key: "last", head: "Last visit", sort: (p) => visits.get(p.id)?.last?.date ?? "", cell: (p) => <span className="tabular-nums">{fmtDate(visits.get(p.id)?.last?.date)}</span> },
    { key: "next", head: "Next appointment", sort: (p) => visits.get(p.id)?.next?.date ?? "", cell: (p) => { const n = visits.get(p.id)?.next; return n ? <span className="font-medium whitespace-nowrap text-teal-700 tabular-nums">{n.date === today() ? "Today" : fmtDate(n.date)}, {n.time}</span> : "–"; } },
    ...(can("billing") ? [{ key: "due", head: "Due", right: true, sort: (p: Patient) => due.get(p.id) ?? 0, cell: (p: Patient) => due.has(p.id) ? <span className="font-medium text-bad">{inr(due.get(p.id)!)}</span> : "–" }] : []),
    { key: "status", head: "Status", sort: (p) => p.status, cell: (p) => <StatusBadge status={p.status} /> },
    { key: "act", head: "", right: true, cell: menu },
    { key: "id", head: "ID", className: "hidden", sort: (p) => p.registeredOn + p.id, cell: () => null },
  ];
  const clear = () => { setQ(""); setStatus(""); setGender(""); setAge(""); setExtra(""); };
  return (
    <>
      <PageHead title="Patients" sub={`${db.patients.length} registered patients`}>
        <Button variant="outline" onClick={() => download(`patients-${today()}.csv`, toCSV(["Patient ID", "Name", "Age", "Gender", "Mobile", "Email", "Last visit", "Next appointment", "Status"], rows.map((p) => [p.id, p.name, ageOn(p.dob), p.gender, fmtPhone(p.phone).replace("+", ""), p.email ?? "", fmtDate(visits.get(p.id)?.last?.date), fmtDate(visits.get(p.id)?.next?.date), p.status])))}><Download />Export</Button>
        <Button asChild><Link href="/patients/new"><UserPlus />Add patient</Link></Button>
      </PageHead>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 p-4">
          <span className="relative min-w-56 flex-1 max-sm:basis-full"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search patients" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, phone or patient ID" className="pl-9" /></span>
          <Select aria-label="Status" wrapClass="w-36 max-sm:flex-1" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option>{["New", "Active", "Inactive"].map((x) => <option key={x}>{x}</option>)}</Select>
          <Select aria-label="Gender" wrapClass="w-36 max-sm:flex-1" value={gender} onChange={(e) => setGender(e.target.value)}><option value="">Any gender</option>{["Female", "Male", "Other"].map((x) => <option key={x}>{x}</option>)}</Select>
          <Select aria-label="Age group" wrapClass="w-40 max-sm:flex-1" value={age} onChange={(e) => setAge(e.target.value)}><option value="">Any age</option><option value="child">Children under 13</option><option value="teen">13 to 19</option><option value="adult">20 to 59</option><option value="senior">60 and over</option></Select>
          <Select aria-label="More filters" wrapClass="w-48 max-sm:flex-1" value={extra} onChange={(e) => setExtra(e.target.value)}><option value="">All records</option>{can("billing") && <option value="due">Payment due</option>}<option value="upcoming">Upcoming visit</option><option value="none">No upcoming visit</option><option value="alert">Has medical alerts</option></Select>
        </div>
        <DataTable key={[q, status, gender, age, extra].join()} rows={rows} columns={cols} noun="patients" initialSort={{ key: "id", desc: true }} onRow={(p) => router.push(`/patients/view?id=${p.id}`)}
          mobile={(p) => <div className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} size={40} /><div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{p.name}</p><p className="text-xs text-muted tabular-nums">{p.id} · {ageOn(p.dob)} · {p.gender}</p><p className="text-xs text-muted tabular-nums">{fmtPhone(p.phone)}</p></div><StatusBadge status={p.status} />{menu(p)}</div>}
          empty={<div className="border-t"><Empty icon={Users} title="No patients match these filters" body="Try a different spelling or clear the filters." action={<Button variant="outline" onClick={clear}>Clear filters</Button>} /></div>} />
      </Card>
    </>
  );
}
