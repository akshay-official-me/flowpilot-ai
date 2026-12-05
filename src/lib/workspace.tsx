"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/components/app/toast";
import { useAISettings } from "@/lib/ai-settings";
import { DATASETS } from "@/lib/datasets";
import { demoAnalyze } from "@/lib/demo";
import { downloadText, EXPORTS, renderExport, type ExportFormat } from "@/lib/exporters";
import { analyzeWithAI, scorePriority, sendWebhook, validateWebhookUrl, type Item, type Lead, type WebhookFormat } from "@/lib/flow";
import type { Imported } from "@/lib/inbox";
import { applyRules, applyStageEdit, approveItem, logActivity as itemLog, makeItem, moveItem, recalcDue, rejectItem, releasable, type Sla, type StageDraft, type Rule } from "@/lib/pipeline";
import { streamReply, templateReply, type Tone } from "@/lib/reply";
import { SAMPLE_LEADS } from "@/lib/samples";
import type { Delivery } from "@/lib/store";
import { buildTrace, lowestStep } from "@/lib/trace";
import { useBoard } from "@/lib/use-board";
import { logActivity, notify, recordRun, setOutcome, useWS } from "@/lib/ws";

/** Sample timestamps are generated: hours since arrival, so SLA badges and analytics have something to show. */
const SEED_AGES = [2, 9, 6, 30, 50, 100, 14, 75];
export type ModalState = null | { k: "help" };

function useFlowState() {
  const ai = useAISettings();
  const b = useBoard();
  const ws = useWS();
  const { toast } = useToast();
  const { items, stages } = b;
  const [busy, setBusy] = useState(false);
  const [busyReply, setBusyReply] = useState<string | null>(null);
  const [hook, setHook] = useState("");
  const [sending, setSending] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const idSeq = useRef(0);
  const abortReply = useRef<AbortController | null>(null);
  const ok = useCallback((t: string) => toast(t), [toast]);
  const err = useCallback((t: string) => toast(t, { tone: "error" }), [toast]);
  const trust = ws?.settings.trust ?? "ask";

  const analyze = async (leads: Lead[], firstStage?: string) => {
    setBusy(true);
    let failed = 0, lastErr = "", done = 0;
    for (const [k, lead] of leads.entries()) {
      try {
        const t = Date.now(), ageHours = lead.receivedAt ? undefined : leads.length > 1 ? SEED_AGES[k % SEED_AGES.length] : 0;
        let item: Item;
        const t0 = performance.now();
        if (ai.config) {
          const analysis = await analyzeWithAI(ai.config, lead);
          item = makeItem(lead, analysis, scorePriority(analysis), "ai", { now: t, ageHours, sla: b.sla, stage: firstStage });
        } else {
          const d = demoAnalyze(lead);
          item = makeItem(lead, d.analysis, scorePriority(d.analysis), d.mode, { now: t, ageHours, sla: b.sla, stage: firstStage });
        }
        // Trust setting: with "auto-high", an item whose weakest step has confidence >= 0.8 is approved by policy (logged as such). Default asks first.
        if (trust === "auto-high" && lowestStep(buildTrace(item)).confidence >= 0.8) item = itemLog(approveItem(item, t), t, "Auto-approved by workspace trust setting");
        b.upsert([item]);
        recordRun(item.analysis.category, item.analysis.signals.urgency, ai.config ? "byok" : "demo", Math.round(performance.now() - t0), lead.id);
        if (item.approval === "approved") setOutcome("approved");
        done++;
      } catch (e) { failed++; lastErr = (e as Error).message; }
    }
    setBusy(false);
    if (done) logActivity(`analyzed ${done} message${done === 1 ? "" : "s"}`, ai.config ? "with your model" : "in demo mode", "item");
    if (failed) err(`${failed} message(s) failed: ${lastErr}`); else ok(`Analyzed ${leads.length} message(s).`);
    return done;
  };
  const loadSamples = () => analyze(SAMPLE_LEADS.filter((l) => !items.some((i) => i.lead.id === l.id)));
  const loadDataset = async (id: string) => {
    const ds = DATASETS.find((d) => d.id === id)!;
    const fresh = ds.leads.filter((l) => !items.some((i) => i.lead.id === l.id));
    if (!fresh.length) { ok(`${ds.name} is already in the inbox.`); return 0; }
    let first: string | undefined = stages[0]?.id;
    if (!items.length && ds.stages) { b.patch((s) => ({ ...s, stages: ds.stages!, rules: ds.rules ?? s.rules })); first = ds.stages[0].id; }
    return analyze(fresh, first);
  };
  const importMessages = (ms: Imported[], fallback: Lead["source"]) => {
    const base = Date.now().toString(36);
    return analyze(ms.map((m) => ({ id: `m-${base}-${++idSeq.current}`, source: m.source ?? fallback, text: m.text, receivedAt: m.receivedAt })));
  };
  const move = useCallback((ids: string[], stage: string) => b.mutate(ids, (i, t) => moveItem(i, stage, stages, t)), [b, stages]);

  /** Streams a drafted reply into the item as it arrives (own key); templates are instant (demo). Stop keeps what has arrived. */
  const generate = async (id: string, tone: Tone) => {
    const item = items.find((i) => i.lead.id === id);
    if (!item) return;
    setBusyReply(id);
    const set = (reply: string, note?: string) => b.mutate([id], (i, t) => { const n = { ...i, analysis: { ...i.analysis, reply } }; return note ? itemLog(n, t, note) : n; });
    try {
      if (ai.config) {
        const ac = (abortReply.current = new AbortController());
        let last = "";
        try { for await (const part of streamReply(ai.config, item, tone, ac.signal)) { last = part; set(part); } }
        catch (e) { if (!ac.signal.aborted) throw e; }
        b.mutate([id], (i, t) => itemLog(draftChangedSafe(i, t), t, `Draft reply ${ac.signal.aborted ? "stopped" : "generated"} (${tone}, AI)`));
        void last;
      } else {
        const text = templateReply(item, tone);
        b.mutate([id], (i, t) => itemLog(draftChangedSafe({ ...i, analysis: { ...i.analysis, reply: text } }, t), t, `Draft reply generated (${tone}, template)`));
      }
    } catch (e) { err((e as Error).message); }
    abortReply.current = null; setBusyReply(null);
  };
  const stopReply = () => abortReply.current?.abort();

  const approve = (id: string, edited?: string) => {
    const it = items.find((i) => i.lead.id === id);
    b.mutate([id], (i, t) => approveItem(i, t, edited));
    setOutcome("approved");
    logActivity(edited ? "approved with an edit" : "approved a reply to", it?.analysis.fields.name ?? "an item", "approval");
    ok(edited ? "Approved with your edit." : "Approved.");
  };
  const reject = (id: string, why?: string) => {
    const it = items.find((i) => i.lead.id === id);
    b.mutate([id], (i, t) => rejectItem(i, t, why));
    setOutcome("rejected");
    logActivity("rejected a draft for", it?.analysis.fields.name ?? "an item", "approval");
    ok("Rejected.");
  };

  const exportItems = (fmt: ExportFormat, list: Item[]) => {
    const out = releasable(list);
    if (!out.length) { err(list.length ? "Nothing exported: no approved items in that selection. Approve them in Approvals first." : "Nothing to export."); return; }
    const e = EXPORTS[fmt];
    downloadText(e.file, e.mime, renderExport(fmt, out, stages));
    logActivity(`exported ${out.length} approved item${out.length === 1 ? "" : "s"} to`, e.label, "export");
    ok(out.length < list.length ? `Exported ${out.length} approved item(s); ${list.length - out.length} held back awaiting approval.` : `Exported ${out.length} item(s).`);
  };

  const deliver = async (url: string, fmt: WebhookFormat, list: Item[], retryId?: string) => {
    let host: string;
    try { host = validateWebhookUrl(url).host; } catch (e) { return err((e as Error).message); }
    list = releasable(list);
    if (!list.length) return err("Nothing sent: no approved items. Approve them in Approvals first.");
    setSending(true);
    const prev = b.deliveries.find((d) => d.id === retryId);
    let entry: Delivery;
    try {
      const r = await sendWebhook(url, list, fmt, fetch, { retries: 2, delayMs: 300 });
      entry = { id: retryId ?? `w-${Date.now().toString(36)}`, at: Date.now(), host, format: fmt, itemIds: list.map((i) => i.lead.id), status: "sent", attempts: (prev?.attempts ?? 0) + r.attempts };
      ok(fmt === "discord" ? "Delivered: the endpoint accepted the request." : "Request sent. Browsers hide the response from cross-origin hooks, so check the receiving side to confirm.");
      b.mutate(entry.itemIds, (i, t) => itemLog(i, t, `Sent to ${host} (${fmt})`));
      logActivity(`sent ${list.length} approved item${list.length === 1 ? "" : "s"} to`, `${host} (${fmt})`, "webhook");
    } catch (e) {
      entry = { id: retryId ?? `w-${Date.now().toString(36)}`, at: Date.now(), host, format: fmt, itemIds: list.map((i) => i.lead.id), status: "failed", attempts: (prev?.attempts ?? 0) + ((e as { attempts?: number }).attempts ?? 1), error: (e as Error).message };
      err(`Delivery failed after ${(e as { attempts?: number }).attempts ?? 1} attempt(s): ${(e as Error).message} Use Retry in the delivery log.`);
      notify("A webhook delivery failed", `${host}: ${(e as Error).message}`, "/workspace/integrations/");
    }
    b.patch((s) => ({ ...s, deliveries: [entry, ...s.deliveries.filter((d) => d.id !== entry.id)].slice(0, 50) }));
    setSending(false);
  };
  const retry = (id: string) => {
    const d = b.deliveries.find((x) => x.id === id);
    if (!d) return;
    let host = "";
    try { host = validateWebhookUrl(hook).host; } catch { return err("Enter the webhook URL to retry (it is never saved)."); }
    if (host !== d.host) return err(`The URL points to ${host}, but this delivery went to ${d.host}. Enter that endpoint to retry.`);
    void deliver(hook, d.format, items.filter((i) => d.itemIds.includes(i.lead.id)), id);
  };

  const saveStages = (draft: StageDraft[]): string | null => {
    const r = applyStageEdit(stages, items, b.rules, draft, Date.now());
    if ("error" in r) return r.error;
    b.patch((s) => ({ ...s, ...r }));
    logActivity("edited the pipeline stages", draft.map((d) => d.label).join(" → "), "rule");
    ok("Stages saved.");
    return null;
  };
  const saveRules = (r: Rule[]) => { b.setRules(r); logActivity("edited automation rules", `${r.filter((x) => x.enabled).length} enabled`, "rule"); };
  const runRules = () => { b.patch((s) => { const t = Date.now(); return { ...s, items: s.items.map((i) => applyRules(i, s.rules, s.stages, t)) }; }); logActivity("ran all rules on", `${items.length} items`, "rule"); ok("Rules applied to all items."); };
  const setSla = (sla: Sla) => { b.patch((s) => ({ ...s, sla })); logActivity("changed the SLA to", `${sla.high}h / ${sla.medium}h / ${sla.low}h`, "settings"); ok("SLA saved. It applies to new items."); };
  const recalc = () => { b.patch((s) => ({ ...s, items: recalcDue(s.items, s.sla, s.stages, Date.now()) })); ok("Due dates recalculated for open items."); };

  return { ai, b, items, stages, ready: b.hydrated && !!ws, busy, busyReply, hook, setHook, sending, modal, setModal, analyze, loadSamples, loadDataset, importMessages, move, generate, stopReply, approve, reject, exportItems, deliver, retry, saveStages, saveRules, runRules, setSla, recalc, ok, err, sampleLeft: SAMPLE_LEADS.filter((l) => !items.some((i) => i.lead.id === l.id)).length };
}
import { draftChanged } from "@/lib/pipeline";
const draftChangedSafe = draftChanged;

const Ctx = createContext<ReturnType<typeof useFlowState> | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const v = useFlowState();
  // keep `now` ticking handled by useBoard; memo not needed: consumers re-render with the board.
  useEffect(() => undefined, []);
  return <Ctx.Provider value={useMemo(() => v, [v])}>{children}</Ctx.Provider>;
}
export function useWorkspace() { const c = useContext(Ctx); if (!c) throw new Error("useWorkspace outside provider"); return c; }
