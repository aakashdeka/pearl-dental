"use client";
import { Clock, Mail, Pencil, Phone, Plus, Search, UserRoundCog } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { PageHead } from "@/components/layout/shell";
import { availability, StaffForm } from "@/components/staff-form";
import { Avatar, Badge, Button, Card, Empty, Input, Select, StatusBadge } from "@/components/ui/base";
import { today } from "@/lib/date";
import { useDB, useUser } from "@/lib/store";
import type { Staff } from "@/lib/types";
import { cn, fmtPhone } from "@/lib/utils";

export default function StaffPage() {
  const db = useDB();
  const admin = useUser()!.role === "Administrator";
  const [q, setQ] = React.useState(""), [kind, setKind] = React.useState(""), [edit, setEdit] = React.useState<Staff | "new" | null>(null);
  const s = q.trim().toLowerCase();
  const list = db.staff.filter((x) => (!kind || x.kind === kind) && (!s || `${x.name} ${x.designation} ${x.specialisation}`.toLowerCase().includes(s)));
  return (
    <>
      <PageHead title="Staff" sub={`${db.staff.filter((x) => availability(db, x) === "Working today").length} of ${db.staff.length} working today`}>{admin && <Button onClick={() => setEdit("new")}><Plus />Add staff member</Button>}</PageHead>
      <div className="mb-4 flex flex-wrap gap-2"><span className="relative min-w-56 flex-1 sm:max-w-80"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search staff" className="pl-9" placeholder="Search name or specialisation" value={q} onChange={(e) => setQ(e.target.value)} /></span><Select aria-label="Team" wrapClass="w-44" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All teams</option>{["Dentist", "Reception", "Administration", "Clinical support"].map((k) => <option key={k}>{k}</option>)}</Select></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list.map((x) => { const av = availability(db, x); const n = db.appointments.filter((a) => a.dentistId === x.id && a.date === today() && a.status !== "Cancelled").length; return (
        <Card key={x.id} className="flex flex-col p-5">
          <div className="flex items-start gap-4"><span className="relative"><Avatar name={x.name} photo={x.photo} size={56} /><span className={cn("absolute right-0.5 bottom-0.5 size-3.5 rounded-full ring-2 ring-white", av === "Working today" ? "bg-good" : "bg-[#b7c3c9]")} /></span><div className="min-w-0 flex-1"><Link href={`/staff/view?id=${x.id}`} className="block truncate font-display text-[15px] font-semibold text-ink hover:text-teal-700">{x.name}</Link><p className="text-[13px]">{x.designation}</p><p className="text-[13px] text-muted">{x.specialisation}</p></div><StatusBadge status={x.status} /></div>
          <ul className="mt-4 flex-1 space-y-2 border-t pt-4 text-[13px]"><li className="flex items-center gap-2.5 tabular-nums"><Phone className="size-3.5 text-muted" />{fmtPhone(x.phone)}</li><li className="flex items-center gap-2.5"><Mail className="size-3.5 shrink-0 text-muted" /><span className="truncate">{x.email}</span></li><li className="flex items-center gap-2.5"><Clock className="size-3.5 text-muted" />{x.start} to {x.end}<Badge tone={av === "Working today" ? "green" : "grey"} className="ml-auto">{av}</Badge></li></ul>
          <div className="mt-4 flex gap-2"><Button asChild size="sm" variant="outline" className="flex-1"><Link href={`/staff/view?id=${x.id}`}>View profile{x.kind === "Dentist" && <span className="text-muted">· {n} today</span>}</Link></Button>{admin && <Button size="sm" variant="ghost" onClick={() => setEdit(x)}><Pencil />Edit</Button>}</div>
        </Card>); })}</div>
      {!list.length && <Card><Empty icon={UserRoundCog} title="No staff match" action={<Button variant="outline" onClick={() => { setQ(""); setKind(""); }}>Clear filters</Button>} /></Card>}
      {edit && <StaffForm staff={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
