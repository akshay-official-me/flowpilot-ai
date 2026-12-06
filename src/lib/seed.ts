// The one-click demo workspace. Every number in the app (messages, runs, approvals, activity) comes from these
// fictional messages, so the screens always agree with each other.
import { DATASETS } from "./datasets";
import { demoAnalyze } from "./demo";
import { DEFAULT_STAGES, scorePriority, type Item } from "./flow";
import { DEFAULT_RULES, DEFAULT_SLA, applyRules, approveItem, makeItem, moveItem, rejectItem } from "./pipeline";
import { SAMPLE_LEADS } from "./samples";
import { emptyState, type Persisted } from "./store";
import type { Ev } from "./ws";

const H = 3_600_000;
export const SEED_USERS = ["Maya Okafor", "Daniel Reyes", "Priya Natarajan"];

/** Prepared one-line summaries for the extra seeded messages (labelled "Recorded demo result" in the app). */
const SUMMARIES: Record<string, string> = {
  "d-sup-1": "Dashboard outage since 9am is blocking the whole sales team.",
  "d-sup-2": "Charged twice on the last invoice and wants the duplicate refunded.",
  "d-sup-3": "Asks how to add a teammate to their workspace.",
  "d-sup-4": "CSV export fails with an error; the file is needed for a board report by Friday.",
  "d-sup-5": "Wants to cancel the subscription at the end of the month.",
  "d-sup-6": "Password reset emails never arrive; third report, with a deadline tomorrow.",
  "d-sup-7": "Asks whether single sign-on works with their identity provider.",
  "d-sup-8": "Asks for a copy of last month's invoice for accounting.",
};
const first = (t: string) => { const s = t.replace(/\s+/g, " ").replace(/^(hi|hello|hey)[^.!?]{0,20}[.!?,]\s*/i, "").replace(/^./, (c) => c.toUpperCase()); const m = s.match(/^.{20,110}?[.!?](?=\s|$)/); return m ? m[0] : `${s.slice(0, 96).replace(/\s+\S*$/, "")}…`; };

/** [hours since arrival, stage index once approved, decision] for each seeded message, in order. */
const PLAN: [number, number, "approved" | "rejected" | null][] = [
  [2, 0, null], [9, 1, null], [6, 0, null], [30, 3, "rejected"], [20, 0, null], [100, 3, "approved"],
  [3, 0, null], [26, 2, "approved"], [50, 3, "approved"], [14, 1, null], [140, 3, "approved"], [5, 1, null], [75, 2, "approved"], [170, 3, "approved"],
  [1, 0, null], [40, 2, "approved"], [200, 3, "approved"], [11, 1, null], [230, 3, "approved"], [60, 2, "approved"], [260, 3, "approved"], [300, 3, "approved"],
];

export function demoBoard(now: number): Persisted {
  const leads = [...SAMPLE_LEADS, ...DATASETS.filter((d) => d.id === "support" || d.id === "sales").flatMap((d) => d.leads)];
  const stages = DEFAULT_STAGES;
  const items: Item[] = leads.map((lead, k) => {
    const [age, stage, decision] = PLAN[k % PLAN.length];
    const d = demoAnalyze(lead);
    const recorded = d.mode === "recorded";
    const analysis = recorded ? d.analysis : { ...d.analysis, summary: SUMMARIES[lead.id] ?? first(lead.text) };
    const at = now - age * H;
    let it = makeItem(lead, analysis, scorePriority(analysis), recorded || SUMMARIES[lead.id] ? "recorded" : "heuristic", { now: at, ageHours: 0, sla: DEFAULT_SLA });
    it = applyRules(it, DEFAULT_RULES, stages, at);
    const later = at + Math.min(age, 2) * H * 0.5;
    // The seeded board obeys its own rules: spam is rejected and closed; undecided work sits in New unless the
    // hot-lead rule has qualified it; only approved replies reach Replied or Closed.
    const spam = analysis.category === "spam";
    const verdict = spam ? "rejected" : decision;
    if (verdict) it = moveItem(it, stages[verdict === "rejected" ? 3 : Math.max(2, stage)].id, stages, later);
    if (verdict === "approved") it = approveItem(it, later);
    if (verdict === "rejected") it = rejectItem(it, later, spam ? "Spam: no reply" : "Not worth a reply");
    // Open work is mostly inside its reply time; a couple of strips are deliberately late so the warning state is visible.
    if (!verdict) it = { ...it, dueAt: now + (k === 1 || k === 9 ? -(2 + (k % 3)) : 3 + ((k * 7) % 40)) * H };
    return { ...it, assignee: k % 4 === 3 ? null : SEED_USERS[k % 3] };
  });
  return { ...emptyState(), items };
}

/** One run per message on the board. */
export function runsFor(items: Item[]): Ev[] {
  return items.map((i, k): Ev => ({
    t: i.createdAt, category: i.analysis.category, urgency: i.analysis.signals.urgency, mode: "demo", outcome: i.approval,
    ms: 420 + ((k * 137) % 900), user: SEED_USERS[k % 3], s: 1, item: i.lead.id,
  })).sort((a, b) => a.t - b.t);
}

/** A run's outcome is whatever the message's approval is now, so Analytics matches the Approvals queue. */
export function syncRuns(events: Ev[], items: Item[]): Ev[] {
  const m = new Map(items.map((i) => [i.lead.id, i.approval]));
  return events.map((e) => { const a = e.item ? m.get(e.item) : undefined; return a && a !== e.outcome ? { ...e, outcome: a } : e; });
}
