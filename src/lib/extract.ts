// Demo-mode reading of a message: signature, deadline, urgency, topic and a reply that answers it.
// Transparent rules, no model. Pure, so every behaviour here is unit tested.
import type { Analysis, Category } from "./flow";

const SIGNOFF = /^(?:(?:kind|best|warm) regards|regards|thanks(?: so much| in advance| again)?|thank you|many thanks|cheers|best(?: wishes)?|sincerely)\s*[,!.]?$/i;
const HONORIFIC = /^(?:Dr|Mr|Mrs|Ms|Mx|Prof)\.?$/;
const PERSON = /^(?:(?:Dr|Mr|Mrs|Ms|Mx|Prof)\.? )?\p{Lu}[\p{L}'’-]*(?: (?:(?:van|von|der|de|da|del|la|le|bin|al) )*\p{Lu}[\p{L}'’.-]*){0,3}$/u;
const EMAIL_ANY = /<?[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}>?/gi;
const tidy = (s: string) => s.replace(EMAIL_ANY, "").replace(/\s*(?:[—–|·,]|\s-)\s*$/, "").replace(/^\s*(?:[—–|·,-])\s*/, "").trim();

/** Name and company from the signature block: the lines after the last sign-off, or a final paragraph that is only a name. */
export function readSignature(text: string): { name: string | null; company: string | null } {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  let k = -1;
  lines.forEach((l, i) => { if (SIGNOFF.test(l)) k = i; });
  let block: string[];
  if (k >= 0) block = lines.slice(k + 1).filter(Boolean).slice(0, 3);
  else {
    const gap = lines.lastIndexOf("");
    block = gap > 0 ? lines.slice(gap + 1).filter(Boolean) : [];
    if (block.length > 3 || !block[0] || tidy(block[0]).split(" ").length < 2) block = [];
  }
  const [head = "", ...rest] = tidy(block[0] ?? "").split(/\s+[—–|-]\s+|,\s+/);
  const name = PERSON.test(head) ? head : null;
  if (!name) return { name: null, company: null };
  const candidate = tidy(rest.join(", ") || block[1] || "");
  const company = candidate && candidate.length < 50 && candidate !== name && /\p{L}/u.test(candidate) && !/^(?:www\.|https?:|\+?\d)/i.test(candidate) && !/[.!?]$/.test(candidate.replace(/\b(?:Inc|Ltd|Co)\.$/, "")) ? candidate : null;
  return { name, company };
}

/** How to greet someone: first name, or title plus surname. */
export function greetingName(name: string | null): string | null {
  if (!name) return null;
  const p = name.split(/\s+/);
  return HONORIFIC.test(p[0]) && p.length > 1 ? `${p[0]} ${p[p.length - 1]}` : p[0];
}

const DAY = "(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)";
const WHEN = `(?:(?:next |this )?(?:${DAY}|week|month|quarter)|tomorrow|tonight|today|(?:the )?end of (?:the )?(?:day|week|month|quarter)|\\d{1,2}(?:st|nd|rd|th)? (?:january|february|march|april|may|june|july|august|september|october|november|december))`;
const DEADLINE = new RegExp(`\\b(?:by|before|until|due|deadline is|at|start(?:ing)?)\\s+(${WHEN})\\b`, "i");
export function readDeadline(text: string): string | null {
  const m = text.match(DEADLINE)?.[1];
  if (m) return m;
  return /\basap\b/i.test(text) ? "ASAP" : null;
}

export const BROWSING = /\bjust (?:browsing|window[- ]shopping|looking(?! for| to))\b/i;
const NO_RUSH = /\bjust (?:browsing|window[- ]shopping|looking(?! for| to))\b|\bno (?:rush|hurry|(?:fixed )?deadline)\b|\bwhenever\b|\bnot (?:looking to buy|urgent)\b|\bnext year\b/;
const URGENT = /\burgent|\basap\b|\bimmediately\b|\boutage\b|\b(?:is|been|are) down\b|\bblocked\b|\bunacceptable\b|\b(?:third|3rd|fourth) time\b|(?:can't|cannot|can not) (?:log|sign) ?in|nobody .{0,30}(?:log|sign) ?in|(?:deadline is|need(?:s|ed)? (?:it|this|an answer)? ?by|due) (?:today|tonight|tomorrow)/;
const SOON = new RegExp(`\\b(?:by|before) (?:${WHEN}|the end)|\\bdeadline\\b|\\b(?:this|next) (?:week|month)\\b|\\bend of (?:the )?(?:day|week|month|quarter)\\b|\\bcharged twice\\b|double[- ]charged|\\bnot working\\b|\\bbroken\\b|\\berror\\b|\\btoday\\b`, "i");
export function readUrgency(text: string, category: Category): Analysis["signals"]["urgency"] {
  const l = text.toLowerCase().replace(/’/g, "'");
  if (category === "spam" || NO_RUSH.test(l)) return "low";
  if (URGENT.test(l)) return "high";
  return SOON.test(l) ? "medium" : "low";
}

type Topic = { re: RegExp; label: string; line: string };
const T = (re: RegExp, label: string, line: string): Topic => ({ re, label, line });
const SUPPORT_TOPICS: Topic[] = [
  T(/charged twice|double[- ]charged|duplicate (?:payment|charge)/, "Duplicate charge", "I'm checking the duplicate charge on your invoice and will confirm the refund once I've matched both payments."),
  T(/password reset|(?:can't|cannot) (?:log|sign) ?in|nobody .{0,30}(?:log|sign) ?in|login page/, "Sign-in problem", "I'm looking into the sign-in problem now. Could you send the affected email address and the time of your last attempt, so I can trace it?"),
  T(/\boutage\b|(?:dashboard|site|service|system) (?:is |has been )?down/, "Outage", "I'm treating the outage as the top priority and will send you a status update as soon as we know the cause."),
  T(/export[^.]{0,60}(?:error|broken|not working|fail)|(?:error|broken)[^.]{0,40}export/, "Export error", "I'm looking into the export error. Could you send a screenshot of the message and the date range you were exporting? If it can't be fixed quickly, I'll look for another way to get you the data."),
  T(/\brefund\b/, "Refund request", "I'm reviewing your refund request and will confirm what happens next once I've checked the payment."),
  T(/cancel (?:my|our|the) subscription/, "Cancellation", "I've noted that you'd like to cancel at the end of the month, and I'll confirm the exact end date and final invoice."),
  T(/(?:send|copy of)[^.]{0,40}invoice|download[^.]{0,30}invoice|invoice as a pdf/, "Invoice copy", "I'll help you get that invoice. Please confirm the billing month and the address it should go to."),
  T(/add (?:a )?(?:teammate|user|colleague)/, "Adding a teammate", "Happy to help you add a teammate. Send me their email address and I'll walk you through the invite."),
  T(/single sign-on|\bsso\b/, "Single sign-on", "Good question about single sign-on. Which identity provider do you use? I'll confirm what fits it."),
  T(/(?:change|update)[^.]{0,30}email address/, "Account email change", "I can help change the email address on your account. Please reply from the current address with the new one."),
];
const mine = (s: string) => s.replace(/\b(?:our|my)\b/gi, "your").replace(/\bwe\b/gi, "you").replace(/\bus\b/g, "you");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What the message is about: a short label for the record and the sentence that answers it. */
export function readTopic(text: string, category: Category): { label: string | null; line: string | null } {
  const flat = text.replace(/’/g, "'").replace(/\s+/g, " ");
  const l = flat.toLowerCase();
  if (category === "support_request") { const t = SUPPORT_TOPICS.find((x) => x.re.test(l)); return t ? { label: t.label, line: t.line } : { label: null, line: null }; }
  if (category === "partnership") {
    const kind = /resell/.test(l) ? "Reseller partnership" : /affiliate/.test(l) ? "Affiliate programme" : /webinar|podcast/.test(l) ? "Joint event" : "Partnership";
    return { label: kind, line: `A ${kind.toLowerCase()} sounds worth a conversation. Could you share who your audience or clients are, and what you have in mind?` };
  }
  if (category !== "sales_lead") return { label: null, line: null };
  const m = flat.match(/(?:(?:quote|proposal) (?:for|to)|way to) ((?:[\w'-]+ ?){2,9}?)(?= so\b| and we\b|[.,;!?]| budget\b|$)/i)?.[1]?.trim();
  if (m) return { label: cap(m.replace(/\b(?:our|my|a|an|the) /gi, "")), line: `A quote for ${mine(m).replace(/^automate\b/i, "automating")} is something I can scope with you. Could we book 30 minutes to walk through how it works today?`.replace("A quote for to ", "A quote to ") };
  if (/\bdemo\b/.test(l)) return { label: "Product demo", line: "I'd be glad to show you around. Which day this week or next suits you, and what should the demo focus on?" };
  if (/hire you|build (?:an?|us)\b/.test(l)) return { label: "Custom build", line: "A custom build is something I can scope with you. Could we book 30 minutes to go through the tool you have in mind?" };
  if (/pricing|proposal|rollout/.test(l)) return { label: "Pricing and proposal", line: "I can put pricing together for you. How many people would use it, and which process comes first?" };
  return { label: null, line: null };
}

export const SIGN: Record<Category, string> = { sales_lead: "The sales team", support_request: "The support team", partnership: "The partnerships team", spam: "The team", other: "The team" };

/** One human sentence about the sender's date, worded for what they wrote about. */
export function timingLine(category: Category, d: string): string {
  if (/^asap$/i.test(d)) return "I understand this is urgent.";
  const when = d.replace(/^end of/i, "the end of");
  if (category === "support_request") {
    if (/^(?:today|tonight)$/i.test(when)) return `I know you need this ${when.toLowerCase()}, so I'm picking it up now.`;
    return `I know you need this by ${when}, and I'll update you before then.`;
  }
  if (category === "sales_lead") return `With ${when} in mind, it would be good to talk soon.`;
  return `I'll keep ${when} in mind.`;
}

/** The demo-mode draft: greets the person, answers their actual topic, acknowledges their timing, signs off. */
export function draftReply(text: string, a: Omit<Analysis, "reply">): string {
  if (a.category === "spam") return "(No reply needed — flagged as likely spam.)";
  const l = text.toLowerCase();
  const who = greetingName(a.fields.name);
  const opener = /(?:second|third|3rd|fourth) time|\bagain\b/.test(l) ? "I'm sorry you've had to chase this." : a.signals.sentiment === "negative" || (a.category === "support_request" && a.signals.urgency === "high") ? "I'm sorry for the disruption." : "Thanks for getting in touch.";
  const topic = readTopic(text, a.category);
  const body = topic.line ?? (a.category === "other" ? "I've read your message and will make sure it reaches the right person." : "I've read through your message. Could you tell me a little more about what you need, so I can point you the right way?");
  const d = a.fields.deadline;
  const timing = d && topic.label !== "Cancellation" ? timingLine(a.category, d) : null;
  return `Hi${who ? ` ${who}` : " there"},\n\n${opener} ${body}${timing ? `\n\n${timing}` : ""}\n\nBest regards,\n${SIGN[a.category]}`;
}
