"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BoardView } from "@/components/board";
import { ItemDetail } from "@/components/app/item-detail";
import { useToast } from "@/components/app/toast";
import { Intake } from "@/components/intake";
import { PageHeader } from "@/components/kit/ui2";
import { addTag, allTags, filterItems, NO_FILTERS, sortItems, type Filters, type SortKey, addTag as _a } from "@/lib/pipeline";
import { useCanEdit } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";
void _a;

export default function InboxPage() {
  const w = useWorkspace();
  const can = useCanEdit();
  const { items, stages, b, ai } = w;
  const { toast } = useToast();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortKey>("priority");
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [add, setAdd] = useState(false);
  const visible = useMemo(() => sortItems(filterItems(items, filters, stages, b.now), sort), [items, filters, stages, b.now, sort]);
  const flat = useMemo(() => stages.flatMap((s) => visible.filter((i) => i.stage === s.id)), [stages, visible]);
  const scope = checked.size ? items.filter((i) => checked.has(i.lead.id)) : visible;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- open the add panel when arriving via #import
  useEffect(() => { if (location.hash === "#import") setAdd(true); }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input,textarea,select,dialog,[contenteditable=true]")) return;
      const idx = selected ? flat.findIndex((i) => i.lead.id === selected) : -1;
      if (e.key === "j" || e.key === "k") { if (!flat.length) return; setSelected(flat[Math.min(flat.length - 1, Math.max(0, idx + (e.key === "j" ? 1 : -1)))].lead.id); }
      else if (e.key === "[" || e.key === "]") { const it = items.find((i) => i.lead.id === selected); if (!it) return; const s = stages[stages.findIndex((x) => x.id === it.stage) + (e.key === "]" ? 1 : -1)]; if (s) w.move([it.lead.id], s.id); }
      else if (e.key === "x" && selected) { const n = new Set(checked); if (n.has(selected)) n.delete(selected); else n.add(selected); setChecked(n); }
      else if (e.key === "e") w.exportItems("csv", scope);
      else if (e.key === "n" && can) { setAdd(true); setTimeout(() => document.getElementById("txt")?.focus(), 50); }
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Inbox" sub="Every message is classified, scored and drafted. Nothing leaves until you approve it." actions={!can ? <p className="text-sm text-muted-foreground">Viewer: read only</p> : <button type="button" onClick={() => setAdd(!add)} aria-expanded={add} className="min-h-11 rounded-lg border border-foreground/25 bg-card px-3 text-sm font-medium hover:bg-muted">{add ? "Hide add messages" : "Add messages"}</button>} />
      {add && can && <Intake busy={w.busy} demo={!ai.config} byokNoKey={ai.mode === "byok" && !ai.config} sampleCount={w.sampleLeft} onSamples={() => void w.loadSamples()} onDataset={(id) => void w.loadDataset(id)} onImport={(m, f) => void w.importMessages(m, f)} onError={w.err} onNote={w.ok} />}
      <BoardView readOnly={!can} onLoad={() => void w.loadSamples()} onAdd={() => setAdd(true)} total={items.length} visible={visible} stages={stages} now={b.now} tags={allTags(items)} filters={filters} setFilters={setFilters} sort={sort} setSort={setSort}
        selected={selected} onSelect={setSelected} checked={checked} setChecked={setChecked}
        onBulkMove={(s) => { if (can) w.move([...checked], s); }} onBulkTag={(t) => { if (can) b.mutate([...checked], (i, tm) => addTag(i, t, tm)); }}
        onBulkDelete={() => { if (!can) return; const n = checked.size; b.remove([...checked]); setChecked(new Set()); setSelected(null); toast(`Deleted ${n} item(s).`); }}
        onBulkExport={(f) => w.exportItems(f, scope)} />
      {selected && <div className="space-y-2"><p className="text-right"><Link className="inline-flex min-h-11 items-center text-sm font-medium underline" href={`/workspace/inbox/item/?id=${encodeURIComponent(selected)}`}>Open as full page</Link></p><ItemDetail id={selected} onClose={() => setSelected(null)} /></div>}
    </div>
  );
}
