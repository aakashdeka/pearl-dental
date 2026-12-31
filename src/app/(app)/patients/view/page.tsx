"use client";
import { AlertTriangle, CalendarClock, CalendarPlus, CalendarHeart, ClipboardList, ClipboardPlus, FileText, IndianRupee, MessageCircle, MoreHorizontal, Pencil, Phone, Pill, Plus, Printer, ReceiptIndianRupee, Smile, Stethoscope, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { DentalChart } from "@/components/dental-chart";
import { DocumentsTab } from "@/components/documents-tab";
import { NotFoundCard } from "@/components/not-found-card";
import { PlanCard } from "@/components/plan-card";
import { Avatar, Badge, Button, Card, CardHead, Detail, Empty, Menu, Select, StatusBadge, Tabs } from "@/components/ui/base";
import { ageOn, fmtDate, fmtTime, relativeDay, today } from "@/lib/date";
import { activityFor, patientAppts, patientBalance, totals, visitSummary, type ActivityKind } from "@/lib/domain";
import { useQueryState, useRecordId } from "@/lib/hooks";
import { openUI, useCan, useDB } from "@/lib/store";
import { cn, fmtPhone, inr, sum } from "@/lib/utils";

const KIND: Record<ActivityKind, [LucideIcon, string]> = {
  Registration: [UserPlus, "bg-soft text-body"], Appointment: [CalendarClock, "bg-navy-50 text-navy-600"], Consultation: [Stethoscope, "bg-teal-50 text-teal-600"], Treatment: [Stethoscope, "bg-teal-50 text-teal-600"], Payment: [IndianRupee, "bg-good-soft text-good"], Invoice: [ReceiptIndianRupee, "bg-warn-soft text-warn"], Prescription: [Pill, "bg-violet-soft text-violet"], "Follow-up": [CalendarHeart, "bg-violet-soft text-violet"], Plan: [ClipboardList, "bg-navy-50 text-navy-600"], Chart: [Smile, "bg-teal-50 text-teal-600"],
};
export default function PatientProfile() {
  const id = useRecordId();
  const db = useDB();
  const can = useCan();
  const router = useRouter();
  const [tab, setTab] = useQueryState("tab", "overview");
  const [kind, setKind] = React.useState("");
  const [more, setMore] = React.useState(false);
  const p = db.patients.find((x) => x.id === id);
  const activity = React.useMemo(() => (p ? activityFor(db, p) : []), [db, p]);
  if (!p) return <NotFoundCard what="patient" back="/patients" />;
  const v = visitSummary(db).get(p.id);
  const tn = (x: string) => db.treatments.find((t) => t.id === x)?.name ?? "Treatment", dn = (x: string) => db.staff.find((s) => s.id === x)?.name ?? "";
  const appts = patientAppts(db, p.id).reverse(), records = db.records.filter((r) => r.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const plans = db.plans.filter((x) => x.patientId === p.id).sort((a, b) => b.createdOn.localeCompare(a.createdOn)), rxs = db.prescriptions.filter((x) => x.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const invs = db.invoices.filter((x) => x.patientId === p.id).sort((a, b) => b.id.localeCompare(a.id)), bal = patientBalance(db, p.id);
  const acts = activity.filter((a) => !kind || a.kind === kind);
  const tabs = [
    { value: "overview", label: "Overview" }, { value: "appointments", label: "Appointments", count: appts.length }, { value: "dental", label: "Dental History" }, { value: "records", label: "Treatment Records", count: records.length },
    ...(can("prescriptions") ? [{ value: "prescriptions", label: "Prescriptions", count: rxs.length }] : []), ...(can("billing") ? [{ value: "billing", label: "Billing", count: invs.length }] : []),
    { value: "documents", label: "Documents", count: db.documents.filter((d) => d.patientId === p.id).length },
  ];
  const cur = tabs.some((t) => t.value === tab) ? tab : "overview";
  const row = "flex items-center gap-3 px-5 py-3.5 sm:gap-4";
  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
          <Avatar name={p.name} photo={p.photo} size={72} />
          <div className="min-w-0 flex-1 basis-60">
            <div className="flex flex-wrap items-center gap-2.5"><h1 className="text-xl font-semibold">{p.name}</h1><StatusBadge status={p.status} /></div>
            <p className="mt-1 text-muted">{p.id} · {ageOn(p.dob)} years · {p.gender}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-[13px]"><span className="inline-flex items-center gap-1.5 tabular-nums"><Phone className="size-3.5 text-muted" />{fmtPhone(p.phone)}</span>{p.email && <span className="truncate">{p.email}</span>}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => openUI({ booking: { patientId: p.id } })}><CalendarPlus />Book appointment</Button>
            <Button variant="outline" onClick={() => openUI({ message: { patientId: p.id, templateId: v?.next ? "M2" : "M5" } })}><MessageCircle />Message</Button>
            <Menu trigger={<Button variant="outline" size="icon" className="size-10" aria-label="More actions"><MoreHorizontal /></Button>} items={[
              { label: "Edit details", icon: Pencil, onSelect: () => router.push(`/patients/edit?id=${p.id}`) }, { label: "Print patient summary", icon: Printer, onSelect: () => router.push(`/patients/summary?id=${p.id}`) }, "sep",
              can("treatment-plans") && { label: "Add treatment record", icon: ClipboardPlus, onSelect: () => openUI({ record: { patientId: p.id } }) }, can("treatment-plans") && { label: "New treatment plan", icon: ClipboardList, onSelect: () => openUI({ plan: { patientId: p.id } }) },
              can("prescriptions") && { label: "Write prescription", icon: Pill, onSelect: () => router.push(`/prescriptions/new?patient=${p.id}`) }, can("billing") && { label: "Create invoice", icon: ReceiptIndianRupee, onSelect: () => router.push(`/billing/new?patient=${p.id}`) }, can("follow-ups") && { label: "Schedule follow-up", icon: CalendarHeart, onSelect: () => openUI({ followUp: { patientId: p.id } }) }]} />
          </div>
        </div>
        {p.alerts.length > 0 && <div className="mx-5 mb-5 flex items-start gap-2.5 rounded-xl bg-bad-soft px-4 py-3 text-[13px] text-bad sm:mx-6"><AlertTriangle className="mt-0.5 size-4 shrink-0" /><div><b className="font-semibold">Medical alert</b><p>{p.alerts.join(" · ")}</p></div></div>}
        <Tabs value={cur} onChange={setTab} tabs={tabs} className="px-3 sm:px-4 [&>div]:border-b-0" />
      </Card>

      {cur === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {[
              { l: "Last visit", v: v?.last ? fmtDate(v.last.date) : "None yet", n: v?.last ? `${tn(v.last.treatmentId)}, ${relativeDay(v.last.date).toLowerCase()}` : "First visit still to come" },
              { l: "Next appointment", v: v?.next ? `${v.next.date === today() ? "Today" : fmtDate(v.next.date)}, ${fmtTime(v.next.time)}` : "Not booked", n: v?.next ? `${tn(v.next.treatmentId)} with ${dn(v.next.dentistId)}` : "Book the next visit when ready" },
              { l: "Completed visits", v: String(v?.visits ?? 0), n: `Patient since ${fmtDate(p.registeredOn)}` },
              can("billing") ? { l: "Outstanding balance", v: inr(bal), n: bal ? `${invs.filter((i) => totals(i).balance > 0).length} open ${invs.filter((i) => totals(i).balance > 0).length === 1 ? "invoice" : "invoices"}` : "Nothing due", bad: bal > 0 } : { l: "Active plans", v: String(plans.filter((x) => !["Completed", "Cancelled"].includes(x.status)).length), n: "Treatment plans under way" },
            ].map((c) => <Card key={c.l} className="p-4 sm:p-5"><p className="text-[13px] text-muted">{c.l}</p><p className={cn("mt-1 text-base font-semibold sm:text-lg tabular-nums", "bad" in c && c.bad ? "text-bad" : "text-ink")}>{c.v}</p><p className="mt-0.5 truncate text-xs text-muted">{c.n}</p></Card>)}
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.15fr]">
            <div className="space-y-5">
              <Card className="p-5"><h2 className="mb-4 text-[15px] font-semibold">Patient details</h2><dl className="grid grid-cols-2 gap-4"><Detail label="Date of birth">{fmtDate(p.dob)}</Detail><Detail label="Alternate phone">{p.altPhone && fmtPhone(p.altPhone)}</Detail><Detail label="Address" className="col-span-2">{p.address}, {p.city} {p.pincode}</Detail><Detail label="Emergency contact" className="col-span-2">{p.emergencyName}, {fmtPhone(p.emergencyPhone)}</Detail></dl></Card>
              <Card className="p-5"><h2 className="mb-4 text-[15px] font-semibold">Medical information</h2><dl className="grid gap-4 sm:grid-cols-2"><Detail label="Allergies">{p.allergies.length ? <span className="flex flex-wrap gap-1.5">{p.allergies.map((a) => <Badge key={a} tone="red">{a}</Badge>)}</span> : "None known"}</Detail><Detail label="Conditions">{p.conditions.length ? <span className="flex flex-wrap gap-1.5">{p.conditions.map((a) => <Badge key={a} tone="amber">{a}</Badge>)}</span> : "None reported"}</Detail><Detail label="Current medications">{p.medications}</Detail><Detail label="Previous dental treatment">{p.previousDental}</Detail><Detail label="Medical history" className="sm:col-span-2">{p.medicalHistory}</Detail></dl></Card>
              <Card><CardHead title="Treatment history" className="pb-2" action={records.length > 0 ? <Button size="sm" variant="ghost" onClick={() => setTab("records")}>View all</Button> : undefined} />{records.length ? <ul className="pb-2">{records.slice(0, 4).map((r) => <li key={r.id} className="flex items-center gap-3 px-5 py-2.5"><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{tn(r.treatmentId)}</span><span className="block text-xs text-muted">{dn(r.dentistId)}{r.teeth.length ? ` · Tooth ${r.teeth.join(", ")}` : ""}</span></span><span className="text-[13px] tabular-nums">{fmtDate(r.date)}</span></li>)}</ul> : <Empty icon={Stethoscope} title="No treatments yet" />}</Card>
            </div>
            <Card>
              <CardHead title="Activity timeline" action={<Select aria-label="Filter activity" className="h-8 text-[13px]" wrapClass="w-40" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All activity</option>{[...new Set(activity.map((a) => a.kind))].map((k) => <option key={k}>{k}</option>)}</Select>} />
              <ol className="px-5 pb-5">
                {acts.slice(0, more ? undefined : 10).map((a, i, l) => { const [Icon, c] = KIND[a.kind]; const body = <><p className="text-[13px] font-medium text-ink">{a.title}</p><p className="text-xs text-muted">{a.detail}</p></>; return (
                  <li key={a.id} className="relative flex gap-3.5 pb-4 last:pb-0">{i < l.length - 1 && <span className="absolute top-8 bottom-0 left-4 w-px bg-line" />}<span className={cn("relative flex size-8 shrink-0 items-center justify-center rounded-full", c)}><Icon className="size-4" /></span><div className="min-w-0 flex-1 pt-0.5">{a.href && can(a.href.split("/")[1] as "billing") ? <Link href={a.href} className="block hover:underline">{body}</Link> : body}</div><time className="pt-0.5 text-xs whitespace-nowrap text-muted tabular-nums">{fmtDate(a.date)}</time></li>); })}
              </ol>
              {acts.length > 10 && <div className="border-t p-2"><Button variant="ghost" className="w-full" onClick={() => setMore(!more)}>{more ? "Show less" : `Show all ${acts.length} entries`}</Button></div>}
            </Card>
          </div>
        </>
      )}

      {cur === "appointments" && <Card><CardHead title="Appointments" action={<Button size="sm" onClick={() => openUI({ booking: { patientId: p.id } })}><CalendarPlus />Book appointment</Button>} />{appts.length ? <ul className="divide-y border-t">{appts.map((a) => <li key={a.id}><button type="button" onClick={() => openUI({ appointment: a.id })} className={cn(row, "w-full text-left hover:bg-[#f7fafb]")}><span className="w-24 shrink-0 font-medium text-ink tabular-nums">{fmtDate(a.date)}<span className="block text-xs font-normal text-muted">{fmtTime(a.time)}</span></span><span className="min-w-0 flex-1"><span className="block truncate text-ink">{tn(a.treatmentId)}</span><span className="block truncate text-xs text-muted">{dn(a.dentistId)}{a.notes ? ` · ${a.notes}` : ""}</span></span><StatusBadge status={a.status} /></button></li>)}</ul> : <Empty icon={CalendarClock} title="No appointments yet" />}</Card>}
      {cur === "dental" && <DentalChart patient={p} editable={can("dental-chart")} />}
      {cur === "records" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between"><h2 className="text-base font-semibold">Treatment plans</h2>{can("treatment-plans") && <Button size="sm" onClick={() => openUI({ plan: { patientId: p.id } })}><Plus />New plan</Button>}</div>
          {plans.length ? plans.map((x) => <PlanCard key={x.id} plan={x} editable={can("treatment-plans")} />) : <Card><Empty icon={ClipboardList} title="No treatment plans" body="A plan groups treatments, teeth, costs and visits." /></Card>}
          <Card><CardHead title="Clinical records" action={can("treatment-plans") && <Button size="sm" variant="outline" onClick={() => openUI({ record: { patientId: p.id } })}><ClipboardPlus />Add record</Button>} />{records.length ? <ul className="divide-y border-t">{records.map((r) => <li key={r.id} className="grid gap-x-5 gap-y-1 px-5 py-4 sm:grid-cols-[100px_1fr_auto]"><span className="text-[13px] tabular-nums">{fmtDate(r.date)}</span><div><p className="font-medium text-ink">{tn(r.treatmentId)}{r.teeth.length > 0 && <Badge tone="blue" className="ml-2">Tooth {r.teeth.join(", ")}</Badge>}</p><p className="mt-1">{r.notes}</p><p className="mt-1 text-xs text-muted">{dn(r.dentistId)}</p></div><div className="flex items-center gap-2 sm:flex-col sm:items-end"><StatusBadge status={r.status} />{can("billing") && <span className="text-[13px] tabular-nums">{inr(r.cost)}</span>}</div></li>)}</ul> : <Empty icon={Stethoscope} title="No clinical records yet" />}</Card>
        </div>
      )}
      {cur === "prescriptions" && <Card><CardHead title="Prescriptions" action={<Button asChild size="sm"><Link href={`/prescriptions/new?patient=${p.id}`}><Plus />Write prescription</Link></Button>} />{rxs.length ? <ul className="divide-y border-t">{rxs.map((x) => <li key={x.id}><Link href={`/prescriptions/view?id=${x.id}`} className={cn(row, "hover:bg-[#f7fafb]")}><span className="w-24 shrink-0 text-[13px] tabular-nums">{fmtDate(x.date)}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{x.diagnosis}</span><span className="block truncate text-xs text-muted">{x.medicines.map((m) => m.name).join(", ")}</span></span><span className="text-xs text-muted">{x.id}</span></Link></li>)}</ul> : <Empty icon={Pill} title="No prescriptions yet" />}</Card>}
      {cur === "billing" && <Card><CardHead title="Billing" hint={<>Billed <b className="font-semibold text-ink">{inr(sum(invs, (i) => totals(i).total))}</b> · Balance due <b className={bal ? "font-semibold text-bad" : "font-semibold text-ink"}>{inr(bal)}</b></>} action={<Button asChild size="sm"><Link href={`/billing/new?patient=${p.id}`}><Plus />Create invoice</Link></Button>} />{invs.length ? <ul className="divide-y border-t">{invs.map((i) => { const t = totals(i); return <li key={i.id} className={cn(row, "flex-wrap")}><Link href={`/billing/view?id=${encodeURIComponent(i.id)}`} className="min-w-0 flex-1 basis-52 hover:text-teal-700"><span className="block font-medium text-ink">{i.id}</span><span className="block truncate text-xs text-muted">{fmtDate(i.date)} · {i.items.map((x) => x.description).join(", ")}</span></Link><span className="text-right text-ink tabular-nums">{inr(t.total)}{t.balance > 0 && <span className="block text-xs text-bad">{inr(t.balance)} due</span>}</span><StatusBadge status={t.status} />{t.balance > 0 && <Button size="sm" variant="soft" onClick={() => openUI({ payment: { invoiceId: i.id } })}>Record payment</Button>}</li>; })}</ul> : <Empty icon={FileText} title="No invoices yet" />}</Card>}
      {cur === "documents" && <DocumentsTab patient={p} />}
    </div>
  );
}
