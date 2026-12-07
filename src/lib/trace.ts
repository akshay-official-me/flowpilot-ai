// Agent run trace: classify > extract > score > draft. Confidence is derived from checkable evidence in the message,
// NOT a probability reported by a model. Pure and deterministic, so it is testable and honest in demo mode.
import { CATEGORIES, priorityLabel, type Analysis, type Category, type Item } from "./flow";
import { BROWSING } from "./extract";

export type StepId = "classify" | "extract" | "score" | "draft";
export type TraceStep = { id: StepId; label: string; output: string; confidence: number; rationale: string[] };

/** Cue words per category. Used only to explain and sanity-check the classification. */
export const CUES: Record<Exclude<Category, "other">, string[]> = {
  sales_lead: ["quote", "pricing", "budget", "proposal", "demo", "hire", "need a", "looking for", "interested in"],
  support_request: ["refund", "not working", "broken", "error", "cancel", "invoice", "can't log", "cannot log", "how do i", "can i change", "issue"],
  partnership: ["partnership", "collaborat", "reseller", "affiliate", "partner"],
  spam: ["crypto", "winner", "click here", "seo ranking", "guaranteed", "lottery", "congratulations"],
};
export const cuesFound = (text: string, c: Category): string[] => (c === "other" ? [] : CUES[c].filter((w) => text.toLowerCase().includes(w)));
const clamp = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 100) / 100;

function classifyStep(text: string, a: Analysis): TraceStep {
  const own = cuesFound(text, a.category);
  const rivals = CATEGORIES.filter((c) => c !== a.category).map((c) => [c, cuesFound(text, c)] as const).filter(([, w]) => w.length > own.length);
  let conf = a.category === "other" ? (CATEGORIES.every((c) => !cuesFound(text, c).length) ? 0.55 : 0.3) : own.length >= 2 ? 0.9 : own.length === 1 ? 0.7 : 0.4;
  const rationale = own.length ? [`Cue words for “${a.category.replace("_", " ")}” found in the message: ${own.map((w) => `“${w}”`).join(", ")}.`] : [a.category === "other" ? "No cue words for any known category, so it stays “other”." : `No cue words for “${a.category.replace("_", " ")}” appear in the text; the label rests on context only.`];
  if (rivals.length) { conf -= 0.2; rationale.push(`Stronger cues exist for ${rivals.map(([c, w]) => `${c.replace("_", " ")} (${w.map((x) => `“${x}”`).join(", ")})`).join("; ")}: worth a human look.`); }
  return { id: "classify", label: "Classify", output: a.category.replace("_", " "), confidence: clamp(conf), rationale };
}
/** A value counts as found only as whole words: "Liam O" does not ground in "Liam O'Connor". */
const wholeWords = (text: string, v: string) => new RegExp(`(?<![\\p{L}'’])${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}'’])`, "iu").test(text);
function extractStep(text: string, a: Analysis): TraceStep {
  const t = text.toLowerCase();
  const f = a.fields;
  const checks: [string, string | number | null, boolean][] = [
    ["name", f.name, !!f.name && wholeWords(text, f.name)], ["company", f.company, !!f.company && t.includes(f.company.toLowerCase())], ["email", f.email, !!f.email && t.includes(f.email.toLowerCase())],
    ["budget", f.budget_usd, f.budget_usd != null && (new RegExp(`\\$\\s?${Math.round(f.budget_usd / 1000)}\\s?k|${f.budget_usd.toLocaleString("en-US")}|${f.budget_usd}`, "i").test(text) || /\$\s?\d/.test(text))],
  ];
  const found = checks.filter(([, v]) => v != null);
  const grounded = found.filter(([, , ok]) => ok);
  const rationale = found.length ? found.map(([k, v, ok]) => `${k}: “${v}” ${ok ? "appears in the message" : "does NOT appear verbatim in the message"}.`) : ["No name, company, email or budget was extracted (nothing stated, or nothing found)."];
  const missing = a.category === "spam" ? [] : ([["name", f.name], ["company", f.company]] as const).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) rationale.push(`Not found: ${missing.join(", ")}. Check the signature by eye.`);
  const conf = found.length ? 0.2 + 0.8 * (grounded.length / found.length) - 0.15 * missing.length : 0.5;
  return { id: "extract", label: "Extract", output: found.length ? `${found.length} field${found.length === 1 ? "" : "s"}: ${found.map(([k]) => k).join(", ")}` : "no fields", confidence: clamp(conf), rationale };
}
export function scoreBreakdown(a: Analysis): string[] {
  if (a.category === "spam") return ["Spam always scores 0."];
  const base: Record<Category, number> = { sales_lead: 40, support_request: 30, partnership: 25, other: 10, spam: 0 };
  const b = a.fields.budget_usd ?? 0;
  const parts = [`Category ${a.category.replace("_", " ")}: +${base[a.category]}`, `Urgency ${a.signals.urgency}: +${{ low: 0, medium: 10, high: 25 }[a.signals.urgency]}`];
  const bp = b >= 10000 ? 25 : b >= 2000 ? 15 : b > 0 ? 8 : 0;
  if (bp) parts.push(`Budget $${b.toLocaleString("en-US")}: +${bp}`);
  if (a.signals.buying_intent) parts.push("Buying intent: +15");
  if (a.category === "support_request" && a.signals.sentiment === "negative") parts.push("Negative support sentiment: +10");
  return parts;
}
function scoreStep(a: Analysis, score: number, text: string): TraceStep {
  const hedge = a.category === "sales_lead" && !a.signals.buying_intent && BROWSING.test(text) ? ["The sender says they are only browsing, so no buying-intent points."] : [];
  return { id: "score", label: "Score", output: `${priorityLabel(score)} (${score}/100)`, confidence: 1, rationale: [...scoreBreakdown(a), ...hedge, "Fixed rules, so the score is exactly reproducible (confidence 100% in the arithmetic; it is only as good as the signals above)."] };
}
function draftStep(a: Analysis, mode: Item["mode"], approval: Item["approval"]): TraceStep {
  const r = a.reply, spam = a.category === "spam";
  const checks: [string, boolean][] = spam ? [["marked as no-reply spam", /no reply needed/i.test(r)]] : [
    ["addresses the sender by name", !a.fields.name || r.includes(a.fields.name.split(" ")[0])], ["has a greeting and sign-off", /^(hi|hello|dear)/i.test(r.trim()) && /(regards|best|thanks|cheers|sincerely)\s*[,.!]?(\s*\n[^\n]{2,40})?\s*$/i.test(r.trim())],
    ["is a sensible length (20-1200 chars)", r.length >= 20 && r.length <= 1200], ["contains no unfilled [placeholders]", !/\[[^\]]+\]|\{\{/.test(r)],
  ];
  const ok = checks.filter(([, v]) => v).length;
  const how = mode === "ai" ? "written by your AI model" : mode === "recorded" ? "a pre-recorded sample reply (not generated live)" : "a fixed template, not generated by an AI";
  return { id: "draft", label: "Draft", output: spam ? "no reply" : `${r.length} characters, ${approval === "approved" ? "approved" : approval === "rejected" ? "rejected" : "awaiting approval"}`, confidence: clamp(0.3 + 0.7 * (ok / checks.length)), rationale: [`Source: ${how}.`, ...checks.map(([k, v]) => `${v ? "✓" : "✗"} Draft ${k}.`)] };
}
export function buildTrace(item: Item): TraceStep[] {
  return [classifyStep(item.lead.text, item.analysis), extractStep(item.lead.text, item.analysis), scoreStep(item.analysis, item.score, item.lead.text), draftStep(item.analysis, item.mode, item.approval)];
}
export const TRACE_NOTE = "Confidence = share of checkable evidence found in the message (cue words, extracted values present in the text, draft quality checks). It is not a probability from the model.";
export const lowestStep = (t: TraceStep[]) => t.reduce((m, s) => (s.confidence < m.confidence ? s : m), t[0]);
