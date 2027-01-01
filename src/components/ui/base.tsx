"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { Dialog as D, DropdownMenu as M, Popover as P, Slot, Switch as S, Tabs as Tb, AlertDialog as A, Tooltip as Tt } from "radix-ui";
import { ChevronDown, Loader2, X, type LucideIcon } from "lucide-react";
import * as React from "react";
import { cn, initials } from "@/lib/utils";

/* ---------- Button ---------- */
const button = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background,color,border,transform] active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-teal-600 text-white hover:bg-teal-700",
        outline: "border bg-white text-ink hover:border-[#c6d3d8] hover:bg-soft",
        ghost: "text-body hover:bg-soft hover:text-ink",
        soft: "bg-teal-50 text-teal-700 hover:bg-teal-100",
        danger: "bg-bad text-white hover:bg-[#9c2f2b]",
        dangerGhost: "text-bad hover:bg-bad-soft",
      },
      size: { md: "h-10 px-4 text-sm", sm: "h-8 px-3 text-[13px]", icon: "size-9", iconSm: "size-8" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
export interface ButtonProps extends React.ComponentProps<"button">, VariantProps<typeof button> { asChild?: boolean; loading?: boolean }
export function Button({ className, variant, size, asChild, loading, children, type = "button", ...p }: ButtonProps) {
  if (asChild) return <Slot.Root className={cn(button({ variant, size }), className)} {...p}>{children}</Slot.Root>;
  return (
    <button type={type} className={cn(button({ variant, size }), className)} disabled={loading || p.disabled} {...p}>
      {loading && <Loader2 className="animate-spin" />}{children}
    </button>
  );
}

/* ---------- Card ---------- */
export function Card({ className, ...p }: React.ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-2xl border bg-white shadow-card", className)} {...p} />;
}
export function CardHead({ title, hint, action, className }: { title: string; hint?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pt-5 pb-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Badge ---------- */
export type Tone = "teal" | "blue" | "green" | "amber" | "red" | "violet" | "grey";
const TONES: Record<Tone, string> = {
  teal: "bg-teal-50 text-teal-700", blue: "bg-navy-50 text-[#23478c]", green: "bg-good-soft text-good", amber: "bg-warn-soft text-warn",
  red: "bg-bad-soft text-bad", violet: "bg-violet-soft text-violet", grey: "bg-soft text-body",
};
export function Badge({ tone = "grey", dot, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}
const STATUS_TONE: Record<string, Tone> = {
  Scheduled: "blue", Confirmed: "teal", "Checked-in": "violet", "In progress": "amber", Completed: "green", Cancelled: "grey", "No-show": "red",
  Paid: "green", "Partially Paid": "amber", Unpaid: "red", New: "blue", Active: "green", Inactive: "grey", "On leave": "amber",
  Proposed: "blue", "Awaiting patient approval": "violet", Approved: "teal", Pending: "amber", Contacted: "blue",
  Low: "grey", Medium: "blue", High: "amber", Urgent: "red", "In stock": "green", "Low stock": "amber", "Out of stock": "red", "Expiring soon": "amber", Expired: "red",
  Planned: "blue", "Waiting for clinic": "amber", Replied: "teal", Declined: "red", Withdrawn: "grey", Closed: "grey",
};
export const StatusBadge = ({ status, className }: { status: string; className?: string }) => <Badge dot tone={STATUS_TONE[status] ?? "grey"} className={className}>{status}</Badge>;

/* ---------- Avatar ---------- */
const AV = ["bg-[#d8efec] text-[#0a645f]", "bg-[#dfe8f8] text-[#23478c]", "bg-[#eae2f7] text-[#62439f]", "bg-[#fbe9cf] text-[#8a5608]", "bg-[#f8e0e2] text-[#9b3640]"];
export function Avatar({ name, photo, size = 36, className }: { name: string; photo?: string; size?: number; className?: string }) {
  const n = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length;
  return (
    <span className={cn("inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-semibold", AV[n], className)} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={photo} alt="" className="size-full object-cover" /> : initials(name)}
    </span>
  );
}

/* ---------- Dialog and side sheet ---------- */
interface OverlayProps { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; className?: string; side?: boolean }
export function Dialog({ open, onClose, title, description, children, footer, className, side }: OverlayProps) {
  return (
    <D.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-fade bg-navy-950/45 backdrop-blur-[2px] print:hidden" />
        <D.Content
          onInteractOutside={(e) => { if ((e.target as HTMLElement)?.closest?.("[data-sonner-toaster]")) e.preventDefault(); }}
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed z-50 flex flex-col bg-white shadow-pop outline-none print:hidden",
            side ? "inset-y-0 right-0 w-full max-w-md animate-sheet" : "inset-x-0 bottom-0 max-h-[94dvh] animate-in rounded-t-2xl sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:w-[calc(100%-2rem)] sm:max-w-lg sm:rounded-2xl",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4">
            <div>
              <D.Title className="text-base font-semibold">{title}</D.Title>
              {description && <D.Description className="mt-0.5 text-[13px] text-muted">{description}</D.Description>}
            </div>
            <D.Close asChild><Button variant="ghost" size="iconSm" aria-label="Close" className="-mr-1.5 -mt-0.5"><X /></Button></D.Close>
          </div>
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t px-5 py-3.5">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/* ---------- Confirmation ---------- */
interface Ask { title: string; body: string; action: string; danger?: boolean; onConfirm: () => void }
let askFn: ((a: Ask) => void) | null = null;
export const confirm = (a: Ask) => askFn?.(a);
export function ConfirmHost() {
  const [ask, setAsk] = React.useState<Ask | null>(null);
  React.useEffect(() => { askFn = setAsk; return () => { askFn = null; }; }, []);
  return (
    <A.Root open={!!ask} onOpenChange={(o) => !o && setAsk(null)}>
      <A.Portal>
        <A.Overlay className="fixed inset-0 z-[60] animate-fade bg-navy-950/45" />
        <A.Content className="fixed inset-0 z-[60] m-auto h-fit w-[calc(100%-2rem)] max-w-sm animate-in rounded-2xl bg-white p-5 shadow-pop">
          <A.Title className="text-base font-semibold">{ask?.title}</A.Title>
          <A.Description className="mt-1.5 text-sm text-body">{ask?.body}</A.Description>
          <div className="mt-5 flex justify-end gap-2">
            <A.Cancel asChild><Button variant="outline">Go back</Button></A.Cancel>
            <A.Action asChild><Button variant={ask?.danger ? "danger" : "primary"} onClick={() => ask?.onConfirm()}>{ask?.action}</Button></A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}

/* ---------- Menus, popovers, tabs, switch, tooltip ---------- */
export interface MenuItem { label: string; icon?: LucideIcon; onSelect: () => void; danger?: boolean; disabled?: boolean }
export function Menu({ trigger, items, label, align = "end" }: { trigger: React.ReactNode; items: (MenuItem | "sep" | false | undefined)[]; label?: React.ReactNode; align?: "start" | "end" }) {
  return (
    <M.Root modal={false}>
      <M.Trigger asChild onClick={(e) => e.stopPropagation()}>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content align={align} sideOffset={6} onClick={(e) => e.stopPropagation()} className="z-50 min-w-52 animate-in rounded-xl border bg-white p-1.5 shadow-pop">
          {label && <div className="px-2.5 pt-1.5 pb-2 text-[13px]">{label}</div>}
          {items.map((it, i) => !it ? null : it === "sep" ? <M.Separator key={i} className="my-1 h-px bg-line" /> : (
            <M.Item key={i} disabled={it.disabled} onSelect={it.onSelect} className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-disabled:opacity-40 data-highlighted:bg-soft", it.danger ? "text-bad" : "text-ink")}>
              {it.icon && <it.icon className={cn("size-4", !it.danger && "text-muted")} />}{it.label}
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
export function Popover({ trigger, children, open, onOpenChange, className, align = "start" }: { trigger: React.ReactNode; children: React.ReactNode; open?: boolean; onOpenChange?: (o: boolean) => void; className?: string; align?: "start" | "end" }) {
  return (
    <P.Root open={open} onOpenChange={onOpenChange}>
      <P.Trigger asChild>{trigger}</P.Trigger>
      <P.Portal><P.Content align={align} sideOffset={6} collisionPadding={12} className={cn("z-[55] animate-in rounded-xl border bg-white shadow-pop outline-none", className)}>{children}</P.Content></P.Portal>
    </P.Root>
  );
}
export function Tabs({ value, onChange, tabs, className }: { value: string; onChange: (v: string) => void; tabs: { value: string; label: string; count?: number }[]; className?: string }) {
  return (
    <Tb.Root value={value} onValueChange={onChange} className={cn("min-w-0", className)}>
      <Tb.List className="scroll-thin flex gap-1 overflow-x-auto border-b">
        {tabs.map((t) => (
          <Tb.Trigger key={t.value} value={t.value} className="relative flex items-center gap-1.5 whitespace-nowrap px-3 pt-2 pb-2.5 text-sm font-medium text-muted transition-colors hover:text-ink data-[state=active]:text-teal-700 data-[state=active]:after:absolute data-[state=active]:after:inset-x-2 data-[state=active]:after:bottom-0 data-[state=active]:after:h-0.5 data-[state=active]:after:rounded-full data-[state=active]:after:bg-teal-600 focus-visible:-outline-offset-2">
            {t.label}{t.count !== undefined && <span className="rounded-full bg-soft px-1.5 text-xs tabular-nums">{t.count}</span>}
          </Tb.Trigger>
        ))}
      </Tb.List>
    </Tb.Root>
  );
}
export function Segmented<V extends string>({ value, onChange, options, label }: { value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border bg-soft p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("h-8 whitespace-nowrap rounded-md px-3 text-[13px] font-medium transition-colors", value === o.value ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink")}>{o.label}</button>
      ))}
    </div>
  );
}
export function Switch(p: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root {...p} className="relative h-6 w-10 shrink-0 rounded-full bg-[#c9d5da] transition-colors data-[state=checked]:bg-teal-600 disabled:opacity-50">
      <S.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" />
    </S.Root>
  );
}
export function Tip({ label, children, side = "top" }: { label: string; children: React.ReactNode; side?: "top" | "right" }) {
  return (
    <Tt.Root>
      <Tt.Trigger asChild>{children}</Tt.Trigger>
      <Tt.Portal><Tt.Content side={side} sideOffset={6} className="z-[70] max-w-64 animate-fade rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs text-white shadow-pop">{label}</Tt.Content></Tt.Portal>
    </Tt.Root>
  );
}
export const TipProvider = ({ children }: { children: React.ReactNode }) => <Tt.Provider delayDuration={250}>{children}</Tt.Provider>;

/* ---------- Form fields ---------- */
export function Field({ label, error, hint, required, children, className }: { label: string; error?: string; hint?: React.ReactNode; required?: boolean; children: React.ReactElement<{ id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }>; className?: string }) {
  const auto = React.useId();
  const id = children.props.id ?? auto;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink">{label}{required && <span className="ml-0.5 text-bad" aria-hidden>*</span>}</label>
      {React.cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": error || hint ? `${id}-d` : undefined })}
      {(error || hint) && <p id={`${id}-d`} className={cn("mt-1 text-xs", error ? "text-bad" : "text-muted")}>{error ?? hint}</p>}
    </div>
  );
}
export const Input = ({ className, ...p }: React.ComponentProps<"input">) => <input className={cn("field", className)} {...p} />;
export const Textarea = ({ className, ...p }: React.ComponentProps<"textarea">) => <textarea rows={3} className={cn("field h-auto py-2 leading-relaxed", className)} {...p} />;
export function Select({ className, children, wrapClass, ...p }: React.ComponentProps<"select"> & { wrapClass?: string }) {
  return (
    <span className={cn("relative block", wrapClass)}>
      <select className={cn("field appearance-none truncate pr-9", className)} {...p}>{children}</select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
    </span>
  );
}
export function CheckRow({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = React.useId();
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <label htmlFor={id} className="text-sm text-ink">{label}{hint && <span className="block text-xs text-muted">{hint}</span>}</label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/* ---------- States ---------- */
export function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-3 flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600"><Icon className="size-5" /></span>
      <p className="font-medium text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[13px] text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-lg bg-[#e6edf0]", className)} />;
export const Detail = ({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) => (
  <div className={cn("min-w-0", className)}><dt className="text-xs text-muted">{label}</dt><dd className="mt-0.5 text-sm break-words text-ink">{children || "–"}</dd></div>
);
