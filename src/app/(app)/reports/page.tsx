"use client";
import { Download, Printer } from "lucide-react";
import * as React from "react";
import { BarsChart, Donut, Legend, OUTCOME, RankBars, SERIES, TrendChart } from "@/components/charts";
import { PageHead } from "@/components/layout/shell";
import { Button, Card, CardHead, Segmented, Select, Tabs } from "@/components/ui/base";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, addMonths, diffDays, fmtDate, fmtDay, MONTHS, startOfFY, startOfMonth, startOfWeek, today } from "@/lib/date";
import { isOpen, totals } from "@/lib/domain";
import { useQueryState } from "@/lib/hooks";
import { useDB } from "@/lib/store";
import { cn, download, inr, inrShort, pct, sum, toCSV } from "@/lib/utils";

type Grain = "day" | "week" | "month" | "year";
const PRESETS: Record<string, [string, (t: string) => [string, string]]> = {
  "7d": ["Last 7 days", (t) => [addDays(t, -6), t]], "30d": ["Last 30 days", (t) => [addDays(t, -29), t]], month: ["This month", (t) => [startOfMonth(t), t]], last: ["Last month", (t) => [addMonths(startOfMonth(t), -1), addDays(startOfMonth(t), -1)]],
  "90d": ["Last 90 days", (t) => [addDays(t, -89), t]], fy: ["This financial year", (t) => [startOfFY(t), t]], "12m": ["Last 12 months", (t) => [addMonths(startOfMonth(t), -11), t]],
};
const num = (n: number) => n.toLocaleString("en-IN");
const bucket = (d: string, g: Grain) => (g === "day" ? d : g === "week" ? startOfWeek(d) : g === "month" ? startOfMonth(d) : startOfFY(d));
const label = (d: string, g: Grain) => (g === "day" || g === "week" ? fmtDay(d) : g === "month" ? `${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)} ${d.slice(2, 4)}` : `FY ${d.slice(0, 4)}-${String(Number(d.slice(2, 4)) + 1).padStart(2, "0")}`);
function buckets(from: string, to: string, g: Grain) { const out: string[] = []; for (let d = bucket(from, g); d <= to; d = g === "day" ? addDays(d, 1) : g === "week" ? addDays(d, 7) : addMonths(d, g === "month" ? 1 : 12)) out.push(d); return out; }

function Stats({ items }: { items: [string, string, string?][] }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{items.map(([l, v, n]) => <Card key={l} className="p-4 sm:p-5"><p className="text-[13px] text-muted">{l}</p><p className="mt-1 text-xl font-semibold text-ink tabular-nums sm:text-2xl">{v}</p>{n && <p className="mt-0.5 text-xs text-muted">{n}</p>}</Card>)}</div>;
}
function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return <div className="scroll-thin max-h-96 overflow-auto border-t"><table className="w-full text-sm"><thead className="sticky top-0 bg-[#fafcfc]"><tr>{head.map((h, i) => <th key={h} className={cn("border-b px-5 py-2.5 text-xs font-medium whitespace-nowrap text-muted", i ? "text-right" : "text-left")}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-b last:border-0">{r.map((c, k) => <td key={k} className={cn("px-5 py-2.5 whitespace-nowrap", k ? "text-right tabular-nums" : "text-ink")}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export default function Reports() {
  const db = useDB();
  const t = today();
  const [tab, setTab] = useQueryState("report", "financial");
  const [preset, setPreset] = React.useState("30d"), [cf, setCf] = React.useState(addDays(t, -29)), [ct, setCt] = React.useState(t), [doc, setDoc] = React.useState("");
  const [from, to] = preset === "custom" ? [cf, ct] : PRESETS[preset][1](t);
  const days = diffDays(to, from) + 1;
  const auto: Grain = days <= 31 ? "day" : days <= 120 ? "week" : "month";
  const [grainPick, setGrain] = React.useState<Grain | "">("");
  const g = grainPick || auto;
  const setRange = (p: string) => { setPreset(p); setGrain(""); };

  const r = React.useMemo(() => {
    const within = (d: string) => d >= from && d <= to;
    const bs = buckets(from, to, g), idx = new Map(bs.map((b, i) => [b, i]));
    const series = <K extends string>(keys: K[]) => bs.map((b) => ({ x: label(b, g), ...(Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>) }));
    const invoices = db.invoices.filter((i) => !doc || i.dentistId === doc);
    const pays = invoices.flatMap((i) => i.payments.filter((p) => within(p.date)).map((p) => ({ ...p, invoice: i })));
    const billed = invoices.filter((i) => within(i.date));
    const rev = series(["collected", "billed"]);
    for (const p of pays) rev[idx.get(bucket(p.date, g))!].collected += p.amount;
    for (const i of billed) rev[idx.get(bucket(i.date, g))!].billed += totals(i).total;
    const methods = ["UPI", "Card", "Cash", "Bank Transfer"].map((m, i) => ({ label: m, value: sum(pays.filter((p) => p.method === m), (p) => p.amount), color: SERIES[i] }));
    const due = invoices.map((i) => ({ i, t: totals(i) })).filter((x) => x.t.balance > 0).sort((a, b) => b.t.balance - a.t.balance);

    const appts = db.appointments.filter((a) => within(a.date) && (!doc || a.dentistId === doc));
    const done = appts.filter((a) => a.status === "Completed");
    const firstSeen = new Map<string, string>();
    for (const a of db.appointments) if (a.status === "Completed" && (!firstSeen.has(a.patientId) || a.date < firstSeen.get(a.patientId)!)) firstSeen.set(a.patientId, a.date);
    const visits = series(["fresh", "back"]);
    const freq = new Map<string, number>();
    for (const a of done) { visits[idx.get(bucket(a.date, g))!][firstSeen.get(a.patientId) === a.date ? "fresh" : "back"]++; freq.set(a.patientId, (freq.get(a.patientId) ?? 0) + 1); }
    const reg = series(["n"]);
    for (const p of db.patients) if (within(p.registeredOn)) reg[idx.get(bucket(p.registeredOn, g))!].n++;
    let run = db.patients.filter((p) => p.registeredOn < from).length;
    const growth = reg.map((x) => ({ x: x.x, n: (run += x.n) }));
    const f = [...freq.values()];
    const newSeen = [...freq.keys()].filter((id) => within(firstSeen.get(id)!)).length;

    const tr = db.treatments.map((x) => { const a = appts.filter((y) => y.treatmentId === x.id && y.date <= t), c = a.filter((y) => y.status === "Completed").length; return { id: x.id, name: x.name, booked: a.length, done: c, rate: pct(c, a.filter((y) => !isOpen(y)).length), rev: 0 }; });
    // Payments settle invoices, so each is shared between its treatments by value.
    for (const p of pays) { const net = sum(p.invoice.items, (i) => i.qty * i.unitPrice - i.discount) || 1; for (const i of p.invoice.items) { const x = tr.find((y) => y.id === i.treatmentId); if (x) x.rev += (p.amount * (i.qty * i.unitPrice - i.discount)) / net; } }
    const out = series(["Completed", "Pending", "Cancelled", "No-show"]);
    for (const a of appts) out[idx.get(bucket(a.date, g))!][isOpen(a) ? "Pending" : (a.status as "Completed")]++;
    const by = (s: string) => appts.filter((a) => (s === "Pending" ? isOpen(a) : a.status === s)).length;
    const docs = db.staff.filter((s) => s.kind === "Dentist" && (!doc || s.id === doc)).map((s) => { const m = appts.filter((a) => a.dentistId === s.id), c = (x: string) => m.filter((a) => a.status === x).length; return [s.name, m.length, c("Completed"), c("Cancelled"), c("No-show"), `${pct(c("Completed"), m.filter((a) => !isOpen(a)).length)}%`]; });
    return { pays, billed, rev, methods, due, appts, done, visits, reg, growth, newSeen, uniq: freq.size, freq: [["1 visit", f.filter((n) => n === 1).length], ["2 visits", f.filter((n) => n === 2).length], ["3 visits", f.filter((n) => n === 3).length], ["4 or more", f.filter((n) => n > 3).length]] as [string, number][], tr: tr.filter((x) => x.booked || x.rev), out, by, docs };
  }, [db, from, to, g, doc, t]);

  const coll = sum(r.pays, (p) => p.amount), bill = sum(r.billed, (i) => totals(i).total);
  const pn = (id: string) => db.patients.find((p) => p.id === id)?.name ?? "";
  const closed = r.appts.filter((a) => !isOpen(a)).length;
  const exportCSV = () => {
    const [h, rows]: [string[], (string | number)[][]] = tab === "financial" ? [["Period", "Collected (INR)", "Billed (INR)"], r.rev.map((x) => [x.x, x.collected, x.billed])] : tab === "patients" ? [["Period", "New patient visits", "Returning visits", "Registrations", "Total patients"], r.visits.map((x, i) => [x.x, x.fresh, x.back, r.reg[i].n, r.growth[i].n])] : tab === "treatments" ? [["Treatment", "Booked", "Completed", "Completion %", "Revenue (INR)"], r.tr.map((x) => [x.name, x.booked, x.done, x.rate, Math.round(x.rev)])] : [["Period", "Completed", "Pending", "Cancelled", "No-show"], r.out.map((x) => [x.x, x.Completed, x.Pending, x.Cancelled, x["No-show"]])];
    download(`${tab}-report-${from}-to-${to}.csv`, toCSV(h, rows));
  };
  return (
    <>
      <PageHead title="Reports" sub={`${fmtDate(from)} to ${fmtDate(to)}`}><Button variant="outline" onClick={() => window.print()}><Printer />Print</Button><Button onClick={exportCSV}><Download />Export CSV</Button></PageHead>
      <h1 className="mb-4 hidden text-lg font-semibold print:block">{db.settings.clinicName}: {tab} report, {fmtDate(from)} to {fmtDate(to)}</h1>
      <Card className="mb-5 print:hidden">
        <Tabs value={tab} onChange={setTab} className="px-3 pt-2" tabs={[{ value: "financial", label: "Financial" }, { value: "patients", label: "Patients" }, { value: "treatments", label: "Treatments" }, { value: "appointments", label: "Appointments" }]} />
        <div className="flex flex-wrap items-center gap-2 p-4">
          <Select aria-label="Date range" wrapClass="w-48" value={preset} onChange={(e) => setRange(e.target.value)}>{Object.entries(PRESETS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}<option value="custom">Custom range</option></Select>
          {preset === "custom" && <><DatePicker aria-label="From" className="w-36" value={cf} max={ct} onChange={(d) => d && setCf(d)} /><DatePicker aria-label="To" className="w-36" value={ct} min={cf} onChange={(d) => d && setCt(d)} /></>}
          <Select aria-label="Dentist" wrapClass="w-44" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">All dentists</option>{db.staff.filter((s) => s.kind === "Dentist").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <div className="sm:ml-auto"><Segmented label="Group by" value={g} onChange={setGrain} options={[...(days <= 92 ? [{ value: "day" as const, label: "Daily" }] : []), { value: "week", label: "Weekly" }, { value: "month", label: "Monthly" }, { value: "year", label: "Annual" }]} /></div>
        </div>
      </Card>
      {tab === "financial" && <div className="space-y-5">
        <Stats items={[["Collected", inr(coll), `${r.pays.length} payments`], ["Billed", inr(bill), `${r.billed.length} invoices`], ["Average invoice", inr(r.billed.length ? bill / r.billed.length : 0), "In this period"], ["Outstanding now", inr(sum(r.due, (x) => x.t.balance)), `${r.due.length} open invoices, all dates`]]} />
        <Card><CardHead title="Revenue" hint="Payments collected against amounts billed" action={<Legend items={[{ label: "Collected", color: SERIES[0] }, { label: "Billed", color: SERIES[1] }]} />} /><div className="px-3 pb-4 sm:px-5"><BarsChart label="Revenue over the period" data={r.rev} series={[{ key: "collected", label: "collected", color: SERIES[0] }, { key: "billed", label: "billed", color: SERIES[1] }]} fmt={inr} axisFmt={inrShort} height={290} /></div></Card>
        <div className="grid gap-5 xl:grid-cols-[1fr_1.4fr]">
          <Card><CardHead title="Payment methods" hint="Share of money collected" /><div className="px-5 pb-6"><RankBars fmt={inr} rows={r.methods.map((m) => ({ label: m.label, value: m.value, note: `${pct(m.value, coll)}%` }))} /></div></Card>
          <Card className="overflow-hidden"><CardHead title="Outstanding payments" hint="Largest balances first" /><Table head={["Patient", "Invoice", "Due date", "Balance"]} rows={r.due.slice(0, 20).map((x) => [pn(x.i.patientId), x.i.id, fmtDate(x.i.dueDate), inr(x.t.balance)])} /></Card>
        </div>
      </div>}
      {tab === "patients" && <div className="space-y-5">
        <Stats items={[["Patients seen", num(r.uniq), "At least one completed visit"], ["New patients", num(r.newSeen), "First completed visit"], ["Returning patients", num(r.uniq - r.newSeen), `${pct(r.uniq - r.newSeen, r.uniq)}% of patients seen`], ["Visits per patient", r.uniq ? (r.done.length / r.uniq).toFixed(1) : "0", "Average in this period"]]} />
        <div className="grid gap-5 xl:grid-cols-2">
          <Card><CardHead title="New and returning visits" action={<Legend items={[{ label: "Returning", color: SERIES[1] }, { label: "New", color: SERIES[0] }]} />} /><div className="px-3 pb-4 sm:px-5"><BarsChart stacked label="New and returning visits" data={r.visits} series={[{ key: "back", label: "returning", color: SERIES[1] }, { key: "fresh", label: "new", color: SERIES[0] }]} fmt={num} /></div></Card>
          <Card><CardHead title="Patient growth" hint="Total registered patients, whole clinic" /><div className="px-3 pb-4 sm:px-5"><TrendChart label="Total registered patients" data={r.growth} series={[{ key: "n", label: "registered", color: SERIES[0] }]} fmt={num} /></div></Card>
          <Card><CardHead title="Visit frequency" hint="How often patients came in" /><div className="px-5 pb-6"><RankBars fmt={num} rows={r.freq.map(([l, v]) => ({ label: l, value: v, note: `${pct(v, r.uniq)}%` }))} /></div></Card>
          <Card><CardHead title="New registrations" hint="Whole clinic" /><div className="px-3 pb-4 sm:px-5"><BarsChart label="New registrations" data={r.reg} series={[{ key: "n", label: "registered", color: SERIES[0] }]} fmt={num} /></div></Card>
        </div>
      </div>}
      {tab === "treatments" && (() => { const pop = [...r.tr].sort((a, b) => b.done - a.done), rv = [...r.tr].sort((a, b) => b.rev - a.rev); return <div className="space-y-5">
        <Stats items={[["Treatments completed", num(sum(r.tr, (x) => x.done))], ["Completion rate", `${pct(sum(r.tr, (x) => x.done), r.appts.filter((a) => !isOpen(a)).length)}%`, "Of visits with an outcome"], ["Most popular", pop[0]?.name ?? "–", pop[0] ? `${pop[0].done} completed` : ""], ["Highest revenue", rv[0]?.name ?? "–", rv[0] ? inr(rv[0].rev) : ""]]} />
        <div className="grid gap-5 xl:grid-cols-2"><Card><CardHead title="Most popular treatments" hint="Completed visits" /><div className="px-5 pb-6"><RankBars fmt={num} rows={pop.slice(0, 8).map((x) => ({ label: x.name, value: x.done }))} /></div></Card><Card><CardHead title="Revenue by treatment" hint="Payments collected" /><div className="px-5 pb-6"><RankBars fmt={inr} color={SERIES[1]} rows={rv.slice(0, 8).map((x) => ({ label: x.name, value: Math.round(x.rev), note: `${pct(x.rev, coll)}%` }))} /></div></Card></div>
        <Card className="overflow-hidden"><CardHead title="All treatments" /><Table head={["Treatment", "Booked", "Completed", "Completion rate", "Revenue"]} rows={pop.map((x) => [x.name, x.booked, x.done, `${x.rate}%`, inr(x.rev)])} /></Card>
      </div>; })()}
      {tab === "appointments" && <div className="space-y-5">
        <Stats items={[["Total appointments", num(r.appts.length)], ["Completed", num(r.by("Completed")), `${pct(r.by("Completed"), closed)}% of closed visits`], ["Cancelled", num(r.by("Cancelled")), `${pct(r.by("Cancelled"), closed)}% of closed visits`], ["No-shows", num(r.by("No-show")), `${pct(r.by("No-show"), closed)}% of closed visits`]]} />
        <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]"><Card><CardHead title="Appointments by outcome" action={<Legend items={Object.entries(OUTCOME).map(([l, color]) => ({ label: l, color }))} />} /><div className="px-3 pb-4 sm:px-5"><BarsChart stacked label="Appointments by outcome" data={r.out} series={Object.entries(OUTCOME).map(([key, color]) => ({ key, label: key.toLowerCase(), color }))} fmt={num} height={280} /></div></Card><Card><CardHead title="Outcome share" /><div className="px-5 pb-6"><Donut center={String(r.appts.length)} caption="appointments" rows={Object.entries(OUTCOME).map(([l, color]) => ({ label: l, value: r.by(l), color }))} /></div></Card></div>
        <Card className="overflow-hidden"><CardHead title="By dentist" /><Table head={["Dentist", "Total", "Completed", "Cancelled", "No-show", "Completion rate"]} rows={r.docs} /></Card>
      </div>}
    </>
  );
}
