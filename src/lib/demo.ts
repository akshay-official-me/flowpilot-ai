// Demo mode: pre-recorded analyses for the sample messages, plus a transparent keyword heuristic for anything pasted.
import type { Analysis, Lead } from "./flow";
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
  const sig = t.match(/(?:[Rr]egards|[Tt]hanks|[Cc]heers|[Bb]est|[Ss]incerely),?\s*\n+\s*([A-Z][a-z]+(?: [A-Z][a-z]+)?)(?:[ \t]*\n[ \t]*([^\n@]+?)[ \t]*(?:[—–-]|$|\n))?/m);
  const fromHdr = t.match(/^From:\s*"?([A-Z][A-Za-z.' -]{1,40}?)"?\s*(?:<|$)/m)?.[1]?.trim();
  const name = sig?.[1] ?? fromHdr ?? null;
  const company = sig?.[2] && sig[2].length < 50 && !/^(www|http)/i.test(sig[2]) ? sig[2].trim() : null;
  const deadline = t.match(/\b(?:by|before|until|due)\s+((?:next |this )?(?:monday|tuesday|wednesday|thursday|friday|week|month|quarter)|tomorrow|tonight|end of (?:the )?(?:day|week|month|quarter)|\d{1,2}(?:st|nd|rd|th)? [A-Z][a-z]+)/i)?.[1] ?? (/\basap\b/i.test(t) ? "ASAP" : null);
  const positive = /(thanks|thank you|great|love|excited|appreciate|looking forward)/.test(l);
  const urgent = /(urgent|asap|immediately|\btoday\b|deadline|\bdown\b|outage)/.test(l);
  const negative = /(angry|unacceptable|frustrat|terrible|disappointed|still not|third time)/.test(l);
  return {
    category,
    summary: t.replace(/\s+/g, " ").slice(0, 120) + (t.length > 120 ? "…" : ""),
    fields: { name, company, email, budget_usd: budget, deadline, interest: null },
    signals: { urgency: urgent ? "high" : "medium", sentiment: negative ? "negative" : positive ? "positive" : "neutral", buying_intent: category === "sales_lead" && /(budget|quote|proposal|start)/.test(l) },
    reply: category === "spam" ? "(No reply needed — flagged as likely spam.)" : `Hi${name ? " " + name : ""},\n\nThanks for getting in touch. We've received your message and will come back to you shortly with next steps.\n\nBest regards`,
  };
}

/** Recorded result when the lead is one of the bundled samples; otherwise the keyword heuristic. */
export function demoAnalyze(lead: Lead): { analysis: Analysis; mode: "recorded" | "heuristic" } {
  const rec = SAMPLE_ANALYSES[lead.id];
  return rec ? { analysis: rec, mode: "recorded" } : { analysis: heuristicAnalyze(lead), mode: "heuristic" };
}
