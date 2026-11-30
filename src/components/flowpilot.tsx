"use client";
import { useRef, useState } from "react";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { Badge, Button, Card } from "@/components/kit/ui";
import { useAISettings } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { demoAnalyze } from "@/lib/demo";
import { analyzeWithAI, priorityLabel, scorePriority, sendWebhook, STAGES, STAGE_LABEL, toCSV, ANALYSIS_SCHEMA, type Item, type Lead, type Stage, type WebhookFormat } from "@/lib/flow";
import { SAMPLE_LEADS } from "@/lib/samples";

const prioClass = (s: number) => (s >= 70 ? "bg-red-500/15 text-red-700 dark:text-red-300" : s >= 40 ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-muted text-muted-foreground");
const field = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

export function FlowPilot() {
  const ai = useAISettings();
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [source, setSource] = useState<Lead["source"]>("lead");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [hook, setHook] = useState("");
  const [fmt, setFmt] = useState<WebhookFormat>("slack");
  const counter = useRef(0);

  const analyze = async (leads: Lead[]) => {
    setBusy(true); setMsg(null);
    let failed = 0, lastErr = "";
    for (const lead of leads) {
      try {
        let item: Item;
        if (ai.config) {
          const analysis = await analyzeWithAI(ai.config, lead);
          item = { lead, analysis, score: scorePriority(analysis), stage: "new", mode: "ai" };
        } else {
          const d = demoAnalyze(lead);
          item = { lead, analysis: d.analysis, score: scorePriority(d.analysis), stage: "new", mode: d.mode };
        }
        setItems((p) => [...p.filter((x) => x.lead.id !== lead.id), item]);
      } catch (e) { failed++; lastErr = (e as Error).message; }
    }
    setBusy(false);
    setMsg(failed ? { kind: "err", text: `${failed} message(s) failed: ${lastErr}` } : { kind: "ok", text: `Analyzed ${leads.length} message(s).` });
  };
  const loadSamples = () => analyze(SAMPLE_LEADS.filter((l) => !items.some((i) => i.lead.id === l.id)));
  const addPasted = () => {
    if (!text.trim()) return;
    const lead: Lead = { id: `m${++counter.current}`, source, text: text.trim() };
    setText("");
    void analyze([lead]);
  };
  const move = (id: string, stage: Stage) => setItems((p) => p.map((i) => (i.lead.id === id ? { ...i, stage } : i)));
  const setReply = (id: string, reply: string) => setItems((p) => p.map((i) => (i.lead.id === id ? { ...i, analysis: { ...i.analysis, reply } } : i)));
  const sel = items.find((i) => i.lead.id === selected) ?? null;

  const exportCSV = () => {
    const url = URL.createObjectURL(new Blob([toCSV(items)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "flowpilot-export.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  const send = async () => {
    setMsg(null);
    try {
      await sendWebhook(hook, items, fmt);
      setMsg({ kind: "ok", text: "Request sent. Browsers hide the response from cross-origin hooks, so check your Slack/Zapier/n8n side to confirm delivery." });
    } catch (e) { setMsg({ kind: "err", text: (e as Error).message }); }
  };

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Turn a messy inbox into a prioritised pipeline</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Paste leads or support emails. AI classifies each one, extracts structured fields, scores priority and drafts a reply. Then work them on a board, export CSV or push to Slack, Zapier or n8n.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="space-y-4">
          <AIModePanel />
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Add messages</h2>
            <Button variant="outline" className="w-full" onClick={loadSamples} disabled={busy || SAMPLE_LEADS.every((l) => items.some((i) => i.lead.id === l.id))}>Load sample inbox (6 fictional messages)</Button>
            <label htmlFor="src" className="sr-only">Message type</label>
            <select id="src" value={source} onChange={(e) => setSource(e.target.value as Lead["source"])} className={field}>
              <option value="lead">Sales lead / enquiry</option>
              <option value="support">Support email</option>
            </select>
            <label htmlFor="txt" className="sr-only">Message text</label>
            <textarea id="txt" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste an email or enquiry here…" className={field} />
            <Button className="w-full" onClick={addPasted} disabled={busy || !text.trim()}>{busy ? "Analyzing…" : "Analyze message"}</Button>
            {!ai.config && <p className="text-xs text-muted-foreground">Demo mode: samples use recorded results; pasted text uses a simple keyword heuristic. Switch to your own key for real AI analysis.</p>}
            {ai.mode === "byok" && !ai.config && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">Enter an API key above to enable AI analysis.</p>}
          </Card>
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-semibold">Export</h2>
            <Button variant="outline" className="w-full" onClick={exportCSV} disabled={!items.length}>Download CSV</Button>
            <div className="space-y-2">
              <label htmlFor="hook" className="text-xs text-muted-foreground">Webhook URL (Slack, Zapier, n8n)</label>
              <input id="hook" type="url" value={hook} onChange={(e) => setHook(e.target.value)} placeholder="https://hooks.slack.com/services/…" className={field} autoComplete="off" />
              <label htmlFor="fmt" className="sr-only">Payload format</label>
              <select id="fmt" value={fmt} onChange={(e) => setFmt(e.target.value as WebhookFormat)} className={field}>
                <option value="slack">Slack message ({"{text}"})</option>
                <option value="generic">Generic JSON (Zapier / n8n)</option>
              </select>
              <Button className="w-full" onClick={send} disabled={!items.length || !hook.trim()}>Send to webhook</Button>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <div aria-live="polite">
            {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={cn("rounded-lg border px-3 py-2 text-sm", msg.kind === "err" ? "border-red-500/40 bg-red-500/10" : "border-border bg-muted")}>{msg.text}</p>}
          </div>
          {!items.length ? (
            <Card className="py-16 text-center text-muted-foreground">No messages yet. Load the sample inbox or paste your own.</Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Pipeline board">
              {STAGES.map((st) => {
                const col = items.filter((i) => i.stage === st).sort((a, b) => b.score - a.score);
                return (
                  <section key={st} aria-labelledby={`col-${st}`} className="rounded-xl bg-muted/50 p-2">
                    <h2 id={`col-${st}`} className="px-2 py-1 text-sm font-semibold">{STAGE_LABEL[st]} <span className="font-normal text-muted-foreground">({col.length})</span></h2>
                    <ul className="space-y-2">
                      {col.map((i) => (
                        <li key={i.lead.id}>
                          <button onClick={() => setSelected(i.lead.id)} aria-pressed={selected === i.lead.id}
                            className={cn("w-full rounded-lg border bg-card p-3 text-left text-sm shadow-sm hover:border-primary", selected === i.lead.id ? "border-primary ring-2 ring-ring/40" : "border-border")}>
                            <span className="flex items-center justify-between gap-2">
                              <span className="font-medium">{i.analysis.fields.name ?? "Unknown sender"}</span>
                              <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", prioClass(i.score))}>{priorityLabel(i.score)} · {i.score}</span>
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">{i.analysis.category.replace("_", " ")}{i.analysis.fields.company ? ` · ${i.analysis.fields.company}` : ""}</span>
                            <span className="mt-1 line-clamp-2 block text-xs">{i.analysis.summary}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}

          {sel && (
            <Card aria-labelledby="detail-h" role="region" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="detail-h" className="text-lg font-semibold">{sel.analysis.fields.name ?? "Unknown sender"}</h2>
                <div className="flex items-center gap-2">
                  <Badge>{sel.mode === "recorded" ? "Recorded demo result" : sel.mode === "heuristic" ? "Keyword heuristic" : "AI result"}</Badge>
                  <label htmlFor="mv" className="sr-only">Move to stage</label>
                  <select id="mv" value={sel.stage} onChange={(e) => move(sel.lead.id, e.target.value as Stage)} className="rounded-lg border border-border bg-background px-2 py-1.5 text-sm">
                    {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold">Original message</h3>
                  <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{sel.lead.text}</pre>
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Extracted fields</h3>
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                    {[["Category", sel.analysis.category.replace("_", " ")], ["Priority", `${priorityLabel(sel.score)} (${sel.score}/100)`], ["Company", sel.analysis.fields.company], ["Email", sel.analysis.fields.email], ["Budget", sel.analysis.fields.budget_usd != null ? `$${sel.analysis.fields.budget_usd.toLocaleString("en-US")}` : null], ["Deadline", sel.analysis.fields.deadline], ["Interest", sel.analysis.fields.interest], ["Urgency", sel.analysis.signals.urgency], ["Sentiment", sel.analysis.signals.sentiment]].map(([k, v]) => (
                      <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v ?? "—"}</dd></div>
                    ))}
                  </dl>
                </div>
              </div>
              <div>
                <label htmlFor="reply" className="text-sm font-semibold">Draft reply (editable)</label>
                <textarea id="reply" rows={6} value={sel.analysis.reply} onChange={(e) => setReply(sel.lead.id, e.target.value)} className={cn(field, "mt-1")} />
                <Button variant="outline" className="mt-2" onClick={() => navigator.clipboard?.writeText(sel.analysis.reply)}>Copy reply</Button>
              </div>
            </Card>
          )}
          <details className="rounded-xl border border-border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">Output schema the AI must follow</summary>
            <pre className="mt-2 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(ANALYSIS_SCHEMA, null, 2)}</pre>
          </details>
        </div>
      </div>
    </div>
  );
}
