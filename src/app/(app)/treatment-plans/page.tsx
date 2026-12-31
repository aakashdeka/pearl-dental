"use client";
import { ClipboardList, Plus, Search } from "lucide-react";
import * as React from "react";
import { PLAN_STATUSES, PRIORITIES } from "@/components/dialogs/plan";
import { PageHead } from "@/components/layout/shell";
import { PlanCard } from "@/components/plan-card";
import { Button, Card, Empty, Input, Select } from "@/components/ui/base";
import { openUI, useDB } from "@/lib/store";
import { cn, inr, sum } from "@/lib/utils";

export default function Plans() {
  const db = useDB();
  const [q, setQ] = React.useState(""), [status, setStatus] = React.useState(""), [prio, setPrio] = React.useState(""), [doc, setDoc] = React.useState("");
  const name = (id: string) => db.patients.find((p) => p.id === id)?.name ?? "";
  const s = q.trim().toLowerCase();
  const order = ["In progress", "Approved", "Awaiting patient approval", "Proposed", "Completed", "Cancelled"];
  const list = db.plans.filter((p) => (!status || p.status === status) && (!prio || p.priority === prio) && (!doc || p.dentistId === doc) && (!s || `${name(p.patientId)} ${p.title} ${p.patientId}`.toLowerCase().includes(s))).sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority));
  return (
    <>
      <PageHead title="Treatment plans" sub="From proposal to the last visit"><Button onClick={() => openUI({ plan: {} })}><Plus />New plan</Button></PageHead>
      <Card className="mb-5 grid grid-cols-2 overflow-hidden sm:grid-cols-3 xl:grid-cols-6">{PLAN_STATUSES.map((x) => { const l = db.plans.filter((p) => p.status === x); return <button key={x} type="button" aria-pressed={status === x} onClick={() => setStatus(status === x ? "" : x)} className={cn("border-r border-b px-4 py-3.5 text-left transition-colors hover:bg-soft", status === x && "bg-teal-50")}><span className="block truncate text-[13px] text-muted">{x}</span><span className="text-xl font-semibold text-ink tabular-nums">{l.length}</span><span className="ml-2 text-xs text-muted tabular-nums">{inr(sum(l, (p) => sum(p.items, (i) => i.cost)))}</span></button>; })}</Card>
      <div className="mb-4 flex flex-wrap gap-2">
        <span className="relative min-w-56 flex-1 sm:max-w-80"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search plans" className="pl-9" placeholder="Search patient or plan" value={q} onChange={(e) => setQ(e.target.value)} /></span>
        <Select aria-label="Priority" wrapClass="w-40" value={prio} onChange={(e) => setPrio(e.target.value)}><option value="">Any priority</option>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</Select>
        <Select aria-label="Dentist" wrapClass="w-44" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">All dentists</option>{db.staff.filter((x) => x.kind === "Dentist").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
      </div>
      <div className="space-y-5">{list.map((p) => <PlanCard key={p.id} plan={p} editable showPatient />)}</div>
      {!list.length && <Card><Empty icon={ClipboardList} title="No plans match" action={<Button variant="outline" onClick={() => { setQ(""); setStatus(""); setPrio(""); setDoc(""); }}>Clear filters</Button>} /></Card>}
    </>
  );
}
