"use client";
import { useEffect, useState } from "react";
import { CAT_LABEL, bandColor, catColor, nameOf } from "@/components/bay/cat";
import { cn } from "@/lib/cn";
import { demoAnalyze } from "@/lib/demo";
import { priorityLabel, scorePriority, type Item, type Lead } from "@/lib/flow";
import { makeItem } from "@/lib/pipeline";
import { SAMPLE_LEADS } from "@/lib/samples";
import { buildTrace } from "@/lib/trace";

const PICKS: [string, number][] = [["Sales enquiry", 0], ["Broken export", 1], ["Partnership", 2], ["Spam", 3]];
const file = (lead: Lead): Item => { const d = demoAnalyze(lead); return makeItem(lead, d.analysis, scorePriority(d.analysis), d.mode, { now: 0 }); };

/** The product on the landing page: file a message, watch the four steps run, then clear the draft yourself. Same code as the workspace. */
export function LiveBay() {
  const [pick, setPick] = useState(0);
  const [text, setText] = useState(SAMPLE_LEADS[0].text);
  const [item, setItem] = useState<Item>(() => file(SAMPLE_LEADS[0]));
  const [step, setStep] = useState(4);
  const [run, setRun] = useState(0);
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(null);
  useEffect(() => {
    if (step >= 4) return;
    const t = setTimeout(() => setStep((s) => s + 1), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230);
    return () => clearTimeout(t);
  }, [step]);
  const start = (lead: Lead) => { setItem(file(lead)); setDecision(null); setStep(0); setRun((r) => r + 1); };
  const choose = (i: number) => { setPick(i); setText(SAMPLE_LEADS[i].text); start(SAMPLE_LEADS[i]); };
  const submit = () => { const same = SAMPLE_LEADS.find((l) => l.text === text); start(same ?? { id: "try", source: "lead", text }); };
  const trace = buildTrace(item);
  const done = step >= 4;
  const a = item.analysis;
  return (
    <section aria-label="Live demo: file a message" className="grid overflow-hidden rounded-xl border border-[var(--console-line)] bg-background text-foreground shadow-[0_30px_80px_-30px_rgb(0_0_0/0.7)] lg:grid-cols-[1.05fr_.85fr_1.2fr] [&>*]:min-w-0">
      <div className="space-y-2 p-4">
        <h2 className="kicker">1 · A message arrives</h2>
        <div role="group" aria-label="Pick a sample message" className="flex flex-wrap gap-1.5">{PICKS.map(([l, i]) => <button key={l} type="button" aria-pressed={pick === i && text === SAMPLE_LEADS[i].text} onClick={() => choose(i)} className="min-h-11 rounded-lg border border-border bg-card px-3 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">{l}</button>)}</div>
        <label htmlFor="try-txt" className="sr-only">Message to analyse</label>
        <textarea id="try-txt" value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={1500} className="w-full rounded-lg border border-border bg-card p-3 font-mono text-[11.5px] leading-relaxed" />
        <button type="button" onClick={submit} disabled={!text.trim()} className="min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:brightness-110 disabled:opacity-55">File this message →</button>
      </div>
      <div className="radar-grid border-y border-border bg-bay p-4 lg:border-x lg:border-y-0">
        <h2 className="kicker">2 · Four steps run</h2>
        <ol className="relative mt-3 space-y-3">
          <span aria-hidden className="absolute bottom-3 left-[13px] top-3 w-[2px] bg-border" />
          {trace.map((s, k) => {
            const on = k < step;
            return (
              <li key={s.id} className="relative flex gap-3">
                <span aria-hidden className={cn("num relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 bg-card text-sm font-bold transition-colors", on ? "border-primary text-primary" : "border-border text-muted-foreground")}>{k + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-semibold uppercase leading-tight">{s.label}</p>
                  <p className="break-words font-mono text-[11px] leading-snug text-muted-foreground">{on ? (s.id === "classify" ? CAT_LABEL[a.category] : s.id === "draft" ? (a.category === "spam" ? "no reply" : `${a.reply.length} characters`) : s.output) : "waiting"}</p>
                  <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-[1px] bg-muted"><span className="block h-full origin-left transition-transform duration-200" style={{ background: bandColor(s.confidence), transform: `scaleX(${on ? s.confidence : 0})` }} /></span>
                  <span className="sr-only">{on ? `${Math.round(s.confidence * 100)}% evidence` : ""}</span>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-[11px] text-muted-foreground">Bars show how much checkable evidence each step found. Demo mode: recorded results for samples, a keyword heuristic for your own text.</p>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <h2 className="kicker">3 · You give clearance</h2>
        <p className="sr-only" role="status">{done ? `Strip ready: ${nameOf(a.fields.name)}, priority ${item.score} of 100.` : "Analysing…"}</p>
        {!done ? <div className="grid min-h-64 flex-1 place-items-center rounded-lg border-2 border-dashed border-border"><span aria-hidden className="runway runway-live w-40" /></div> : (
          <div key={run} className="rise flex flex-1 flex-col gap-3">
            <div className="strip" style={{ ["--cat" as string]: catColor(a.category) }}>
              <span aria-hidden className="holder" />
              <span className="score-block" data-band={priorityLabel(item.score)}><span className="score-n">{item.score}</span><span className="score-l">{priorityLabel(item.score)}</span></span>
              <div className="min-w-0 px-3 py-2.5"><p className="font-display truncate text-xl font-semibold uppercase leading-tight">{nameOf(a.fields.name)}</p><p className="break-words font-mono text-[10.5px] leading-snug text-muted-foreground">{CAT_LABEL[a.category]}{a.fields.company ? ` · ${a.fields.company}` : ""}{a.fields.budget_usd != null ? ` · $${a.fields.budget_usd.toLocaleString("en-US")}` : ""}</p><p className="mt-1 text-[13.5px] leading-snug">{a.summary}</p></div>
            </div>
            <div className="flex-1 rounded-lg border border-border bg-card p-3"><p className="kicker">Drafted reply</p><p className="mt-1 line-clamp-6 whitespace-pre-line text-sm">{a.reply}</p></div>
            {decision ? (
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-2"><span className={cn("stamp text-xl", decision === "rejected" && "!text-danger")}>{decision === "approved" ? "Cleared" : "Held"}</span><span className="text-xs text-muted-foreground">{decision === "approved" ? "Only now could it leave." : "It never leaves."}</span><button type="button" onClick={() => setDecision(null)} className="min-h-11 text-sm font-semibold text-primary underline">Undo</button></div>
            ) : (
              <div className="flex gap-2"><button type="button" onClick={() => setDecision("approved")} className="min-h-11 flex-1 rounded-lg bg-accent px-4 text-sm font-semibold text-background hover:brightness-110">Clear for send ✓</button><button type="button" onClick={() => setDecision("rejected")} className="min-h-11 rounded-lg border border-border bg-card px-4 text-sm font-semibold hover:bg-muted">Hold</button></div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
