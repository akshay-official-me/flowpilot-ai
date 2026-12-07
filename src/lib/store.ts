// Persistence: the whole board lives in localStorage (this browser only). API keys are never stored.
import { DEFAULT_STAGES, parseAnalysis, scorePriority, type AuditAction, type Item, type StageDef, type WebhookFormat } from "./flow";
import { DEFAULT_RULES, DEFAULT_SLA, MAX_ACTIVITY, MAX_AUDIT, validateStages, type Rule, type Sla } from "./pipeline";

const AUDIT_ACTIONS: string[] = ["approved", "edited", "rejected", "reopened", "draft-changed"];
export const STORAGE_KEY = "flowpilot:v3";
export type Delivery = { id: string; at: number; host: string; format: WebhookFormat; itemIds: string[]; status: "sent" | "failed"; attempts: number; error?: string };
export type Persisted = { v: 1; items: Item[]; stages: StageDef[]; rules: Rule[]; sla: Sla; deliveries: Delivery[]; hookFormat: WebhookFormat };
export const emptyState = (): Persisted => ({ v: 1, items: [], stages: DEFAULT_STAGES, rules: DEFAULT_RULES, sla: DEFAULT_SLA, deliveries: [], hookFormat: "slack" });

const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const sstr = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Parse stored JSON defensively: anything malformed is dropped or defaulted rather than trusted. */
export function deserialize(raw: string | null): Persisted | null {
  if (!raw) return null;
  let j: Record<string, unknown>;
  try { j = rec(JSON.parse(raw)); } catch { return null; }
  if (j.v !== 1) return null;
  const base = emptyState();
  const stages = Array.isArray(j.stages) ? j.stages.map((s) => ({ id: sstr(rec(s).id, 40), label: sstr(rec(s).label, 24) })).filter((s) => s.id) : [];
  const okStages = stages.length && !validateStages(stages) ? stages : base.stages;
  const ids = new Set(okStages.map((s) => s.id));
  const items: Item[] = [];
  for (const r of Array.isArray(j.items) ? j.items : []) {
    const o = rec(r), lead = rec(o.lead);
    if (typeof lead.id !== "string" || typeof lead.text !== "string") continue;
    let analysis;
    try { analysis = parseAnalysis(o.analysis); } catch { continue; }
    const createdAt = num(o.createdAt, Date.now());
    items.push({
      lead: { id: lead.id.slice(0, 80), text: lead.text.slice(0, 8000), source: lead.source === "support" ? "support" : "lead", ...(typeof lead.receivedAt === "number" ? { receivedAt: lead.receivedAt } : {}) },
      analysis, score: scorePriority(analysis), mode: o.mode === "ai" || o.mode === "heuristic" ? o.mode : "recorded",
      stage: typeof o.stage === "string" && ids.has(o.stage) ? o.stage : okStages[0].id,
      createdAt, enteredAt: num(o.enteredAt, createdAt),
      stageTimes: Object.fromEntries(Object.entries(rec(o.stageTimes)).filter(([, v]) => typeof v === "number").slice(0, 12)) as Record<string, number>,
      dueAt: typeof o.dueAt === "number" ? o.dueAt : null,
      tags: Array.isArray(o.tags) ? o.tags.filter((t): t is string => typeof t === "string").map((t) => t.slice(0, 24)).slice(0, 10) : [],
      assignee: typeof o.assignee === "string" ? o.assignee.slice(0, 40) : null,
      approval: o.approval === "approved" || o.approval === "rejected" ? o.approval : "pending",
      audit: (Array.isArray(o.audit) ? o.audit : []).map((a) => rec(a)).filter((a) => AUDIT_ACTIONS.includes(a.action as string)).map((a) => ({ at: num(a.at, 0), action: a.action as AuditAction, ...(typeof a.note === "string" ? { note: a.note.slice(0, 200) } : {}), ...(typeof a.before === "string" ? { before: a.before.slice(0, 2000) } : {}), ...(typeof a.after === "string" ? { after: a.after.slice(0, 2000) } : {}) })).slice(-MAX_AUDIT),
      activity: (Array.isArray(o.activity) ? o.activity : []).map((a) => ({ at: num(rec(a).at, 0), text: sstr(rec(a).text, 200) })).filter((a) => a.text).slice(-MAX_ACTIVITY),
    });
  }
  const rules: Rule[] = Array.isArray(j.rules) ? j.rules.map((r) => rec(r)).filter((r) => typeof r.id === "string" && typeof r.field === "string" && typeof r.op === "string" && typeof r.action === "string").map((r) => ({
    id: sstr(r.id, 40), name: sstr(r.name, 60), enabled: r.enabled !== false, field: r.field as Rule["field"], op: r.op as Rule["op"], value: sstr(r.value, 80), action: r.action as Rule["action"], target: sstr(r.target, 40),
  })).slice(0, 30) : base.rules;
  const sla = rec(j.sla);
  const fmt = j.hookFormat;
  return {
    v: 1, items: items.slice(0, 500), stages: okStages, rules,
    sla: { high: num(sla.high, DEFAULT_SLA.high), medium: num(sla.medium, DEFAULT_SLA.medium), low: num(sla.low, DEFAULT_SLA.low) },
    deliveries: (Array.isArray(j.deliveries) ? j.deliveries : []).map((d) => rec(d)).filter((d) => typeof d.id === "string").map((d) => ({
      id: sstr(d.id, 40), at: num(d.at, 0), host: sstr(d.host, 120), format: (["slack", "discord", "teams", "generic"].includes(d.format as string) ? d.format : "generic") as WebhookFormat,
      itemIds: Array.isArray(d.itemIds) ? d.itemIds.filter((x): x is string => typeof x === "string").slice(0, 500) : [], status: d.status === "sent" ? "sent" as const : "failed" as const, attempts: num(d.attempts, 1), ...(typeof d.error === "string" ? { error: d.error.slice(0, 200) } : {}),
    })).slice(0, 50),
    hookFormat: fmt === "discord" || fmt === "teams" || fmt === "generic" ? fmt : "slack",
  };
}
export const serialize = (s: Persisted) => JSON.stringify(s);

export function loadState(storage: Pick<Storage, "getItem"> = localStorage): Persisted | null {
  try { return deserialize(storage.getItem(STORAGE_KEY)); } catch { return null; }
}
/** Returns an error message when the browser refuses (private mode, quota), else null. */
export function saveState(s: Persisted, storage: Pick<Storage, "setItem"> = localStorage): string | null {
  try { storage.setItem(STORAGE_KEY, serialize(s)); return null; } catch { return "Could not save to this browser (storage full or blocked). Export your board to keep it."; }
}
