"use client";
import { MousePointerClick } from "lucide-react";
import * as React from "react";
import { fmtDate } from "@/lib/date";
import { CONDITIONS, CONDITION_STYLE, currentChart, isChild, PERMANENT, PRIMARY, toothKind, toothName, type ToothKind } from "@/lib/domain";
import { useMedia } from "@/lib/hooks";
import { actions, useDB } from "@/lib/store";
import type { Patient, ToothCondition } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, Dialog, Field, Segmented, Textarea } from "./ui/base";

/** Drawn crown-up. Upper teeth are the same shapes turned over. */
const SHAPE: Record<ToothKind, { w: number; crown: string; root: string; canals: string[]; spot: [number, number] }> = {
  molar: { w: 48, spot: [24, 16], canals: ["M20 26C15 42 14 62 15 80", "M28 26C33 42 34 62 33 80"], crown: "M5 14C4 6 10 4 15 7C19 9.500 21 9.500 24 7.500C27 9.500 29 9.500 33 7C38 4 44 6 43 14C43 22 40 28 39 36C30 40 18 40 9 36C8 28 5 22 5 14Z", root: "M9 35C8 52 8 72 13 88C14.500 91 17 90 17.500 86C18.500 72 20 58 24 52C28 58 29.500 72 30.500 86C31 90 33.500 91 35 88C40 72 40 52 39 35C30 39 18 39 9 35Z" },
  premolar: { w: 34, spot: [17, 16], canals: ["M17 24V82"], crown: "M5 14C5 6 11 3 17 7C23 3 29 6 29 14C29 22 27 28 26 36C21 39 13 39 8 36C7 28 5 22 5 14Z", root: "M8 35C8 55 11 75 15 89C16 92 18 92 19 89C23 75 26 55 26 35C21 38 13 38 8 35Z" },
  canine: { w: 32, spot: [16, 19], canals: ["M16 24V86"], crown: "M5 17C7 10 12 4 16 2C20 4 25 10 27 17C28 24 26 30 25 37C20 40 12 40 7 37C6 30 4 24 5 17Z", root: "M7 36C8 58 11 80 14.500 92C15.500 95 16.500 95 17.500 92C21 80 24 58 25 36C20 39 12 39 7 36Z" },
  incisor: { w: 30, spot: [15, 19], canals: ["M15 24V78"], crown: "M5 6C10 4 20 4 25 6C27 16 25 28 23 37C19 40 11 40 7 37C5 28 3 16 5 6Z", root: "M7 36C8 55 11 74 14 87C14.700 89.500 15.300 89.500 16 87C19 74 22 55 23 36C19 39 11 39 7 36Z" },
};
function ToothArt({ n, condition: c }: { n: number; condition: ToothCondition }) {
  const s = SHAPE[toothKind(n)], st = CONDITION_STYLE[c];
  const upper = [1, 2, 5, 6].includes(Math.floor(n / 10));
  const gone = c === "Missing";
  const [x, y] = s.spot;
  return (
    <svg viewBox={`0 0 ${s.w} 98`} className="block h-auto w-full" aria-hidden>
      <g transform={upper ? "translate(0 98) scale(1 -1)" : undefined} strokeLinejoin="round" strokeLinecap="round" strokeWidth={1.4}>
        <path d={s.root} fill={gone ? "none" : c === "Extraction recommended" ? "#fbeae8" : "#f8f3e8"} stroke={gone ? st.stroke : c === "Extraction recommended" ? st.stroke : "#cbbf9f"} strokeDasharray={gone ? "3 3" : undefined} />
        <path d={s.crown} fill={gone ? "none" : c === "Caries" || c === "Filled" ? "#fff" : st.fill} stroke={st.stroke} strokeDasharray={gone ? "3 3" : undefined} />
        {c === "Root canal treated" && s.canals.map((d) => <path key={d} d={d} fill="none" stroke={st.stroke} strokeWidth={2.6} />)}
        {c === "Caries" && <path d={`M${x - 6} ${y - 3}C${x - 4} ${y - 8} ${x + 5} ${y - 7} ${x + 6} ${y - 1}C${x + 7} ${y + 5} ${x} ${y + 8} ${x - 4} ${y + 5}C${x - 7} ${y + 4} ${x - 7} ${y} ${x - 6} ${y - 3}Z`} fill={st.stroke} stroke="none" />}
        {c === "Filled" && <rect x={x - 7} y={y - 6} width={14} height={12} rx={4} fill={st.stroke} stroke="none" />}
        {c === "Crown" && <path d={`M7 33C16 37 ${s.w - 16} 37 ${s.w - 7} 33`} fill="none" stroke={st.stroke} strokeWidth={2.4} />}
        {c === "Extraction recommended" && <path d={`M6 12L${s.w - 6} 80M${s.w - 6} 12L6 80`} stroke={st.stroke} strokeWidth={2.4} />}
      </g>
    </svg>
  );
}
const Swatch = ({ c }: { c: ToothCondition }) => <span className="size-3 shrink-0 rounded-[4px] border-[1.5px]" style={{ background: CONDITION_STYLE[c].fill, borderColor: CONDITION_STYLE[c].stroke, borderStyle: c === "Missing" ? "dashed" : "solid" }} />;

export function DentalChart({ patient, editable }: { patient: Patient; editable: boolean }) {
  const db = useDB();
  const wide = useMedia("(min-width: 1280px)");
  const [set, setSet] = React.useState<"permanent" | "primary">(isChild(patient) ? "primary" : "permanent");
  const [sel, setSel] = React.useState<number | null>(null);
  const chart = React.useMemo(() => currentChart(db, patient.id), [db, patient.id]);
  const rows = set === "permanent" ? PERMANENT : PRIMARY;
  const cond = (n: number): ToothCondition => chart.get(n)?.condition ?? "Healthy";
  const all = [...rows.upper, ...rows.lower];
  const row = (list: number[], upper: boolean) => (
    <div className="flex items-stretch justify-center">
      {list.map((n, i) => {
        const on = sel === n, mid = i === list.length / 2 - 1;
        const label = <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums", on ? "bg-teal-600 text-white" : cond(n) === "Healthy" ? "text-muted" : "text-ink")}>{n}</span>;
        return (
          <button key={n} type="button" onClick={() => setSel(on ? null : n)} aria-pressed={on} aria-label={`Tooth ${n}, ${toothName(n)}, ${cond(n)}`} title={`${n} · ${toothName(n)} · ${cond(n)}`}
            style={{ flex: `${SHAPE[toothKind(n)].w} 1 0` }}
            className={cn("group relative flex min-w-0 flex-col items-center gap-1 rounded-xl px-[3px] py-2 transition-colors", on ? "bg-teal-50 ring-2 ring-teal-500 ring-inset" : "hover:bg-soft", mid && "mr-3 after:absolute after:inset-y-1 after:-right-[7px] after:w-px after:bg-line")}>
            {!upper && label}
            <span className={cn("block w-full transition-transform duration-150", set === "primary" && "px-1.5", upper ? "group-hover:-translate-y-0.5" : "group-hover:translate-y-0.5")}><ToothArt n={n} condition={cond(n)} /></span>
            {upper && label}
          </button>
        );
      })}
    </div>
  );
  const panel = sel !== null && <ToothPanel key={`${patient.id}-${sel}`} patient={patient} tooth={sel} editable={editable} onDone={() => { if (!wide) setSel(null); }} />;
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
      <div className="min-w-0 rounded-2xl border bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
          <div><h2 className="text-[15px] font-semibold">Dental chart</h2><p className="text-[13px] text-muted">FDI numbering. Select a tooth to view or update it.</p></div>
          <Segmented label="Tooth set" value={set} onChange={(v) => { setSet(v); setSel(null); }} options={[{ value: "permanent", label: "Permanent" }, { value: "primary", label: "Primary" }]} />
        </div>
        <div className="scroll-thin overflow-x-auto px-3 py-4 sm:px-5">
          <div className={cn("mx-auto", set === "permanent" ? "min-w-[700px] max-w-[1040px]" : "min-w-[480px] max-w-[640px]")}>
            <div className="mb-1 flex justify-between text-xs text-muted"><span>Patient’s right</span><span>Upper jaw</span><span>Patient’s left</span></div>
            {row(rows.upper, true)}
            <div className="my-1.5 h-px bg-line" />
            {row(rows.lower, false)}
            <p className="mt-1 text-center text-xs text-muted">Lower jaw</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t px-5 py-4 text-[13px]">
          {CONDITIONS.map((c) => <li key={c} className="flex items-center gap-2"><Swatch c={c} />{c}<b className="font-semibold text-ink tabular-nums">{all.filter((n) => cond(n) === c).length}</b></li>)}
        </ul>
      </div>
      {wide ? (
        <div className="rounded-2xl border bg-white shadow-card">{panel ? <div className="p-5"><h2 className="text-lg font-semibold">Tooth {sel}</h2><p className="mb-4 text-[13px] text-muted">{toothName(sel!)}</p>{panel}</div> : (
          <div className="flex h-full min-h-72 flex-col items-center justify-center px-8 text-center"><MousePointerClick className="mb-3 size-6 text-teal-600" /><p className="font-medium text-ink">Select a tooth</p><p className="mt-1 text-[13px] text-muted">Its condition, notes and history will show here.</p></div>)}
        </div>
      ) : <Dialog side open={sel !== null} onClose={() => setSel(null)} title={`Tooth ${sel}`} description={sel ? toothName(sel) : undefined}>{panel}</Dialog>}
    </div>
  );
}

const SURFACES = [["M", "Mesial"], ["D", "Distal"], ["O", "Occlusal"], ["B", "Buccal"], ["L", "Lingual"]] as const;
function ToothPanel({ patient, tooth, editable, onDone }: { patient: Patient; tooth: number; editable: boolean; onDone: () => void }) {
  const db = useDB();
  const cur = currentChart(db, patient.id).get(tooth);
  const [cond, setCond] = React.useState<ToothCondition>(cur?.condition ?? "Healthy");
  const [surf, setSurf] = React.useState<string[]>(cur?.surfaces ?? []);
  const [notes, setNotes] = React.useState("");
  const hist = db.teeth.filter((e) => e.patientId === patient.id && e.tooth === tooth).reverse();
  const showSurf = cond === "Caries" || cond === "Filled";
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 rounded-xl bg-soft px-3.5 py-2.5 text-sm"><span className="text-muted">Current condition</span><span className="ml-auto flex items-center gap-2 font-medium text-ink"><Swatch c={cur?.condition ?? "Healthy"} />{cur?.condition ?? "Healthy"}</span></div>
      {editable ? (
        <>
          <fieldset><legend className="mb-2 text-[13px] font-medium text-ink">Update condition</legend>
            <div className="grid grid-cols-2 gap-1.5">{CONDITIONS.map((c) => <button key={c} type="button" aria-pressed={cond === c} onClick={() => setCond(c)} className={cn("flex min-h-10 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] leading-tight transition-colors", cond === c ? "border-teal-600 bg-teal-50 font-medium text-ink" : "hover:border-[#c6d3d8] hover:bg-soft", c === "Extraction recommended" && "col-span-2")}><Swatch c={c} />{c}</button>)}</div>
          </fieldset>
          {showSurf && <fieldset><legend className="mb-2 text-[13px] font-medium text-ink">Surfaces</legend><div className="flex gap-1.5">{SURFACES.map(([k, l]) => <button key={k} type="button" title={l} aria-label={l} aria-pressed={surf.includes(k)} onClick={() => setSurf(surf.includes(k) ? surf.filter((x) => x !== k) : [...surf, k])} className={cn("h-9 flex-1 rounded-lg border text-sm font-medium", surf.includes(k) ? "border-teal-600 bg-teal-600 text-white" : "hover:bg-soft")}>{k}</button>)}</div></fieldset>}
          <Field label="Clinical notes"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Findings for this tooth" /></Field>
          <Button className="w-full" disabled={cond === (cur?.condition ?? "Healthy") && !notes.trim() && surf.join() === (cur?.surfaces ?? []).join()} onClick={() => { actions.setTooth(patient.id, tooth, cond, showSurf ? surf : [], notes.trim() || undefined); setNotes(""); onDone(); }}>Save changes</Button>
        </>
      ) : <p className="text-[13px] text-muted">Only dentists and administrators can update the chart.</p>}
      <div><h3 className="mb-2 text-[13px] font-medium">Tooth history</h3>
        {hist.length ? <ol className="space-y-3 border-l pl-4">{hist.map((e) => <li key={e.id} className="relative text-[13px]"><span className="absolute top-1.5 -left-[20.5px] size-2 rounded-full ring-2 ring-white" style={{ background: CONDITION_STYLE[e.condition].stroke }} /><p className="font-medium text-ink">{e.condition}{e.surfaces.length ? ` (${e.surfaces.join(", ")})` : ""}</p>{e.notes && <p>{e.notes}</p>}<p className="text-xs text-muted">{fmtDate(e.date)} · {e.by}</p></li>)}</ol> : <p className="text-[13px] text-muted">No entries. Recorded as healthy.</p>}
      </div>
    </div>
  );
}
