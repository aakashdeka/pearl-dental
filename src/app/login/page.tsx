"use client";
import { ArrowRight, Eye, EyeOff, Headset, ShieldCheck, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { z } from "zod";
import { Arch } from "@/components/arch";
import { LogoMark } from "@/components/logo";
import { Badge, Button, Field, Input, Skeleton } from "@/components/ui/base";
import { useZodForm } from "@/lib/form";
import { actions, useStore, useUser } from "@/lib/store";

const DEMO = [
  { id: "U1", role: "Clinic Administrator", who: "Radhika Mohan", icon: ShieldCheck, note: "Every module, reports and settings" },
  { id: "U2", role: "Receptionist", who: "Sneha Vasudevan", icon: Headset, note: "Registration, appointments and billing" },
  { id: "U3", role: "Dentist", who: "Dr. Arjun Kumar", icon: Stethoscope, note: "Charts, plans and prescriptions" },
];
const schema = z.object({ email: z.email("Enter a valid email address"), password: z.string().min(1, "Enter your password") });

export default function Login() {
  const router = useRouter();
  const ready = useStore((s) => s.ready);
  const user = useUser();
  const [show, setShow] = React.useState(false);
  const [error, setError] = React.useState("");
  const { register, handleSubmit, formState: { errors } } = useZodForm(schema, { email: "", password: "" });
  React.useEffect(() => { if (ready && user) router.replace("/dashboard"); }, [ready, user, router]);
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[1.05fr_1fr]">
      <div className="relative flex flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white max-lg:hidden xl:p-14">
        <div className="flex items-center gap-3"><LogoMark size={40} /><div><p className="font-display text-lg font-semibold">Pearl Dental</p><p className="text-[13px] text-[#9db7c2]">Clinic Management System</p></div></div>
        <Arch className="mx-auto w-full max-w-[430px]" />
        <div className="max-w-md">
          <h1 className="text-[30px] leading-tight font-semibold text-white">Your whole clinic, from the first call to the final bill.</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#b9cdd6]">Appointments, tooth charts, treatment plans, prescriptions and GST-ready billing, built around how a Chennai dental practice runs its day.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><LogoMark size={36} /><p className="font-display text-base font-semibold text-ink">Pearl Dental</p></div>
          <Badge tone="amber" className="text-[11px] font-semibold">DEMO ENVIRONMENT</Badge>
          <h2 className="mt-3 text-2xl font-semibold">Sign in to Pearl Dental Care</h2>
          <p className="mt-1 text-muted">Choose a role to explore, or sign in with an email.</p>
          <div className="mt-6 space-y-2.5">
            {DEMO.map((d) => ready ? (
              <button key={d.id} type="button" onClick={() => actions.signInAs(d.id)} className="group flex w-full items-center gap-3.5 rounded-xl border p-3.5 text-left transition-colors hover:border-teal-500 hover:bg-teal-50/50">
                <span className="flex size-10 items-center justify-center rounded-lg bg-teal-50 text-teal-600 group-hover:bg-white"><d.icon className="size-5" strokeWidth={1.8} /></span>
                <span className="flex-1"><span className="block font-medium text-ink">{d.role}</span><span className="block text-[13px] text-muted">{d.note}</span></span>
                <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600" />
              </button>
            ) : <Skeleton key={d.id} className="h-[70px]" />)}
          </div>
          <div className="my-6 flex items-center gap-3 text-[13px] text-muted"><span className="h-px flex-1 bg-line" />or use an email<span className="h-px flex-1 bg-line" /></div>
          <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => { const e = actions.login(v.email, v.password); setError(e ?? ""); })}>
            <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="username" placeholder="admin@pearldental.example" {...register("email")} /></Field>
            <div className="relative">
              <Field label="Password" error={errors.password?.message} hint="Demo password for every account: demo1234"><Input type={show ? "text" : "password"} autoComplete="current-password" className="pr-10" {...register("password")} /></Field>
              <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute top-[26px] right-0 flex h-10 w-10 items-center justify-center text-muted hover:text-ink">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </div>
            {error && <p role="alert" className="rounded-lg bg-bad-soft px-3 py-2 text-[13px] text-bad">{error}</p>}
            <Button type="submit" className="w-full" disabled={!ready}>Sign in</Button>
          </form>
          <p className="mt-6 border-t pt-5 text-[13px] text-muted">This page is for clinic staff. Patients can <Link href="/clinic" className="font-medium text-teal-700 hover:underline">visit the patient website</Link>.</p>
        </div>
      </div>
    </main>
  );
}
