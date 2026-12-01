// Eval harness: run the analysis over a hand-labelled set of fictional messages and report accuracy per category.
// Demo mode evaluates the keyword heuristic (never the recorded sample answers, which would score 100% by construction).
import { CATEGORIES, type Analysis, type Category, type Lead } from "./flow";

export type Label = { category: Category; urgency: "low" | "medium" | "high"; sentiment: "negative" | "neutral" | "positive"; buying_intent: boolean; budget_usd: number | null };
export type LabelledCase = { lead: Lead; label: Label };
const L = (id: string, source: Lead["source"], text: string, category: Category, urgency: Label["urgency"], sentiment: Label["sentiment"], buying_intent: boolean, budget_usd: number | null): LabelledCase => ({ lead: { id: `eval-${id}`, source, text }, label: { category, urgency, sentiment, buying_intent, budget_usd } });

/** Fictional, hand-labelled by the author. Includes deliberately hard cases (no cue words, mixed signals) so the score is not trivially 100%. */
export const LABELLED: LabelledCase[] = [
  L("01", "lead", "Hi, we need a quote for automating our order intake. Budget is about $8k and we want to start next month.\n\nThanks,\nLena Park\nOakline Foods — lena@oakline.example", "sales_lead", "medium", "positive", true, 8000),
  L("02", "lead", "Could you send pricing for the team plan? We are a 40-person agency and want a demo this week.\n\nBest,\nOmar Haddad\nBlueprint Agency", "sales_lead", "medium", "neutral", true, null),
  L("03", "lead", "We would like a proposal to connect our booking system to Slack. Budget around $2,500, no hurry.\n\nCheers,\nIvy Chen\nStudio Fern", "sales_lead", "low", "positive", true, 2500),
  L("04", "lead", "Our clinic is looking to automate patient reminders and we are comparing a few vendors. Happy to talk whenever suits you.\n\nRegards,\nDr Sam Idowu", "sales_lead", "low", "neutral", true, null),
  L("05", "support", "The login page shows an error since this morning and nobody on my team can sign in. Please fix this ASAP, we are blocked.\n\nRegards,\nNadia Fox\nnadia@fox.example", "support_request", "high", "negative", false, null),
  L("06", "support", "Hello, how do I download last month's invoice as a PDF? Thank you for the great service!\n\nBest,\nPaul Reyes", "support_request", "low", "positive", false, null),
  L("07", "support", "Third time I am asking for a refund. This is unacceptable and I am very frustrated.\n\nRegards,\nHelen Marsh", "support_request", "high", "negative", false, null),
  L("08", "support", "Quick note: I was charged twice this month. Could someone look into it when they have time?\n\nThanks,\nKai Mori", "support_request", "medium", "neutral", false, null),
  L("09", "lead", "Our agency would love to collaborate: we resell automation tools to dental clinics and want to discuss a partnership.\n\nBest,\nRosa Lind\nMintLeaf Media", "partnership", "low", "positive", false, null),
  L("10", "lead", "We run a podcast for operations leaders. Would you join us for a joint webinar next quarter?\n\nCheers,\nTheo Grant", "partnership", "low", "positive", false, null),
  L("11", "lead", "Affiliate programme enquiry: we have 20k newsletter subscribers in logistics and want to promote your product.\n\nThanks,\nAna Silva", "partnership", "low", "positive", false, null),
  L("12", "lead", "CONGRATULATIONS! You are our lucky winner. Click here to claim your free crypto bonus now!!!", "spam", "low", "neutral", false, null),
  L("13", "lead", "Guaranteed traffic boost and top SEO ranking for your site. Limited offer, reply today.", "spam", "low", "neutral", false, null),
  L("14", "lead", "Dear Sir, I have an exclusive investment opportunity with 300% returns. Send your bank details to proceed.", "spam", "low", "neutral", false, null),
  L("15", "lead", "Hi, I found your site while researching. Do you have a careers page? I'd love to know about openings.\n\nThanks,\nMila Kovacs", "other", "low", "positive", false, null),
  L("16", "lead", "Please remove me from your mailing list.\n\nJordan Wells", "other", "low", "neutral", false, null),
  L("17", "support", "Can I change the email address on my account? No rush at all. Thanks for the great product!\n\nBest,\nJon Weiss", "support_request", "low", "positive", false, null),
  L("18", "lead", "We'd like a quote for connecting our online store to our CRM. Rough budget $3k. No fixed deadline.\n\nThanks,\nAmeena Rahman\nGreenleaf Goods", "sales_lead", "low", "positive", true, 3000),
];

export type CaseResult = { id: string; label: Label; got: Analysis | null; error?: string };
export type CategoryScore = { category: Category; total: number; correct: number; accuracy: number | null };
export type FieldScore = { field: string; correct: number; total: number; accuracy: number | null };
export type Miss = { id: string; text: string; field: string; expected: string; got: string };
export type EvalReport = { overall: { correct: number; total: number; accuracy: number | null }; perCategory: CategoryScore[]; fields: FieldScore[]; misses: Miss[]; errors: number };
const pct = (c: number, t: number) => (t ? c / t : null);

/** Pure scoring. Category accuracy per true category is recall: of the messages that really are X, how many were labelled X. */
export function scoreEval(results: CaseResult[], cases: LabelledCase[] = LABELLED): EvalReport {
  const text = new Map(cases.map((c) => [c.lead.id, c.lead.text]));
  const per = new Map<Category, { total: number; correct: number }>(CATEGORIES.map((c) => [c, { total: 0, correct: 0 }]));
  const fld: Record<string, { correct: number; total: number }> = { urgency: { correct: 0, total: 0 }, sentiment: { correct: 0, total: 0 }, buying_intent: { correct: 0, total: 0 }, budget_usd: { correct: 0, total: 0 } };
  const misses: Miss[] = [];
  let errors = 0;
  for (const r of results) {
    const p = per.get(r.label.category)!;
    p.total++;
    if (!r.got) { errors++; misses.push({ id: r.id, text: text.get(r.id) ?? "", field: "category", expected: r.label.category, got: r.error ?? "error" }); continue; }
    if (r.got.category === r.label.category) p.correct++;
    else misses.push({ id: r.id, text: text.get(r.id) ?? "", field: "category", expected: r.label.category, got: r.got.category });
    const pairs: [string, unknown, unknown][] = [["urgency", r.label.urgency, r.got.signals.urgency], ["sentiment", r.label.sentiment, r.got.signals.sentiment], ["buying_intent", r.label.buying_intent, r.got.signals.buying_intent], ["budget_usd", r.label.budget_usd, r.got.fields.budget_usd]];
    for (const [k, want, got] of pairs) {
      fld[k].total++;
      if (want === got) fld[k].correct++;
      else misses.push({ id: r.id, text: text.get(r.id) ?? "", field: k, expected: String(want), got: String(got) });
    }
  }
  const perCategory = CATEGORIES.map((c) => ({ category: c, ...per.get(c)!, accuracy: pct(per.get(c)!.correct, per.get(c)!.total) }));
  const total = perCategory.reduce((n, c) => n + c.total, 0), correct = perCategory.reduce((n, c) => n + c.correct, 0);
  return { overall: { correct, total, accuracy: pct(correct, total) }, perCategory, fields: Object.entries(fld).map(([field, v]) => ({ field, ...v, accuracy: pct(v.correct, v.total) })), misses, errors };
}

/** Run the labelled set through any analyzer, one case at a time (so progress and cancel work). A failure scores as a miss, never aborts the run. */
export async function runEval(analyze: (lead: Lead) => Promise<Analysis> | Analysis, o: { cases?: LabelledCase[]; signal?: AbortSignal; onProgress?: (done: number, total: number) => void } = {}): Promise<CaseResult[]> {
  const cases = o.cases ?? LABELLED, out: CaseResult[] = [];
  for (const c of cases) {
    if (o.signal?.aborted) throw new DOMException("Eval cancelled", "AbortError");
    try { out.push({ id: c.lead.id, label: c.label, got: await analyze(c.lead) }); } catch (e) { out.push({ id: c.lead.id, label: c.label, got: null, error: (e as Error).message.slice(0, 120) }); }
    o.onProgress?.(out.length, cases.length);
  }
  return out;
}
