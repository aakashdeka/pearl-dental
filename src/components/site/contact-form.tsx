"use client";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { z } from "zod";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/base";
import { cleanPhone, useZodForm, zEmailOpt, zPhone, zText } from "@/lib/form";
import { actions, usePatient } from "@/lib/store";

export const SUBJECTS = ["Question about treatment", "Change or cancel an appointment", "Prices and payment", "Something else"];
const who = { name: zText("your name", 2), phone: zPhone, email: zEmailOpt };
const schema = z.object({ ...who, subject: z.string(), text: zText("your message", 5).max(1000, "Keep it under 1,000 characters") });

/** Used on the public page and in the patient account. Signed-in patients are not asked who they are. */
export function ContactForm({ subject, text, onSent, onCancel }: { subject?: string; text?: string; onSent?: () => void; onCancel?: () => void }) {
  const p = usePatient();
  const [sent, setSent] = React.useState<string | null>(null);
  const { register, handleSubmit, reset, formState: { errors } } = useZodForm(schema, { name: p?.name ?? "", phone: p?.phone ?? "", email: p?.email ?? "", subject: subject ?? SUBJECTS[0], text: text ?? "" });
  // Signing in or out on this page changes who the message is from.
  React.useEffect(() => { reset({ name: p?.name ?? "", phone: p?.phone ?? "", email: p?.email ?? "", subject: subject ?? SUBJECTS[0], text: text ?? "" }); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = handleSubmit((v) => {
    const id = actions.addRequest({ kind: "Message", ...(p ? { patientId: p.id, name: p.name, phone: p.phone, email: p.email, sample: p.sample } : { name: v.name, phone: cleanPhone(v.phone), email: v.email || undefined }), subject: v.subject, text: v.text });
    if (onSent) onSent(); else setSent(id);
  });
  if (sent) return (
    <div role="status" className="flex flex-col items-start">
      <CheckCircle2 className="size-8 text-good" />
      <h3 className="mt-3 text-base font-semibold">Message received</h3>
      <p className="mt-1">Your reference is <b className="font-semibold text-ink">{sent}</b>. {p ? <>The clinic’s reply will appear in <Link href="/clinic/account?tab=messages" className="font-medium text-teal-700 hover:underline">your messages</Link>.</> : "The clinic will contact you on the number you gave."}</p>
      <Button variant="outline" className="mt-4" onClick={() => { setSent(null); reset(); }}>Send another message</Button>
    </div>
  );
  return (
    <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {p ? <p className="text-[13px] sm:col-span-2">Sending as <b className="font-semibold text-ink">{p.name}</b> ({p.id})</p> : <>
        <Field label="Your name" required error={errors.name?.message} className="sm:col-span-2"><Input autoComplete="name" {...register("name")} /></Field>
        <Field label="Mobile number" required error={errors.phone?.message}><Input inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...register("phone")} /></Field>
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
      </>}
      <Field label="About" className="sm:col-span-2"><Select {...register("subject")}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select></Field>
      <Field label="Message" required error={errors.text?.message} className="sm:col-span-2"><Textarea rows={4} {...register("text")} /></Field>
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">{onCancel && <Button variant="outline" onClick={onCancel}>Cancel</Button>}<Button type="submit">Send message</Button></div>
    </form>
  );
}
