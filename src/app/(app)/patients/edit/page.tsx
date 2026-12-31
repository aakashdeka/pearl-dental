"use client";
import { useRecordId } from "@/lib/hooks";
import { PatientForm } from "@/components/patient-form";
import { NotFoundCard } from "@/components/not-found-card";
import { useDB } from "@/lib/store";
export default function EditPatient() {
  const id = useRecordId();
  const p = useDB().patients.find((x) => x.id === id);
  return p ? <PatientForm patient={p} /> : <NotFoundCard what="patient" back="/patients" />;
}
