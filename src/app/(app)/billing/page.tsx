"use client";
import { Download, IndianRupee, Plus, ReceiptIndianRupee, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { PageHead } from "@/components/layout/shell";
import { Button, Card, Empty, Input, Select, StatusBadge } from "@/components/ui/base";
import { DataTable, type Column } from "@/components/ui/data-table";
import { addDays, fmtDate, startOfMonth, today } from "@/lib/date";
import { revenueBetween, totals } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { openUI, useDB } from "@/lib/store";
import type { Invoice } from "@/lib/types";
import { cn, download, inr, sum, toCSV } from "@/lib/utils";

export default function Billing() {
  const db = useDB();
  const router = useRouter();
  const t = today();
  const [status, setStatus] = useQueryState("status", "");
  const [q, setQ] = React.useState(""), [span, setSpan] = React.useState("");
  const P = React.useMemo(() => new Map(db.patients.map((p) => [p.id, p.name])), [db.patients]);
  const T = React.useMemo(() => new Map(db.invoices.map((i) => [i.id, totals(i)])), [db.invoices]);
  const s = q.trim().toLowerCase();
  const from = span === "today" ? t : span === "week" ? addDays(t, -6) : span === "month" ? startOfMonth(t) : span === "90" ? addDays(t, -89) : "";
  const rows = db.invoices.filter((i) => { const x = T.get(i.id)!; return (!from || i.date >= from) && (!status || (status === "due" ? x.balance > 0 : status === "overdue" ? x.balance > 0 && i.dueDate < t : x.status === status)) && (!s || i.id.toLowerCase().includes(s) || i.patientId.toLowerCase().includes(s) || (P.get(i.patientId) ?? "").toLowerCase().includes(s)); });
  const due = db.invoices.filter((i) => T.get(i.id)!.balance > 0), late = due.filter((i) => i.dueDate < t);
  const cols: Column<Invoice>[] = [
    { key: "id", head: "Invoice", sort: (i) => i.date + i.id, cell: (i) => <Link href={`/billing/view?id=${encodeURIComponent(i.id)}`} onClick={(e) => e.stopPropagation()} className="font-medium whitespace-nowrap text-ink hover:text-teal-700">{i.id}</Link> },
    { key: "date", head: "Date", sort: (i) => i.date, cell: (i) => <span className="tabular-nums">{fmtDate(i.date)}</span> },
    { key: "p", head: "Patient", sort: (i) => P.get(i.patientId) ?? "", cell: (i) => <span><span className="block text-ink">{P.get(i.patientId)}</span><span className="block text-xs text-muted">{i.patientId}</span></span> },
    { key: "items", head: "For", className: "max-xl:hidden", cell: (i) => <span className="block max-w-60 truncate">{i.items.map((x) => x.description).join(", ")}</span> },
    { key: "total", head: "Total", right: true, sort: (i) => T.get(i.id)!.total, cell: (i) => <span className="text-ink">{inr(T.get(i.id)!.total)}</span> },
    { key: "bal", head: "Balance", right: true, sort: (i) => T.get(i.id)!.balance, cell: (i) => { const b = T.get(i.id)!.balance; return b ? <span className="font-medium text-bad">{inr(b)}</span> : "–"; } },
    { key: "s", head: "Status", sort: (i) => T.get(i.id)!.status, cell: (i) => <StatusBadge status={T.get(i.id)!.status} /> },
    { key: "a", head: "", right: true, cell: (i) => T.get(i.id)!.balance > 0 && <Button size="sm" variant="soft" onClick={(e) => { e.stopPropagation(); openUI({ payment: { invoiceId: i.id } }); }}>Record payment</Button> },
  ];
  const cards = [["Collected today", revenueBetween(db, t, t), "Payments received", ""], ["Collected this month", revenueBetween(db, startOfMonth(t), t), "All payment methods", ""], ["Outstanding", sum(due, (i) => T.get(i.id)!.balance), `${due.length} open invoices`, "due"], ["Overdue", sum(late, (i) => T.get(i.id)!.balance), `${late.length} past the due date`, "overdue"]] as const;
  return (
    <>
      <PageHead title="Billing" sub="Invoices, payments and balances">
        <Button variant="outline" onClick={() => download(`invoices-${t}.csv`, toCSV(["Invoice", "Date", "Patient", "Patient ID", "Total", "Paid", "Balance", "Status"], rows.map((i) => { const x = T.get(i.id)!; return [i.id, fmtDate(i.date), P.get(i.patientId) ?? "", i.patientId, x.total, x.paid, x.balance, x.status]; })))}><Download />Export</Button>
        <Button asChild><Link href="/billing/new"><Plus />Create invoice</Link></Button>
      </PageHead>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{cards.map(([l, v, n, f]) => { const inner = <><p className="text-[13px] text-muted">{l}</p><p className={cn("mt-1 text-xl font-semibold tabular-nums sm:text-2xl", l === "Overdue" && v > 0 ? "text-bad" : "text-ink")}>{inr(v)}</p><p className="mt-0.5 text-xs text-muted">{n}</p></>; const c = "rounded-2xl border bg-white p-4 text-left shadow-card sm:p-5"; return f ? <button key={l} type="button" aria-pressed={status === f} onClick={() => setStatus(status === f ? "" : f)} className={cn(c, "hover:border-[#c6d3d8]", status === f && "border-teal-500 bg-teal-50/40")}>{inner}</button> : <div key={l} className={c}>{inner}</div>; })}</div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 p-4">
          <span className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search invoices" className="pl-9" placeholder="Search invoice number or patient" value={q} onChange={(e) => setQ(e.target.value)} /></span>
          <Select aria-label="Payment status" wrapClass="w-44 max-sm:flex-1" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option><option>Paid</option><option>Partially Paid</option><option>Unpaid</option><option value="due">Balance due</option><option value="overdue">Overdue</option></Select>
          <Select aria-label="Period" wrapClass="w-40 max-sm:flex-1" value={span} onChange={(e) => setSpan(e.target.value)}><option value="">All dates</option><option value="today">Today</option><option value="week">Last 7 days</option><option value="month">This month</option><option value="90">Last 90 days</option></Select>
        </div>
        <DataTable key={[q, status, span].join()} rows={rows} columns={cols} noun="invoices" initialSort={{ key: "id", desc: true }} onRow={(i) => router.push(`/billing/view?id=${encodeURIComponent(i.id)}`)}
          mobile={(i) => { const x = T.get(i.id)!; return <div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-lg bg-teal-50 text-teal-600"><IndianRupee className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{P.get(i.patientId)}</p><p className="text-xs text-muted">{i.id} · {fmtDate(i.date)}</p></div><div className="text-right"><p className="font-medium text-ink tabular-nums">{inr(x.total)}</p>{x.balance > 0 ? <p className="text-xs text-bad tabular-nums">{inr(x.balance)} due</p> : <p className="text-xs text-good">Paid</p>}</div></div>; }}
          empty={<div className="border-t"><Empty icon={ReceiptIndianRupee} title="No invoices match" action={<Button variant="outline" onClick={() => { setQ(""); setStatus(""); setSpan(""); }}>Clear filters</Button>} /></div>} />
      </Card>
    </>
  );
}
