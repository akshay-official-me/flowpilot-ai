"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { ItemDetail } from "@/components/app/item-detail";
import { useToast } from "@/components/app/toast";
import { Intake } from "@/components/intake";
import { IconInbox } from "@/components/kit/icons";
import { Button } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import { addTag, allTags, filterItems, isOverdue, NO_FILTERS, pendingItems, sortItems, type Filters, type SortKey } from "@/lib/pipeline";
import { useCanEdit } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";
import { ResponseClock } from "./clock";
import { Modal } from "./dialog";
import { SetupPill } from "./setup-pill";
import { Strip } from "./strip";
import { BulkBar, Toolbar } from "./toolbar";

/** The home screen is the work itself: every message as a strip, in its bay, against the response clock. */
export function Bay() {
  const w = useWorkspace();
  const can = useCanEdit();
  const { items, stages, b, ai } = w;
  const now = b.now;
  const { toast } = useToast();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortKey>("priority");
  const [cursor, setCursor] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [add, setAdd] = useState(false);
  const [tab, setTab] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const visible = useMemo(() => sortItems(filterItems(items, filters, stages, now), sort), [items, filters, stages, now, sort]);
  const flat = useMemo(() => stages.flatMap((s) => visible.filter((i) => i.stage === s.id)), [stages, visible]);
  const scope = checked.size ? items.filter((i) => checked.has(i.lead.id)) : visible;
  const waiting = pendingItems(items).length;
  const late = items.filter((i) => isOverdue(i, stages, now)).length;
  const mobileTab = stages.some((s) => s.id === tab) ? tab! : stages[0]?.id;

  const open = useCallback((id: string) => { setCursor(id); setOpenId(id); }, []);
  const toggle = useCallback((id: string) => setChecked((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const move = (ids: string[], stage: string) => {
    if (!can) return;
    const go = () => w.move(ids, stage);
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) go();
    else document.startViewTransition(() => flushSync(go));
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect -- open the add dialog when arriving via #import
  useEffect(() => { if (location.hash === "#import") { setAdd(true); history.replaceState(null, "", location.pathname); } }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.("input,textarea,select,dialog:not([data-drawer]),[contenteditable=true]")) return;
      const cur = openId ?? cursor;
      const idx = cur ? flat.findIndex((i) => i.lead.id === cur) : -1;
      if (e.key === "j" || e.key === "k") {
        if (!flat.length) return;
        const next = flat[Math.min(flat.length - 1, Math.max(0, idx + (e.key === "j" ? 1 : -1)))];
        setCursor(next.lead.id); setTab(next.stage);
        if (openId) setOpenId(next.lead.id); else setTimeout(() => document.querySelector<HTMLElement>(`[data-card="${next.lead.id}"]`)?.focus(), 0);
      } else if (e.key === "[" || e.key === "]") { const it = items.find((i) => i.lead.id === cur); if (!it) return; const s = stages[stages.findIndex((x) => x.id === it.stage) + (e.key === "]" ? 1 : -1)]; if (s) { setTab(s.id); move([it.lead.id], s.id); } }
      else if (e.key === "x" && cur) toggle(cur);
      else if (e.key === "e") w.exportItems("csv", scope);
      else if (e.key === "n" && can && !openId) { e.preventDefault(); setAdd(true); setTimeout(() => document.getElementById("txt")?.focus(), 50); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  const readout: [string, number, string, string][] = [["messages", items.length, "text-foreground", "count-messages"], ["need clearance", waiting, waiting ? "text-warn" : "text-accent", "count-waiting"], ["overdue", late, late ? "text-signal" : "text-accent", "count-overdue"]];
  const openItem = items.find((i) => i.lead.id === openId);

  return (
    <div className="flex flex-col gap-3 sm:gap-4 [&>*]:min-w-0">
      <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:items-end sm:gap-x-6 sm:gap-y-3">
        <div className="contents sm:flex sm:flex-wrap sm:items-end sm:gap-x-6 sm:gap-y-2">
          <h1 className="font-display text-3xl font-bold uppercase leading-none sm:text-5xl">Strip bay</h1>
          <dl className="flex flex-wrap items-end gap-x-4 gap-y-1 max-sm:order-last max-sm:w-full sm:gap-x-5">{readout.map(([l, n, c, id]) => <div key={id} className="flex items-baseline gap-1.5"><dt className="kicker order-2 max-sm:!tracking-normal">{l}</dt><dd data-testid={id} className={cn("num text-2xl font-bold leading-none sm:text-3xl", c)}>{n}</dd></div>)}</dl>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SetupPill />
          {waiting > 0 && <Link href="/workspace/approvals/" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:border-foreground/40 max-sm:hidden">Open clearance →</Link>}
          {can ? <Button onClick={() => setAdd(true)} className="whitespace-nowrap"><span>+ Add<span className="max-sm:sr-only">{" "}messages</span></span></Button> : <p className="text-sm text-muted-foreground">Viewer: read only</p>}
        </div>
      </div>

      {!items.length ? (
        <div data-testid="board-empty" className="radar-grid rise rounded-xl border-2 border-dashed border-border bg-bay px-5 py-14 text-center">
          <IconInbox className="mx-auto size-10 text-muted-foreground" />
          <h2 className="font-display mt-3 text-3xl font-bold uppercase">The bay is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Each message you add becomes a strip with a category, extracted fields, a priority score and a draft reply that waits for your clearance.</p>
          {can && <div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={() => void w.loadSamples()} disabled={w.busy}>Load sample inbox</Button><Button variant="outline" onClick={() => setAdd(true)}>Add your own</Button></div>}
        </div>
      ) : (<>
        {/* On phones the strips come first; the clock follows the bay. */}
        <div className="max-md:order-last"><ResponseClock items={visible} stages={stages} now={now} cursor={cursor} onOpen={open} /></div>
        <Toolbar total={items.length} shown={visible.length} stages={stages} tags={allTags(items)} filters={filters} setFilters={setFilters} sort={sort} setSort={setSort} onSelectAll={() => setChecked(new Set(visible.map((i) => i.lead.id)))} />
        {checked.size > 0 && <div className="sticky top-[4.5rem] z-20"><BulkBar n={checked.size} stages={stages} readOnly={!can} onMove={(s) => move([...checked], s)} onTag={(t) => { if (can) b.mutate([...checked], (i, tm) => addTag(i, t, tm)); }}
          onDelete={() => { if (!can) return; const n = checked.size; b.remove([...checked]); setChecked(new Set()); setCursor(null); toast(`Deleted ${n} item(s).`); }} onExport={(f) => w.exportItems(f, scope)} onClear={() => setChecked(new Set())} /></div>}
        {!visible.length ? (
          <div data-testid="board-empty" className="rounded-xl border-2 border-dashed border-border bg-bay px-5 py-12 text-center"><p className="font-display text-2xl font-bold uppercase">No match</p><p className="mt-1 text-sm text-muted-foreground">No strips match these filters.</p><Button variant="outline" className="mt-4" onClick={() => setFilters(NO_FILTERS)}>Show all strips</Button></div>
        ) : (<>
          <div role="group" aria-label="Show bay" className="flex gap-1 overflow-x-auto md:hidden">{stages.map((s) => <button key={s.id} type="button" aria-pressed={mobileTab === s.id} onClick={() => setTab(s.id)} className={cn("font-display flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2 text-base font-semibold uppercase", mobileTab === s.id ? "border-foreground bg-foreground text-background" : "border-border bg-card")}>{s.label}<span className="num">{visible.filter((i) => i.stage === s.id).length}</span></button>)}</div>
          <div aria-label="Pipeline board" role="group" className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(16.5rem,1fr))]">
            {stages.map((st, k) => {
              const col = visible.filter((i) => i.stage === st.id);
              return (
                <section key={st.id} aria-labelledby={`col-${st.id}`} onDragOver={(e) => { if (can) { e.preventDefault(); setOver(st.id); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
                  onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/plain"); if (items.some((i) => i.lead.id === id)) move(checked.has(id) ? [...checked] : [id], st.id); }}
                  className={cn("min-w-0 rounded-xl bg-bay p-2 outline-2 outline-transparent transition-[outline-color] md:block", mobileTab !== st.id && "hidden", over === st.id && "!outline-primary")}>
                  <h2 id={`col-${st.id}`} className="font-display flex items-center gap-2 px-1 pb-2 pt-0.5 text-lg font-semibold uppercase tracking-wide max-md:sr-only"><span aria-hidden className="num rounded-sm bg-foreground px-1.5 text-sm leading-5 text-background">{String(k + 1).padStart(2, "0")}</span>{st.label}<span className="num ml-auto text-2xl font-bold leading-none" data-testid={`bay-count-${st.id}`}>{col.length}</span></h2>
                  {col.length ? <ul className="space-y-2">{col.map((i) => <Strip key={i.lead.id} item={i} stages={stages} now={now} on={cursor === i.lead.id} checked={checked.has(i.lead.id)} canDrag={can} onOpen={open} onToggle={toggle} />)}</ul>
                    : <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">{can ? "Drop a strip here" : "Nothing in this bay"}</p>}
                </section>
              );
            })}
          </div>
          <p className="hidden font-mono text-[11px] text-muted-foreground md:block">Drag a strip between bays, or use <kbd>j</kbd>/<kbd>k</kbd> to step, <kbd>[</kbd> <kbd>]</kbd> to move, <kbd>x</kbd> to tick, <kbd>?</kbd> for all keys.</p>
        </>)}
      </>)}

      {add && can && (
        <Modal className="sheet" label="Add messages" onClose={() => setAdd(false)}>
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2"><h2 className="font-display text-2xl font-bold uppercase">Add messages</h2><Button variant="ghost" onClick={() => setAdd(false)}>Close</Button></div>
          <Intake busy={w.busy} demo={!ai.config} byokNoKey={ai.mode === "byok" && !ai.config} sampleCount={w.sampleLeft} onSamples={() => { setAdd(false); void w.loadSamples(); }} onDataset={(id) => { setAdd(false); void w.loadDataset(id); }} onImport={(m, f) => { setAdd(false); void w.importMessages(m, f); }} onError={w.err} onNote={w.ok} />
        </Modal>
      )}
      {openItem && (
        <Modal className="drawer" drawer label={`Strip: ${openItem.analysis.fields.name ?? "Unknown sender"}`} onClose={() => setOpenId(null)}>
          <div className="p-3 sm:p-4">
            <p className="mb-2 flex justify-end"><Link className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline" href={`/workspace/inbox/item/?id=${encodeURIComponent(openItem.lead.id)}`}>Open as full page</Link></p>
            <ItemDetail id={openItem.lead.id} onClose={() => setOpenId(null)} />
          </div>
        </Modal>
      )}
    </div>
  );
}
