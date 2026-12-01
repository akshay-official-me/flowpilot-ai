"use client";
import { IconAlert } from "@/components/kit/icons";
import { useState } from "react";
import { Badge, Button, Card, field } from "@/components/kit/ui";
import { TraceView } from "@/components/trace-view";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, fromLocalInput, isOverdue, toLocalInput } from "@/lib/pipeline";
import { TONES, TONE_LABEL, type Tone } from "@/lib/reply";

const CAT_LABEL: Record<string, string> = { sales_lead: "Sales lead", support_request: "Support request", partnership: "Partnership", spam: "Spam", other: "Other" };
type Props = {
  item: Item; stages: StageDef[]; now: number; aiOn: boolean; busyReply: boolean; onStop?: () => void; onClose: () => void;
  onMove: (s: string) => void; onReply: (r: string) => void; onGenerate: (t: Tone) => void; onCopied: () => void;
  onDue: (d: number | null) => void; onAssign: (a: string) => void; onAddTag: (t: string) => void; onRemoveTag: (t: string) => void; readOnly?: boolean;
};

export function Detail(p: Props) {
  const { item: sel, stages, now } = p;
  const [tone, setTone] = useState<Tone>("friendly");
  const [tag, setTag] = useState("");
  const [copied, setCopied] = useState(false);
  const over = isOverdue(sel, stages, now);
  const copy = async () => {
    try { await navigator.clipboard.writeText(sel.analysis.reply); setCopied(true); p.onCopied(); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };
  const rows: [string, string | null][] = [
    ["Category", CAT_LABEL[sel.analysis.category] ?? sel.analysis.category.replace("_", " ")], ["Priority", `${priorityLabel(sel.score)} (${sel.score}/100)`], ["Company", sel.analysis.fields.company], ["Email", sel.analysis.fields.email],
    ["Budget", sel.analysis.fields.budget_usd != null ? `$${sel.analysis.fields.budget_usd.toLocaleString("en-US")}` : null], ["Deadline", sel.analysis.fields.deadline], ["Interest", sel.analysis.fields.interest],
    ["Urgency", sel.analysis.signals.urgency], ["Sentiment", sel.analysis.signals.sentiment],
  ];
  return (
    <Card aria-labelledby="detail-h" role="region" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="detail-h" className="text-lg font-semibold">{sel.analysis.fields.name ?? "Unknown sender"}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Badge data-testid="approval-badge" className={sel.approval === "approved" ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : sel.approval === "rejected" ? "bg-red-500/15 text-red-700 dark:text-red-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300"}>{sel.approval === "approved" ? "Approved" : sel.approval === "rejected" ? "Rejected" : "Awaiting approval"}</Badge>
          <Badge>{sel.mode === "recorded" ? "Recorded demo result" : sel.mode === "heuristic" ? "Keyword heuristic" : "AI result"}</Badge>
          <label htmlFor="mv" className="sr-only">Move to stage</label>
          <select id="mv" disabled={p.readOnly} value={sel.stage} onChange={(e) => p.onMove(e.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-2 py-1.5 text-sm">
            {stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <Button variant="ghost" onClick={p.onClose} aria-label="Close details">Close</Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold">Original message</h3>
          <pre tabIndex={0} aria-label="Original message text" className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 text-xs">{sel.lead.text}</pre>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Extracted fields</h3>
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v ?? "—"}</dd></div>)}
          </dl>
        </div>
      </div>

      <TraceView item={sel} />

      <fieldset disabled={p.readOnly} className="min-w-0 space-y-4 border-0 p-0">
      {p.readOnly && <p role="note" className="text-xs text-muted-foreground">Viewer: read only. You can read and copy, not edit.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="due" className="text-sm font-semibold">Due date (SLA)</label>
          <input id="due" type="datetime-local" value={toLocalInput(sel.dueAt)} onChange={(e) => p.onDue(fromLocalInput(e.target.value))} className={cn(field, "mt-1")} />
          <p role="status" className={cn("mt-1 text-xs", over ? "font-medium text-red-700 dark:text-red-300" : "text-muted-foreground")}>{over ? <IconAlert className="mr-1 inline size-4 align-text-bottom" /> : null}{dueLabel(sel, stages, now)}</p>
        </div>
        <div>
          <label htmlFor="assignee" className="text-sm font-semibold">Assignee</label>
          <input id="assignee" defaultValue={sel.assignee ?? ""} key={sel.lead.id + (sel.assignee ?? "")} onBlur={(e) => p.onAssign(e.target.value)} placeholder="Unassigned" maxLength={40} className={cn(field, "mt-1")} />
        </div>
      </div>
      <div>
        <h3 className="text-sm font-semibold">Tags</h3>
        <ul className="mt-1 flex flex-wrap items-center gap-2">
          {sel.tags.map((t) => (
            <li key={t}><button onClick={() => p.onRemoveTag(t)} aria-label={`Remove tag ${t}`} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border px-3 text-xs hover:bg-muted">#{t} <span aria-hidden>×</span></button></li>
          ))}
          <li>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (tag.trim()) { p.onAddTag(tag); setTag(""); } }}>
              <label htmlFor="add-tag" className="sr-only">Add a tag</label>
              <input id="add-tag" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Add tag…" maxLength={24} className={cn(field, "w-36")} />
              <Button type="submit" variant="outline" className="shrink-0 whitespace-nowrap" disabled={!tag.trim()}>Add</Button>
            </form>
          </li>
        </ul>
      </div>
      </fieldset>

      <div>
        <label htmlFor="reply" className="text-sm font-semibold">Draft reply (editable)</label>
        <textarea id="reply" readOnly={p.readOnly} rows={7} value={sel.analysis.reply} onChange={(e) => p.onReply(e.target.value)} className={cn(field, "mt-1")} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label htmlFor="tone" className="sr-only">Reply tone</label>
          <select id="tone" disabled={p.readOnly} value={tone} onChange={(e) => setTone(e.target.value as Tone)} className="min-h-11 rounded-lg border border-border bg-background px-2 text-sm">
            {TONES.map((t) => <option key={t} value={t}>{TONE_LABEL[t]} tone</option>)}
          </select>
          <Button variant="outline" onClick={() => p.onGenerate(tone)} disabled={p.busyReply || p.readOnly}>{p.busyReply ? "Writing…" : p.item.analysis.reply ? "Regenerate draft" : "Generate draft"}</Button>{p.busyReply && p.onStop && <Button variant="ghost" onClick={p.onStop}>Stop</Button>}
          <Button variant="outline" onClick={copy}>{copied ? "Copied ✓" : "Copy reply"}</Button>
          <span className="text-xs text-muted-foreground">{p.aiOn ? "Drafts written by your model; review before sending." : "Demo mode: drafts come from tone templates, not AI."}</span>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">Activity</h3>
        <ol aria-label="Activity log" className="mt-1 max-h-48 space-y-1 overflow-auto text-xs">
          {[...sel.activity].reverse().map((a, k) => (
            <li key={k} className="flex gap-2"><time dateTime={new Date(a.at).toISOString()} className="shrink-0 text-muted-foreground">{new Date(a.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time><span>{a.text}</span></li>
          ))}
        </ol>
      </div>
    </Card>
  );
}
