"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

/** Categorical order checked for colour-blind separation. Keep the order; do not cycle past five. */
export const SERIES = ["#0c8f86", "#2b56a8", "#e0962e", "#7d5bbf", "#cf5a63"];
const axis = { fontSize: 12, fill: "#647983" };
const grid = "#e9eff1";
type Fmt = (n: number) => string;
export interface SeriesDef { key: string; label: string; color: string }

function Tipbox({ active, payload, label, fmt, series }: { active?: boolean; payload?: readonly { dataKey?: unknown; value?: unknown }[]; label?: unknown; fmt: Fmt; series: SeriesDef[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 text-muted">{String(label)}</p>
      {series.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        return p ? <p key={s.key} className="flex items-center gap-2 text-ink"><span className="h-0.5 w-3 rounded" style={{ background: s.color }} /><b className="font-semibold tabular-nums">{fmt(Number(p.value))}</b><span className="text-muted">{s.label}</span></p> : null;
      })}
    </div>
  );
}
export function Legend({ items, className }: { items: { label: string; color: string; value?: string }[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-body", className)}>
      {items.map((i) => <li key={i.label} className="flex items-center gap-1.5"><span className="size-2 rounded-[3px]" style={{ background: i.color }} />{i.label}{i.value && <b className="font-semibold text-ink tabular-nums">{i.value}</b>}</li>)}
    </ul>
  );
}
interface Base { data: object[]; series: SeriesDef[]; fmt: Fmt; axisFmt?: Fmt; height?: number; label: string }
export function TrendChart({ data, series, fmt, axisFmt = fmt, height = 240, label }: Base) {
  return (
    <div role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={grid} />
          <XAxis dataKey="x" tickLine={false} axisLine={{ stroke: grid }} tick={axis} minTickGap={24} dy={4} />
          <YAxis tickFormatter={axisFmt} tickLine={false} axisLine={false} tick={axis} width={48} allowDecimals={false} />
          <Tooltip cursor={{ stroke: "#9fb1b9" }} content={(p) => <Tipbox active={p.active} payload={p.payload} label={p.label} fmt={fmt} series={series} />} />
          {series.map((s) => <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={series.length > 1 ? 0 : 0.09} activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} animationDuration={500} />)}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function BarsChart({ data, series, fmt, axisFmt = fmt, height = 240, label, stacked, highlight }: Base & { stacked?: boolean; highlight?: string }) {
  return (
    <div role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={grid} />
          <XAxis dataKey="x" tickLine={false} axisLine={{ stroke: grid }} tick={axis} minTickGap={8} dy={4} />
          <YAxis tickFormatter={axisFmt} tickLine={false} axisLine={false} tick={axis} width={48} allowDecimals={false} />
          <Tooltip cursor={{ fill: "#f0f4f6" }} content={(p) => <Tipbox active={p.active} payload={p.payload} label={p.label} fmt={fmt} series={series} />} />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} fill={s.color} stackId={stacked ? "a" : undefined} maxBarSize={28} radius={!stacked || i === series.length - 1 ? [4, 4, 0, 0] : 0} stroke={stacked ? "#fff" : undefined} strokeWidth={stacked ? 1 : 0} animationDuration={500}>
              {highlight && data.map((d, k) => <Cell key={k} fill={(d as { x: string }).x === highlight ? s.color : "#a6dcd5"} />)}
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
/** Ranked list with proportional bars. Reads better than a pie once there are more than a few parts. */
export function RankBars({ rows, fmt, color = SERIES[0] }: { rows: { label: string; value: number; note?: string }[]; fmt: Fmt; color?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${fmt(r.value)}`}>
          <div className="mb-1.5 flex justify-between gap-3 text-[13px]"><span className="truncate text-ink">{r.label}</span><span className="shrink-0 tabular-nums"><b className="font-semibold text-ink">{fmt(r.value)}</b>{r.note && <span className="ml-1.5 text-muted">{r.note}</span>}</span></div>
          <div className="h-1.5 rounded-full bg-soft"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}
export function Donut({ rows, center, caption, size = 168 }: { rows: { label: string; value: number; color: string }[]; center: string; caption: string; size?: number }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
      <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={rows.map((r) => `${r.label} ${r.value}`).join(", ")}>
        <PieChart width={size} height={size}>
          <Pie data={rows.filter((r) => r.value)} dataKey="value" nameKey="label" innerRadius="74%" outerRadius="100%" stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270} animationDuration={500}>
            {rows.filter((r) => r.value).map((r) => <Cell key={r.label} fill={r.color} />)}
          </Pie>
          <Tooltip content={(p) => p.active && p.payload?.[0] ? <div className="rounded-lg border bg-white px-2.5 py-1.5 text-xs whitespace-nowrap text-ink shadow-pop"><b>{String(p.payload[0].value)}</b> {String(p.payload[0].name)}</div> : null} wrapperStyle={{ zIndex: 10 }} />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-semibold text-ink tabular-nums">{center}</span><span className="text-xs text-muted">{caption}</span></div>
      </div>
      <ul className="min-w-36 flex-1 space-y-2.5">
        {rows.map((r) => <li key={r.label} className="flex items-center gap-2 text-[13px]"><span className="size-2.5 rounded-[3px]" style={{ background: r.color }} /><span className="flex-1">{r.label}</span><b className="font-semibold text-ink tabular-nums">{r.value}</b><span className="w-9 text-right text-xs text-muted tabular-nums">{total ? Math.round((r.value / total) * 100) : 0}%</span></li>)}
      </ul>
    </div>
  );
}
export const Spark = ({ values, color = SERIES[0] }: { values: number[]; color?: string }) => {
  const max = Math.max(1, ...values), w = 84, h = 30;
  const pts = values.map((v, i) => [2 + (i * (w - 4)) / Math.max(1, values.length - 1), h - 3 - (v / max) * (h - 6)]);
  return <svg width={w} height={h} aria-hidden className="shrink-0"><polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /><circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r={3} fill={color} /></svg>;
};
/** Appointment outcomes use status colours, never series colours. */
export const OUTCOME = { Completed: "#1b7f4d", Pending: "#e0962e", Cancelled: "#9fb1b9", "No-show": "#cf4a45" };
