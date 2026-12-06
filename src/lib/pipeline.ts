// Pipeline logic: items, stages, SLA/due dates, search + filters, automation rules, activity log. Pure functions (testable).
import { DEFAULT_STAGES, priorityLabel, type Analysis, type AuditEntry, type Item, type Lead, type StageDef } from "./flow";

const H = 3_600_000;
export const MAX_ACTIVITY = 100;

// ---------- activity ----------
export const logActivity = (item: Item, at: number, text: string): Item => ({ ...item, activity: [...item.activity, { at, text }].slice(-MAX_ACTIVITY) });
export const stageLabel = (stages: StageDef[], id: string) => stages.find((s) => s.id === id)?.label ?? id;

// ---------- SLA ----------
export type Sla = { high: number; medium: number; low: number };
export const DEFAULT_SLA: Sla = { high: 4, medium: 24, low: 72 };
export const slaDueAt = (createdAt: number, urgency: Analysis["signals"]["urgency"], sla: Sla) => createdAt + sla[urgency] * H;
/** The reply clock runs only while a draft is undecided and the strip is not in the terminal (last) stage. */
export const onClock = (item: Item, stages: StageDef[]) => item.dueAt != null && item.approval === "pending" && item.stage !== stages[stages.length - 1]?.id;
export const isOverdue = (item: Item, stages: StageDef[], now: number) => onClock(item, stages) && now > item.dueAt!;
export function formatDuration(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h` : `${Math.floor(h / 24)}d ${h % 24}h`;
}
export function dueLabel(item: Item, stages: StageDef[], now: number): string {
  if (item.stage === stages[stages.length - 1]?.id) return "Done";
  if (item.approval !== "pending") return "Clock stopped";
  if (item.dueAt == null) return "No due date";
  return now > item.dueAt ? `Overdue by ${formatDuration(now - item.dueAt)}` : `Due in ${formatDuration(item.dueAt - now)}`;
}
/** <input type="datetime-local"> value <-> epoch ms (local time). */
export const toLocalInput = (ms: number | null) => {
  if (ms == null) return "";
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};
export const fromLocalInput = (v: string): number | null => { const t = v ? new Date(v).getTime() : NaN; return Number.isFinite(t) ? t : null; };

// ---------- items ----------
export function makeItem(lead: Lead, analysis: Analysis, score: number, mode: Item["mode"], o: { now: number; ageHours?: number; sla?: Sla; stage?: string }): Item {
  const createdAt = lead.receivedAt ?? o.now - (o.ageHours ?? 0) * H;
  return {
    lead, analysis, score, mode, stage: o.stage ?? DEFAULT_STAGES[0].id, createdAt, enteredAt: createdAt, stageTimes: {},
    dueAt: slaDueAt(createdAt, analysis.signals.urgency, o.sla ?? DEFAULT_SLA), tags: [], assignee: null, approval: "pending", audit: [],
    activity: [{ at: o.now, text: `Added (${mode === "ai" ? "AI analysis" : mode === "recorded" ? "recorded demo result" : "keyword heuristic"})` }],
  };
}
export function moveItem(item: Item, stage: string, stages: StageDef[], now: number, why?: string): Item {
  if (item.stage === stage) return item;
  const times = { ...item.stageTimes, [item.stage]: (item.stageTimes[item.stage] ?? 0) + Math.max(0, now - item.enteredAt) };
  return logActivity({ ...item, stage, enteredAt: now, stageTimes: times }, now, `Moved ${stageLabel(stages, item.stage)} → ${stageLabel(stages, stage)}${why ? ` (${why})` : ""}`);
}
export const normTag = (t: string) => t.trim().toLowerCase().replace(/[^a-z0-9 _-]/g, "").replace(/\s+/g, "-").slice(0, 24);
export function addTag(item: Item, tag: string, now: number, why?: string): Item {
  const t = normTag(tag);
  if (!t || item.tags.includes(t) || item.tags.length >= 10) return item;
  return logActivity({ ...item, tags: [...item.tags, t] }, now, `Tag added: ${t}${why ? ` (${why})` : ""}`);
}
export const removeTag = (item: Item, tag: string, now: number): Item => (item.tags.includes(tag) ? logActivity({ ...item, tags: item.tags.filter((x) => x !== tag) }, now, `Tag removed: ${tag}`) : item);
export function setDue(item: Item, dueAt: number | null, now: number): Item {
  if (item.dueAt === dueAt) return item;
  return logActivity({ ...item, dueAt }, now, dueAt == null ? "Due date cleared" : `Due date set to ${new Date(dueAt).toISOString().slice(0, 16).replace("T", " ")} UTC`);
}
export function assign(item: Item, who: string | null, now: number, why?: string): Item {
  const w = who?.trim().slice(0, 40) || null;
  if (item.assignee === w) return item;
  return logActivity({ ...item, assignee: w }, now, w ? `Assigned to ${w}${why ? ` (${why})` : ""}` : "Unassigned");
}

// ---------- human approval ----------
export const MAX_AUDIT = 50;
const audit = (item: Item, e: AuditEntry): Item => ({ ...item, audit: [...item.audit, e].slice(-MAX_AUDIT) });
/** Approve, optionally with an edited draft reply. An edit is recorded with before/after text. */
export function approveItem(item: Item, now: number, editedReply?: string): Item {
  let out = item;
  const r = editedReply?.trim();
  const edited = !!r && r !== item.analysis.reply;
  if (edited) out = audit({ ...out, analysis: { ...out.analysis, reply: r } }, { at: now, action: "edited", before: item.analysis.reply.slice(0, 2000), after: r.slice(0, 2000) });
  out = audit({ ...out, approval: "approved" }, { at: now, action: "approved" });
  return logActivity(out, now, edited ? "Approved with edited draft" : "Approved by a human");
}
/** Rejecting keeps the item and its audit trail; it is never released. */
export function rejectItem(item: Item, now: number, reason?: string): Item {
  const note = reason?.trim().slice(0, 200) || undefined;
  return logActivity(audit({ ...item, approval: "rejected" }, { at: now, action: "rejected", note }), now, `Rejected${note ? `: ${note}` : ""}`);
}
export const reopenItem = (item: Item, now: number): Item => (item.approval === "pending" ? item : logActivity(audit({ ...item, approval: "pending" }, { at: now, action: "reopened" }), now, "Sent back to the approval queue"));
/** Reopen from the board: a strip sitting in the last bay goes back to the first, so its clock runs again (rules then apply). */
export function sendBack(item: Item, rules: Rule[], stages: StageDef[], now: number): Item {
  const open = reopenItem(item, now);
  if (open.stage !== stages[stages.length - 1]?.id) return open;
  return applyRules(moveItem(open, stages[0].id, stages, now, "reopened"), rules, stages, now);
}
/** Any draft change after approval needs a fresh approval. */
export function draftChanged(item: Item, now: number): Item {
  if (item.approval !== "approved") return item;
  return logActivity(audit({ ...item, approval: "pending" }, { at: now, action: "draft-changed", note: "Draft changed after approval; approval needed again" }), now, "Draft changed: back to the approval queue");
}
/** Only approved items may be exported or sent. */
export const releasable = (items: Item[]) => items.filter((i) => i.approval === "approved");
export const pendingItems = (items: Item[]) => items.filter((i) => i.approval === "pending");

// ---------- stages ----------
export function validateStages(stages: StageDef[]): string | null {
  if (stages.length < 2) return "Keep at least 2 stages.";
  if (stages.length > 8) return "At most 8 stages.";
  const labels = new Set<string>();
  for (const s of stages) {
    const l = s.label.trim();
    if (!l) return "Stage names cannot be empty.";
    if (l.length > 24) return "Stage names are at most 24 characters.";
    if (labels.has(l.toLowerCase())) return `Duplicate stage name: ${l}`;
    labels.add(l.toLowerCase());
  }
  return null;
}
export function makeStageId(label: string, existing: StageDef[]): string {
  const base = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "stage";
  let id = base, n = 2;
  while (existing.some((s) => s.id === id)) id = `${base}-${n++}`;
  return id;
}
/** Remove a stage; its items move to the first remaining stage (logged). */
export function removeStage(stages: StageDef[], items: Item[], id: string, now: number): { stages: StageDef[]; items: Item[] } {
  const next = stages.filter((s) => s.id !== id);
  if (next.length === stages.length || !next.length) return { stages, items };
  return { stages: next, items: items.map((i) => (i.stage === id ? moveItem(i, next[0].id, stages, now, "stage removed") : i)) };
}

// ---------- search + filters ----------
export type Filters = { q: string; stage: string; priority: "all" | "High" | "Medium" | "Low"; tag: string; overdue: boolean };
export const NO_FILTERS: Filters = { q: "", stage: "all", priority: "all", tag: "all", overdue: false };
export const hasFilters = (f: Filters) => f.q.trim() !== "" || f.stage !== "all" || f.priority !== "all" || f.tag !== "all" || f.overdue;
export function filterItems(items: Item[], f: Filters, stages: StageDef[], now: number): Item[] {
  const q = f.q.trim().toLowerCase();
  return items.filter((i) => {
    if (f.stage !== "all" && i.stage !== f.stage) return false;
    if (f.priority !== "all" && priorityLabel(i.score) !== f.priority) return false;
    if (f.tag !== "all" && !i.tags.includes(f.tag)) return false;
    if (f.overdue && !isOverdue(i, stages, now)) return false;
    if (!q) return true;
    const a = i.analysis;
    return [a.fields.name, a.fields.company, a.fields.email, a.summary, a.category, i.lead.text, i.assignee, ...i.tags].some((v) => v && v.toLowerCase().includes(q));
  });
}
export type SortKey = "priority" | "due" | "newest";
export function sortItems(items: Item[], key: SortKey): Item[] {
  const by = { priority: (a: Item, b: Item) => b.score - a.score, due: (a: Item, b: Item) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity), newest: (a: Item, b: Item) => b.createdAt - a.createdAt }[key];
  return [...items].sort((a, b) => by(a, b) || b.score - a.score || a.lead.id.localeCompare(b.lead.id));
}
export const allTags = (items: Item[]) => [...new Set(items.flatMap((i) => i.tags))].sort();

// ---------- automation rules ----------
export const RULE_FIELDS = { text: "Message text", category: "Category", urgency: "Urgency", sentiment: "Sentiment", score: "Priority score", budget: "Budget (USD)" } as const;
export type RuleField = keyof typeof RULE_FIELDS;
export type RuleOp = "contains" | "equals" | "gte" | "lte";
export type RuleActionType = "stage" | "tag" | "assign";
export type Rule = { id: string; name: string; enabled: boolean; field: RuleField; op: RuleOp; value: string; action: RuleActionType; target: string };
export const OPS_FOR: Record<RuleField, RuleOp[]> = { text: ["contains"], category: ["equals"], urgency: ["equals"], sentiment: ["equals"], score: ["gte", "lte"], budget: ["gte", "lte"] };
export const OP_LABEL: Record<RuleOp, string> = { contains: "contains", equals: "is", gte: "is at least", lte: "is at most" };

export function ruleMatches(r: Rule, item: Item): boolean {
  const v = r.value.trim().toLowerCase();
  if (!v) return false;
  const a = item.analysis;
  switch (r.field) {
    case "text": return r.op === "contains" && `${item.lead.text}\n${a.summary}`.toLowerCase().includes(v);
    case "category": return a.category.replace("_", " ") === v.replace("_", " ");
    case "urgency": return a.signals.urgency === v;
    case "sentiment": return a.signals.sentiment === v;
    case "score": case "budget": {
      const n = Number(v), x = r.field === "score" ? item.score : a.fields.budget_usd;
      if (!Number.isFinite(n) || x == null) return false;
      return r.op === "gte" ? x >= n : r.op === "lte" ? x <= n : false;
    }
  }
}
export function describeRule(r: Rule): string {
  const act = r.action === "stage" ? `move to “${r.target}”` : r.action === "tag" ? `add tag “${r.target}”` : `assign to ${r.target}`;
  return `If ${RULE_FIELDS[r.field].toLowerCase()} ${OP_LABEL[r.op]} “${r.value}” → ${act}`;
}
export function validateRule(r: Rule, stages: StageDef[]): string | null {
  if (!r.name.trim()) return "Give the rule a name.";
  if (!r.value.trim()) return "Enter a value to compare.";
  if (!OPS_FOR[r.field].includes(r.op)) return "That comparison does not fit this field.";
  if ((r.field === "score" || r.field === "budget") && !Number.isFinite(Number(r.value))) return "Use a number for score or budget.";
  if (r.action === "stage" && !stages.some((s) => s.id === r.target)) return "Pick an existing stage.";
  if (r.action !== "stage" && !r.target.trim()) return r.action === "tag" ? "Enter a tag." : "Enter who to assign.";
  return null;
}
/** Apply enabled rules in order. A rule that changes nothing is silent. */
export function applyRules(item: Item, rules: Rule[], stages: StageDef[], now: number): Item {
  let out = item;
  for (const r of rules) {
    if (!r.enabled || !ruleMatches(r, out)) continue;
    // Stage rules only ever move work forward, and never pull a spam or rejected strip back.
    const at = (id: string) => stages.findIndex((s) => s.id === id);
    if (r.action === "stage" && (out.approval === "rejected" || at(r.target) <= at(out.stage))) continue;
    const why = `rule “${r.name}”`;
    out = r.action === "stage" ? moveItem(out, r.target, stages, now, why) : r.action === "tag" ? addTag(out, r.target, now, why) : assign(out, r.target, now, why);
  }
  return out;
}
export const DEFAULT_RULES: Rule[] = [
  { id: "r1", name: "Hot leads", enabled: true, field: "score", op: "gte", value: "70", action: "stage", target: "qualified" },
  { id: "r2", name: "Tag big budgets", enabled: true, field: "budget", op: "gte", value: "10000", action: "tag", target: "big-budget" },
  { id: "r3", name: "Angry customers to support lead", enabled: false, field: "sentiment", op: "equals", value: "negative", action: "assign", target: "Support lead" },
];

/** Replace one rule in place, keeping its id, position and on/off state. */
export function updateRule(rules: Rule[], id: string, edited: Rule): Rule[] {
  return rules.map((r) => (r.id === id ? { ...edited, id: r.id, enabled: r.enabled } : r));
}

// ---------- stage editor ----------
export type StageDraft = { id: string | null; label: string };
/** Apply an edited stage list: new rows get ids, renames keep ids, removed stages hand their items to the first remaining stage. Rules pointing at removed stages are disabled. */
export function applyStageEdit(stages: StageDef[], items: Item[], rules: Rule[], draft: StageDraft[], now: number): { error: string } | { stages: StageDef[]; items: Item[]; rules: Rule[] } {
  const next: StageDef[] = [];
  for (const d of draft) next.push({ id: d.id ?? makeStageId(d.label, [...stages, ...next]), label: d.label.trim() });
  const err = validateStages(next);
  if (err) return { error: err };
  const gone = stages.filter((s) => !next.some((n) => n.id === s.id));
  let out = items;
  for (const g of gone) out = out.map((i) => (i.stage === g.id ? moveItem(i, next[0].id, stages, now, `stage “${g.label}” removed`) : i));
  const r = rules.map((x) => (x.action === "stage" && !next.some((n) => n.id === x.target) && x.enabled ? { ...x, enabled: false } : x));
  return { stages: next, items: out, rules: r };
}
export function recalcDue(items: Item[], sla: Sla, stages: StageDef[], now: number): Item[] {
  const last = stages[stages.length - 1]?.id;
  return items.map((i) => (i.stage === last ? i : setDue(i, slaDueAt(i.createdAt, i.analysis.signals.urgency, sla), now)));
}
