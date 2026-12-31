"use client";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";
import { useDB } from "@/lib/store";
import { LogoMark } from "./logo";
import { Button } from "./ui/base";

/** A4 sheet used for invoices, prescriptions and patient summaries, on screen, on paper and as PDF. */
export function PrintDoc({ file, children, actions: extra, kind, number, meta }: { file: string; children: React.ReactNode; actions?: React.ReactNode; kind: string; number: string; meta: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [busy, setBusy] = React.useState(false);
  const router = useRouter();
  const { settings: s } = useDB();
  const pdf = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      await document.fonts.ready;
      const W = 794; // A4 at 96 dpi, so the PDF looks the same from a phone.
      const copy = ref.current.cloneNode(true) as HTMLElement;
      const wrap = document.createElement("div");
      wrap.style.cssText = `position:fixed;left:-10000px;top:0;width:${W}px;background:#fff`;
      copy.style.cssText = `width:${W}px;max-width:none;border:0;border-radius:0;box-shadow:none;padding:44px;margin:0`;
      copy.classList.add("pdf-sheet");
      wrap.append(copy); document.body.append(wrap);
      let canvas: HTMLCanvasElement;
      try { canvas = await toCanvas(copy, { pixelRatio: 2.5, backgroundColor: "#ffffff", width: W, height: copy.offsetHeight }); } finally { wrap.remove(); }
      const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
      const pageH = Math.floor((canvas.width * 297) / 210);
      for (let y = 0, n = 0; y < canvas.height; y += pageH, n++) {
        const part = document.createElement("canvas");
        part.width = canvas.width; part.height = Math.min(pageH, canvas.height - y);
        part.getContext("2d")!.drawImage(canvas, 0, -y);
        if (n) doc.addPage();
        doc.addImage(part.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, (part.height * 210) / part.width);
      }
      doc.setProperties({ title: `${kind} ${number}`, author: s.clinicName });
      doc.save(`${file}.pdf`);
      toast.success("PDF downloaded", { description: `${file}.pdf` });
    } catch { toast.error("The PDF could not be created", { description: "Use Print and choose “Save as PDF” instead." }); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden"><Button variant="ghost" onClick={() => router.back()} className="-ml-3 mr-auto"><ArrowLeft />Back</Button>{extra}<Button variant="outline" onClick={() => window.print()}><Printer />Print</Button><Button loading={busy} onClick={pdf}>{!busy && <Download />}Download PDF</Button></div>
      <div ref={ref} className="print-sheet rounded-2xl border bg-white p-6 text-[13px] shadow-card sm:p-11">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-teal-600 pb-6 print:flex-nowrap [.pdf-sheet_&]:flex-nowrap">
          <div className="flex gap-3.5"><LogoMark size={48} src={s.logo} /><div className="max-w-xs"><p className="font-display text-lg leading-tight font-bold text-ink">{s.clinicName}</p><p className="mt-1.5 leading-relaxed">{s.address}</p><p>{s.phone} · {s.email}</p></div></div>
          <div className="text-right max-sm:text-left print:text-right [.pdf-sheet_&]:text-right"><p className="font-display text-xl font-semibold text-teal-700">{kind}</p><p className="mt-0.5 font-medium text-ink">{number}</p><div className="mt-2 space-y-0.5">{meta}</div></div>
        </header>
        {children}
        <p className="mt-8 border-t pt-3 text-center text-[11px] text-muted">Demonstration document. Patient, clinic and amounts are fictional.</p>
      </div>
    </div>
  );
}
