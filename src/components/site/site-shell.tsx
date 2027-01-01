"use client";
import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { LogoMark } from "@/components/logo";
import { Avatar, Badge, Button, Menu, Skeleton } from "@/components/ui/base";
import { fmtTime, WEEKDAYS } from "@/lib/date";
import { actions, useDB, usePatient, useStore } from "@/lib/store";
import type { Settings } from "@/lib/types";

export const openDays = (s: Settings) => (s.workingDays.length === 7 ? "Every day" : [1, 2, 3, 4, 5, 6, 0].filter((d) => s.workingDays.includes(d)).map((d) => WEEKDAYS[d].slice(0, 3)).join(", "));
export const openHours = (s: Settings) => `${fmtTime(s.open)} to ${fmtTime(s.close)}`;

/** Frame for the patient website. Clinic details come from Settings, so edits there show here. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  const ready = useStore((s) => s.ready);
  const { settings: st } = useDB();
  const patient = usePatient();
  const router = useRouter();
  if (!ready) return <div className="min-h-dvh bg-white"><div className="h-16 border-b" /><div className="mx-auto max-w-6xl space-y-5 px-4 py-12 sm:px-6" aria-busy><Skeleton className="h-10 w-72" /><Skeleton className="h-64" /></div></div>;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <Link href="/clinic" className="flex min-w-0 items-center gap-2.5"><LogoMark size={34} src={st.logo} /><span className="truncate font-display text-[15px] font-semibold text-ink max-sm:hidden">{st.clinicName}</span></Link>
          <Badge tone="amber" className="px-2 text-[10px] font-semibold">DEMO</Badge>
          <nav aria-label="Website" className="ml-auto flex items-center gap-1 max-lg:hidden">
            {[["Treatments", "treatments"], ["Dentists", "dentists"], ["Contact", "contact"]].map(([l, h]) => <Link key={h} href={`/clinic#${h}`} className="rounded-lg px-3 py-2 text-sm font-medium text-body hover:bg-soft hover:text-ink">{l}</Link>)}
          </nav>
          <div className="flex items-center gap-1.5 max-lg:ml-auto sm:gap-2">
            {patient ? (
              <Menu label={<><span className="block font-medium text-ink">{patient.name}</span><span className="text-muted">{patient.id}</span></>}
                trigger={<button type="button" aria-label="Patient menu" className="flex items-center gap-2 rounded-lg p-1 hover:bg-soft"><Avatar name={patient.name} photo={patient.photo} size={34} /><span className="max-w-32 truncate text-[13px] font-medium text-ink max-md:hidden">{patient.name}</span></button>}
                items={["sep", { label: "My account", icon: UserRound, onSelect: () => router.push("/clinic/account") }, { label: "Sign out", icon: LogOut, onSelect: () => { actions.patientSignOut(); router.push("/clinic"); } }]} />
            ) : <Button asChild variant="ghost" className="max-sm:px-2.5"><Link href="/clinic/login">Patient sign in</Link></Button>}
            <Button asChild className="max-sm:px-3"><Link href="/clinic/book"><span className="sm:hidden">Book</span><span className="max-sm:hidden">Request appointment</span></Link></Button>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col"><React.Suspense fallback={<div className="mx-auto max-w-6xl p-6"><Skeleton className="h-64" /></div>}>{children}</React.Suspense></main>
      <footer className="border-t bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-x-8 gap-y-3 px-4 py-8 text-[13px] text-muted sm:px-6">
          <div className="max-w-md"><p className="font-medium text-ink">{st.clinicName}</p><p className="mt-1">{st.address}</p></div>
          <div className="max-w-sm"><p>Demonstration site for a fictional clinic. Anything you enter stays in this browser and is not sent to anyone.</p><Link href="/login" className="mt-2 inline-block font-medium text-teal-700 hover:underline">Clinic staff sign in</Link></div>
        </div>
      </footer>
    </div>
  );
}
