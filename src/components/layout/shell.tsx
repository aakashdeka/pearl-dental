"use client";
import { Dialog as D } from "radix-ui";
import { Bell, CalendarPlus, ChevronRight, ClipboardPlus, FlaskConical, IndianRupee, Lock, LogOut, Menu as MenuIcon, PackageOpen, PanelLeftClose, PanelLeftOpen, Plus, ReceiptIndianRupee, RotateCcw, Search, UserPlus, CalendarClock, CalendarHeart, CheckCheck, ExternalLink, Inbox } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { GlobalDialogs } from "@/components/dialogs/host";
import { LogoMark } from "@/components/logo";
import { Avatar, Badge, Button, confirm, Dialog, Empty, Menu, Popover, Skeleton, Tip } from "@/components/ui/base";
import { diffDays, fmtDate, today } from "@/lib/date";
import { notifications, type Notice } from "@/lib/domain";
import { MODULE_LABEL, NAV } from "@/lib/nav";
import { actions, openUI, useCan, useDB, useStore, useUser } from "@/lib/store";
import { useRecordId } from "@/lib/hooks";
import type { ModuleKey } from "@/lib/types";
import { cn, fmtPhone } from "@/lib/utils";

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const can = useCan();
  const { settings, requests } = useDB();
  const waiting = requests.filter((r) => r.status === "New").length;
  return (
    <div className="flex h-full flex-col bg-navy-900 text-[#b9cdd6]">
      <Link href="/dashboard" onClick={onNavigate} className={cn("flex h-16 shrink-0 items-center gap-3 px-4", collapsed && "justify-center px-0")}>
        <LogoMark size={34} src={settings.logo} />
        {!collapsed && <span className="min-w-0 leading-tight"><span className="block truncate font-display text-[15px] font-semibold text-white">Pearl Dental</span><span className="block truncate text-xs text-[#86a3af]">Clinic Management System</span></span>}
      </Link>
      <nav aria-label="Main" className="scroll-thin flex-1 overflow-y-auto px-3 py-3">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(i.key));
          if (!items.length) return null;
          return (
            <div key={g.group} className="mb-4">
              {collapsed ? <div className="mx-2 mb-2 h-px bg-white/10 first:hidden" /> : <p className="px-3 pb-1.5 text-xs text-[#7f9ca8]">{g.group}</p>}
              <ul className="space-y-0.5">
                {items.map(({ key, label, icon: Icon }) => {
                  const on = path === `/${key}` || path.startsWith(`/${key}/`);
                  const link = (
                    <Link href={`/${key}`} onClick={onNavigate} aria-current={on ? "page" : undefined} aria-label={collapsed ? label : undefined}
                      className={cn("flex h-9.5 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors", collapsed && "justify-center px-0", on ? "bg-teal-600 text-white" : "hover:bg-white/7 hover:text-white")}>
                      <Icon className="size-[18px] shrink-0" strokeWidth={1.8} />{!collapsed && label}
                      {key === "requests" && waiting > 0 && !collapsed && <span className="ml-auto rounded-full bg-white/15 px-1.5 text-xs text-white tabular-nums" aria-label={`${waiting} waiting`}>{waiting}</span>}
                    </Link>
                  );
                  return <li key={key}>{collapsed ? <Tip label={label} side="right">{link}</Tip> : link}</li>;
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3"><DemoGuide collapsed={collapsed} /></div>
    </div>
  );
}

function DemoGuide({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = React.useState(false);
  const db = useDB();
  const router = useRouter();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Demo environment guide" className={cn("flex w-full items-center gap-2.5 rounded-lg border border-white/12 px-3 py-2 text-left hover:bg-white/7", collapsed && "justify-center px-0")}>
        <FlaskConical className="size-4 shrink-0 text-[#7fd1c8]" />
        {!collapsed && <span className="leading-tight"><span className="block text-[11px] font-semibold text-white">DEMO ENVIRONMENT</span><span className="text-xs text-[#86a3af]">Open the demo guide</span></span>}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Demo guide" description="All patients, staff and transactions here are fictional. Changes are saved in this browser only."
        footer={<Button variant="dangerGhost" onClick={() => { setOpen(false); confirm({ title: "Reset demo data?", body: "Everything added or edited in this browser will be replaced with the original sample data. This cannot be undone.", action: "Reset demo", danger: true, onConfirm: () => { actions.resetDemo(); toast.success("Demo data restored"); router.push("/dashboard"); } }); }}><RotateCcw />Reset demo data</Button>}>
        <Link href="/clinic" target="_blank" className="mb-5 flex items-center gap-3 rounded-xl border px-3.5 py-3 hover:bg-soft"><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-ink">Patient website</span><span className="block text-[13px] text-muted">Send a request there in a second tab, then handle it in Patient Requests here</span></span><ExternalLink className="size-4 text-muted" /></Link>
        <p className="mb-3 text-sm font-medium text-ink">Six patient stories to walk through</p>
        <ul className="divide-y rounded-xl border">
          {db.scenarios.map((s) => {
            const p = db.patients.find((x) => x.id === s.patientId);
            return p && (
              <li key={s.label}><Link href={`/patients/view?id=${p.id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3.5 py-3 hover:bg-soft">
                <Avatar name={p.name} size={34} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-ink">{s.label}</span><span className="block truncate text-[13px] text-muted">{p.name} · {s.hint}</span></span><ChevronRight className="size-4 text-muted" />
              </Link></li>
            );
          })}
        </ul>
      </Dialog>
    </>
  );
}

function GlobalSearch() {
  const db = useDB();
  const can = useCan();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const s = q.trim().toLowerCase();
  const digits = s.replace(/\D/g, "");
  const results = React.useMemo(() => {
    const pts = can("patients") ? db.patients.filter((p) => !s || p.name.toLowerCase().includes(s) || p.id.toLowerCase().includes(s) || (digits.length > 2 && p.phone.includes(digits))) : [];
    const out = (s ? pts.slice(0, 7) : db.scenarios.flatMap((x) => pts.find((p) => p.id === x.patientId) ?? [])).map((p) => ({ id: p.id, title: p.name, sub: `${p.id} · ${fmtPhone(p.phone)}`, href: `/patients/view?id=${p.id}`, kind: "Patient" }));
    if (s) {
      if (can("billing")) for (const inv of db.invoices.filter((x) => x.id.toLowerCase().includes(s)).slice(-3)) out.push({ id: inv.id, title: inv.id, sub: db.patients.find((p) => p.id === inv.patientId)?.name ?? "", href: `/billing/view?id=${encodeURIComponent(inv.id)}`, kind: "Invoice" });
      for (const n of NAV.flatMap((g) => g.items)) if (can(n.key) && n.label.toLowerCase().includes(s)) out.push({ id: n.key, title: n.label, sub: "Go to page", href: `/${n.key}`, kind: "Page" });
    }
    return out;
  }, [db, s, digits, can]);
  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search patients" className="flex h-9.5 min-w-0 items-center gap-2.5 rounded-lg border bg-soft/60 px-3 text-[13px] text-muted transition-colors hover:border-[#c6d3d8] hover:bg-white max-sm:w-9.5 max-sm:justify-center max-sm:px-0 sm:w-64 lg:w-80">
        <Search className="size-4 shrink-0" /><span className="truncate max-sm:hidden">Search patients, phone or ID</span><kbd className="ml-auto rounded border bg-white px-1.5 font-sans text-[11px] max-lg:hidden">Ctrl K</kbd>
      </button>
      <D.Root open={open} onOpenChange={(o) => { setOpen(o); setQ(""); setI(0); }}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 animate-fade bg-navy-950/45 backdrop-blur-[2px]" />
          <D.Content aria-describedby={undefined} className="fixed inset-x-0 top-[12dvh] z-50 mx-auto w-[calc(100%-2rem)] max-w-xl animate-in overflow-hidden rounded-2xl bg-white shadow-pop outline-none">
            <D.Title className="sr-only">Search</D.Title>
            <div className="flex items-center gap-3 border-b px-4"><Search className="size-4.5 text-muted" />
              <input autoFocus value={q} aria-label="Search" onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Name, phone number, patient ID or invoice" className="h-13 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted/70"
                onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(i + 1, results.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(0, i - 1)); } else if (e.key === "Enter" && results[i]) go(results[i].href); }} />
            </div>
            <ul className="scroll-thin max-h-[55dvh] overflow-y-auto p-2">
              {!s && <li className="px-3 py-1.5 text-xs text-muted">Featured demo patients</li>}
              {results.map((r, k) => (
                <li key={r.kind + r.id}><button type="button" onMouseEnter={() => setI(k)} onClick={() => go(r.href)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", k === i && "bg-soft")}>
                  <Avatar name={r.title} size={32} /><span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{r.title}</span><span className="block truncate text-[13px] text-muted tabular-nums">{r.sub}</span></span><Badge>{r.kind}</Badge>
                </button></li>
              ))}
              {!results.length && <li><Empty icon={Search} title={`Nothing found for “${q}”`} body="Check the spelling or try the phone number." /></li>}
            </ul>
          </D.Content>
        </D.Portal>
      </D.Root>
    </>
  );
}

const NOTICE_ICON = { request: Inbox, appointment: CalendarClock, payment: IndianRupee, inventory: PackageOpen, followup: CalendarHeart };
function Notifications() {
  const db = useDB();
  const can = useCan();
  const [open, setOpen] = React.useState(false);
  const list = notifications(db, can);
  const read = new Set(db.readNotifications);
  const unread = list.filter((n) => !read.has(n.id)).length;
  const row = (n: Notice) => {
    const Icon = NOTICE_ICON[n.kind];
    return (
      <li key={n.id}><Link href={n.href} onClick={() => { setOpen(false); actions.markRead([n.id]); }} className="flex gap-3 px-4 py-3 hover:bg-soft">
        <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", n.kind === "payment" ? "bg-warn-soft text-warn" : n.kind === "inventory" ? "bg-bad-soft text-bad" : n.kind === "followup" ? "bg-violet-soft text-violet" : "bg-teal-50 text-teal-600")}><Icon className="size-4" /></span>
        <span className="min-w-0 flex-1"><span className={cn("block text-[13px] text-ink", !read.has(n.id) && "font-semibold")}>{n.title}</span><span className="block text-xs text-muted">{n.detail}</span></span>
        {!read.has(n.id) && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-teal-500" aria-label="Unread" />}
      </Link></li>
    );
  };
  return (
    <Popover open={open} onOpenChange={setOpen} align="end" className="w-[min(24rem,calc(100vw-1.5rem))]" trigger={
      <Button variant="ghost" size="icon" aria-label={`Notifications, ${unread} unread`} className="relative"><Bell className="size-[18px]!" />{unread > 0 && <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-bad px-1 text-[10px] font-semibold text-white ring-2 ring-white">{unread}</span>}</Button>}>
      <div className="flex items-center justify-between border-b px-4 py-3"><h2 className="text-sm font-semibold">Notifications</h2>{unread > 0 && <button type="button" onClick={() => actions.markRead(list.map((n) => n.id))} className="flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline"><CheckCheck className="size-3.5" />Mark all read</button>}</div>
      <ul className="scroll-thin max-h-96 divide-y overflow-y-auto">{list.map(row)}</ul>
      {!list.length && <Empty icon={Bell} title="You are all caught up" />}
    </Popover>
  );
}

function Crumbs() {
  const path = usePathname();
  const db = useDB();
  const id = useRecordId();
  const [mod, page] = path.split("/").filter(Boolean);
  const parts: { label: string; href?: string }[] = [{ label: MODULE_LABEL[mod as ModuleKey] ?? "Page", href: `/${mod}` }];
  if (page === "new") parts.push({ label: { patients: "New patient", billing: "New invoice", prescriptions: "New prescription" }[mod] ?? "New" });
  else if (page) {
    const label = mod === "patients" ? db.patients.find((p) => p.id === id)?.name : mod === "staff" ? db.staff.find((s) => s.id === id)?.name : id;
    parts.push({ label: label || id || "Not found", href: `/${mod}/view?id=${encodeURIComponent(id)}` });
    if (page !== "view") parts.push({ label: page === "edit" ? "Edit" : "Summary" });
  }
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 max-md:hidden"><ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
      {parts.map((p, i) => <li key={i} className="flex min-w-0 items-center gap-1.5">{i > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted/60" />}{i < parts.length - 1 && p.href ? <Link href={p.href} className="truncate text-muted hover:text-ink">{p.label}</Link> : <span aria-current="page" className="truncate font-medium text-ink">{p.label}</span>}</li>)}
    </ol></nav>
  );
}

export function useQuickActions() {
  const can = useCan();
  const router = useRouter();
  return [
    can("patients") && { label: "Register new patient", icon: UserPlus, onSelect: () => router.push("/patients/new") },
    can("appointments") && { label: "Book appointment", icon: CalendarPlus, onSelect: () => openUI({ booking: {} }) },
    can("billing") && { label: "Create invoice", icon: ReceiptIndianRupee, onSelect: () => router.push("/billing/new") },
    can("treatment-plans") && { label: "Add treatment record", icon: ClipboardPlus, onSelect: () => openUI({ record: {} }) },
  ].filter((x) => !!x);
}

function StaleBanner() {
  const db = useDB();
  const n = diffDays(today(), db.seededOn);
  if (!db.dirty || n <= 0) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#f0dcb0] bg-warn-soft px-4 py-3 text-[13px] text-warn print:hidden">
      <span className="flex-1">This demo was prepared on {fmtDate(db.seededOn)}, so today’s schedule may look empty. Moving dates forward keeps your changes.</span>
      <Button size="sm" variant="outline" onClick={() => { actions.bringUpToDate(); toast.success("Dates moved forward to today"); }}>Bring dates up to today</Button>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const ready = useStore((s) => s.ready);
  const collapsed = useStore((s) => s.collapsed);
  const user = useUser();
  const can = useCan();
  const path = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = React.useState(false);
  const quick = useQuickActions();
  React.useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  const mod = path.split("/")[1] as ModuleKey;
  React.useEffect(() => { document.title = `${MODULE_LABEL[mod] ?? "Pearl Dental"} · Pearl Dental`; }, [mod, path]);
  if (!ready || !user) return <Loading />;
  return (
    <div className="flex min-h-dvh">
      <aside className={cn("sticky top-0 h-dvh shrink-0 transition-[width] duration-200 max-lg:hidden print:hidden", collapsed ? "w-[72px]" : "w-60")}><Sidebar collapsed={collapsed} /></aside>
      <D.Root open={drawer} onOpenChange={setDrawer}><D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-fade bg-navy-950/50 lg:hidden" />
        <D.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-64 outline-none lg:hidden"><D.Title className="sr-only">Navigation</D.Title><Sidebar collapsed={false} onNavigate={() => setDrawer(false)} /></D.Content>
      </D.Portal></D.Root>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b bg-white/90 px-4 backdrop-blur sm:gap-3 sm:px-6 print:hidden">
          <Button variant="ghost" size="icon" aria-label="Open navigation" className="-ml-2 lg:hidden" onClick={() => setDrawer(true)}><MenuIcon className="size-5!" /></Button>
          <Button variant="ghost" size="icon" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="-ml-2 max-lg:hidden" onClick={actions.toggleSidebar}>{collapsed ? <PanelLeftOpen className="size-[18px]!" /> : <PanelLeftClose className="size-[18px]!" />}</Button>
          <Crumbs />
          <Badge tone="amber" className="hidden px-2 text-[10px] font-semibold sm:inline-flex lg:max-xl:hidden">DEMO ENVIRONMENT</Badge>
          <Badge tone="amber" className="px-2 text-[10px] font-semibold sm:hidden">DEMO</Badge>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <GlobalSearch />
            {quick.length > 0 && <Menu items={quick} trigger={<Button className="h-9.5 max-md:w-9.5 max-md:px-0" aria-label="Quick actions"><Plus /><span className="max-md:hidden">Quick add</span></Button>} />}
            <Notifications />
            <Menu label={<><span className="block font-medium text-ink">{user.name}</span><span className="text-muted">{user.email}</span></>}
              trigger={<button type="button" aria-label="Account menu" className="flex items-center gap-2.5 rounded-lg p-1 text-left hover:bg-soft"><Avatar name={user.name} size={34} /><span className="leading-tight max-xl:hidden"><span className="block text-[13px] font-medium text-ink">{user.name}</span><span className="block text-xs text-muted">{user.role}</span></span></button>}
              items={["sep", { label: "Sign out", icon: LogOut, onSelect: () => { actions.logout(); router.replace("/login"); } }]} />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1480px] px-4 py-6 sm:px-6 print:max-w-none print:p-0">
          <StaleBanner />
          {can(mod) ? <React.Suspense fallback={<PageSkeleton />}>{children}</React.Suspense> : (
            <Empty icon={Lock} title={`${MODULE_LABEL[mod] ?? "This page"} is not part of your access`} body={`You are signed in as ${user.role}. An administrator can change access in Settings.`} action={<Button asChild variant="outline"><Link href="/dashboard">Back to dashboard</Link></Button>} />
          )}
        </main>
      </div>
      <GlobalDialogs />
    </div>
  );
}
function PageSkeleton() {
  return <div className="space-y-5" aria-busy><Skeleton className="h-9 w-64" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-96" /></div>;
}
function Loading() {
  return <div className="flex min-h-dvh"><div className="w-60 bg-navy-900 max-lg:hidden" /><div className="flex-1"><div className="h-16 border-b bg-white" /><div className="p-6"><PageSkeleton /></div></div></div>;
}
export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 print:hidden">
      <div className="min-w-0"><h1 className="text-[22px] font-semibold">{title}</h1>{sub && <p className="mt-0.5 text-muted">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
