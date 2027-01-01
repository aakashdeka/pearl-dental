"use client";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { Avatar, Button, Card, Field, Input } from "@/components/ui/base";
import { cleanPhone } from "@/lib/form";
import { actions, useDB, usePatient } from "@/lib/store";
import { fmtPhone } from "@/lib/utils";

const CODE = "123456";
export default function PatientLogin() {
  const db = useDB(), me = usePatient(), router = useRouter();
  const asked = useSearchParams().get("next") ?? "";
  const next = asked.startsWith("/clinic/") ? asked : "/clinic/account";
  const [phone, setPhone] = React.useState(""), [code, setCode] = React.useState("");
  const [step, setStep] = React.useState<"phone" | "code" | "who">("phone");
  const [error, setError] = React.useState("");
  const n = cleanPhone(phone);
  const matches = db.patients.filter((p) => p.phone === n);
  React.useEffect(() => { if (me) router.replace(next); }, [me, next, router]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "phone") {
      if (!/^[6-9]\d{9}$/.test(n)) return setError("Enter a 10-digit Indian mobile number");
      setError(""); setStep("code");
    } else if (code.trim() !== CODE) setError("That code is not correct");
    // Whether a number is registered is only revealed after the code, so the form cannot be used to look people up.
    else if (!matches.length) setError("No patient record uses this number. You can still request an appointment, and reception will register you.");
    else if (matches.length === 1) actions.patientSignIn(matches[0].id);
    else { setError(""); setStep("who"); }
  };
  const demo = db.scenarios.filter((s) => /root canal|unpaid|approved/i.test(s.label));
  const person = (id: string, sub: string) => { const p = db.patients.find((x) => x.id === id); return p && (
    <li key={id}><button type="button" onClick={() => actions.patientSignIn(id)} className="group flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-teal-50/60"><Avatar name={p.name} photo={p.photo} size={36} /><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{p.name}</span><span className="block truncate text-[13px] text-muted">{sub}</span></span><ArrowRight className="size-4 text-muted group-hover:text-teal-600" /></button></li>); };
  return (
    <div className="flex-1 bg-canvas px-4 py-10 sm:py-16">
      <Card className="mx-auto max-w-md p-6 sm:p-7">
        <h1 className="text-xl font-semibold">Patient sign in</h1>
        {step === "who" ? <><p className="mt-1 text-muted">More than one patient uses this number. Who is signing in?</p><ul className="mt-5 divide-y overflow-hidden rounded-xl border">{matches.map((p) => person(p.id, p.id))}</ul></> : <>
          <p className="mt-1 text-muted">{step === "phone" ? "Use the mobile number you gave the clinic." : `Enter the 6-digit code for ${fmtPhone(n)}.`}</p>
          <form noValidate onSubmit={submit} className="mt-5 space-y-4">
            {step === "phone" ? <Field key="p" label="Mobile number" error={error}><Input inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} /></Field>
              : <Field key="c" label="Sign-in code" error={error} hint={`Demo: no text message is sent. Use ${CODE}.`}><Input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => { setCode(e.target.value); setError(""); }} /></Field>}
            <Button type="submit" className="w-full">{step === "phone" ? "Continue" : "Sign in"}</Button>
            {step === "code" && <Button variant="ghost" className="w-full" onClick={() => { setStep("phone"); setCode(""); setError(""); }}><ArrowLeft />Use another number</Button>}
          </form>
        </>}
        {step === "phone" && <><div className="my-6 flex items-center gap-3 text-[13px] text-muted"><span className="h-px flex-1 bg-line" />or try a demo patient<span className="h-px flex-1 bg-line" /></div><ul className="divide-y overflow-hidden rounded-xl border">{demo.map((s) => person(s.patientId, s.label))}</ul></>}
        <p className="mt-6 text-[13px] text-muted">New here? <Link href="/clinic/book" className="font-medium text-teal-700 hover:underline">Request an appointment</Link> without signing in.</p>
      </Card>
    </div>
  );
}
