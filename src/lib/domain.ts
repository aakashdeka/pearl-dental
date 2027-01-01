import { addDays, diffDays, fromMin, nowTime, today, toMin, weekday, WEEKDAYS, ageOn } from "./date";
import type {
  Appointment, AppointmentStatus, DB, Invoice, InvoiceItem, ISODate, InventoryItem, Patient, PatientRequest, PaymentStatus, Settings,
  ToothCondition, ToothEntry,
} from "./types";
import { inr, sum } from "./utils";

/* ---------- Billing ---------- */
export const lineNet = (i: InvoiceItem) => Math.max(0, i.qty * i.unitPrice - i.discount);
export const lineTax = (i: InvoiceItem) => Math.round(lineNet(i) * i.gstRate) / 100;
export function totals(inv: Pick<Invoice, "items" | "payments">) {
  const subtotal = sum(inv.items, (i) => i.qty * i.unitPrice);
  const discount = sum(inv.items, (i) => i.qty * i.unitPrice - lineNet(i));
  const tax = sum(inv.items, lineTax);
  const total = Math.round(subtotal - discount + tax);
  const paid = sum(inv.payments, (p) => p.amount);
  const balance = Math.max(0, total - paid);
  const status: PaymentStatus = balance <= 0 ? "Paid" : paid > 0 ? "Partially Paid" : "Unpaid";
  return { subtotal, discount, tax, total, paid, balance, status };
}
export const patientBalance = (db: DB, pid: string) =>
  sum(db.invoices.filter((i) => i.patientId === pid), (i) => totals(i).balance);
export const paymentsBetween = (db: DB, from: ISODate, to: ISODate) =>
  db.invoices.flatMap((i) => i.payments.filter((p) => p.date >= from && p.date <= to).map((p) => ({ ...p, invoice: i })));
export const revenueBetween = (db: DB, from: ISODate, to: ISODate) => sum(paymentsBetween(db, from, to), (p) => p.amount);

/* ---------- Appointments ---------- */
export const STATUSES: AppointmentStatus[] = ["Scheduled", "Confirmed", "Checked-in", "In progress", "Completed", "Cancelled", "No-show"];
export const OPEN_STATUSES: AppointmentStatus[] = ["Scheduled", "Confirmed", "Checked-in", "In progress"];
export const isOpen = (a: Appointment) => OPEN_STATUSES.includes(a.status);
const holdsSlot = (a: Appointment) => a.status !== "Cancelled" && a.status !== "No-show";
export const byTime = (a: Appointment, b: Appointment) => (a.date + a.time).localeCompare(b.date + b.time);

export interface SlotQuery { dentistId: string; date: ISODate; duration: number; patientId?: string; excludeId?: string }
export function findConflict(db: DB, q: SlotQuery & { time: string }): string | null {
  const s = toMin(q.time);
  const e = s + q.duration;
  for (const a of db.appointments) {
    if (a.date !== q.date || a.id === q.excludeId || !holdsSlot(a)) continue;
    const as = toMin(a.time);
    if (s >= as + a.duration || e <= as) continue;
    const who = db.patients.find((p) => p.id === a.patientId)?.name ?? "another patient";
    const doc = db.staff.find((x) => x.id === a.dentistId)?.name ?? "The dentist";
    const span = `${a.time}–${fromMin(as + a.duration)}`;
    if (a.dentistId === q.dentistId) return `${doc} is with ${who} at ${span}`;
    if (q.patientId && a.patientId === q.patientId) return `${who} already has an appointment with ${doc} at ${span}`;
  }
  return null;
}
/** Reason the whole day is unavailable, or null. */
export function dayClosed(db: DB, dentistId: string, date: ISODate): string | null {
  const wd = weekday(date);
  const doc = db.staff.find((s) => s.id === dentistId);
  if (!db.settings.workingDays.includes(wd)) return `The clinic is closed on ${WEEKDAYS[wd]}s`;
  if (doc && doc.status !== "Active") return `${doc.name} is ${doc.status.toLowerCase()}`;
  if (doc && !doc.workingDays.includes(wd)) return `${doc.name} does not work on ${WEEKDAYS[wd]}s`;
  return null;
}
export function getSlots(db: DB, q: SlotQuery) {
  if (!q.dentistId || !q.date || dayClosed(db, q.dentistId, q.date)) return [];
  const { settings: st } = db;
  const doc = db.staff.find((s) => s.id === q.dentistId);
  const from = Math.max(toMin(st.open), toMin(doc?.start ?? st.open));
  const to = Math.min(toMin(st.close), toMin(doc?.end ?? st.close));
  const [bs, be] = [toMin(st.breakStart), toMin(st.breakEnd)];
  const past = q.date < today() ? Infinity : q.date === today() ? toMin(nowTime()) : -1;
  const out: { time: string; reason: string | null }[] = [];
  for (let m = from; m + q.duration <= to; m += st.slotMinutes) {
    const time = fromMin(m);
    const reason =
      m < past ? "This time has passed"
      : m < be && m + q.duration > bs ? "Clinic break"
      : findConflict(db, { ...q, time });
    out.push({ time, reason });
  }
  return out;
}
/** First date from `from` with a free slot for this dentist, looking up to 30 days ahead. */
export function nextFreeDate(db: DB, dentistId: string, duration: number, from = today()) {
  for (let i = 0; i < 30; i++) {
    const date = addDays(from, i);
    if (getSlots(db, { dentistId, date, duration }).some((s) => !s.reason)) return date;
  }
  return from;
}

/* ---------- Requests from the patient website ---------- */
export const activeDentists = (db: DB) => db.staff.filter((s) => s.kind === "Dentist" && s.status === "Active");
/** Free start times on a day. With no dentist chosen, looks at everyone who offers the treatment. */
export function openTimes(db: DB, q: { date: ISODate; treatmentId?: string; dentistId?: string; patientId?: string }) {
  const t = db.treatments.find((x) => x.id === q.treatmentId), duration = t?.duration ?? db.settings.defaultDuration;
  const all = activeDentists(db), fit = all.filter((d) => d.specialisation === t?.specialisation);
  const docs = q.dentistId ? all.filter((d) => d.id === q.dentistId) : fit.length ? fit : all;
  const out = new Map<string, string>();
  for (const d of docs) for (const s of getSlots(db, { dentistId: d.id, date: q.date, duration, patientId: q.patientId })) if (!s.reason && !out.has(s.time)) out.set(s.time, d.id);
  return [...out].map(([time, dentistId]) => ({ time, dentistId })).sort((a, b) => a.time.localeCompare(b.time));
}
/** First day from `from` with any free time, or null if the next 60 days are full. */
export function nextOpenDate(db: DB, q: Omit<Parameters<typeof openTimes>[1], "date">, from = today()) {
  for (let i = 0; i < 60; i++) { const date = addDays(from, i); if (openTimes(db, { ...q, date }).length) return date; }
  return null;
}
/** Fills the booking dialog from a request. The time is kept even if it has gone, so the dialog can explain the clash. */
export function bookingFor(db: DB, r: PatientRequest, patientId = r.patientId) {
  const free = r.date ? openTimes(db, { ...r, date: r.date, patientId }).find((s) => s.time === r.time) : undefined;
  const t = db.treatments.find((x) => x.id === r.treatmentId);
  const dentistId = r.dentistId ?? free?.dentistId ?? activeDentists(db).find((d) => d.specialisation === t?.specialisation)?.id;
  return { patientId, dentistId, treatmentId: r.treatmentId, date: r.date && r.date >= today() ? r.date : undefined, time: r.date && r.date >= today() ? r.time : undefined, notes: r.text, requestId: r.id };
}

/* ---------- Patients ---------- */
export const patientAppts = (db: DB, pid: string) => db.appointments.filter((a) => a.patientId === pid).sort(byTime);
export function visitSummary(db: DB) {
  const t = today();
  const m = new Map<string, { last?: Appointment; next?: Appointment; visits: number; first?: ISODate }>();
  for (const a of db.appointments) {
    const e = m.get(a.patientId) ?? { visits: 0 };
    if (a.status === "Completed") {
      e.visits++;
      if (!e.last || byTime(a, e.last) > 0) e.last = a;
      if (!e.first || a.date < e.first) e.first = a.date;
    } else if (isOpen(a) && a.date >= t && (!e.next || byTime(a, e.next) < 0)) e.next = a;
    m.set(a.patientId, e);
  }
  return m;
}
export const isChild = (p: Patient) => ageOn(p.dob) < 13;

/* ---------- Teeth ---------- */
export const CONDITIONS: ToothCondition[] = ["Healthy", "Caries", "Filled", "Root canal treated", "Crown", "Extraction recommended", "Missing"];
export const CONDITION_STYLE: Record<ToothCondition, { fill: string; stroke: string; ink: string }> = {
  Healthy: { fill: "#ffffff", stroke: "#a9b9c1", ink: "#51656f" },
  Caries: { fill: "#fbd9d5", stroke: "#cf4a45", ink: "#a5322e" },
  Filled: { fill: "#cfe0f8", stroke: "#2b56a8", ink: "#23478c" },
  "Root canal treated": { fill: "#e5dbf6", stroke: "#7d5bbf", ink: "#62439f" },
  Crown: { fill: "#fbe5b8", stroke: "#c98a14", ink: "#8a5c05" },
  "Extraction recommended": { fill: "#f3c6c1", stroke: "#8f1d1d", ink: "#8f1d1d" },
  Missing: { fill: "#f1f4f5", stroke: "#b7c3c9", ink: "#6b7d86" },
};
export const PERMANENT = {
  upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
  lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38],
};
export const PRIMARY = {
  upper: [55, 54, 53, 52, 51, 61, 62, 63, 64, 65],
  lower: [85, 84, 83, 82, 81, 71, 72, 73, 74, 75],
};
export const ALL_TEETH = new Set([...PERMANENT.upper, ...PERMANENT.lower, ...PRIMARY.upper, ...PRIMARY.lower]);
export type ToothKind = "molar" | "premolar" | "canine" | "incisor";
export const toothKind = (n: number): ToothKind => {
  const p = n % 10;
  if (p === 3) return "canine";
  if (p < 3) return "incisor";
  if (n >= 50) return "molar";
  return p <= 5 ? "premolar" : "molar";
};
export function toothName(n: number) {
  const q = Math.floor(n / 10);
  const side = [1, 4, 5, 8].includes(q) ? "right" : "left";
  const jaw = [1, 2, 5, 6].includes(q) ? "Upper" : "Lower";
  const p = n % 10;
  const names = n >= 50
    ? ["central incisor", "lateral incisor", "canine", "first molar", "second molar"]
    : ["central incisor", "lateral incisor", "canine", "first premolar", "second premolar", "first molar", "second molar", "third molar"];
  return `${jaw} ${side} ${n >= 50 ? "primary " : ""}${names[p - 1]}`;
}
/** Latest entry per tooth. Entries are appended in order, so the last one wins. */
export function currentChart(db: DB, pid: string) {
  const m = new Map<number, ToothEntry>();
  for (const e of db.teeth) if (e.patientId === pid) {
    const cur = m.get(e.tooth);
    if (!cur || e.date >= cur.date) m.set(e.tooth, e);
  }
  return m;
}
export const parseTeeth = (s: string) => {
  const list = s.split(/[\s,]+/).filter(Boolean).map(Number);
  return { teeth: list.filter((n) => ALL_TEETH.has(n)), bad: list.filter((n) => !ALL_TEETH.has(n)) };
};

/* ---------- Inventory ---------- */
export const stockState = (i: InventoryItem): "Out of stock" | "Low stock" | "In stock" =>
  i.qty <= 0 ? "Out of stock" : i.qty <= i.min ? "Low stock" : "In stock";
export const expiryState = (i: InventoryItem): "Expired" | "Expiring soon" | null => {
  if (!i.expiry) return null;
  const d = diffDays(i.expiry, today());
  return d < 0 ? "Expired" : d <= 60 ? "Expiring soon" : null;
};

/* ---------- Prescription safety ---------- */
const ALLERGY_MAP: [RegExp, RegExp, string][] = [
  [/penicillin|amoxicillin/i, /amoxi|ampi|penicillin|augmentin|clav/i, "penicillin-class antibiotic"],
  [/nsaid|aspirin|ibuprofen/i, /ibuprofen|diclofenac|aspirin|ketorolac|aceclofenac/i, "NSAID"],
  [/sulfa/i, /sulfa|cotrimox/i, "sulfonamide"],
  [/metronidazole/i, /metronidazole/i, "nitroimidazole"],
];
export function allergyWarning(p: Patient | undefined, medicine: string): string | null {
  if (!p || !medicine) return null;
  for (const a of p.allergies) {
    for (const [al, med, cls] of ALLERGY_MAP)
      if (al.test(a) && med.test(medicine)) return `${p.name} has a recorded ${a} allergy. ${medicine} is in the ${cls} group.`;
    if (a.length > 3 && medicine.toLowerCase().includes(a.toLowerCase())) return `${p.name} has a recorded ${a} allergy.`;
  }
  return null;
}

/* ---------- Activity timeline & notifications (derived, so always in step with the data) ---------- */
export type ActivityKind = "Registration" | "Appointment" | "Consultation" | "Treatment" | "Payment" | "Invoice" | "Prescription" | "Follow-up" | "Plan" | "Chart";
export interface Activity { id: string; kind: ActivityKind; date: ISODate; title: string; detail: string; href?: string }
export function activityFor(db: DB, p: Patient): Activity[] {
  const tr = (id: string) => db.treatments.find((t) => t.id === id)?.name ?? "Treatment";
  const doc = (id: string) => db.staff.find((s) => s.id === id)?.name ?? "";
  const out: Activity[] = [{ id: "reg", kind: "Registration", date: p.registeredOn, title: "Registered as a patient", detail: `Patient ID ${p.id}` }];
  for (const a of db.appointments) if (a.patientId === p.id) {
    out.push({ id: `b${a.id}`, kind: "Appointment", date: a.createdOn, title: `Appointment booked for ${a.date.split("-").reverse().join("/")}`, detail: `${tr(a.treatmentId)} with ${doc(a.dentistId)}` });
    if (["Cancelled", "No-show"].includes(a.status)) out.push({ id: `c${a.id}`, kind: "Appointment", date: a.date, title: a.status === "Cancelled" ? "Appointment cancelled" : "Did not attend", detail: a.cancelReason ?? tr(a.treatmentId) });
  }
  for (const r of db.records) if (r.patientId === p.id) {
    const consult = /consultation/i.test(tr(r.treatmentId));
    out.push({ id: r.id, kind: consult ? "Consultation" : "Treatment", date: r.date, title: tr(r.treatmentId), detail: `${doc(r.dentistId)}${r.teeth.length ? ` · Tooth ${r.teeth.join(", ")}` : ""}` });
  }
  for (const i of db.invoices) if (i.patientId === p.id) {
    out.push({ id: i.id, kind: "Invoice", date: i.date, title: `Invoice ${i.id}`, detail: inr(totals(i).total), href: `/billing/view?id=${encodeURIComponent(i.id)}` });
    for (const y of i.payments) out.push({ id: y.id, kind: "Payment", date: y.date, title: `Paid ${inr(y.amount)} by ${y.method}`, detail: `Against ${i.id}`, href: `/billing/view?id=${encodeURIComponent(i.id)}` });
  }
  for (const x of db.prescriptions) if (x.patientId === p.id) out.push({ id: x.id, kind: "Prescription", date: x.date, title: `Prescription ${x.id}`, detail: `${x.medicines.length} medicine${x.medicines.length === 1 ? "" : "s"} · ${doc(x.dentistId)}`, href: `/prescriptions/view?id=${x.id}` });
  for (const x of db.plans) if (x.patientId === p.id) out.push({ id: x.id, kind: "Plan", date: x.createdOn, title: `Treatment plan: ${x.title}`, detail: x.status });
  for (const f of db.followUps) if (f.patientId === p.id) for (const [k, n] of f.notes.entries()) out.push({ id: `${f.id}n${k}`, kind: "Follow-up", date: n.date, title: `${f.type} follow-up`, detail: `${n.text} (${n.by})` });
  const rank: ActivityKind[] = ["Follow-up", "Payment", "Invoice", "Prescription", "Plan", "Chart", "Treatment", "Consultation", "Appointment", "Registration"];
  return out.sort((a, b) => b.date.localeCompare(a.date) || rank.indexOf(a.kind) - rank.indexOf(b.kind));
}

export interface Notice { id: string; kind: "request" | "appointment" | "payment" | "inventory" | "followup"; title: string; detail: string; href: string }
export function notifications(db: DB, allowed: (m: "requests" | "appointments" | "billing" | "inventory" | "follow-ups") => boolean): Notice[] {
  const t = today();
  const name = (id: string) => db.patients.find((p) => p.id === id)?.name ?? "Patient";
  const out: Notice[] = [];
  if (allowed("requests"))
    for (const r of db.requests.filter((x) => x.status === "New").reverse().slice(0, 5))
      out.push({ id: `r:${r.id}:${r.replies.length}`, kind: "request", title: r.kind === "Appointment" ? `${r.name} asked for an appointment` : `Message from ${r.name}`, detail: r.kind === "Appointment" && r.date ? `Prefers ${r.date.split("-").reverse().join("/")} at ${r.time}` : r.subject, href: "/requests" });
  if (allowed("appointments"))
    for (const a of db.appointments.filter((x) => x.date === t && isOpen(x) && x.status !== "In progress").sort(byTime).slice(0, 5))
      out.push({ id: `a:${a.id}:${a.status}`, kind: "appointment", title: `${name(a.patientId)} at ${a.time}`, detail: `${a.status} today with ${db.staff.find((s) => s.id === a.dentistId)?.name ?? ""}`, href: `/appointments?date=${a.date}` });
  if (allowed("follow-ups"))
    for (const f of db.followUps.filter((x) => (x.status === "Pending" || x.status === "Contacted") && x.dueDate <= t).slice(0, 5))
      out.push({ id: `f:${f.id}:${f.dueDate}`, kind: "followup", title: `Follow up with ${name(f.patientId)}`, detail: f.dueDate < t ? `Overdue by ${diffDays(t, f.dueDate)} days` : "Due today", href: "/follow-ups" });
  if (allowed("billing"))
    for (const i of db.invoices.filter((x) => x.dueDate < t && totals(x).balance > 0).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5))
      out.push({ id: `p:${i.id}`, kind: "payment", title: `${inr(totals(i).balance)} due from ${name(i.patientId)}`, detail: `${i.id} was due ${i.dueDate.split("-").reverse().join("/")}`, href: `/billing/view?id=${encodeURIComponent(i.id)}` });
  if (allowed("inventory"))
    for (const i of db.inventory) {
      const s = stockState(i), e = expiryState(i);
      if (s !== "In stock") out.push({ id: `s:${i.id}:${s}`, kind: "inventory", title: `${i.name}: ${s.toLowerCase()}`, detail: `${i.qty} ${i.unit} left, minimum ${i.min}`, href: "/inventory?show=low" });
      if (e) out.push({ id: `e:${i.id}:${e}`, kind: "inventory", title: `${i.name}: ${e.toLowerCase()}`, detail: `Expiry ${i.expiry!.split("-").reverse().join("/")}`, href: "/inventory?show=expiry" });
    }
  return out;
}

export function fillTemplate(body: string, db: DB, patientId: string, about: "next" | "last" = "next", st: Settings = db.settings) {
  const p = db.patients.find((x) => x.id === patientId);
  const v = visitSummary(db).get(patientId);
  // Dates only ever come from a future visit; a reminder must never quote a past one.
  const n = v?.next;
  const a = about === "last" ? v?.last : n;
  const map: Record<string, string> = {
    patient: p?.name ?? "", clinic: st.clinicName, phone: st.phone,
    date: n ? n.date.split("-").reverse().join("/") : "[date]", time: n?.time ?? "[time]",
    dentist: db.staff.find((s) => s.id === a?.dentistId)?.name ?? "our dentist",
    treatment: db.treatments.find((t) => t.id === a?.treatmentId)?.name.toLowerCase() ?? "treatment",
    amount: inr(patientBalance(db, patientId)),
  };
  return body.replace(/\{(\w+)\}/g, (m, k: string) => map[k] ?? m);
}
