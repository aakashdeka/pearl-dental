"use client";
import { create } from "zustand";
import { toast } from "sonner";
import { nowTime, today } from "./date";
import { createSeed, DB_VERSION, DEFAULT_PERMISSIONS, shiftDates } from "./seed";
import { totals, toothName } from "./domain";
import type {
  Appointment, AppointmentStatus, DB, FollowUp, Invoice, ModuleKey, Patient, PatientRequest, Payment, StockMove, ToothCondition, ToothEntry, TreatmentRecord, User,
} from "./types";
import { uid } from "./utils";

/**
 * Demo data layer. One in-memory relational snapshot, mirrored to localStorage.
 * Every page reads through `useDB` and writes through `actions`, so swapping in Supabase
 * (see supabase/schema.sql) means replacing this file, not the screens.
 */
const KEY = "pearl-dental-db";
const SESSION = "pearl-dental-session";
const PATIENT = "pearl-dental-patient";
const PREFS = "pearl-dental-prefs";

interface State { ready: boolean; db: DB; userId: string | null; patientId: string | null; collapsed: boolean }
const EMPTY = { version: 0 } as unknown as DB;
export const useStore = create<State>(() => ({ ready: false, db: EMPTY, userId: null, patientId: null, collapsed: false }));

let timer: ReturnType<typeof setTimeout> | undefined;
let quotaWarned = false;
function flush() {
  if (timer) clearTimeout(timer);
  timer = undefined;
  try {
    localStorage.setItem(KEY, JSON.stringify(useStore.getState().db));
    quotaWarned = false;
  } catch {
    if (!quotaWarned) toast.error("Browser storage is full", { description: "Recent changes will be lost on refresh. Remove some uploaded documents or reset the demo." });
    quotaWarned = true;
  }
}
/** Version 1 had no patient website. Edited demos are upgraded in place; untouched ones re-seed with sample requests. */
function upgrade(db: DB): DB | null {
  if (!db.dirty) return null;
  const p = db.settings.permissions;
  const add = (role: keyof typeof p) => (DEFAULT_PERMISSIONS[role].includes("requests") && !p[role].includes("requests") ? [...p[role], "requests" as const] : p[role]);
  return { ...db, version: 2, requests: [], settings: { ...db.settings, permissions: { Administrator: add("Administrator"), Receptionist: add("Receptionist"), Dentist: add("Dentist") } } };
}
const read = (): DB | null => {
  try {
    const db = JSON.parse(localStorage.getItem(KEY) ?? "null") as DB | null;
    return db?.version === 1 ? upgrade(db) : db?.version === DB_VERSION ? db : null;
  } catch { return null; }
};

export function hydrate() {
  if (useStore.getState().ready) return;
  let db = read();
  if (!db || (!db.dirty && db.seededOn !== today())) db = createSeed();
  let userId: string | null = null, patientId: string | null = null, collapsed = false;
  try { userId = localStorage.getItem(SESSION); patientId = localStorage.getItem(PATIENT); collapsed = localStorage.getItem(PREFS) === "collapsed"; } catch { /* storage blocked */ }
  if (!db.users.some((u) => u.id === userId && u.active)) userId = null;
  useStore.setState({ db, userId, patientId, collapsed, ready: true });
  flush();
  window.addEventListener("pagehide", () => { if (timer) flush(); });
  // Keep a second tab (say, reception and dentist side by side) in step.
  window.addEventListener("storage", (e) => { if (e.key === KEY) { const next = read(); if (next) useStore.setState({ db: next }); } });
}

/** Applies a change to the database and schedules a save. */
export function mutate(fn: (db: DB) => Partial<DB>) {
  useStore.setState((s) => ({ db: { ...s.db, ...fn(s.db), dirty: true } }));
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 120);
}

export const useDB = () => useStore((s) => s.db);
export const useUser = (): User | undefined => useStore((s) => s.db.users?.find((u) => u.id === s.userId));
/** The person signed in to the patient website. Separate from the staff session, so both can be open side by side. */
export const usePatient = (): Patient | undefined => useStore((s) => s.db.patients?.find((p) => p.id === s.patientId));
export function useCan() {
  const user = useUser();
  const perms = useStore((s) => s.db.settings?.permissions);
  return (m: ModuleKey) => !!user && !!perms?.[user.role].includes(m);
}
const me = () => { const s = useStore.getState(); return s.db.users.find((u) => u.id === s.userId)?.name ?? "Clinic staff"; };

const nextNumber = (ids: string[], prefix: string) =>
  ids.reduce((m, id) => (id.startsWith(prefix) ? Math.max(m, Number(id.slice(prefix.length)) || 0) : m), 0) + 1;
export const nextPatientId = (db: DB) => `PDC-${Math.max(1001, nextNumber(db.patients.map((p) => p.id), "PDC-"))}`;
export const nextInvoiceId = (db: DB) => `${db.settings.invoicePrefix}${String(nextNumber(db.invoices.map((i) => i.id), db.settings.invoicePrefix)).padStart(4, "0")}`;

type Listed = "patients" | "staff" | "users" | "treatments" | "appointments" | "records" | "plans" | "invoices" | "prescriptions" | "followUps" | "requests" | "templates" | "inventory" | "documents";
type Row<K extends Listed> = DB[K][number];

export const actions = {
  login(email: string, password: string): string | null {
    const u = useStore.getState().db.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password !== "demo1234") return "Email or password is incorrect";
    if (!u.active) return "This account has been deactivated";
    actions.signInAs(u.id);
    return null;
  },
  signInAs(userId: string) { try { localStorage.setItem(SESSION, userId); } catch { /* session lasts until refresh */ } useStore.setState({ userId }); },
  logout() { try { localStorage.removeItem(SESSION); } catch { /* nothing stored */ } useStore.setState({ userId: null }); },
  patientSignIn(patientId: string) { try { localStorage.setItem(PATIENT, patientId); } catch { /* session lasts until refresh */ } useStore.setState({ patientId }); },
  patientSignOut() { try { localStorage.removeItem(PATIENT); } catch { /* nothing stored */ } useStore.setState({ patientId: null }); },
  toggleSidebar() {
    const collapsed = !useStore.getState().collapsed;
    try { localStorage.setItem(PREFS, collapsed ? "collapsed" : "open"); } catch { /* preference only */ }
    useStore.setState({ collapsed });
  },
  resetDemo() { useStore.setState({ db: createSeed() }); flush(); },
  bringUpToDate() { useStore.setState((s) => ({ db: shiftDates(s.db, today()) })); flush(); },

  /** Insert or replace by id. */
  save<K extends Listed>(table: K, row: Row<K>) {
    mutate((db) => {
      const list = db[table] as { id: string }[];
      const exists = list.some((x) => x.id === row.id);
      return { [table]: exists ? list.map((x) => (x.id === row.id ? row : x)) : [...list, row] } as Partial<DB>;
    });
  },
  patch<K extends Listed>(table: K, id: string, change: Partial<Row<K>>) {
    mutate((db) => ({ [table]: (db[table] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...change } : x)) }) as Partial<DB>);
  },
  remove(table: Listed, id: string) {
    mutate((db) => ({ [table]: (db[table] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<DB>);
  },

  addPatient(p: Omit<Patient, "id" | "registeredOn" | "status">): string {
    const id = nextPatientId(useStore.getState().db);
    actions.save("patients", { ...p, id, registeredOn: today(), status: "New" });
    return id;
  },
  addAppointment(a: Omit<Appointment, "id" | "createdOn" | "status"> & { status?: AppointmentStatus }): string {
    const id = uid("A");
    actions.save("appointments", { status: "Scheduled", ...a, id, createdOn: today() });
    return id;
  },
  setAppointmentStatus(id: string, status: AppointmentStatus, cancelReason?: string) {
    mutate((db) => {
      const appt = db.appointments.find((a) => a.id === id);
      return {
        appointments: db.appointments.map((a) => (a.id === id ? { ...a, status, cancelReason: status === "Cancelled" ? cancelReason : undefined } : a)),
        patients: status === "Completed" && appt ? db.patients.map((p) => (p.id === appt.patientId && p.status === "Inactive" ? { ...p, status: "Active" as const } : p)) : db.patients,
        plans: db.plans.map((p) => p.visits.some((v) => v.appointmentId === id)
          ? { ...p, visits: p.visits.map((v) => (v.appointmentId === id ? { ...v, status: status === "Completed" ? ("Completed" as const) : ("Planned" as const) } : v)) } : p),
      };
    });
  },
  reschedule(id: string, change: Pick<Appointment, "date" | "time" | "dentistId" | "duration" | "treatmentId" | "notes">) {
    mutate((db) => ({
      appointments: db.appointments.map((a) => (a.id === id ? { ...a, ...change, status: ["Cancelled", "No-show"].includes(a.status) ? "Scheduled" : a.status, cancelReason: undefined } : a)),
      plans: db.plans.map((p) => ({ ...p, visits: p.visits.map((v) => (v.appointmentId === id ? { ...v, date: change.date } : v)) })),
    }));
  },
  setTooth(patientId: string, tooth: number, condition: ToothCondition, surfaces: string[], notes?: string) {
    const e: ToothEntry = { id: uid("E"), patientId, tooth, condition, surfaces, notes, date: today(), by: me() };
    mutate((db) => ({ teeth: [...db.teeth, e] }));
    toast.success(`Tooth ${tooth} saved as ${condition.toLowerCase()}`, { description: toothName(tooth) });
  },
  /** Saves a clinical record and, for tooth-level treatments, updates the chart to match. */
  addRecord(r: Omit<TreatmentRecord, "id">, chartAs?: ToothCondition) {
    mutate((db) => ({
      records: [...db.records, { ...r, id: uid("R") }],
      teeth: chartAs && r.teeth.length
        ? [...db.teeth, ...r.teeth.map((tooth) => ({ id: uid("E"), patientId: r.patientId, tooth, condition: chartAs, surfaces: [], notes: r.notes, date: r.date, by: me() }))]
        : db.teeth,
    }));
  },
  addInvoice(i: Omit<Invoice, "id">): string {
    const id = nextInvoiceId(useStore.getState().db);
    actions.save("invoices", { ...i, id });
    return id;
  },
  addPayment(invoiceId: string, p: Omit<Payment, "id">): string | null {
    const inv = useStore.getState().db.invoices.find((i) => i.id === invoiceId);
    if (!inv) return "Invoice not found";
    if (p.amount > totals(inv).balance) return "Amount is more than the balance due";
    actions.patch("invoices", invoiceId, { payments: [...inv.payments, { ...p, id: uid("Y") }] });
    return null;
  },
  noteFollowUp(id: string, text: string, status?: FollowUp["status"]) {
    const f = useStore.getState().db.followUps.find((x) => x.id === id);
    if (!f) return;
    actions.patch("followUps", id, { status: status ?? f.status, notes: text ? [...f.notes, { date: today(), by: me(), text }] : f.notes });
  },
  /** From the patient website. Nothing is booked until the clinic confirms. */
  addRequest(r: Omit<PatientRequest, "id" | "createdOn" | "createdAt" | "status" | "replies">): string {
    const id = `REQ-${String(nextNumber(useStore.getState().db.requests.map((x) => x.id), "REQ-")).padStart(4, "0")}`;
    actions.save("requests", { ...r, id, createdOn: today(), createdAt: nowTime(), status: "New", replies: [] });
    return id;
  },
  /** A patient's reply puts the conversation back in the clinic's queue. */
  replyRequest(id: string, from: "clinic" | "patient", text: string, status: PatientRequest["status"] = from === "clinic" ? "Replied" : "New") {
    const r = useStore.getState().db.requests.find((x) => x.id === id);
    if (!r) return;
    const reply = { from, by: from === "clinic" ? me() : r.name, date: today(), time: nowTime(), text };
    actions.patch("requests", id, { status, replies: text ? [...r.replies, reply] : r.replies });
  },
  moveStock(itemId: string, type: StockMove["type"], qty: number, note?: string): string | null {
    const item = useStore.getState().db.inventory.find((i) => i.id === itemId);
    if (!item) return "Item not found";
    const next = type === "Received" ? item.qty + qty : type === "Consumed" ? item.qty - qty : qty;
    if (next < 0) return `Only ${item.qty} ${item.unit} in stock`;
    mutate((db) => ({
      inventory: db.inventory.map((i) => (i.id === itemId ? { ...i, qty: next } : i)),
      stockMoves: [{ id: uid("K"), itemId, type, qty, date: today(), note, by: me() }, ...db.stockMoves],
    }));
    return null;
  },
  saveSettings(change: Partial<DB["settings"]>) { mutate((db) => ({ settings: { ...db.settings, ...change } })); },
  markRead(ids: string[]) { mutate((db) => ({ readNotifications: [...new Set([...db.readNotifications, ...ids])] })); },
};

/* ---------- Dialogs that any screen can open ---------- */
export interface UIState {
  booking: null | { patientId?: string; dentistId?: string; date?: string; time?: string; treatmentId?: string; editId?: string; planId?: string; visitId?: string; followUpId?: string; requestId?: string; notes?: string };
  record: null | { patientId?: string; appointmentId?: string };
  payment: null | { invoiceId: string };
  message: null | { patientId: string; templateId?: string };
  followUp: null | { patientId?: string };
  appointment: null | string;
  plan: null | { patientId?: string; editId?: string };
}
export const useUI = create<UIState>(() => ({ booking: null, record: null, payment: null, message: null, followUp: null, appointment: null, plan: null }));
export const openUI = (s: Partial<UIState>) => useUI.setState(s);
