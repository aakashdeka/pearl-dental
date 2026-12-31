"use client";
import { AppointmentSheet } from "./appointment-sheet";
import { BookingDialog } from "./booking";
import { PlanDialog } from "./plan";
import { FollowUpDialog, MessageDialog, PaymentDialog, RecordDialog } from "./small";
export function GlobalDialogs() {
  return <><AppointmentSheet /><BookingDialog /><PlanDialog /><RecordDialog /><PaymentDialog /><MessageDialog /><FollowUpDialog /></>;
}
