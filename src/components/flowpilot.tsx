"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApprovalsView } from "@/components/approvals-view";
import { EvalsView } from "@/components/evals-view";
import { AnalyticsView } from "@/components/analytics-view";
import { AutomationView } from "@/components/automation-view";
import { BoardView } from "@/components/board";
import { Detail } from "@/components/detail";
import { HelpDialog } from "@/components/help-dialog";
import { IntegrationsView } from "@/components/integrations-view";
import { Intake } from "@/components/intake";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { Button } from "@/components/kit/ui";
import { cn } from "@/lib/cn";
import { DATASETS } from "@/lib/datasets";
import { demoAnalyze } from "@/lib/demo";
import { downloadText, EXPORTS, renderExport, type ExportFormat } from "@/lib/exporters";
import { analyzeWithAI, ANALYSIS_SCHEMA, scorePriority, sendWebhook, validateWebhookUrl, type Item, type Lead, type WebhookFormat } from "@/lib/flow";
import type { Imported } from "@/lib/inbox";
import { useAISettings } from "@/lib/ai-settings";
import { addTag, allTags, applyRules, applyStageEdit, approveItem, assign, draftChanged, filterItems, logActivity, makeItem, moveItem, NO_FILTERS, pendingItems, recalcDue, rejectItem, releasable, removeTag, reopenItem, setDue, sortItems, type Filters, type Rule, type SortKey, type StageDraft, type Sla } from "@/lib/pipeline";
import { aiReply, templateReply, type Tone } from "@/lib/reply";
import { SAMPLE_LEADS } from "@/lib/samples";
import type { Delivery } from "@/lib/store";
import { useBoard } from "@/lib/use-board";

const VIEWS = [["board", "Board"], ["analytics", "Analytics"], ["automation", "Automation"], ["integrations", "Integrations"], ["approvals", "Approvals"], ["evals", "Evals"]] as const;
type View = (typeof VIEWS)[number][0];
/** Sample timestamps are generated: hours since arrival, so SLA badges and analytics have something to show. */
const SEED_AGES = [2, 9, 6, 30, 50, 100, 14, 75];
const SHORTCUT_KEY = "flowpilot:shortcuts";

export function FlowPilot() {
  const ai = useAISettings();
  const b = useBoard();
  const { items, stages, now } = b;
  const [view, setView] = useState<View>("board");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [sort, setSort] = useState<SortKey>("priority");
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [busyReply, setBusyReply] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [hook, setHook] = useState("");
  const [sending, setSending] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [shortcuts, setShortcutsState] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const idSeq = useRef(0);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved preference once after mount
  useEffect(() => { try { if (localStorage.getItem(SHORTCUT_KEY) === "off") setShortcutsState(false); } catch { /* ignore */ } }, []);
  const setShortcuts = (v: boolean) => { setShortcutsState(v); try { localStorage.setItem(SHORTCUT_KEY, v ? "on" : "off"); } catch { /* ignore */ } };

  const visible = useMemo(() => sortItems(filterItems(items, filters, stages, now), sort), [items, filters, stages, now, sort]);
  const flat = useMemo(() => stages.flatMap((s) => visible.filter((i) => i.stage === s.id)), [stages, visible]);
  const sel = items.find((i) => i.lead.id === selected) ?? null;
  const ok = (text: string) => setMsg({ kind: "ok", text });
  const err = (text: string) => setMsg({ kind: "err", text });

  // ---------- analysis ----------
  const analyze = async (leads: Lead[], firstStage?: string) => {
    setBusy(true); setMsg(null);
    let failed = 0, lastErr = "";
    for (const [k, lead] of leads.entries()) {
      try {
        const t = Date.now(), ageHours = lead.receivedAt ? undefined : leads.length > 1 ? SEED_AGES[k % SEED_AGES.length] : 0;
        let item: Item;
        if (ai.config) {
          const analysis = await analyzeWithAI(ai.config, lead);
          item = makeItem(lead, analysis, scorePriority(analysis), "ai", { now: t, ageHours, sla: b.sla, stage: firstStage });
        } else {
          const d = demoAnalyze(lead);
          item = makeItem(lead, d.analysis, scorePriority(d.analysis), d.mode, { now: t, ageHours, sla: b.sla, stage: firstStage });
        }
        b.upsert([item]);
      } catch (e) { failed++; lastErr = (e as Error).message; }
    }
    setBusy(false);
    setMsg(failed ? { kind: "err", text: `${failed} message(s) failed: ${lastErr}` } : { kind: "ok", text: `Analyzed ${leads.length} message(s).` });
  };
  const loadSamples = () => void analyze(SAMPLE_LEADS.filter((l) => !items.some((i) => i.lead.id === l.id)));
  const loadDataset = (id: string) => {
    const ds = DATASETS.find((d) => d.id === id)!;
    const fresh = ds.leads.filter((l) => !items.some((i) => i.lead.id === l.id));
    if (!fresh.length) return ok(`${ds.name} is already on the board.`);
    let first: string | undefined = stages[0]?.id;
    if (!items.length && ds.stages) { b.patch((s) => ({ ...s, stages: ds.stages!, rules: ds.rules ?? s.rules })); first = ds.stages[0].id; }
    void analyze(fresh, first).then(() => setView("board"));
  };
  const importMessages = (ms: Imported[], fallback: Lead["source"]) => {
    const base = Date.now().toString(36);
    void analyze(ms.map((m) => ({ id: `m-${base}-${++idSeq.current}`, source: m.source ?? fallback, text: m.text, receivedAt: m.receivedAt })));
  };

  // ---------- item actions ----------
  const move = useCallback((ids: string[], stage: string) => b.mutate(ids, (i, t) => moveItem(i, stage, stages, t)), [b, stages]);
  const generate = async (tone: Tone) => {
    if (!sel) return;
    setBusyReply(true);
    try {
      const text = ai.config ? await aiReply(ai.config, sel, tone) : templateReply(sel, tone);
      b.mutate([sel.lead.id], (i, t) => logActivity(draftChanged({ ...i, analysis: { ...i.analysis, reply: text } }, t), t, `Draft reply generated (${tone}, ${ai.config ? "AI" : "template"})`));
    } catch (e) { err((e as Error).message); }
    setBusyReply(false);
  };
  const selection = checked.size ? items.filter((i) => checked.has(i.lead.id)) : items;
  /** Human-in-the-loop: only approved items can leave the app. */
  const scope = releasable(selection);
  const held = selection.length - scope.length;
  const scopeLabel = `${checked.size ? "selected" : "all"} approved item(s) (${scope.length})`;
  const exportItems = (fmt: ExportFormat, list: Item[]) => {
    const out = releasable(list);
    if (!out.length) return err(list.length ? "Nothing exported: no approved items in that selection. Approve them in the Approvals tab first." : "Nothing to export.");
    const e = EXPORTS[fmt];
    downloadText(e.file, e.mime, renderExport(fmt, out, stages));
    if (out.length < list.length) ok(`Exported ${out.length} approved item(s); ${list.length - out.length} held back awaiting approval.`);
  };

  // ---------- webhooks ----------
  const deliver = async (url: string, fmt: WebhookFormat, list: Item[], retryId?: string) => {
    let host: string;
    try { host = validateWebhookUrl(url).host; } catch (e) { return err((e as Error).message); }
    list = releasable(list);
    if (!list.length) return err("Nothing sent: no approved items. Approve them in the Approvals tab first.");
    setSending(true); setMsg(null);
    const prev = b.deliveries.find((d) => d.id === retryId);
    let entry: Delivery;
    try {
      const r = await sendWebhook(url, list, fmt, fetch, { retries: 2, delayMs: 300 });
      entry = { id: retryId ?? `w-${Date.now().toString(36)}`, at: Date.now(), host, format: fmt, itemIds: list.map((i) => i.lead.id), status: "sent", attempts: (prev?.attempts ?? 0) + r.attempts };
      ok(fmt === "discord" ? "Delivered: the endpoint accepted the request." : "Request sent. Browsers hide the response from cross-origin hooks, so check your Slack/Teams/Zapier/n8n side to confirm delivery.");
      b.mutate(entry.itemIds, (i, t) => logActivity(i, t, `Sent to ${host} (${fmt})`));
    } catch (e) {
      entry = { id: retryId ?? `w-${Date.now().toString(36)}`, at: Date.now(), host, format: fmt, itemIds: list.map((i) => i.lead.id), status: "failed", attempts: (prev?.attempts ?? 0) + ((e as { attempts?: number }).attempts ?? 1), error: (e as Error).message };
      err(`Delivery failed after ${(e as { attempts?: number }).attempts ?? 1} attempt(s): ${(e as Error).message} Use Retry in the delivery log.`);
    }
    b.patch((s) => ({ ...s, deliveries: [entry, ...s.deliveries.filter((d) => d.id !== entry.id)].slice(0, 50) }));
    setSending(false);
  };
  const retry = (id: string) => {
    const d = b.deliveries.find((x) => x.id === id);
    if (!d) return;
    let host = "";
    try { host = validateWebhookUrl(hook).host; } catch { return err("Enter the webhook URL above to retry (it is never saved)."); }
    if (host !== d.host) return err(`The URL above points to ${host}, but this delivery went to ${d.host}. Enter that endpoint to retry.`);
    void deliver(hook, d.format, items.filter((i) => d.itemIds.includes(i.lead.id)), id);
  };

  // ---------- automation ----------
  const saveStages = (draft: StageDraft[]): string | null => {
    const r = applyStageEdit(stages, items, b.rules, draft, Date.now());
    if ("error" in r) return r.error;
    b.patch((s) => ({ ...s, ...r }));
    ok("Stages saved.");
    setFilters((f) => (f.stage !== "all" && !r.stages.some((x) => x.id === f.stage) ? { ...f, stage: "all" } : f));
    return null;
  };
  const runRules = () => { b.patch((s) => { const t = Date.now(); return { ...s, items: s.items.map((i) => applyRules(i, s.rules, s.stages, t)) }; }); ok("Rules applied to all items."); };
  const setSla = (sla: Sla) => { b.patch((s) => ({ ...s, sla })); ok("SLA saved. It applies to new items."); };
  const recalc = () => { b.patch((s) => ({ ...s, items: recalcDue(s.items, s.sla, s.stages, Date.now()) })); ok("Due dates recalculated for open items."); };

  // ---------- shortcuts ----------
  const key = useRef<(e: KeyboardEvent) => void>(() => {});
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !shortcuts) return;
    if ((e.target as HTMLElement).closest("input,textarea,select,dialog,[contenteditable=true]")) return;
    const idx = sel ? flat.findIndex((i) => i.lead.id === sel.lead.id) : -1;
    const focusLater = (id: string) => { e.preventDefault(); setTimeout(() => document.getElementById(id)?.focus(), 0); };
    switch (e.key) {
      case "?": e.preventDefault(); setHelpOpen(true); break;
      case "/": setView("board"); focusLater("q"); break;
      case "n": focusLater("txt"); break;
      case "1": case "2": case "3": case "4": case "5": case "6": setView(VIEWS[Number(e.key) - 1][0]); break;
      case "j": case "k": { if (!flat.length) break; const n = flat[Math.min(flat.length - 1, Math.max(0, idx + (e.key === "j" ? 1 : -1)))]; setSelected(n.lead.id); setView("board"); setTimeout(() => document.querySelector(`[data-card="${n.lead.id}"]`)?.scrollIntoView({ block: "nearest" }), 0); break; }
      case "[": case "]": { if (!sel) break; const si = stages.findIndex((s) => s.id === sel.stage) + (e.key === "]" ? 1 : -1); if (stages[si]) move([sel.lead.id], stages[si].id); break; }
      case "x": if (sel) { const n = new Set(checked); if (n.has(sel.lead.id)) n.delete(sel.lead.id); else n.add(sel.lead.id); setChecked(n); } break;
      case "e": exportItems("csv", scope); break;
    }
  };
  useEffect(() => { key.current = onKey; });
  useEffect(() => { const h = (e: KeyboardEvent) => key.current(e); window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">An AI agent that triages your inbox for you</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Stop spending hours reading and sorting enquiries by hand. Paste or import leads and support emails; the AI agent classifies each one, extracts structured fields, scores priority and drafts a reply. Work them on a board with SLA timers, rules and analytics, then export to Notion or Airtable or push to Slack, Discord or Teams.
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Saved in this browser only. No account, no server.</span>
          <Button variant="ghost" onClick={() => setHelpOpen(true)} aria-keyshortcuts="?">Keyboard shortcuts (?)</Button>
          {confirmReset
            ? <><Button className="bg-red-700 text-white hover:bg-red-800" onClick={() => { b.reset(); setSelected(null); setChecked(new Set()); setFilters(NO_FILTERS); setConfirmReset(false); ok("Board and saved data cleared."); }}>Confirm: erase board</Button><Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button></>
            : <Button variant="ghost" onClick={() => setConfirmReset(true)}>Reset saved board</Button>}
        </p>
        {b.saveError && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">{b.saveError}</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-4">
          <AIModePanel />
          <Intake busy={busy} demo={!ai.config} byokNoKey={ai.mode === "byok" && !ai.config} sampleCount={SAMPLE_LEADS.filter((l) => !items.some((i) => i.lead.id === l.id)).length} onSamples={loadSamples} onDataset={loadDataset} onImport={importMessages} onError={err} onNote={ok} />
        </div>

        <div className="min-w-0 space-y-4">
          <nav aria-label="Views" className="flex flex-wrap gap-2">
            {VIEWS.map(([id, label], k) => (
              <button key={id} onClick={() => setView(id)} aria-current={view === id ? "page" : undefined} aria-keyshortcuts={String(k + 1)}
                className={cn("min-h-11 rounded-lg border px-4 text-sm", view === id ? "border-primary bg-primary/10 font-semibold" : "border-border hover:bg-muted")}>{label}{id === "approvals" && pendingItems(items).length > 0 ? ` (${pendingItems(items).length})` : ""}</button>
            ))}
          </nav>
          <div aria-live="polite">
            {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={cn("rounded-lg border px-3 py-2 text-sm", msg.kind === "err" ? "border-red-500/40 bg-red-500/10" : "border-border bg-muted")}>{msg.text}</p>}
          </div>

          {view === "board" && (
            <>
              <BoardView total={items.length} visible={visible} stages={stages} now={now} tags={allTags(items)} filters={filters} setFilters={setFilters} sort={sort} setSort={setSort}
                selected={selected} onSelect={setSelected} checked={checked} setChecked={setChecked}
                onBulkMove={(s) => move([...checked], s)} onBulkTag={(t) => b.mutate([...checked], (i, tm) => addTag(i, t, tm))}
                onBulkDelete={() => { const n = checked.size; b.remove([...checked]); setChecked(new Set()); if (selected && checked.has(selected)) setSelected(null); ok(`Deleted ${n} item(s).`); }}
                onBulkExport={(f) => exportItems(f, scope)} />
              {sel && (
                <Detail item={sel} stages={stages} now={now} aiOn={!!ai.config} busyReply={busyReply} onClose={() => setSelected(null)}
                  onMove={(s) => move([sel.lead.id], s)} onGenerate={(t) => void generate(t)}
                  onReply={(r) => b.mutate([sel.lead.id], (i, t) => draftChanged({ ...i, analysis: { ...i.analysis, reply: r } }, t))}
                  onCopied={() => b.mutate([sel.lead.id], (i, t) => logActivity(i, t, "Reply copied to clipboard"))}
                  onDue={(d) => b.mutate([sel.lead.id], (i, t) => setDue(i, d, t))} onAssign={(a) => b.mutate([sel.lead.id], (i, t) => assign(i, a, t))}
                  onAddTag={(t) => b.mutate([sel.lead.id], (i, tm) => addTag(i, t, tm))} onRemoveTag={(t) => b.mutate([sel.lead.id], (i, tm) => removeTag(i, t, tm))} />
              )}
            </>
          )}
          {view === "approvals" && <ApprovalsView items={items} onApprove={(id, r) => { b.mutate([id], (i, t) => approveItem(i, t, r)); ok(r ? "Approved with your edit." : "Approved."); }} onReject={(id, why) => { b.mutate([id], (i, t) => rejectItem(i, t, why)); ok("Rejected. It stays in the audit log and will not be exported or sent."); }} onReopen={(id) => b.mutate([id], (i, t) => reopenItem(i, t))} onOpen={(id) => { setSelected(id); setView("board"); }} />}
          {view === "evals" && <EvalsView config={ai.config} />}
          {view === "analytics" && <AnalyticsView items={items} stages={stages} now={now} />}
          {view === "automation" && <AutomationView key={stages.map((s) => s.id + s.label).join("|")} stages={stages} rules={b.rules} sla={b.sla} itemCount={items.length} onStages={saveStages} onRules={(r: Rule[]) => b.setRules(r)} onSla={setSla} onRecalc={recalc} onRunRules={runRules} />}
          {view === "integrations" && (
            <IntegrationsView scope={scope} scopeLabel={scopeLabel} held={held} hook={hook} setHook={setHook} fmt={b.hookFormat} setFmt={(f) => b.patch((s) => ({ ...s, hookFormat: f }))}
              deliveries={b.deliveries} sending={sending} onExport={(f) => exportItems(f, scope)} onSend={() => void deliver(hook, b.hookFormat, scope)} onRetry={retry}
              onClearLog={() => b.patch((s) => ({ ...s, deliveries: [] }))} />
          )}
          <details className="rounded-xl border border-border bg-card p-4 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium">Output schema the AI must follow</summary>
            <pre tabIndex={0} aria-label="Output schema" className="mt-2 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(ANALYSIS_SCHEMA, null, 2)}</pre>
          </details>
        </div>
      </div>
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} enabled={shortcuts} setEnabled={setShortcuts} />
    </div>
  );
}
