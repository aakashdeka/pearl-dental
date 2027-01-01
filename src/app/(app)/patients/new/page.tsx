"use client";
import { useSearchParams } from "next/navigation";
import { PatientForm } from "@/components/patient-form";
import { useDB } from "@/lib/store";
export default function NewPatient() {
  const id = useSearchParams().get("request");
  const request = useDB().requests.find((r) => r.id === id && !r.patientId);
  return <PatientForm request={request} />;
}
