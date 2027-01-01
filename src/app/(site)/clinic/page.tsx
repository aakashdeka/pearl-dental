"use client";
import { CalendarClock, Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { ContactForm } from "@/components/site/contact-form";
import { openDays, openHours } from "@/components/site/site-shell";
import { Avatar, Button } from "@/components/ui/base";
import { fmtDay, fmtTime, relativeDay, WEEKDAYS, weekday } from "@/lib/date";
import { activeDentists, nextOpenDate, openTimes } from "@/lib/domain";
import { useDB, useStore } from "@/lib/store";
import { inr } from "@/lib/utils";

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6";
export default function ClinicSite() {
  const db = useDB(), st = db.settings;
  const dentists = activeDentists(db);
  const treatments = db.treatments.filter((t) => t.active);
  // Real free times from the clinic's own calendar.
  const next = React.useMemo(() => activeDentists(db).map((d) => {
    const consult = db.treatments.filter((t) => t.active && /consultation/i.test(t.name));
    const t = consult.find((x) => x.specialisation === d.specialisation) ?? consult[0];
    const q = { dentistId: d.id, treatmentId: t?.id }, date = nextOpenDate(db, q);
    return { d, t, date, times: date ? openTimes(db, { ...q, date }).slice(0, 3) : [] };
  }), [db]);
  // The page appears only after saved data loads, too late for the browser's own jump to #section.
  const ready = useStore((s) => s.ready);
  React.useEffect(() => { const id = window.location.hash.slice(1); if (ready && id) document.getElementById(id)?.scrollIntoView(); }, [ready]);
  return (
    <>
      <section className="border-b bg-canvas">
        <div className={`${wrap} grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20`}>
          <div>
            <h1 className="text-[32px] leading-[1.15] font-semibold sm:text-[40px]">{st.tagline || st.clinicName}</h1>
            <p className="mt-4 max-w-md text-base leading-relaxed">Check-ups, fillings, root canals and braces at {st.clinicName}. Choose a time that suits you and reception will confirm it.</p>
            <div className="mt-7 flex flex-wrap gap-2.5"><Button asChild className="h-11 px-5"><Link href="/clinic/book">Request appointment</Link></Button><Button asChild variant="outline" className="h-11 px-5"><Link href="/clinic#contact">Message the clinic</Link></Button></div>
            <p className="mt-6 flex items-center gap-2 text-[13px] text-muted"><Clock className="size-4" />{openDays(st)}, {openHours(st)}</p>
          </div>
          <div className="rounded-2xl border bg-white shadow-card">
            <h2 className="flex items-center gap-2 border-b px-5 py-4 text-[15px] font-semibold"><CalendarClock className="size-4.5 text-teal-600" />Next free times</h2>
            <ul className="divide-y">{next.map(({ d, t, date, times }) => (
              <li key={d.id} className="px-5 py-4">
                <div className="flex items-center gap-3"><Avatar name={d.name} photo={d.photo} size={38} /><div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{d.name}</p><p className="truncate text-[13px] text-muted">{d.specialisation}</p></div>{date && <p className="text-right text-[13px] text-ink">{WEEKDAYS[weekday(date)].slice(0, 3)} {fmtDay(date)}<span className="block text-xs text-muted">{relativeDay(date)}</span></p>}</div>
                <div className="mt-3 flex flex-wrap gap-2">{times.length ? times.map((s) => <Link key={s.time} href={`/clinic/book?treatment=${t?.id ?? ""}&dentist=${d.id}&date=${date}&time=${s.time}`} className="rounded-lg border px-3 py-1.5 text-[13px] text-ink tabular-nums transition-colors hover:border-teal-500 hover:bg-teal-50">{fmtTime(s.time)}</Link>) : <span className="text-[13px] text-muted">Fully booked. Message us to join the waiting list.</span>}</div>
              </li>))}</ul>
          </div>
        </div>
      </section>

      <section id="treatments" className={`${wrap} scroll-mt-16 py-14`}>
        <h2 className="text-2xl font-semibold">Treatments and prices</h2>
        <p className="mt-1.5 max-w-xl text-muted">Starting prices for guidance. Your dentist gives you an exact estimate after an examination.</p>
        <ul className="mt-7 grid gap-x-12 md:grid-cols-2">{treatments.map((t) => (
          <li key={t.id} className="border-t"><Link href={`/clinic/book?treatment=${t.id}`} className="group flex items-start justify-between gap-5 py-4"><span className="min-w-0"><span className="block font-medium text-ink group-hover:text-teal-700">{t.name}</span><span className="mt-0.5 block text-[13px] text-muted">{t.description}</span></span><span className="shrink-0 text-right font-medium text-ink tabular-nums">{inr(t.price)}<span className="block text-xs font-normal text-muted">{t.duration} min</span></span></Link></li>))}</ul>
      </section>

      <section id="dentists" className="scroll-mt-16 border-y bg-canvas">
        <div className={`${wrap} py-14`}>
          <h2 className="text-2xl font-semibold">Our dentists</h2>
          <ul className="mt-7 grid gap-8 md:grid-cols-3">{dentists.map((d) => (
            <li key={d.id}><Avatar name={d.name} photo={d.photo} size={64} /><h3 className="mt-4 text-base font-semibold">{d.name}</h3><p className="text-[13px] text-muted">{d.designation} · {d.experience} years’ experience</p>{d.bio && <p className="mt-2.5 max-w-sm leading-relaxed">{d.bio}</p>}<Link href={`/clinic/book?dentist=${d.id}`} className="mt-3 inline-block font-medium text-teal-700 hover:underline">See {d.name.split(" ").slice(0, 2).join(" ")}’s free times</Link></li>))}</ul>
        </div>
      </section>

      <section id="contact" className={`${wrap} grid scroll-mt-16 gap-10 py-14 lg:grid-cols-[1fr_1.25fr]`}>
        <div>
          <h2 className="text-2xl font-semibold">Contact the clinic</h2>
          <p className="mt-1.5 text-muted">Reception replies during opening hours.</p>
          <ul className="mt-6 space-y-4 text-ink">
            {[[MapPin, st.address], [Phone, st.phone], [Mail, st.email], [Clock, `${openDays(st)}, ${openHours(st)}`]].map(([I, v]) => { const Icon = I as typeof Mail; return <li key={v as string} className="flex gap-3"><Icon className="mt-0.5 size-4.5 shrink-0 text-teal-600" /><span className="min-w-0 break-words">{v as string}</span></li>; })}
          </ul>
          <p className="mt-6 rounded-xl bg-warn-soft px-4 py-3 text-[13px] text-warn">For severe pain, swelling or bleeding, call the clinic instead of waiting for a reply.</p>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-card sm:p-6"><ContactForm /></div>
      </section>
    </>
  );
}
