"use client";
import { AlertTriangle, Boxes, CalendarX2, IndianRupee, Minus, MoreHorizontal, PackageOpen, PackagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import * as React from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHead } from "@/components/layout/shell";
import { Badge, Button, Card, CardHead, confirm, Dialog, Empty, Field, Input, Menu, Segmented, Select, StatusBadge } from "@/components/ui/base";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DatePicker } from "@/components/ui/date-picker";
import { fmtDate } from "@/lib/date";
import { expiryState, stockState } from "@/lib/domain";
import { useZodForm, zNum, zText } from "@/lib/form";
import { useQueryState } from "@/lib/hooks";
import { actions, useDB, useUser } from "@/lib/store";
import type { InventoryItem, StockMove } from "@/lib/types";
import { cn, inr, sum, uid } from "@/lib/utils";

const CATS = ["Consumables", "Restorative", "Anaesthesia", "Instruments", "Sterilisation", "Prosthetic", "Endodontic", "Orthodontic", "Preventive", "Other"];
const schema = z.object({ name: zText("a product name", 2), category: z.string(), qty: zNum(), unit: zText("a unit"), min: zNum(), supplier: zText("a supplier", 2), price: zNum(), expiry: z.string() });
function Editor({ item, onClose }: { item?: InventoryItem; onClose: () => void }) {
  const { register, control, handleSubmit, formState: { errors: e } } = useZodForm(schema, item ? { ...item, expiry: item.expiry ?? "" } : { name: "", category: CATS[0], qty: 0, unit: "boxes", min: 5, supplier: "", price: 0, expiry: "" });
  const submit = handleSubmit((v) => { actions.save("inventory", { ...v, expiry: v.expiry || undefined, id: item?.id ?? uid("N"), qty: item ? item.qty : v.qty }); toast.success(item ? "Item updated" : "Item added", { description: v.name }); onClose(); });
  return (
    <Dialog open onClose={onClose} title={item ? "Edit item" : "Add inventory item"} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={submit}>{item ? "Save changes" : "Add item"}</Button></>}>
      <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Product name" required error={e.name?.message} className="sm:col-span-2"><Input {...register("name")} /></Field>
        <Field label="Category"><Select {...register("category")}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Unit" required error={e.unit?.message}><Input placeholder="boxes, packs, pieces" {...register("unit")} /></Field>
        <Field label={item ? "Quantity" : "Opening quantity"} error={e.qty?.message} hint={item ? "Use Update stock to change this" : undefined}><Input type="number" disabled={!!item} {...register("qty", { valueAsNumber: true })} /></Field>
        <Field label="Minimum level" error={e.min?.message} hint="An alert shows at or below this"><Input type="number" {...register("min", { valueAsNumber: true })} /></Field>
        <Field label="Supplier" required error={e.supplier?.message}><Input {...register("supplier")} /></Field>
        <Field label="Purchase price (₹ per unit)" error={e.price?.message}><Input type="number" {...register("price", { valueAsNumber: true })} /></Field>
        <Controller control={control} name="expiry" render={({ field }) => <Field label="Expiry date" hint="Leave empty if it does not expire" className="sm:col-span-2"><DatePicker value={field.value} onChange={field.onChange} /></Field>} />
      </form>
    </Dialog>
  );
}
function StockDialog({ item, type: first, onClose }: { item: InventoryItem; type: StockMove["type"]; onClose: () => void }) {
  const [type, setType] = React.useState(first), [qty, setQty] = React.useState(first === "Adjusted" ? item.qty : 1), [note, setNote] = React.useState(""), [err, setErr] = React.useState("");
  const next = type === "Received" ? item.qty + qty : type === "Consumed" ? item.qty - qty : qty;
  const save = () => {
    if (!Number.isFinite(qty) || qty < 0 || (type !== "Adjusted" && qty === 0)) return setErr("Enter a quantity above 0");
    const e = actions.moveStock(item.id, type, qty, note.trim() || undefined);
    if (e) return setErr(e);
    const low = next <= item.min;
    (low ? toast.warning : toast.success)(`${item.name}: ${next} ${item.unit}`, { description: low ? `At or below the minimum of ${item.min}` : "Stock updated" });
    onClose();
  };
  return (
    <Dialog open onClose={onClose} title="Update stock" description={`${item.name} · ${item.qty} ${item.unit} now`} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save}>Update stock</Button></>}>
      <div className="space-y-4">
        <Segmented label="Change type" value={type} onChange={(v) => { setType(v); setErr(""); if (v === "Adjusted") setQty(item.qty); else setQty(1); }} options={[{ value: "Received", label: "Received" }, { value: "Consumed", label: "Used" }, { value: "Adjusted", label: "Set count" }]} />
        <Field label={type === "Adjusted" ? `Counted ${item.unit}` : `Quantity (${item.unit})`} error={err}><Input type="number" autoFocus value={Number.isNaN(qty) ? "" : qty} onChange={(e) => { setQty(e.target.valueAsNumber); setErr(""); }} /></Field>
        <Field label="Note"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
        <p className="rounded-lg bg-soft px-3.5 py-2.5 text-[13px]">Stock after update: <b className={cn("font-semibold tabular-nums", next <= item.min ? "text-bad" : "text-ink")}>{Number.isFinite(next) ? next : "–"} {item.unit}</b></p>
      </div>
    </Dialog>
  );
}
export default function Inventory() {
  const db = useDB();
  const admin = useUser()!.role === "Administrator";
  const [show, setShow] = useQueryState("show", "");
  const [q, setQ] = React.useState(""), [cat, setCat] = React.useState("");
  const [edit, setEdit] = React.useState<InventoryItem | "new" | null>(null), [stock, setStock] = React.useState<{ item: InventoryItem; type: StockMove["type"] } | null>(null);
  const low = db.inventory.filter((i) => stockState(i) !== "In stock"), exp = db.inventory.filter((i) => expiryState(i));
  const s = q.trim().toLowerCase();
  const rows = db.inventory.filter((i) => (!show || (show === "low" ? low.includes(i) : exp.includes(i))) && (!cat || i.category === cat) && (!s || `${i.name} ${i.supplier}`.toLowerCase().includes(s)));
  const bar = (i: InventoryItem) => { const st = stockState(i); return <span className="block w-36"><span className="flex justify-between text-[13px]"><b className="font-semibold text-ink tabular-nums">{i.qty} <span className="font-normal text-muted">{i.unit}</span></b><span className="text-xs text-muted">min {i.min}</span></span><span className="mt-1.5 block h-1.5 rounded-full bg-soft"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (i.qty / Math.max(1, i.min * 2.5)) * 100)}%`, background: st === "In stock" ? "#0c8f86" : st === "Low stock" ? "#e0962e" : "#cf4a45" }} /></span></span>; };
  const act = (i: InventoryItem) => <span className="flex justify-end gap-1"><Button size="iconSm" variant="outline" aria-label={`Use ${i.name}`} title="Record use" onClick={() => setStock({ item: i, type: "Consumed" })}><Minus /></Button><Button size="iconSm" variant="outline" aria-label={`Receive ${i.name}`} title="Receive stock" onClick={() => setStock({ item: i, type: "Received" })}><Plus /></Button><Menu trigger={<Button size="iconSm" variant="ghost" aria-label={`Actions for ${i.name}`}><MoreHorizontal /></Button>} items={[{ label: "Set exact count", icon: Boxes, onSelect: () => setStock({ item: i, type: "Adjusted" }) }, { label: "Edit item", icon: Pencil, onSelect: () => setEdit(i) }, admin && { label: "Delete item", icon: Trash2, danger: true, onSelect: () => confirm({ title: `Delete ${i.name}?`, body: "The item leaves the inventory list. This cannot be undone.", action: "Delete item", danger: true, onConfirm: () => { actions.remove("inventory", i.id); toast.success("Item deleted"); } }) }]} /></span>;
  const flags = (i: InventoryItem) => <span className="flex flex-wrap gap-1"><StatusBadge status={stockState(i)} />{expiryState(i) && <StatusBadge status={expiryState(i)!} />}</span>;
  const cols: Column<InventoryItem>[] = [
    { key: "name", head: "Product", sort: (i) => i.name, cell: (i) => <span><span className="block font-medium text-ink">{i.name}</span><span className="block text-xs text-muted">{i.category}</span></span> }, { key: "qty", head: "Stock", sort: (i) => i.qty / Math.max(1, i.min), cell: bar },
    { key: "sup", head: "Supplier", className: "max-xl:hidden", sort: (i) => i.supplier, cell: (i) => i.supplier }, { key: "price", head: "Unit price", right: true, sort: (i) => i.price, cell: (i) => inr(i.price) },
    { key: "exp", head: "Expiry", sort: (i) => i.expiry ?? "9999", cell: (i) => <span className={cn("tabular-nums", expiryState(i) && "font-medium text-bad")}>{i.expiry ? fmtDate(i.expiry) : "No expiry"}</span> }, { key: "s", head: "Status", cell: flags }, { key: "a", head: "", right: true, cell: act },
  ];
  const cards = [{ k: "", l: "Items tracked", v: String(db.inventory.length), I: Boxes, c: "bg-navy-50 text-navy-600" }, { k: "low", l: "Low or out of stock", v: String(low.length), I: AlertTriangle, c: "bg-warn-soft text-warn" }, { k: "expiry", l: "Expired or expiring", v: String(exp.length), I: CalendarX2, c: "bg-bad-soft text-bad" }, { k: null, l: "Stock value", v: inr(sum(db.inventory, (i) => i.qty * i.price)), I: IndianRupee, c: "bg-teal-50 text-teal-600" }];
  return (
    <>
      <PageHead title="Inventory" sub="Materials, consumables and expiry dates"><Button onClick={() => setEdit("new")}><PackagePlus />Add item</Button></PageHead>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{cards.map(({ k, l, v, I, c }) => { const body = <><span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl max-sm:hidden", c)}><I className="size-5" /></span><span><span className="block text-[13px] text-muted">{l}</span><span className="block text-xl font-semibold text-ink tabular-nums">{v}</span></span></>; const cl = "flex items-center gap-3.5 rounded-2xl border bg-white p-4 text-left shadow-card"; return k === null ? <div key={l} className={cl}>{body}</div> : <button key={l} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={cn(cl, "hover:border-[#c6d3d8]", show === k && k && "border-teal-500 bg-teal-50/40")}>{body}</button>; })}</div>
      <div className="grid items-start gap-5 2xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap gap-2 p-4"><span className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" /><Input aria-label="Search inventory" className="pl-9" placeholder="Search product or supplier" value={q} onChange={(e) => setQ(e.target.value)} /></span><Select aria-label="Category" wrapClass="w-44" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{CATS.map((c) => <option key={c}>{c}</option>)}</Select><Select aria-label="Show" wrapClass="w-44" value={show} onChange={(e) => setShow(e.target.value)}><option value="">All stock</option><option value="low">Low or out of stock</option><option value="expiry">Expired or expiring</option></Select></div>
          <DataTable key={[q, cat, show].join()} rows={rows} columns={cols} noun="items" pageSize={10} initialSort={{ key: "qty", desc: false }} mobile={(i) => <div className="space-y-2.5"><div className="flex items-start justify-between gap-3"><p className="font-medium text-ink">{i.name}</p>{flags(i)}</div><div className="flex items-end justify-between gap-3">{bar(i)}{act(i)}</div></div>} empty={<div className="border-t"><Empty icon={PackageOpen} title="No items match" action={<Button variant="outline" onClick={() => { setQ(""); setCat(""); setShow(""); }}>Clear filters</Button>} /></div>} />
        </Card>
        <Card><CardHead title="Recent stock changes" className="pb-2" /><ul className="pb-3">{db.stockMoves.slice(0, 8).map((m) => <li key={m.id} className="flex items-start gap-3 px-5 py-2.5"><Badge tone={m.type === "Received" ? "green" : m.type === "Consumed" ? "amber" : "blue"} className="w-12 justify-center tabular-nums">{m.type === "Received" ? "+" : m.type === "Consumed" ? "−" : "="}{m.qty}</Badge><span className="min-w-0"><span className="block truncate text-[13px] font-medium text-ink">{db.inventory.find((i) => i.id === m.itemId)?.name ?? "Deleted item"}</span><span className="block text-xs text-muted">{fmtDate(m.date)} · {m.by}{m.note ? ` · ${m.note}` : ""}</span></span></li>)}</ul></Card>
      </div>
      {edit && <Editor item={edit === "new" ? undefined : edit} onClose={() => setEdit(null)} />}
      {stock && <StockDialog key={stock.item.id + stock.type} {...stock} onClose={() => setStock(null)} />}
    </>
  );
}
