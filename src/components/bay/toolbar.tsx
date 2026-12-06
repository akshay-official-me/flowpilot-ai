"use client";
import { useState } from "react";
import { Button, field } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import type { StageDef } from "@/lib/flow";
import { hasFilters, NO_FILTERS, type Filters, type SortKey } from "@/lib/pipeline";
import { EXPORTS, type ExportFormat } from "@/lib/exporters";

type ToolProps = { total: number; shown: number; stages: StageDef[]; tags: string[]; filters: Filters; setFilters: (f: Filters) => void; sort: SortKey; setSort: (s: SortKey) => void; onSelectAll: () => void };

export function Toolbar(p: ToolProps) {
  const { filters, setFilters } = p;
  const [open, setOpen] = useState(false);
  const f = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });
  const active = [filters.stage !== "all", filters.priority !== "all", filters.tag !== "all", filters.overdue].filter(Boolean).length;
  const sel = (id: string, label: string, value: string, on: (v: string) => void, opts: [string, string][]) => (
    <div><label htmlFor={id} className="kicker mb-1 block">{label}</label><select id={id} value={value} onChange={(e) => on(e.target.value)} className={field}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
  );
  return (
    <div role="search" aria-label="Search and filter" className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="q" className="sr-only">Search messages</label>
        <input id="q" type="search" value={filters.q} onChange={(e) => f({ q: e.target.value })} placeholder="Search name, company, text…" className={cn(field, "!w-auto min-w-0 flex-1 basis-32 sm:max-w-sm sm:basis-48")} autoComplete="off" />
        <Button variant="outline" aria-expanded={open} aria-controls="filter-panel" onClick={() => setOpen(!open)}><span>Filters<span className="max-sm:sr-only">{" "}&amp; sort</span></span>{active > 0 && <span className="num rounded-sm bg-primary px-1.5 text-sm leading-5 text-primary-foreground">{active}</span>}</Button>
        <p role="status" className={cn("font-mono text-[11px] text-muted-foreground", !hasFilters(filters) && "max-sm:sr-only")}>Showing {p.shown} of {p.total}</p>
        {hasFilters(filters) && <Button variant="ghost" onClick={() => setFilters(NO_FILTERS)}>Clear filters</Button>}
        <Button variant="ghost" className="max-sm:hidden sm:ml-auto" onClick={p.onSelectAll} disabled={!p.shown}>Select all shown</Button>
      </div>
      <div id="filter-panel" hidden={!open} className="rise grid gap-3 rounded-xl border border-border bg-card p-3 sm:grid-cols-2 lg:grid-cols-5">
        {sel("f-stage", "Bay", filters.stage, (v) => f({ stage: v }), [["all", "All bays"], ...p.stages.map((s) => [s.id, s.label] as [string, string])])}
        {sel("f-prio", "Priority", filters.priority, (v) => f({ priority: v as Filters["priority"] }), [["all", "Any priority"], ["High", "High"], ["Medium", "Medium"], ["Low", "Low"]])}
        {sel("f-tag", "Tag", filters.tag, (v) => f({ tag: v }), [["all", "Any tag"], ...p.tags.map((t) => [t, t] as [string, string])])}
        {sel("f-sort", "Sort strips by", p.sort, (v) => p.setSort(v as SortKey), [["priority", "Priority"], ["due", "Due soonest"], ["newest", "Newest"]])}
        <label className="flex min-h-11 items-center gap-2 self-end text-sm"><input type="checkbox" className="size-5" checked={filters.overdue} onChange={(e) => f({ overdue: e.target.checked })} />Overdue only</label>
        <Button variant="outline" className="sm:hidden" onClick={() => { p.onSelectAll(); setOpen(false); }} disabled={!p.shown}>Select all shown</Button>
      </div>
    </div>
  );
}

type BulkProps = { n: number; stages: StageDef[]; readOnly: boolean; onMove: (s: string) => void; onTag: (t: string) => void; onDelete: () => void; onExport: (f: ExportFormat) => void; onClear: () => void };

export function BulkBar(p: BulkProps) {
  const [tag, setTag] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [fmt, setFmt] = useState<ExportFormat>("csv");
  return (
    <section aria-label="Bulk actions" className="rise space-y-2 rounded-xl border-2 border-primary bg-card p-3 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-display text-lg font-semibold uppercase" role="status">{p.n} selected{p.readOnly ? " · Viewer: read only, export only" : ""}</p><Button variant="ghost" onClick={p.onClear}>Clear selection</Button></div>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[1fr_1.3fr_1.6fr_auto]">
        <div><label htmlFor="b-move" className="sr-only">Move selected to bay</label><select id="b-move" disabled={p.readOnly} value="" onChange={(e) => { if (e.target.value) p.onMove(e.target.value); }} className={field}><option value="">Move selected to…</option>{p.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (tag.trim()) { p.onTag(tag); setTag(""); } }}>
          <label htmlFor="b-tag" className="sr-only">Tag to add to selected</label>
          <input id="b-tag" disabled={p.readOnly} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Tag…" className={field} maxLength={24} />
          <Button type="submit" variant="outline" disabled={!tag.trim() || p.readOnly}>Add tag</Button>
        </form>
        <div className="flex min-w-0 gap-2"><label htmlFor="b-fmt" className="sr-only">Export format for selected</label><select id="b-fmt" value={fmt} onChange={(e) => setFmt(e.target.value as ExportFormat)} className={field}>{(Object.keys(EXPORTS) as ExportFormat[]).map((k) => <option key={k} value={k}>{EXPORTS[k].label.replace("Download ", "")}</option>)}</select><Button variant="outline" onClick={() => p.onExport(fmt)}>Export selected</Button></div>
        <div className="flex gap-2">{confirmDel ? <><Button className="!bg-[#ad231b] !text-white" onClick={() => { p.onDelete(); setConfirmDel(false); }}>Confirm delete {p.n}</Button><Button variant="ghost" onClick={() => setConfirmDel(false)}>Cancel</Button></> : <Button variant="outline" disabled={p.readOnly} onClick={() => setConfirmDel(true)}>Delete selected</Button>}</div>
      </div>
    </section>
  );
}
