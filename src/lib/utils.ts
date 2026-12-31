import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });
export const inr = (n: number) => inr0.format(n);
export const inrExact = (n: number) => inr2.format(n);
/** Axis labels in Indian units: ₹45K, ₹1.2L, ₹3Cr. */
export const inrShort = (n: number) => {
  const f = (v: number) => (v >= 10 ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, ""));
  if (n >= 99.5e5) return `₹${f(n / 1e7)}Cr`;
  if (n >= 99.5e3) return `₹${f(n / 1e5)}L`;
  if (n >= 1e3) return `₹${f(n / 1e3)}K`;
  return `₹${Math.round(n)}`;
};
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0);
export const initials = (name: string) =>
  name.replace(/^Dr\.?\s*/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
export const uid = (p = "x") => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const fmtPhone = (p: string) => {
  const d = p.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : p;
};
export const splitList = (s?: string) => (s ?? "").split(",").map((x) => x.trim()).filter(Boolean);

export function download(name: string, content: string | Blob, type = "text/csv;charset=utf-8") {
  const blob = typeof content === "string" ? new Blob(["\uFEFF", content], { type }) : content;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function toCSV(head: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    let s = String(v);
    // Text starting with = + - @ would run as a formula in Excel.
    if (typeof v === "string" && /^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** Shrinks an uploaded image so it fits comfortably in browser storage. */
export function resizeImage(file: File, max: number, mime = "image/jpeg"): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL(mime, 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file is not a readable image")); };
    img.src = url;
  });
}
