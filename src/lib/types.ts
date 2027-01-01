export type ISODate = string; // YYYY-MM-DD
export type Role = "Administrator" | "Receptionist" | "Dentist";
export type ModuleKey =
  | "dashboard" | "patients" | "appointments" | "requests" | "dental-chart" | "treatments" | "treatment-plans"
  | "prescriptions" | "billing" | "follow-ups" | "inventory" | "staff" | "reports" | "settings";

export type Gender = "Male" | "Female" | "Other";
export type PatientStatus = "New" | "Active" | "Inactive";

export interface Patient {
  id: string;
  name: string;
  dob: ISODate;
  gender: Gender;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  pincode: string;
  allergies: string[];
  conditions: string[];
  medications?: string;
  previousDental?: string;
  medicalHistory?: string;
  emergencyName: string;
  emergencyPhone: string;
  alerts: string[];
  photo?: string;
  registeredOn: ISODate;
  status: PatientStatus;
  /** Seeded, fictional record. Its phone number must never be messaged. */
  sample?: boolean;
}

export type StaffStatus = "Active" | "On leave" | "Inactive";
export interface Staff {
  id: string;
  name: string;
  kind: "Dentist" | "Reception" | "Administration" | "Clinical support";
  designation: string;
  specialisation: string;
  phone: string;
  email: string;
  qualifications: string;
  registrationNo?: string;
  experience: number;
  workingDays: number[]; // 0 = Sunday
  start: string;
  end: string;
  status: StaffStatus;
  joinedOn: ISODate;
  bio?: string;
  photo?: string;
  color: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  staffId?: string;
}

export interface Treatment {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  duration: number;
  specialisation: string;
  gstRate: number;
  active: boolean;
}

export type AppointmentStatus =
  | "Scheduled" | "Confirmed" | "Checked-in" | "In progress" | "Completed" | "Cancelled" | "No-show";
export interface Appointment {
  id: string;
  patientId: string;
  dentistId: string;
  treatmentId: string;
  date: ISODate;
  time: string; // HH:mm
  duration: number;
  status: AppointmentStatus;
  notes?: string;
  createdOn: ISODate;
  cancelReason?: string;
  planId?: string;
}

export type ToothCondition =
  | "Healthy" | "Caries" | "Missing" | "Filled" | "Crown" | "Root canal treated" | "Extraction recommended";
export interface ToothEntry {
  id: string;
  patientId: string;
  tooth: number;
  condition: ToothCondition;
  surfaces: string[];
  notes?: string;
  date: ISODate;
  by: string;
}

export interface TreatmentRecord {
  id: string;
  patientId: string;
  dentistId: string;
  treatmentId: string;
  date: ISODate;
  teeth: number[];
  notes: string;
  status: "Completed" | "In progress";
  cost: number;
  appointmentId?: string;
  planId?: string;
}

export type PlanStatus =
  | "Proposed" | "Awaiting patient approval" | "Approved" | "In progress" | "Completed" | "Cancelled";
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export interface PlanItem { id: string; treatmentId: string; teeth: number[]; description?: string; cost: number; done: boolean }
export interface PlanVisit {
  id: string; title: string; date: ISODate; notes?: string; status: "Planned" | "Completed"; appointmentId?: string;
}
export interface TreatmentPlan {
  id: string;
  patientId: string;
  dentistId: string;
  title: string;
  observations: string;
  priority: Priority;
  status: PlanStatus;
  createdOn: ISODate;
  plannedDate: ISODate;
  items: PlanItem[];
  visits: PlanVisit[];
}

export type PaymentMethod = "Cash" | "UPI" | "Card" | "Bank Transfer";
export interface Payment { id: string; date: ISODate; amount: number; method: PaymentMethod; reference?: string }
export interface InvoiceItem {
  treatmentId?: string; description: string; qty: number; unitPrice: number; discount: number; gstRate: number;
}
export interface Invoice {
  id: string;
  patientId: string;
  dentistId?: string;
  date: ISODate;
  dueDate: ISODate;
  items: InvoiceItem[];
  payments: Payment[];
  notes?: string;
}
export type PaymentStatus = "Paid" | "Partially Paid" | "Unpaid";

export interface Medicine { name: string; dosage: string; frequency: string; duration: string; instructions?: string }
export interface Prescription {
  id: string;
  patientId: string;
  dentistId: string;
  date: ISODate;
  diagnosis: string;
  medicines: Medicine[];
  advice?: string;
  sample?: boolean;
}

export type FollowUpStatus = "Pending" | "Contacted" | "Scheduled" | "Completed";
export interface FollowUp {
  id: string;
  patientId: string;
  dentistId: string;
  type: "Post-treatment" | "Routine check-up" | "Treatment plan" | "Payment";
  reason: string;
  dueDate: ISODate;
  status: FollowUpStatus;
  notes: { date: ISODate; by: string; text: string }[];
}

/** Sent from the patient website. `New` means it is the clinic's turn to act. */
export type RequestStatus = "New" | "Replied" | "Confirmed" | "Declined" | "Withdrawn" | "Closed";
export interface PatientRequest {
  id: string;
  kind: "Appointment" | "Message";
  /** Missing until reception links or registers the sender. */
  patientId?: string;
  name: string;
  phone: string;
  email?: string;
  treatmentId?: string;
  /** Missing when the patient has no preference. */
  dentistId?: string;
  date?: ISODate;
  time?: string;
  subject: string;
  text: string;
  createdOn: ISODate;
  createdAt: string; // HH:mm
  status: RequestStatus;
  appointmentId?: string;
  replies: { from: "clinic" | "patient"; by: string; date: ISODate; time: string; text: string }[];
  sample?: boolean;
}

export interface ReminderTemplate { id: string; name: string; body: string }

export interface InventoryItem {
  id: string; name: string; category: string; qty: number; unit: string; min: number;
  supplier: string; price: number; expiry?: ISODate;
}
export interface StockMove { id: string; itemId: string; type: "Received" | "Consumed" | "Adjusted"; qty: number; date: ISODate; note?: string; by: string }

export interface PatientDocument {
  id: string; patientId: string; name: string; category: string; date: ISODate; size: number; mime: string; dataUrl?: string;
}

export interface Settings {
  clinicName: string; tagline: string; address: string; phone: string; email: string; logo?: string;
  open: string; close: string; breakStart: string; breakEnd: string; workingDays: number[];
  slotMinutes: number; defaultDuration: number;
  invoicePrefix: string; taxEnabled: boolean; taxLabel: string; gstin: string; paymentMethods: PaymentMethod[]; dueDays: number;
  invoiceFooter: string;
  permissions: Record<Role, ModuleKey[]>;
}

export interface DB {
  version: number;
  seededOn: ISODate;
  /** True once someone changes data; untouched demos re-seed themselves each day. */
  dirty: boolean;
  patients: Patient[];
  staff: Staff[];
  users: User[];
  treatments: Treatment[];
  appointments: Appointment[];
  teeth: ToothEntry[];
  records: TreatmentRecord[];
  plans: TreatmentPlan[];
  invoices: Invoice[];
  prescriptions: Prescription[];
  followUps: FollowUp[];
  requests: PatientRequest[];
  templates: ReminderTemplate[];
  inventory: InventoryItem[];
  stockMoves: StockMove[];
  documents: PatientDocument[];
  settings: Settings;
  readNotifications: string[];
  /** Named links used by the demo guide. */
  scenarios: { label: string; hint: string; patientId: string }[];
}
