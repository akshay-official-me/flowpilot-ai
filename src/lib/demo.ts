// Demo mode: pre-recorded analyses for the sample messages, plus a transparent keyword heuristic for anything pasted.
import type { Analysis, Lead } from "./flow";
import { draftReply, readDeadline, readSignature, readTopic, readUrgency, BROWSING } from "./extract";
import { SAMPLE_ANALYSES } from "./samples";

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const MONEY = /\$\s?([\d,]+(?:\.\d+)?)\s?(k)?/i;

export function heuristicAnalyze(lead: Lead): Analysis {
  const t = lead.text, l = t.toLowerCase();
  const spam = /(crypto|winner|click here|seo ranking|guaranteed .*traffic|lottery)/.test(l);
  const support = lead.source === "support" || /(refund|not working|broken|\berror\b|cancel|invoice|can't log|cannot log)/.test(l);
  const partner = /(partnership|collaborat|reseller|affiliate)/.test(l);
  const category = spam ? "spam" : partner ? "partnership" : support ? "support_request" : /(quote|pricing|budget|proposal|demo|hire|need a)/.test(l) ? "sales_lead" : "other";
  const m = t.match(MONEY);
  const budget = m ? Math.round(Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1)) : null;
  const email = t.match(EMAIL)?.[0] ?? null;
  const sig = readSignature(t);
  const fromHdr = t.match(/^From:\s*"?(\p{Lu}[\p{L}.'’ -]{1,40}?)"?\s*(?:<|$)/mu)?.[1]?.trim();
  const name = sig.name ?? fromHdr ?? null;
  // A polite sign-off under a fault report is not a mood: "Thanks," after "the export is broken" is not praise.
  const said = l.replace(/\n\s*(?:thanks|thank you|many thanks|cheers|best|best regards|kind regards|regards|sincerely)\s*[,!.]?\s*(?:\n[\s\S]*)?$/, "");
  const fault = /(not working|broken|\berror|\bfail|charged twice|\boutage|\bis down\b)/.test(said);
  const positive = /(thanks|thank you|great|love|excited|appreciate|looking forward)/.test(fault ? said : l);
  const negative = /(angry|unacceptable|frustrat|terrible|disappointed|still not|third time)/.test(l);
  const base: Omit<Analysis, "reply"> = {
    category,
    summary: t.replace(/\s+/g, " ").slice(0, 120) + (t.length > 120 ? "…" : ""),
    fields: { name, company: sig.company, email, budget_usd: budget, deadline: readDeadline(t), interest: readTopic(t, category).label },
    signals: { urgency: readUrgency(t, category), sentiment: negative ? "negative" : positive ? "positive" : "neutral", buying_intent: category === "sales_lead" && /(budget|quote|proposal|pricing|demo|start)/.test(l) && !/not looking to buy/.test(l) && !BROWSING.test(l) },
  };
  return { ...base, reply: draftReply(t, base) };
}

/** Recorded result when the lead is one of the bundled samples; otherwise the keyword heuristic. */
export function demoAnalyze(lead: Lead): { analysis: Analysis; mode: "recorded" | "heuristic" } {
  const rec = SAMPLE_ANALYSES[lead.id];
  return rec ? { analysis: rec, mode: "recorded" } : { analysis: heuristicAnalyze(lead), mode: "heuristic" };
}
