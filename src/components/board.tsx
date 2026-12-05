"use client";
import { useState } from "react";
import { Button, Card, field, prioClass } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, hasFilters, isOverdue, NO_FILTERS, type Filters, type SortKey } from "@/lib/pipeline";
import { IconAlert, IconInbox } from "@/components/kit/icons";
import { EXPORTS, type ExportFormat } from "@/lib/exporters";

type Props = {
  total: number; visible: Item[]; stages: StageDef[]; now: number; tags: string[];
  filters: Filters; setFilters: (f: Filters) => void; sort: SortKey; setSort: (s: SortKey) => void;
  selected: string | null; onSelect: (id: string) => void;
  checked: Set<string>; setChecked: (s: Set<string>) => void; onLoad?: () => void; onAdd?: () => void;
  onBulkMove: (stage: string) => void; onBulkTag: (tag: string) => void; onBulkDelete: () => void; onBulkExport: (f: ExportFormat) => void; readOnly?: boolean;
};

export function BoardView(p: Props) {
  const { visible, stages, now, filters, setFilters, checked, setChecked } = p;
  const [tag, setTag] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [fmt, setFmt] = useState<ExportFormat>("csv");
  const f = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch });
  const toggle = (id: string) => { const n = new Set(checked); if (n.has(id)) n.delete(id); else n.add(id); setChecked(n); setConfirmDel(false); };
  const n = checked.size;

  if (!p.total) return (
    <Card className="flex flex-col items-center gap-3 py-14 text-center" data-testid="board-empty">
      <span className="grid size-14 place-items-center rounded-full border border-dashed border-border text-muted-foreground"><IconInbox className="size-7" /></span>
      <p className="font-display text-lg font-semibold">Your desk is clear</p>
      <p className="max-w-sm text-sm text-muted-foreground">No messages yet. Load the sample inbox, pick a dataset, import a file or paste your own. Each message gets a category, fields, a priority score and a draft reply.</p>
      {!p.readOnly && <div className="flex flex-wrap justify-center gap-2">{p.onLoad && <Button onClick={p.onLoad}>Load sample inbox</Button>}{p.onAdd && <Button variant="outline" onClick={p.onAdd}>Add your own</Button>}</div>}
    </Card>
  );
  return (
    <div className="space-y-3">
      <div role="search" aria-label="Search and filter" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-2">
          <label htmlFor="q" className="sr-only">Search messages</label>
          <input id="q" type="search" value={filters.q} onChange={(e) => f({ q: e.target.value })} placeholder="Search name, company, text… (press /)" className={field} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="f-stage" className="sr-only">Filter by stage</label>
          <select id="f-stage" value={filters.stage} onChange={(e) => f({ stage: e.target.value })} className={field}>
            <option value="all">All stages</option>
            {p.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-prio" className="sr-only">Filter by priority</label>
          <select id="f-prio" value={filters.priority} onChange={(e) => f({ priority: e.target.value as Filters["priority"] })} className={field}>
            <option value="all">Any priority</option>
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-tag" className="sr-only">Filter by tag</label>
          <select id="f-tag" value={filters.tag} onChange={(e) => f({ tag: e.target.value })} className={field}>
            <option value="all">Any tag</option>
            {p.tags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="f-sort" className="sr-only">Sort cards by</label>
          <select id="f-sort" value={p.sort} onChange={(e) => p.setSort(e.target.value as SortKey)} className={field}>
            <option value="priority">Sort: priority</option>
            <option value="due">Sort: due soonest</option>
            <option value="newest">Sort: newest</option>
          </select>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm sm:col-span-1"><input type="checkbox" className="size-5" checked={filters.overdue} onChange={(e) => f({ overdue: e.target.checked })} />Overdue only</label>
        <div className="flex items-center gap-3 text-sm text-muted-foreground sm:col-span-2 lg:col-span-5">
          <span role="status">Showing {visible.length} of {p.total}</span>
          {hasFilters(filters) && <Button variant="ghost" onClick={() => setFilters(NO_FILTERS)}>Clear filters</Button>}
          <Button variant="ghost" onClick={() => setChecked(new Set(visible.map((i) => i.lead.id)))} disabled={!visible.length}>Select all shown</Button>
        </div>
      </div>

      {n > 0 && (
        <section aria-label="Bulk actions" className="space-y-2 rounded-xl border border-primary/50 bg-primary/5 p-3">
          <p className="text-sm font-semibold" role="status">{n} selected{p.readOnly ? " · Viewer: read only, export only" : ""}</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="b-move" className="sr-only">Move selected to stage</label>
              <select id="b-move" disabled={p.readOnly} value="" onChange={(e) => { if (e.target.value) p.onBulkMove(e.target.value); }} className={field}>
                <option value="">Move selected to…</option>
                {stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (tag.trim()) { p.onBulkTag(tag); setTag(""); } }}>
              <label htmlFor="b-tag" className="sr-only">Tag to add to selected</label>
              <input id="b-tag" disabled={p.readOnly} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Tag…" className={field} maxLength={24} />
              <Button type="submit" variant="outline" disabled={!tag.trim() || p.readOnly}>Add tag</Button>
            </form>
            <div className="flex gap-2">
              <label htmlFor="b-fmt" className="sr-only">Export format for selected</label>
              <select id="b-fmt" value={fmt} onChange={(e) => setFmt(e.target.value as ExportFormat)} className={field}>
                {(Object.keys(EXPORTS) as ExportFormat[]).map((k) => <option key={k} value={k}>{EXPORTS[k].label.replace("Download ", "")}</option>)}
              </select>
              <Button variant="outline" onClick={() => p.onBulkExport(fmt)}>Export selected</Button>
            </div>
            <div className="flex gap-2">
              {confirmDel ? (
                <>
                  <Button className="bg-red-700 text-white hover:bg-red-800" onClick={() => { p.onBulkDelete(); setConfirmDel(false); }}>Confirm delete {n}</Button>
                  <Button variant="ghost" onClick={() => setConfirmDel(false)}>Cancel</Button>
                </>
              ) : <Button variant="outline" disabled={p.readOnly} onClick={() => setConfirmDel(true)}>Delete selected</Button>}
              <Button variant="ghost" onClick={() => { setChecked(new Set()); setConfirmDel(false); }}>Clear selection</Button>
            </div>
          </div>
        </section>
      )}

      {!visible.length ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center" data-testid="board-empty">
          <span className="grid size-14 place-items-center rounded-full border border-dashed border-border text-muted-foreground"><IconInbox className="size-7" /></span>
          <p className="font-display text-lg font-semibold">No match</p><p className="text-sm text-muted-foreground">No items match these filters. Clear a filter to see the board again.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Pipeline board">
          {stages.map((st) => {
            const col = visible.filter((i) => i.stage === st.id);
            return (
              <section key={st.id} aria-labelledby={`col-${st.id}`} className="rounded-xl border border-dashed border-border bg-muted/40 p-2">
                <h2 id={`col-${st.id}`} className="px-2 py-1 font-mono text-xs font-medium uppercase tracking-[0.12em]">{st.label} <span className="text-muted-foreground">{String(col.length).padStart(2, "0")}</span></h2>
                <ul className="space-y-2">
                  {col.map((i) => {
                    const over = isOverdue(i, stages, now);
                    const nm = i.analysis.fields.name ?? "Unknown sender";
                    return (
                      <li key={i.lead.id} className="flex items-stretch gap-1">
                        <label className="flex min-w-11 items-center justify-center">
                          <input type="checkbox" className="size-5" checked={checked.has(i.lead.id)} onChange={() => toggle(i.lead.id)} aria-label={`Select ${nm}`} />
                        </label>
                        <button onClick={() => p.onSelect(i.lead.id)} aria-pressed={p.selected === i.lead.id} data-card={i.lead.id} style={{ ["--ticket" as string]: i.score >= 70 ? "var(--signal)" : i.score >= 40 ? "#d9a21b" : "var(--border)" }}
                          className={cn("min-h-11 w-full min-w-0 rounded-lg border bg-card p-3 ticket text-left text-sm hover:border-foreground/40", p.selected === i.lead.id ? "border-primary ring-2 ring-ring/40" : "border-border")}>
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium">{nm}</span>
                            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", prioClass(i.score))}>{priorityLabel(i.score)} · {i.score}</span>
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">{i.analysis.category.replace("_", " ")}{i.analysis.fields.company ? ` · ${i.analysis.fields.company}` : ""}</span>
                          <span className="mt-1 line-clamp-2 block text-xs">{i.analysis.summary}</span>
                          <span className="mt-2 flex flex-wrap items-center gap-1">
                            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", over ? "bg-red-500/15 text-red-700 dark:text-red-300" : "bg-muted text-muted-foreground")}>{over ? <IconAlert className="mr-1 inline size-3.5 align-text-bottom" /> : null}{dueLabel(i, stages, now)}</span>
                            {i.tags.map((t) => <span key={t} className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">#{t}</span>)}
                            {i.assignee && <span className="text-xs text-muted-foreground">→ {i.assignee}</span>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
