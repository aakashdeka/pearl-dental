"use client";
import { Download, Eye, FileImage, FileText, FolderOpen, Trash2, Upload } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { fmtDate, today } from "@/lib/date";
import { actions, useDB } from "@/lib/store";
import type { Patient, PatientDocument } from "@/lib/types";
import { resizeImage, uid } from "@/lib/utils";
import { LogoMark } from "./logo";
import { Badge, Button, Card, CardHead, confirm, Dialog, Empty, Select } from "./ui/base";

const CATS = ["Radiograph", "Consent form", "Lab report", "Referral", "Photograph", "Other"];
const size = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const MAX = 700_000;
export function DocumentsTab({ patient }: { patient: Patient }) {
  const db = useDB();
  const [cat, setCat] = React.useState(CATS[0]);
  const [view, setView] = React.useState<PatientDocument | null>(null);
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);
  const docs = db.documents.filter((d) => d.patientId === patient.id).sort((a, b) => b.date.localeCompare(a.date));
  const add = async (f: File) => {
    setBusy(true);
    try {
      let dataUrl: string;
      if (f.type.startsWith("image/")) dataUrl = await resizeImage(f, 1100);
      else if (f.type === "application/pdf") {
        if (f.size > MAX) throw new Error("PDFs in this demo are limited to 700 KB, because files are kept in the browser");
        dataUrl = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(new Error("Could not read that file")); r.readAsDataURL(f); });
      } else throw new Error("Upload an image or a PDF");
      actions.save("documents", { id: uid("D"), patientId: patient.id, name: f.name.replace(/\.[^.]+$/, ""), category: cat, date: today(), size: Math.round(dataUrl.length * 0.75), mime: dataUrl.slice(5, dataUrl.indexOf(";")), dataUrl });
      toast.success("Document uploaded");
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  return (
    <Card>
      <CardHead title="Documents" hint="Radiographs, consent forms and reports" action={<div className="flex gap-2"><Select aria-label="Document type" className="h-9" wrapClass="w-40" value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select><Button className="h-9" loading={busy} onClick={() => input.current?.click()}>{!busy && <Upload />}Upload</Button><input ref={input} type="file" accept="image/*,application/pdf" className="hidden" aria-label="Choose document" onChange={(e) => { const f = e.target.files?.[0]; if (f) void add(f); }} /></div>} />
      {docs.length ? <ul className="divide-y border-t">{docs.map((d) => (
        <li key={d.id} className="flex items-center gap-3 px-5 py-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-600">{d.mime.startsWith("image") ? <FileImage className="size-5" /> : <FileText className="size-5" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate font-medium text-ink">{d.name}</span><span className="block text-xs text-muted tabular-nums">{fmtDate(d.date)} · {size(d.size)}</span></span><Badge className="max-sm:hidden">{d.category}</Badge>
          <Button variant="ghost" size="iconSm" aria-label={`View ${d.name}`} onClick={() => setView(d)}><Eye /></Button>
          <Button variant="ghost" size="iconSm" aria-label={`Delete ${d.name}`} onClick={() => confirm({ title: "Delete this document?", body: `“${d.name}” will be removed from ${patient.name}’s record.`, action: "Delete document", danger: true, onConfirm: () => { actions.remove("documents", d.id); toast.success("Document deleted"); } })}><Trash2 /></Button></li>
      ))}</ul> : <Empty icon={FolderOpen} title="No documents yet" body="Choose a type, then upload an image or PDF." />}
      <Dialog open={!!view} onClose={() => setView(null)} title={view?.name ?? ""} description={view ? `${view.category} · ${fmtDate(view.date)}` : undefined} className="sm:max-w-2xl" footer={view?.dataUrl ? <Button asChild variant="outline"><a href={view.dataUrl} download={view.name}><Download />Download</a></Button> : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {view?.dataUrl ? view.mime.startsWith("image") ? <img src={view.dataUrl} alt={view.name} className="mx-auto max-h-[60dvh] rounded-lg" /> : <iframe src={view.dataUrl} title={view.name} className="h-[60dvh] w-full rounded-lg border" />
          : <div className="rounded-xl border bg-[#fafcfc] p-8"><div className="flex items-center gap-3 border-b pb-4"><LogoMark size={36} /><div><p className="font-display font-semibold text-ink">{db.settings.clinicName}</p><p className="text-xs text-muted">{view?.category}</p></div><Badge tone="amber" className="ml-auto">Sample document</Badge></div><p className="mt-5 font-medium text-ink">{view?.name}</p><p className="mt-1">Patient: {patient.name} ({patient.id})</p><p className="mt-4 text-[13px] text-muted">This entry shows how filed documents are listed. No real scan or report is attached. Upload an image or PDF to see a full preview here.</p></div>}
      </Dialog>
    </Card>
  );
}
