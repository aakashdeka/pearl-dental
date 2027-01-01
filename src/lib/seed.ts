import { addDays, ageOn, fromMin, today, toMin, weekday, diffDays } from "./date";
import { getSlots } from "./domain";
import type {
  Appointment, AppointmentStatus, DB, FollowUp, Gender, Invoice, ISODate, ModuleKey, Patient, PatientRequest, PaymentMethod, Prescription, Role,
  Settings, Staff, ToothCondition, ToothEntry, Treatment, TreatmentPlan, TreatmentRecord, User,
} from "./types";

/** Everything here is fictional. A fixed random seed keeps the demo identical on every machine. */
export const DB_VERSION = 2;

export const ALL_MODULES: ModuleKey[] = [
  "dashboard", "patients", "appointments", "requests", "dental-chart", "treatments", "treatment-plans", "prescriptions",
  "billing", "follow-ups", "inventory", "staff", "reports", "settings",
];
export const DEFAULT_PERMISSIONS: Record<Role, ModuleKey[]> = {
  Administrator: ALL_MODULES,
  Receptionist: ["dashboard", "patients", "appointments", "requests", "treatments", "billing", "follow-ups", "inventory"],
  Dentist: ["dashboard", "patients", "appointments", "dental-chart", "treatments", "treatment-plans", "prescriptions", "follow-ups"],
};

const ARJUN = "S1", PRIYA = "S2", KARTHIK = "S3";

const T = (id: string, name: string, category: string, description: string, price: number, duration: number, specialisation: string, gstRate = 0): Treatment =>
  ({ id, name, category, description, price, duration, specialisation, gstRate, active: true });
const TREATMENTS: Treatment[] = [
  T("T01", "General Consultation", "Diagnostic", "Oral examination, charting and advice on next steps.", 500, 30, "General Dentistry"),
  T("T02", "Dental Cleaning and Scaling", "Preventive", "Ultrasonic scaling and polishing to remove plaque and tartar.", 1200, 30, "General Dentistry"),
  T("T03", "Teeth Whitening", "Cosmetic", "In-clinic whitening with shade assessment before and after.", 8000, 60, "General Dentistry", 18),
  T("T04", "Root Canal Treatment", "Endodontic", "Cleaning, shaping and sealing of infected root canals.", 6500, 60, "Endodontics"),
  T("T05", "Dental Filling", "Restorative", "Tooth-coloured composite restoration for decay or minor fracture.", 1800, 30, "General Dentistry"),
  T("T06", "Tooth Extraction", "Surgical", "Simple extraction under local anaesthesia.", 1500, 30, "General Dentistry"),
  T("T07", "Dental Crown", "Restorative", "Custom ceramic or zirconia cap to restore a weakened tooth.", 8500, 60, "Endodontics"),
  T("T08", "Dental Implants", "Surgical", "Titanium implant placement with healing abutment.", 35000, 90, "General Dentistry"),
  T("T09", "Orthodontic Consultation", "Orthodontic", "Bite assessment, photographs and discussion of braces or aligners.", 800, 30, "Orthodontics"),
  T("T10", "Braces", "Orthodontic", "Fixed metal or ceramic braces with scheduled adjustments.", 45000, 60, "Orthodontics"),
  T("T11", "Clear Aligners", "Orthodontic", "Removable clear aligner series planned from digital scans.", 95000, 60, "Orthodontics"),
  T("T12", "Gum Treatment", "Periodontal", "Deep cleaning and root planing for gum disease.", 3500, 60, "General Dentistry"),
  T("T13", "Dentures", "Prosthetic", "Complete or partial removable dentures with fittings.", 18000, 60, "General Dentistry"),
];
const price = (id: string) => TREATMENTS.find((t) => t.id === id)!.price;
const DENTIST_FOR: Record<string, string[]> = {
  T01: [ARJUN, ARJUN, KARTHIK], T02: [ARJUN, ARJUN, KARTHIK], T03: [ARJUN], T04: [KARTHIK], T05: [ARJUN, KARTHIK], T06: [ARJUN], T07: [KARTHIK],
  T08: [ARJUN], T09: [PRIYA], T10: [PRIYA], T11: [PRIYA], T12: [ARJUN], T13: [ARJUN],
};
const RECORD_NOTES: Record<string, string[]> = {
  T01: ["Full mouth examination completed. Oral hygiene instructions given.", "Occasional sensitivity reported. No active decay seen. Advised review in six months.", "Mild plaque build-up noted. Cleaning recommended."],
  T02: ["Full mouth scaling and polishing completed. Moderate calculus in lower anteriors.", "Scaling completed. Mild gingival bleeding, expected to settle in 2 to 3 days."],
  T03: ["In-clinic whitening completed. Shade improved from A3 to A1. Avoid coffee and tea for 48 hours."],
  T04: ["Canals cleaned, shaped and obturated. Post-operative radiograph satisfactory. Crown advised.", "Root canal treatment completed over two sittings. Patient comfortable."],
  T05: ["Caries removed and restored with composite. Occlusion checked.", "Class II composite restoration placed. Contacts verified."],
  T06: ["Extraction completed under local anaesthesia. Haemostasis achieved. Post-operative instructions given."],
  T07: ["Zirconia crown cemented. Margins and bite verified."],
  T08: ["Implant placed with good primary stability. Healing abutment fitted."],
  T09: ["Moderate crowding assessed. Braces and aligner options discussed with estimates."],
  T10: ["Brackets bonded and initial archwire placed. Care instructions given."],
  T11: ["Digital scan taken and first aligner set issued. Wear 22 hours a day."],
  T12: ["Deep scaling and root planing completed. Review pocket depths in six weeks."],
  T13: ["Final denture inserted. Pressure spots relieved. Review in one week."],
};
const TOOTH_RESULT: Record<string, ToothCondition> = { T04: "Root canal treated", T05: "Filled", T06: "Missing", T07: "Crown" };

const MALE = ["Aravind", "Suresh", "Vignesh", "Mohan", "Ganesh", "Rajesh", "Saravanan", "Dinesh", "Naveen", "Prakash", "Ashwin", "Balaji", "Hari", "Manoj", "Senthil", "Gokul", "Ramesh", "Sanjay", "Vijay", "Kumaran", "Imran", "Joseph", "Anand", "Murali", "Siddharth", "Rohit", "Bharath", "Yusuf"];
const FEMALE = ["Lakshmi", "Divya", "Kavitha", "Anitha", "Meena", "Revathi", "Sangeetha", "Nandhini", "Deepa", "Janani", "Swathi", "Padma", "Geetha", "Aishwarya", "Keerthana", "Bhavani", "Shanthi", "Pooja", "Harini", "Fathima", "Mary", "Vidya", "Sowmya", "Preethi", "Uma", "Ramya", "Nithya", "Abirami"];
const LAST = ["Subramanian", "Venkatesan", "Krishnan", "Rajendran", "Natarajan", "Iyer", "Sundaram", "Balakrishnan", "Murugan", "Chandrasekar", "Raghavan", "Palani", "Narayanan", "Selvaraj", "Srinivasan", "Ravi", "Mahadevan", "Gopal", "Thomas", "Ramanathan", "Elango", "Pandian", "Sekar", "Varadarajan"];
const AREAS: [string, string][] = [["Anna Nagar", "600040"], ["T. Nagar", "600017"], ["Adyar", "600020"], ["Velachery", "600042"], ["Mylapore", "600004"], ["Nungambakkam", "600034"], ["Besant Nagar", "600090"], ["Kodambakkam", "600024"], ["Tambaram", "600045"], ["Porur", "600116"], ["Perambur", "600011"], ["Thiruvanmiyur", "600041"], ["Guindy", "600032"], ["Ashok Nagar", "600083"], ["Chromepet", "600044"], ["Kilpauk", "600010"]];
const STREETS = ["1st Main Road", "Gandhi Street", "Kamarajar Street", "Lake View Road", "Temple Street", "2nd Cross Street", "Bharathi Street", "Park Avenue", "Nehru Street", "Pillaiyar Koil Street", "School Road", "Rajaji Street"];
const ALLERGIES = ["Penicillin", "Ibuprofen", "Latex", "Sulfa drugs", "Local anaesthetic (lidocaine)", "Dust"];
const CONDITIONS = ["Type 2 diabetes", "Hypertension", "Asthma", "Hypothyroidism", "High cholesterol", "Acid reflux"];
const MEDS: Record<string, string> = { "Type 2 diabetes": "Metformin 500 mg", Hypertension: "Amlodipine 5 mg", Asthma: "Salbutamol inhaler", Hypothyroidism: "Levothyroxine 50 mcg", "High cholesterol": "Atorvastatin 10 mg", "Acid reflux": "Pantoprazole 40 mg" };

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Named patients carry the pitch scenarios. `reg` is days before today, `dob` is age in years. */
interface Named { key: string; name: string; g: Gender; age: number; reg: number; allergies?: string[]; conditions?: string[]; alerts?: string[]; history?: string; prev?: string }
const NAMED: Named[] = [
  { key: "new", name: "Harish Raghunathan", g: "Male", age: 29, reg: 0, prev: "None at this clinic" },
  { key: "rct", name: "Meenakshi Sundaram", g: "Female", age: 46, reg: 640, allergies: ["Penicillin"], conditions: ["Type 2 diabetes"], alerts: ["Penicillin allergy: avoid amoxicillin", "Diabetic: prefer morning appointments"], history: "Type 2 diabetes for 6 years, controlled with medication.", prev: "Fillings on 26 and 36" },
  { key: "unpaid", name: "Karthikeyan Murugesan", g: "Male", age: 52, reg: 410, conditions: ["Hypertension"], alerts: ["Hypertension: check BP before extraction"], history: "Hypertension, on daily medication." },
  { key: "approved", name: "Lavanya Prabhakar", g: "Female", age: 38, reg: 300, prev: "Old amalgam filling on 46" },
  { key: "ortho", name: "Tanvi Ramachandran", g: "Female", age: 15, reg: 34, prev: "Regular check-ups with family dentist" },
  { key: "routine", name: "Joseph Fernandes", g: "Male", age: 61, reg: 700, conditions: ["High cholesterol"], history: "Raised cholesterol, on statins." },
  { key: "aligner", name: "Aditi Venkataraman", g: "Female", age: 27, reg: 210 },
  { key: "implant", name: "Rangarajan Iyengar", g: "Male", age: 64, reg: 820, conditions: ["Hypertension", "Type 2 diabetes"], alerts: ["On blood thinners: confirm with physician before surgery"], history: "Angioplasty in 2022. On clopidogrel.", prev: "Extraction of 36" },
  { key: "child", name: "Nila Arunachalam", g: "Female", age: 8, reg: 190, allergies: ["Peanuts"], alerts: ["Paediatric patient: parent must be present"], prev: "First dental visit at age 6" },
  { key: "gum", name: "Shabana Begum", g: "Female", age: 49, reg: 505, conditions: ["Hypothyroidism"] },
  { key: "whiten", name: "Nikhil Chandran", g: "Male", age: 31, reg: 120 },
  { key: "crown", name: "Vasantha Kumari", g: "Female", age: 57, reg: 560, allergies: ["Ibuprofen"], alerts: ["Ibuprofen allergy: use paracetamol"], conditions: ["Asthma"] },
  { key: "braces", name: "Pranav Elangovan", g: "Male", age: 17, reg: 260 },
  { key: "denture", name: "Soundarya Rajagopal", g: "Female", age: 68, reg: 450, conditions: ["Hypertension"] },
];

export function defaultSettings(): Settings {
  return {
    clinicName: "Pearl Dental Care", tagline: "Gentle, modern dentistry",
    address: "No. 24, Lake View Road, Nungambakkam, Chennai, Tamil Nadu 600034",
    phone: "+91 44 4000 1234", email: "hello@pearldental.example",
    open: "09:00", close: "20:00", breakStart: "13:30", breakEnd: "14:30", workingDays: [0, 1, 2, 3, 4, 5, 6],
    slotMinutes: 30, defaultDuration: 30,
    invoicePrefix: "PDC-INV-", taxEnabled: true, taxLabel: "GST", gstin: "SAMPLE-GSTIN-0000", dueDays: 7,
    paymentMethods: ["Cash", "UPI", "Card", "Bank Transfer"],
    invoiceFooter: "Thank you for choosing Pearl Dental Care. Please keep this invoice for your records.",
    permissions: structuredClone(DEFAULT_PERMISSIONS),
  };
}

export function createSeed(now: ISODate = today()): DB {
  const r = rng(20417);
  const pick = <X,>(xs: X[]) => xs[Math.floor(r() * xs.length)];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const wdNow = weekday(now);
  const phone = () => `${pick(["98", "97", "94", "90", "87", "73"])}${String(int(10000000, 99999999))}`;

  /* Staff. Each dentist has one weekly day off, chosen so nobody is off on the day the demo is opened. */
  const daysExcept = (off: number) => [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== (wdNow + off) % 7);
  const S = (id: string, name: string, kind: Staff["kind"], designation: string, specialisation: string, email: string, qualifications: string, experience: number, off: number, start: string, end: string, color: string, extra: Partial<Staff> = {}): Staff =>
    ({ id, name, kind, designation, specialisation, email: `${email}@pearldental.example`, phone: phone(), qualifications, experience, workingDays: daysExcept(off), start, end, color, status: "Active", joinedOn: addDays(now, -365 * Math.min(experience, 6) - int(5, 200)), ...extra });
  const staff: Staff[] = [
    S(ARJUN, "Dr. Arjun Kumar", "Dentist", "Senior Dentist", "General Dentistry", "arjun.kumar", "BDS, MDS (Conservative Dentistry)", 14, 3, "09:00", "18:00", "#0c8f86", { registrationNo: "DEMO-REG-1001", bio: "Leads general and restorative dentistry. Special interest in implants and smile makeovers." }),
    S(PRIYA, "Dr. Priya Raman", "Dentist", "Consultant Orthodontist", "Orthodontics", "priya.raman", "BDS, MDS (Orthodontics)", 11, 5, "10:00", "19:00", "#2b56a8", { registrationNo: "DEMO-REG-1002", bio: "Treats teenagers and adults with braces and clear aligners." }),
    S(KARTHIK, "Dr. Karthik S", "Dentist", "Consultant Endodontist", "Endodontics", "karthik.s", "BDS, MDS (Endodontics)", 9, 4, "10:00", "20:00", "#7d5bbf", { registrationNo: "DEMO-REG-1003", bio: "Focuses on root canal treatment and saving badly damaged teeth." }),
    S("S4", "Radhika Mohan", "Administration", "Clinic Administrator", "Operations", "admin", "MBA (Hospital Administration)", 8, 2, "09:00", "18:00", "#51656f"),
    S("S5", "Sneha Vasudevan", "Reception", "Front Desk Executive", "Patient Coordination", "sneha", "B.Com", 4, 6, "09:00", "17:00", "#cf5a63"),
    S("S6", "Mohammed Ismail", "Reception", "Front Desk Executive", "Billing and Reception", "ismail", "BBA", 3, 1, "12:00", "20:00", "#b8741a"),
    S("S7", "Jayanthi Perumal", "Clinical support", "Dental Hygienist", "Oral Hygiene", "jayanthi", "Diploma in Dental Hygiene", 6, 2, "09:00", "18:00", "#3a7d5c", { status: "On leave" }),
  ];
  const users: User[] = [
    { id: "U1", name: "Radhika Mohan", email: "admin@pearldental.example", role: "Administrator", active: true, staffId: "S4" },
    { id: "U2", name: "Sneha Vasudevan", email: "reception@pearldental.example", role: "Receptionist", active: true, staffId: "S5" },
    { id: "U3", name: "Dr. Arjun Kumar", email: "dentist@pearldental.example", role: "Dentist", active: true, staffId: ARJUN },
    { id: "U4", name: "Dr. Priya Raman", email: "priya.raman@pearldental.example", role: "Dentist", active: true, staffId: PRIYA },
    { id: "U5", name: "Dr. Karthik S", email: "karthik.s@pearldental.example", role: "Dentist", active: true, staffId: KARTHIK },
    { id: "U6", name: "Mohammed Ismail", email: "ismail@pearldental.example", role: "Receptionist", active: true, staffId: "S6" },
  ];

  /* Patients, numbered in the order they registered. */
  type Draft = Omit<Patient, "id"> & { key?: string };
  const usedNames = new Set(NAMED.map((n) => n.name));
  const make = (n: Partial<Named> & { reg: number }): Draft => {
    const g: Gender = n.g ?? (r() < 0.52 ? "Female" : "Male");
    let name = n.name ?? "";
    while (!name || (!n.name && usedNames.has(name))) name = `${pick(g === "Male" ? MALE : FEMALE)} ${pick(LAST)}`;
    usedNames.add(name);
    const age = n.age ?? pick([int(6, 14), int(18, 30), int(24, 40), int(30, 50), int(35, 60), int(55, 76)]);
    const [area, pin] = pick(AREAS);
    const conditions = n.conditions ?? (n.name ? [] : age > 40 && r() < 0.45 ? [pick(CONDITIONS)] : []);
    const allergies = n.allergies ?? (!n.name && r() < 0.1 ? [pick(ALLERGIES)] : []);
    const surname = name.split(" ").slice(-1)[0];
    return {
      key: n.key, name, gender: g, dob: addDays(now, -Math.round(age * 365.25) - int(5, 340)),
      phone: phone(), altPhone: r() < 0.3 ? phone() : undefined,
      email: r() < 0.85 || n.name ? `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com` : undefined,
      address: `${pick(["No. ", "Flat ", "Plot "])}${int(2, 148)}, ${pick(STREETS)}, ${area}`, city: "Chennai", pincode: pin,
      allergies, conditions, medications: conditions.map((c) => MEDS[c]).filter(Boolean).join(", ") || undefined,
      previousDental: n.prev ?? pick(["None reported", "Scaling elsewhere, over a year ago", "One filling, about three years ago", "Extraction in childhood"]),
      medicalHistory: n.history ?? (conditions.length ? `${conditions[0]}, under regular treatment.` : "No significant medical history."),
      emergencyName: `${pick(r() < 0.5 ? MALE : FEMALE)} ${surname} (${age < 18 ? "Parent" : pick(["Spouse", "Sibling", "Parent"])})`, emergencyPhone: phone(),
      alerts: n.alerts ?? allergies.map((a) => `${a} allergy`), registeredOn: addDays(now, -n.reg), status: "Active", sample: true,
    };
  };
  const drafts = NAMED.map((n) => make(n));
  for (let i = 0; i < 104; i++) drafts.push(make({ reg: int(366, 1100) }));
  for (let i = 0; i < 118; i++) drafts.push(make({ reg: 1 + Math.floor(Math.pow(r(), 1.15) * 364) }));
  drafts.sort((a, b) => a.registeredOn.localeCompare(b.registeredOn));
  const key: Record<string, string> = {};
  const patients: Patient[] = drafts.map(({ key: k, ...d }, i) => {
    const id = `PDC-${1001 + i}`;
    if (k) key[k] = id;
    return { ...d, id };
  });
  const byId = new Map(patients.map((p) => [p.id, p]));
  const namedIds = new Set(Object.values(key));

  /* History. */
  const appointments: Appointment[] = [];
  const records: TreatmentRecord[] = [];
  const invoices: Invoice[] = [];
  const teeth: ToothEntry[] = [];
  let aN = 0, rN = 0, yN = 0, eN = 0;
  const methodOf = (): PaymentMethod => { const x = r(); return x < 0.52 ? "UPI" : x < 0.75 ? "Card" : x < 0.94 ? "Cash" : "Bank Transfer"; };
  const refOf = (m: PaymentMethod) => (m === "Cash" ? undefined : `DEMO${int(100000, 999999)}`);
  const dr = (id: string) => staff.find((s) => s.id === id)!.name;

  const book = (pid: string, did: string, tid: string, date: ISODate, time: string, status: AppointmentStatus, x: Partial<Appointment> = {}): Appointment => {
    const p = byId.get(pid)!;
    const lead = addDays(date > now ? now : date, -int(0, 6));
    const a: Appointment = { id: `A${++aN}`, patientId: pid, dentistId: did, treatmentId: tid, date, time, duration: TREATMENTS.find((t) => t.id === tid)!.duration, status, createdOn: lead < p.registeredOn ? p.registeredOn : lead, ...x };
    appointments.push(a);
    return a;
  };
  const addTeeth = (pid: string, list: number[], condition: ToothCondition, date: ISODate, by: string, notes?: string, surfaces: string[] = []) => {
    for (const tooth of list) teeth.push({ id: `E${++eN}`, patientId: pid, tooth, condition, surfaces, notes, date, by });
  };
  /** Completed visit: clinical record, chart update and invoice together. paidShare 1 = settled on the day. */
  const complete = (a: Appointment, o: { paid?: number; teeth?: number[]; note?: string; planId?: string; bill?: number; payOn?: ISODate; method?: PaymentMethod } = {}) => {
    const t = TREATMENTS.find((x) => x.id === a.treatmentId)!;
    const p = byId.get(a.patientId)!;
    const kid = ageOn(p.dob, a.date) < 12;
    const toothy = ["T04", "T05", "T06", "T07", "T08"].includes(t.id);
    const list = o.teeth ?? (!toothy ? [] : kid ? [pick([54, 55, 64, 65, 74, 75, 84, 85])] : [t.id === "T06" ? pick([18, 28, 38, 48, 25, 35]) : pick([16, 26, 36, 46, 15, 24, 25, 35, 45, 17, 37, 47, 11, 21, 14])]);
    const cost = o.bill ?? t.price;
    records.push({ id: `R${++rN}`, patientId: p.id, dentistId: a.dentistId, treatmentId: t.id, date: a.date, teeth: list, notes: o.note ?? pick(RECORD_NOTES[t.id]), status: "Completed", cost, appointmentId: a.id, planId: o.planId });
    const res = TOOTH_RESULT[t.id];
    if (res && list.length) addTeeth(p.id, list, res, a.date, dr(a.dentistId), `${t.name} completed.`, res === "Filled" ? ["O"] : []);
    if (cost > 0) {
      const items = [{ treatmentId: t.id, description: list.length ? `${t.name} (tooth ${list.join(", ")})` : t.name, qty: 1, unitPrice: cost, discount: r() < 0.1 ? Math.round(cost * 0.1) : 0, gstRate: t.gstRate }];
      if (t.id !== "T01" && t.id !== "T09" && r() < 0.18) items.push({ treatmentId: "T01", description: "Consultation charge", qty: 1, unitPrice: 300, discount: 0, gstRate: 0 });
      const inv: Invoice = { id: "", patientId: p.id, dentistId: a.dentistId, date: a.date, dueDate: addDays(a.date, 7), items, payments: [] };
      const total = Math.round(items.reduce((s, i) => s + (i.qty * i.unitPrice - i.discount) * (1 + i.gstRate / 100), 0));
      const amt = Math.round(total * (o.paid ?? 1));
      if (amt > 0) { const m = o.method ?? methodOf(); inv.payments.push({ id: `Y${++yN}`, date: o.payOn ?? a.date, amount: amt, method: m, reference: refOf(m) }); }
      invoices.push(inv);
    }
    if (p.status !== "Active") p.status = "Active";
  };

  const treatFor = (age: number) => {
    const x = r();
    if (age < 14) return x < 0.35 ? "T01" : x < 0.6 ? "T02" : x < 0.85 ? "T05" : x < 0.94 ? "T06" : "T09";
    const table: [string, number][] = [["T01", 20], ["T02", 24], ["T05", 18], ["T04", age > 20 ? 10 : 2], ["T07", age > 25 ? 6 : 0], ["T06", 7], ["T12", age > 30 ? 5 : 1], ["T03", age > 18 && age < 50 ? 4 : 0], ["T09", age < 35 ? 7 : 1], ["T10", age < 25 ? 4 : 0], ["T11", age > 18 && age < 36 ? 1 : 0], ["T08", age > 45 ? 1.5 : 0], ["T13", age > 62 ? 4 : 0]];
    let k = x * table.reduce((s, [, w]) => s + w, 0);
    for (const [id, w] of table) if ((k -= w) < 0) return id;
    return "T01";
  };

  /** Keeps one very large case from flattening the 7-day revenue chart. */
  const modest = (age: number) => { const t = treatFor(age); return price(t) >= 18000 ? "T07" : t; };

  /* Named patients' own history (days before today). */
  const past = (k: string, d: number, did: string, tid: string, time: string, o: Parameters<typeof complete>[1] = {}) => {
    const a = book(key[k], did, tid, addDays(now, -d), time, "Completed", o.planId ? { planId: o.planId } : {});
    complete(a, o);
    return a;
  };
  past("rct", 640, ARJUN, "T01", "10:00");
  past("rct", 200, ARJUN, "T05", "10:30", { teeth: [26], note: "Occlusal caries removed on 26 and restored with composite." });
  past("rct", 12, ARJUN, "T01", "11:00", { note: "Severe pain on chewing in lower right. Deep caries on 46 with pulpal involvement. Referred for root canal treatment." });
  const rct1 = past("rct", 6, KARTHIK, "T04", "11:00", { teeth: [46], paid: 0.5, planId: "PL1", note: "Visit 1: access opened on 46, canals located, cleaned and dressed. Temporary filling placed." });
  past("unpaid", 408, ARJUN, "T01", "16:00");
  past("unpaid", 38, ARJUN, "T12", "16:00", { paid: 0 });
  past("unpaid", 24, ARJUN, "T06", "16:30", { paid: 0, teeth: [38] });
  past("approved", 298, ARJUN, "T02", "15:00");
  past("approved", 9, ARJUN, "T01", "15:30", { note: "Old filling on 46 failing, fractured cusp on 36. Restorative plan prepared and approved." });
  past("ortho", 33, ARJUN, "T01", "17:00", { note: "Crowding in upper and lower anteriors. Referred to Dr. Priya Raman for orthodontic consultation." });
  past("routine", 698, ARJUN, "T01", "09:30");
  past("routine", 395, ARJUN, "T05", "09:30", { teeth: [16] });
  past("routine", 214, ARJUN, "T02", "09:30");
  past("aligner", 208, PRIYA, "T09", "12:00");
  const al1 = past("aligner", 95, PRIYA, "T11", "12:00", { paid: 0.4, planId: "PL3", note: "Aligner series 1 issued with attachments. Wear 22 hours a day." });
  past("implant", 815, ARJUN, "T01", "10:00");
  past("implant", 420, ARJUN, "T06", "10:00", { teeth: [36] });
  past("implant", 16, ARJUN, "T01", "10:00", { note: "Bone height in 36 region adequate on scan. Implant discussed. Physician clearance requested for blood thinners." });
  past("child", 188, ARJUN, "T01", "17:30", { note: "Early caries on 74 and 85. Fluoride and diet advice given to parent." });
  past("child", 170, ARJUN, "T05", "17:30", { teeth: [74] });
  past("gum", 500, ARJUN, "T02", "11:30");
  past("gum", 44, ARJUN, "T12", "11:30", { planId: "PL5" });
  past("whiten", 118, ARJUN, "T02", "17:00");
  past("whiten", 20, ARJUN, "T03", "17:00");
  past("crown", 555, KARTHIK, "T01", "14:30");
  const cr1 = past("crown", 60, KARTHIK, "T04", "14:30", { teeth: [25], planId: "PL6" });
  const cr2 = past("crown", 31, KARTHIK, "T07", "14:30", { teeth: [25], planId: "PL6" });
  past("braces", 255, PRIYA, "T09", "16:00");
  const br1 = past("braces", 180, PRIYA, "T10", "16:00", { paid: 0.6, planId: "PL7" });
  past("denture", 448, ARJUN, "T01", "11:00");
  past("denture", 75, ARJUN, "T06", "11:00", { teeth: [15] });

  /* Existing findings on named charts. */
  const chart = (k: string, list: number[], c: ToothCondition, d: number, note: string, s: string[] = []) => addTeeth(key[k], list, c, addDays(now, -d), "Dr. Arjun Kumar", note, s);
  chart("rct", [36], "Filled", 640, "Existing composite, intact.", ["O"]);
  chart("rct", [17], "Caries", 12, "Early distal caries. Monitor.", ["D"]);
  chart("rct", [48], "Extraction recommended", 12, "Partially impacted.");
  chart("approved", [36], "Caries", 9, "Fractured mesiobuccal cusp with recurrent decay.", ["M", "B"]);
  chart("approved", [46], "Filled", 298, "Old amalgam, margins failing.", ["O", "D"]);
  chart("approved", [27], "Caries", 9, "Occlusal pit caries.", ["O"]);
  chart("unpaid", [16], "Caries", 38, "Distal caries.", ["D"]);
  chart("unpaid", [47], "Crown", 408, "Existing metal-ceramic crown.");
  chart("implant", [47, 28], "Missing", 815, "Extracted elsewhere.");
  chart("implant", [26], "Crown", 815, "Existing crown, sound.");
  chart("child", [85], "Caries", 188, "Early occlusal caries.", ["O"]);
  chart("denture", [16, 17, 26, 27, 37, 46], "Missing", 448, "Long-standing loss.");
  chart("denture", [14, 24], "Extraction recommended", 75, "Grade III mobility.");
  chart("crown", [36, 46], "Filled", 555, "Existing composites.", ["O"]);
  chart("routine", [38, 48], "Missing", 698, "Wisdom teeth removed earlier.");

  /* Everyone else. Books forward on 30-minute boundaries so nobody is double-booked. */
  const others = patients.filter((p) => !namedIds.has(p.id));
  const regOn = new Map<ISODate, Patient[]>();
  for (const p of others) regOn.set(p.registeredOn, [...(regOn.get(p.registeredOn) ?? []), p]);
  const busy = (did: string, date: ISODate, s: number, e: number) =>
    appointments.some((a) => a.dentistId === did && a.date === date && a.status !== "Cancelled" && a.status !== "No-show" && s < toMin(a.time) + a.duration && e > toMin(a.time));
  const place = (did: string, date: ISODate, dur: number) => {
    const doc = staff.find((s) => s.id === did)!;
    if (!doc.workingDays.includes(weekday(date))) return null;
    const from = Math.max(toMin(doc.start), 540), to = toMin(doc.end) - dur;
    const start = from + 30 * int(0, 9);
    for (let i = 0; i < 24; i++) {
      const m = from + ((start - from + i * 30) % (to - from + 30));
      if (m < 870 && m + dur > 810) continue;
      if (!busy(did, date, m, m + dur)) return fromMin(m);
    }
    return null;
  };
  const tryBook = (p: Patient, date: ISODate, status: AppointmentStatus, tid = treatFor(ageOn(p.dob, date))) => {
    const dur = TREATMENTS.find((t) => t.id === tid)!.duration;
    for (const did of new Set([pick(DENTIST_FOR[tid]), ...DENTIST_FOR[tid]])) {
      const time = place(did, date, dur);
      if (time) return book(p.id, did, tid, date, time, status);
    }
    return null;
  };
  const HISTORY = 400;
  // Some long-standing patients drift away, as in any real practice.
  const dormant = new Set(others.filter((p) => diffDays(now, p.registeredOn) > 366 && r() < 0.3).map((p) => p.id));
  for (let d = HISTORY; d >= 1; d--) {
    const date = addDays(now, -d);
    const growth = 2.6 + (1 - d / HISTORY) * 1.9;
    const n = Math.max(1, Math.round(growth + (r() - 0.5) * 3));
    const first = regOn.get(date) ?? [];
    const seen = new Set<string>();
    const pool = others.filter((p) => p.registeredOn < date && (d > 310 || !dormant.has(p.id)));
    for (let i = 0; i < Math.max(n, first.length); i++) {
      const isNew = i < first.length;
      const p = isNew ? first[i] : pick(pool);
      if (!p || seen.has(p.id)) continue;
      seen.add(p.id);
      const x = r();
      const status: AppointmentStatus = isNew || x < 0.84 ? "Completed" : x < 0.93 ? "Cancelled" : "No-show";
      const a = tryBook(p, date, status, isNew ? (ageOn(p.dob) < 30 && r() < 0.25 ? "T09" : "T01") : d < 14 ? modest(ageOn(p.dob)) : undefined);
      if (!a) continue;
      if (status === "Cancelled") a.cancelReason = pick(["Patient travelling", "Asked to reschedule", "Work commitment", "Unwell on the day"]);
      if (status !== "Completed") continue;
      const recent = d < 75;
      complete(a, price(a.treatmentId) >= 18000 ? { paid: recent && r() < 0.4 ? 0.5 : 1 } : recent && r() < 0.035 ? { paid: pick([0, 0.5]) } : {});
    }
  }
  /* A little untreated decay so charts are not all perfect. */
  for (const p of others) if (r() < 0.3) addTeeth(p.id, [ageOn(p.dob) < 12 ? pick([54, 64, 74, 84]) : pick([17, 27, 37, 47, 14, 24])], "Caries", p.registeredOn, "Dr. Arjun Kumar", "Early occlusal caries noted at examination.", ["O"]);
  teeth.sort((a, b) => a.date.localeCompare(b.date));

  /* Today. */
  const free = () => { for (;;) { const p = pick(others); if (ageOn(p.dob) > 18 && !dormant.has(p.id) && !appointments.some((a) => a.patientId === p.id && a.date >= now)) return p.id; } };
  const td = (pid: string, did: string, tid: string, time: string, s: AppointmentStatus, x: Partial<Appointment> = {}) => book(pid, did, tid, now, time, s, x);
  complete(td(free(), ARJUN, "T02", "09:30", "Completed"), { method: "UPI" });
  complete(td(key.gum, ARJUN, "T01", "10:00", "Completed", { notes: "Gum review at six weeks", planId: "PL5" }), { method: "Cash", note: "Pocket depths reduced. Healing well after deep cleaning." });
  complete(td(free(), KARTHIK, "T07", "10:00", "Completed"), { method: "Card", teeth: [46] });
  complete(td(key.braces, PRIYA, "T10", "10:00", "Completed", { notes: "Monthly adjustment", planId: "PL7" }), { bill: 1500, method: "UPI", note: "Archwire changed, elastics placed. Next adjustment in four weeks." });
  complete(td(free(), ARJUN, "T05", "10:30", "Completed"), { method: "UPI" });
  const rct2 = td(key.rct, KARTHIK, "T04", "11:00", "In progress", { notes: "RCT visit 2 on tooth 46: obturation", planId: "PL1" });
  td(key.new, ARJUN, "T01", "11:30", "Checked-in", { notes: "First visit. Sensitivity in upper left.", createdOn: now });
  td(key.ortho, PRIYA, "T09", "12:00", "Checked-in", { notes: "Referred by Dr. Arjun for crowding. Parent attending." });
  td(free(), ARJUN, "T12", "12:30", "Confirmed");
  td(free(), PRIYA, "T10", "15:00", "Confirmed", { notes: "Bracket re-bonding", duration: 30 });
  td(free(), KARTHIK, "T04", "15:00", "Confirmed");
  td(free(), ARJUN, "T02", "15:30", "Scheduled");
  td(free(), KARTHIK, "T05", "16:30", "Scheduled");
  td(free(), PRIYA, "T09", "17:00", "Cancelled", { cancelReason: "Asked to reschedule" });

  /* Upcoming. Named visits step past the dentist's day off. */
  const ahead = (k: string, d: number, did: string, tid: string, planId?: string, status: AppointmentStatus = "Confirmed", notes?: string) => {
    for (let i = d; ; i++) {
      const date = addDays(now, i);
      const time = place(did, date, TREATMENTS.find((t) => t.id === tid)!.duration);
      if (time) return book(key[k], did, tid, date, time, status, { planId, notes });
    }
  };
  const apA = ahead("approved", 2, KARTHIK, "T04", "PL2", "Confirmed", "Tooth 36, first sitting");
  const rctC = ahead("rct", 9, KARTHIK, "T07", "PL1", "Scheduled", "Crown preparation on 46");
  const al2 = ahead("aligner", 5, PRIYA, "T11", "PL3", "Confirmed", "Aligner progress check");
  ahead("child", 4, ARJUN, "T05", undefined, "Scheduled", "Filling on 85");
  ahead("denture", 6, ARJUN, "T01", "PL8", "Scheduled", "Discuss denture options");
  for (let d = 1; d <= 16; d++) {
    const n = d <= 3 ? 6 : d <= 7 ? 4 : 2;
    for (let i = 0; i < n; i++) tryBook(byId.get(free())!, addDays(now, d), r() < 0.55 ? "Confirmed" : "Scheduled");
  }

  /* Invoice numbers follow date order. */
  invoices.sort((a, b) => a.date.localeCompare(b.date));
  invoices.forEach((i, n) => (i.id = `PDC-INV-${String(n + 1).padStart(4, "0")}`));

  /* Status: no completed visit yet = New, nothing for ten months = Inactive. */
  for (const p of patients) {
    const mine = appointments.filter((a) => a.patientId === p.id);
    const done = mine.filter((a) => a.status === "Completed").map((a) => a.date).sort();
    const next = mine.some((a) => a.date >= now && a.status !== "Cancelled");
    p.status = diffDays(now, p.registeredOn) <= 30 && done.length <= 1 ? "New" : !next && (!done.length || diffDays(now, done[done.length - 1]) > 300) ? "Inactive" : "Active";
  }

  /* Plans. */
  const V = (id: string, title: string, date: ISODate, status: "Planned" | "Completed", appointmentId?: string, notes?: string) => ({ id, title, date, status, appointmentId, notes });
  const I = (id: string, treatmentId: string, t: number[], done: boolean, description?: string, cost = price(treatmentId)) => ({ id, treatmentId, teeth: t, done, description, cost });
  const plans: TreatmentPlan[] = [
    { id: "PL1", patientId: key.rct, dentistId: KARTHIK, title: "Root canal and crown on 46", observations: "Deep caries on 46 with irreversible pulpitis. Tooth is restorable. Avoid penicillin.", priority: "Urgent", status: "In progress", createdOn: addDays(now, -12), plannedDate: addDays(now, -6), items: [I("i1", "T04", [46], false, "Two-sitting root canal treatment"), I("i2", "T07", [46], false, "Zirconia crown after obturation")], visits: [V("v1", "Access opening and cleaning", rct1.date, "Completed", rct1.id, "Canals dressed, temporary filling placed."), V("v2", "Obturation", now, "Planned", rct2.id), V("v3", "Crown preparation", rctC.date, "Planned", rctC.id)] },
    { id: "PL2", patientId: key.approved, dentistId: KARTHIK, title: "Restore lower molars", observations: "36 has a fractured cusp with decay close to the pulp. Filling on 46 has failed. Early decay on 27.", priority: "High", status: "Approved", createdOn: addDays(now, -9), plannedDate: apA.date, items: [I("i1", "T04", [36], false, "Root canal before crown"), I("i2", "T07", [36], false, "Zirconia crown"), I("i3", "T05", [46, 27], false, "Replace old filling and restore 27", 3600)], visits: [V("v1", "Root canal on 36, first sitting", apA.date, "Planned", apA.id), V("v2", "Crown on 36", addDays(apA.date, 12), "Planned"), V("v3", "Fillings on 46 and 27", addDays(apA.date, 19), "Planned")] },
    { id: "PL3", patientId: key.aligner, dentistId: PRIYA, title: "Clear aligner treatment", observations: "Mild crowding and midline shift. Suitable for a 9-month aligner series.", priority: "Medium", status: "In progress", createdOn: addDays(now, -200), plannedDate: al1.date, items: [I("i1", "T11", [], false, "18-stage aligner series")], visits: [V("v1", "Scan and first aligner set", al1.date, "Completed", al1.id, "Attachments bonded."), V("v2", "Progress check and next set", al2.date, "Planned", al2.id), V("v3", "Refinement review", addDays(al2.date, 60), "Planned")] },
    { id: "PL4", patientId: key.implant, dentistId: ARJUN, title: "Implant for missing 36", observations: "Adequate bone height. Needs physician clearance to pause blood thinners.", priority: "Medium", status: "Awaiting patient approval", createdOn: addDays(now, -16), plannedDate: addDays(now, 21), items: [I("i1", "T08", [36], false, "Implant placement"), I("i2", "T07", [36], false, "Implant-supported crown", 12000)], visits: [V("v1", "Implant placement", addDays(now, 21), "Planned"), V("v2", "Healing review", addDays(now, 51), "Planned"), V("v3", "Crown fitting", addDays(now, 115), "Planned")] },
    { id: "PL5", patientId: key.gum, dentistId: ARJUN, title: "Gum disease management", observations: "Generalised 4 to 5 mm pockets with bleeding on probing.", priority: "High", status: "In progress", createdOn: addDays(now, -50), plannedDate: addDays(now, -44), items: [I("i1", "T12", [], true, "Full mouth deep cleaning"), I("i2", "T02", [], false, "Maintenance scaling at three months")], visits: [V("v1", "Deep cleaning", addDays(now, -44), "Completed"), V("v2", "Six-week review", now, "Completed", undefined, "Pocket depths reduced."), V("v3", "Maintenance scaling", addDays(now, 46), "Planned")] },
    { id: "PL6", patientId: key.crown, dentistId: KARTHIK, title: "Save and crown 25", observations: "Previously root-filled elsewhere with reinfection. Retreated and crowned.", priority: "High", status: "Completed", createdOn: addDays(now, -66), plannedDate: cr1.date, items: [I("i1", "T04", [25], true), I("i2", "T07", [25], true)], visits: [V("v1", "Root canal treatment", cr1.date, "Completed", cr1.id), V("v2", "Crown cementation", cr2.date, "Completed", cr2.id)] },
    { id: "PL7", patientId: key.braces, dentistId: PRIYA, title: "Fixed braces, 18 months", observations: "Class II malocclusion with upper crowding.", priority: "Medium", status: "In progress", createdOn: addDays(now, -240), plannedDate: br1.date, items: [I("i1", "T10", [], false, "Metal braces, upper and lower")], visits: [V("v1", "Bonding", br1.date, "Completed", br1.id), V("v2", "Monthly adjustment", now, "Completed", undefined, "Archwire changed."), V("v3", "Next adjustment", addDays(now, 28), "Planned")] },
    { id: "PL8", patientId: key.denture, dentistId: ARJUN, title: "Upper partial denture", observations: "Multiple missing posterior teeth. 14 and 24 are mobile and should be removed first.", priority: "Medium", status: "Proposed", createdOn: addDays(now, -75), plannedDate: addDays(now, 14), items: [I("i1", "T06", [14, 24], false, "Remove mobile teeth", 3000), I("i2", "T13", [], false, "Removable partial denture")], visits: [V("v1", "Extractions", addDays(now, 14), "Planned"), V("v2", "Impressions", addDays(now, 45), "Planned"), V("v3", "Denture fitting", addDays(now, 59), "Planned")] },
    { id: "PL9", patientId: key.unpaid, dentistId: ARJUN, title: "Filling on 16", observations: "Distal caries on 16, not yet symptomatic.", priority: "Low", status: "Proposed", createdOn: addDays(now, -38), plannedDate: addDays(now, 10), items: [I("i1", "T05", [16], false)], visits: [V("v1", "Composite filling", addDays(now, 10), "Planned")] },
    { id: "PL10", patientId: key.whiten, dentistId: ARJUN, title: "Smile refresh", observations: "Patient chose whitening only and declined veneers.", priority: "Low", status: "Cancelled", createdOn: addDays(now, -40), plannedDate: addDays(now, -10), items: [I("i1", "T03", [], false, "Second whitening session")], visits: [] },
  ];

  /* Prescriptions. All marked as samples. */
  const M = (name: string, dosage: string, frequency: string, duration: string, instructions?: string) => ({ name, dosage, frequency, duration, instructions });
  const rinse = M("Chlorhexidine Mouthwash 0.2%", "10 ml", "Twice daily", "7 days", "Rinse for 30 seconds. Do not swallow.");
  const pcm = M("Paracetamol 650 mg", "1 tablet", "Three times daily", "3 days", "After food, if in pain");
  const rx = (n: number, k: string, did: string, d: number, diagnosis: string, medicines: Prescription["medicines"], advice: string): Prescription => ({ id: `RX-${String(n).padStart(4, "0")}`, patientId: key[k], dentistId: did, date: addDays(now, -d), diagnosis, medicines, advice, sample: true });
  const prescriptions: Prescription[] = [
    rx(1, "crown", KARTHIK, 60, "Post root canal treatment, tooth 25", [pcm], "Avoid chewing on the left side until the crown is fitted."),
    rx(2, "gum", ARJUN, 44, "Chronic periodontitis, post deep cleaning", [rinse, M("Metronidazole 400 mg", "1 tablet", "Three times daily", "5 days", "After food. Avoid alcohol.")], "Use a soft toothbrush and clean between teeth daily."),
    rx(3, "unpaid", ARJUN, 24, "Post extraction, tooth 38", [M("Amoxicillin 500 mg", "1 capsule", "Three times daily", "5 days", "Complete the full course"), pcm], "No spitting or straws for 24 hours. Soft diet for two days."),
    rx(4, "whiten", ARJUN, 20, "Sensitivity after whitening", [M("Potassium Nitrate Toothpaste", "Pea-sized amount", "Twice daily", "14 days", "Leave on for one minute before brushing")], "Avoid tea, coffee and coloured food for 48 hours."),
    rx(5, "rct", ARJUN, 12, "Irreversible pulpitis, tooth 46", [M("Clindamycin 300 mg", "1 capsule", "Three times daily", "5 days", "With plenty of water. Chosen because of penicillin allergy."), pcm], "Avoid very hot or cold food until treatment."),
    rx(6, "rct", KARTHIK, 6, "Root canal treatment in progress, tooth 46", [pcm, rinse], "Avoid chewing on the lower right side."),
  ];

  /* Follow-ups. */
  const fu = (n: number, pid: string, did: string, type: FollowUp["type"], reason: string, d: number, status: FollowUp["status"] = "Pending", notes: [number, string][] = []): FollowUp => ({ id: `F${n}`, patientId: pid, dentistId: did, type, reason, dueDate: addDays(now, d), status, notes: notes.map(([x, text]) => ({ date: addDays(now, -x), by: "Sneha Vasudevan", text })) });
  const doneRecent = records.filter((x) => !namedIds.has(x.patientId) && ["T06", "T04", "T08", "T12"].includes(x.treatmentId)).slice(-6);
  const followUps: FollowUp[] = [
    fu(1, key.implant, ARJUN, "Treatment plan", "Waiting for physician clearance and approval of implant plan", -3, "Contacted", [[5, "Spoke to patient. Meeting cardiologist this week."]]),
    fu(2, key.unpaid, ARJUN, "Payment", "Balance pending on two invoices", -5, "Contacted", [[8, "Reminder call made. Will pay on next visit."]]),
    fu(3, key.routine, ARJUN, "Routine check-up", "Six-month check-up and cleaning due", -10),
    fu(4, key.rct, KARTHIK, "Post-treatment", "Check comfort one day after root canal obturation", 1),
    fu(5, key.whiten, ARJUN, "Post-treatment", "Check for sensitivity after whitening", 3),
    fu(6, key.denture, ARJUN, "Treatment plan", "Discuss denture plan with patient and family", 6, "Scheduled", [[2, "Appointment booked to discuss options."]]),
    fu(7, key.crown, KARTHIK, "Post-treatment", "Bite check on new crown", 0),
    fu(8, key.aligner, PRIYA, "Payment", "Second aligner instalment due at progress check", 5),
    ...doneRecent.map((x, i) => fu(9 + i, x.patientId, x.dentistId, "Post-treatment", `Review after ${TREATMENTS.find((t) => t.id === x.treatmentId)!.name.toLowerCase()}`, [-2, 2, 4, 7, 9, -14][i], i === 5 ? "Completed" : "Pending", i === 5 ? [[13, "Healing well. No concerns."]] : [])),
  ];

  /* Inventory. */
  const N = (n: number, name: string, category: string, qty: number, unit: string, min: number, supplier: string, p: number, exp?: number) => ({ id: `N${n}`, name, category, qty, unit, min, supplier, price: p, expiry: exp === undefined ? undefined : addDays(now, exp) });
  const [s1, s2, s3] = ["Coromandel Dental Supplies", "Marina Surgicals", "SmileLine Traders"];
  const inventory = [
    N(1, "Dental Gloves (Nitrile, M)", "Consumables", 18, "boxes", 10, s2, 420, 540), N(2, "Surgical Masks (3-ply)", "Consumables", 6, "boxes", 8, s2, 180, 700),
    N(3, "Dental Composite A2", "Restorative", 9, "syringes", 5, s1, 1450, 210), N(4, "Anaesthetic Cartridges (Lidocaine 2%)", "Anaesthesia", 34, "cartridges", 40, s1, 38, 48),
    N(5, "Cotton Rolls", "Consumables", 24, "packs", 10, s2, 95), N(6, "Dental Burs (Diamond, assorted)", "Instruments", 42, "pieces", 20, s3, 85),
    N(7, "Sterilisation Pouches", "Sterilisation", 11, "boxes", 5, s2, 360, 620), N(8, "Impression Material (Alginate)", "Prosthetic", 3, "packs", 4, s3, 520, 95),
    N(9, "Glass Ionomer Cement", "Restorative", 7, "kits", 3, s1, 1250, 26), N(10, "Gutta Percha Points", "Endodontic", 15, "boxes", 6, s1, 240, 480),
    N(11, "Endodontic Files (K-type)", "Endodontic", 22, "packs", 8, s1, 310), N(12, "Orthodontic Brackets (Metal)", "Orthodontic", 5, "sets", 3, s3, 1900),
    N(13, "Etching Gel 37%", "Restorative", 8, "syringes", 4, s1, 210, 160), N(14, "Saliva Ejectors", "Consumables", 0, "packs", 5, s2, 130), N(15, "Prophylaxis Paste", "Preventive", 12, "jars", 4, s3, 280, -4),
    N(16, "Temporary Filling Material", "Restorative", 10, "jars", 3, s1, 190, 330),
  ];
  const stockMoves = [
    { id: "K1", itemId: "N14", type: "Consumed" as const, qty: 2, date: addDays(now, -1), note: "Last packs opened", by: "Jayanthi Perumal" },
    { id: "K2", itemId: "N4", type: "Consumed" as const, qty: 12, date: addDays(now, -2), note: "Weekly usage", by: "Jayanthi Perumal" },
    { id: "K3", itemId: "N1", type: "Received" as const, qty: 10, date: addDays(now, -5), note: "Supplier delivery", by: "Radhika Mohan" },
    { id: "K4", itemId: "N3", type: "Consumed" as const, qty: 1, date: addDays(now, -3), note: "Restorations", by: "Jayanthi Perumal" },
    { id: "K5", itemId: "N8", type: "Consumed" as const, qty: 2, date: addDays(now, -6), note: "Denture impressions", by: "Jayanthi Perumal" },
  ];

  const D = (n: number, k: string, name: string, category: string, d: number, size: number, mime: string) => ({ id: `D${n}`, patientId: key[k], name, category, date: addDays(now, -d), size, mime });
  const documents = [
    D(1, "rct", "IOPA radiograph, tooth 46", "Radiograph", 12, 842000, "image/jpeg"), D(2, "rct", "Root canal consent form", "Consent form", 6, 118000, "application/pdf"),
    D(3, "rct", "HbA1c lab report", "Lab report", 14, 96000, "application/pdf"), D(4, "implant", "CBCT scan summary", "Radiograph", 16, 2140000, "application/pdf"),
    D(5, "implant", "Physician clearance request", "Referral", 15, 74000, "application/pdf"), D(6, "aligner", "Aligner treatment consent", "Consent form", 95, 122000, "application/pdf"),
    D(7, "approved", "OPG panoramic radiograph", "Radiograph", 9, 1320000, "image/jpeg"), D(8, "ortho", "Parental consent", "Consent form", 33, 101000, "application/pdf"),
    D(9, "braces", "Pre-treatment photographs", "Photograph", 255, 1640000, "image/jpeg"),
  ];

  const templates = [
    { id: "M1", name: "Appointment confirmation", body: "Hello {patient}, your appointment at {clinic} is confirmed for {date} at {time} with {dentist}. For changes, call {phone}." },
    { id: "M2", name: "Appointment reminder", body: "Hello {patient}, this is a reminder of your {treatment} appointment at {clinic} on {date} at {time}. Please arrive 10 minutes early." },
    { id: "M3", name: "Appointment rescheduling", body: "Hello {patient}, your appointment at {clinic} has been moved to {date} at {time} with {dentist}. If this does not suit you, call {phone}." },
    { id: "M4", name: "Post-treatment follow-up", body: "Hello {patient}, we hope you are feeling well after your {treatment}. If you have pain, swelling or questions, call {clinic} on {phone}." },
    { id: "M5", name: "Routine check-up reminder", body: "Hello {patient}, your routine dental check-up at {clinic} is due. Call {phone} to choose a convenient time." },
    { id: "M6", name: "Pending payment reminder", body: "Hello {patient}, a balance of {amount} is pending at {clinic}. You can pay by UPI, card, cash or bank transfer. Questions? Call {phone}." },
    { id: "M7", name: "Treatment plan discussion", body: "Hello {patient}, your treatment plan at {clinic} is ready to discuss. Call {phone} and we will find a time to go through the options and costs with you." },
  ];

  const db: DB = {
    version: DB_VERSION, seededOn: now, dirty: false, patients, staff, users, treatments: TREATMENTS, appointments, teeth, records, plans, invoices,
    prescriptions, followUps, requests: [], templates, inventory, stockMoves, documents, settings: defaultSettings(), readNotifications: [],
    scenarios: [
      { label: "New patient, first visit", hint: "Registered today and checked in", patientId: key.new },
      { label: "Root canal follow-up", hint: "Second sitting in progress today", patientId: key.rct },
      { label: "Unpaid invoice", hint: "Two overdue invoices to collect", patientId: key.unpaid },
      { label: "Approved treatment plan", hint: "Root canal, crown and fillings", patientId: key.approved },
      { label: "Orthodontic consultation", hint: "Teenager referred for crowding", patientId: key.ortho },
      { label: "Routine check-up due", hint: "Last seen seven months ago", patientId: key.routine },
    ],
  };

  /* Requests from the patient website. Preferred times are taken from slots that are really free. */
  const slot = (dentistId: string, from: number, hour: string) => {
    for (let i = from; i < from + 7; i++) {
      const date = addDays(now, i), free = getSlots(db, { dentistId, date, duration: 30 }).filter((s) => !s.reason);
      const s = free.find((x) => x.time >= hour) ?? free[0];
      if (s) return { date, time: s.time };
    }
    return { date: addDays(now, from), time: hour };
  };
  const Q = (n: number, who: string | { name: string; phone: string }, d: number, createdAt: string, rest: Pick<PatientRequest, "kind" | "subject" | "text"> & Partial<PatientRequest>): PatientRequest => {
    const p = typeof who === "string" ? patients.find((x) => x.id === key[who])! : undefined, c = p ?? (who as { name: string; phone: string });
    return { id: `REQ-${String(n).padStart(4, "0")}`, patientId: p?.id, name: c.name, phone: c.phone, createdOn: addDays(now, -d), createdAt, status: "New", replies: [], sample: true, ...rest };
  };
  const booked = appointments.filter((a) => a.patientId === key.approved && a.date > now && ["Scheduled", "Confirmed"].includes(a.status))[0];
  db.requests = [
    ...(booked ? [Q(1, "approved", 4, "11:20", { kind: "Appointment", subject: "Appointment request", text: "I would like to start the treatment we discussed.", treatmentId: booked.treatmentId, dentistId: booked.dentistId, date: booked.date, time: booked.time, status: "Confirmed", appointmentId: booked.id })] : []),
    Q(2, "rct", 3, "18:05", { kind: "Message", subject: "Question about treatment", text: "Is it normal for the tooth to feel a little tender when I chew?", status: "Replied",
      replies: [{ from: "clinic", by: "Sneha Vasudevan", date: addDays(now, -2), time: "09:25", text: "Mild tenderness for a few days is common. Dr. Karthik will check it at your next sitting. If you have swelling or severe pain, please call us straight away." }] }),
    Q(3, "aligner", 1, "16:40", { kind: "Message", subject: "Question about treatment", text: "The edge of my current aligner has cracked. Should I keep wearing it or move to the next set?" }),
    Q(4, "routine", 1, "17:15", { kind: "Appointment", subject: "Appointment request", text: "Routine check-up. Mornings suit me best.", treatmentId: "T01", dentistId: ARJUN, ...slot(ARJUN, 2, "10:00") }),
    Q(5, { name: "Kavya Srinivas", phone: phone() }, 1, "19:30", { kind: "Appointment", subject: "Appointment request", text: "First visit. I would like a cleaning.", treatmentId: "T02", ...slot(ARJUN, 2, "16:00") }),
    Q(6, { name: "Arvind Menon", phone: phone() }, 1, "20:10", { kind: "Message", subject: "Prices and payment", text: "Can the cost of braces be paid in instalments?" }),
  ];
  return db;
}

/** Moves every operational date forward so an edited demo can be brought up to today. Birth dates stay put. */
export function shiftDates(db: DB, to: ISODate): DB {
  const n = diffDays(to, db.seededOn);
  if (n <= 0) return db;
  const day = n % 7;
  const move = <X,>(v: X, k = ""): X => {
    if (typeof v === "string") return (k !== "dob" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? addDays(v, n) : v) as X;
    if (Array.isArray(v)) return v.map((x) => move(x)) as X;
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([a, b]) => [a, move(b, a)])) as X;
    return v;
  };
  const out = move(db);
  // Weekly days off move with the calendar, otherwise bookings would land on them.
  out.staff = out.staff.map((s) => ({ ...s, workingDays: s.workingDays.map((d) => (d + day) % 7).sort() }));
  out.settings = { ...out.settings, workingDays: out.settings.workingDays.map((d) => (d + day) % 7).sort() };
  return out;
}
