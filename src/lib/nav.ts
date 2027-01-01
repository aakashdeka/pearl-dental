import { BarChart3, Boxes, Inbox, CalendarDays, CalendarHeart, ClipboardList, LayoutDashboard, Pill, ReceiptIndianRupee, Settings, Smile, Stethoscope, UserRoundCog, Users, type LucideIcon } from "lucide-react";
import type { ModuleKey } from "./types";
export const NAV: { group: string; items: { key: ModuleKey; label: string; icon: LucideIcon }[] }[] = [
  { group: "Front desk", items: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard }, { key: "patients", label: "Patients", icon: Users },
    { key: "appointments", label: "Appointments", icon: CalendarDays }, { key: "requests", label: "Patient Requests", icon: Inbox }, { key: "follow-ups", label: "Follow-ups", icon: CalendarHeart }] },
  { group: "Clinical", items: [
    { key: "dental-chart", label: "Dental Chart", icon: Smile }, { key: "treatments", label: "Treatments", icon: Stethoscope },
    { key: "treatment-plans", label: "Treatment Plans", icon: ClipboardList }, { key: "prescriptions", label: "Prescriptions", icon: Pill }] },
  { group: "Business", items: [
    { key: "billing", label: "Billing", icon: ReceiptIndianRupee }, { key: "inventory", label: "Inventory", icon: Boxes },
    { key: "staff", label: "Staff", icon: UserRoundCog }, { key: "reports", label: "Reports", icon: BarChart3 }, { key: "settings", label: "Settings", icon: Settings }] },
];
export const MODULE_LABEL = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.key, i.label]))) as Record<ModuleKey, string>;
