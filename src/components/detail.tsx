"use client";
import { IconAlert } from "@/components/kit/icons";
import { useState } from "react";
import { Badge, Button, field } from "@/components/kit/ui";
import { DraftBox } from "@/components/kit/draft-box";
import { CAT_LABEL, catColor } from "@/components/bay/cat";
import { TraceView } from "@/components/trace-view";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, fromLocalInput, isOverdue, toLocalInput } from "@/lib/pipeline";
import { TONES, TONE_LABEL, type Tone } from "@/lib/reply";

type Props = {
  item: Item; stages: StageDef[]; now: number; aiOn: boolean; busyReply: boolean; onStop?: () => void; onClose: () => void;
  onMove: (s: string) => void; onReply: (r: string) => void; onGenerate: (t: Tone) => void; onCopied: () => void;
  onDue: (d: number | null) => void; onAssign: (a: string) => void; onAddTag: (t: string) => void; onRemoveTag: (t: string) => void; readOnly?: boolean;
  onApprove: () => void; onReject: (why?: string) => void; onReopen: () => void;
};

export function Detail(p: Props) {
  const { item: sel, stages, now } = p;
  const [tone, setTone] = useState<Tone>("friendly");
  const [tag, setTag] = useState("");
  const [copied, setCopied] = useState(false);
  const [why, setWhy] = useState("");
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
    <div aria-labelledby="detail-h" role="region" className="space-y-4">
      <div className="strip hover:!transform-none" style={{ ["--cat" as string]: catColor(sel.analysis.category) }}>
        <span aria-hidden className="holder" />
        <span className="score-block" data-band={priorityLabel(sel.score)}><span className="score-n">{sel.score}</span><span className="score-l">{priorityLabel(sel.score)}</span></span>
        <div className="min-w-0 space-y-2 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1"><h2 id="detail-h" className="font-display break-words text-3xl font-bold uppercase leading-none">{sel.analysis.fields.name ?? "Unknown sender"}</h2><p className="mt-1 text-sm text-muted-foreground">{sel.analysis.summary}</p></div>
            <Button variant="ghost" onClick={p.onClose} aria-label="Close details" className="-mr-2 -mt-2 !px-3">Close ✕</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span data-testid="approval-badge" className={cn("chip", sel.approval === "approved" ? "chip-clear" : sel.approval === "rejected" ? "chip-no" : "chip-hold")}>{sel.approval === "approved" ? "Approved" : sel.approval === "rejected" ? "Rejected" : "Needs clearance"}</span>
            <Badge>{sel.mode === "recorded" ? "Recorded demo result" : sel.mode === "heuristic" ? "Keyword heuristic" : "AI result"}</Badge>
            <label htmlFor="mv" className="sr-only">Move to stage</label>
            <select id="mv" disabled={p.readOnly} value={sel.stage} onChange={(e) => p.onMove(e.target.value)} className="ml-auto min-h-11 rounded-lg border border-border bg-card px-2 py-1.5 text-sm font-semibold">
              {stages.map((s) => <option key={s.id} value={s.id}>Bay: {s.label}</option>)}
            </select>
          </div>
        </div>
      </div>

      <section aria-label="Clearance" className="rounded-xl border border-border bg-card p-3 sm:p-4">
        <label htmlFor="reply" className="font-display text-lg font-semibold uppercase leading-none">Draft reply (editable)</label>
        <DraftBox id="reply" readOnly={p.readOnly} value={sel.analysis.reply} onChange={(e) => p.onReply(e.target.value)} className={cn(field, "mt-2 block")} />
        {sel.approval === "pending" ? (
          <div data-testid="decide-bar" className="decide mt-2 flex items-center gap-2 bg-card py-2">
            <Button onClick={p.onApprove} disabled={p.readOnly || !sel.analysis.reply} className="!bg-accent !text-background max-sm:!px-3"><span>Approve<span className="max-sm:sr-only"> for send</span></span> ✓</Button>
            <label htmlFor="why" className="sr-only">Reason for rejecting (optional)</label>
            <input id="why" value={why} onChange={(e) => setWhy(e.target.value)} disabled={p.readOnly} placeholder="Reason (optional)" maxLength={200} className={cn(field, "!w-auto min-w-0 flex-1")} />
            <Button variant="outline" className="max-sm:!px-3" disabled={p.readOnly} onClick={() => { p.onReject(why || undefined); setWhy(""); }}>Reject</Button>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-3 py-2">
            <span key={sel.approval} className={cn("stamp text-2xl", sel.approval === "rejected" && "!text-danger")}>{sel.approval === "approved" ? "Cleared" : "Held"}</span>
            <p className="min-w-0 flex-1 basis-40 text-sm text-muted-foreground">{sel.approval === "approved" ? "A person approved this reply. It can now be exported or sent." : "Rejected. It is never exported or sent."}</p>
            <Button variant="outline" disabled={p.readOnly} onClick={p.onReopen}>Reopen</Button>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-border pt-3">
          <label htmlFor="tone" className="sr-only">Reply tone</label>
          <select id="tone" disabled={p.readOnly} value={tone} onChange={(e) => setTone(e.target.value as Tone)} className="min-h-11 rounded-lg border border-border bg-background px-2 text-sm">
            {TONES.map((t) => <option key={t} value={t}>{TONE_LABEL[t]} tone</option>)}
          </select>
          <Button variant="outline" onClick={() => p.onGenerate(tone)} disabled={p.busyReply || p.readOnly}>{p.busyReply ? "Writing…" : p.item.analysis.reply ? "Regenerate draft" : "Generate draft"}</Button>{p.busyReply && p.onStop && <Button variant="ghost" onClick={p.onStop}>Stop</Button>}
          <Button variant="outline" onClick={copy}>{copied ? "Copied ✓" : "Copy reply"}</Button>
          <span className="text-xs text-muted-foreground">{p.aiOn ? "Drafts written by your model; review before sending." : "Demo mode: drafts come from tone templates, not AI."}</span>
        </div>
      </section>

      <div className="grid gap-4 rounded-xl border border-border bg-card p-4 md:grid-cols-2 [&>*]:min-w-0">
        <div>
          <h3 className="kicker">Original message</h3>
          <pre tabIndex={0} aria-label="Original message text" className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-[11.5px] leading-relaxed">{sel.lead.text}</pre>
        </div>
        <div>
          <h3 className="kicker">Extracted fields</h3>
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd>{v ?? "—"}</dd></div>)}
          </dl>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4"><TraceView item={sel} /></div>

      <fieldset disabled={p.readOnly} className="min-w-0 space-y-4 border-0 p-0">
      {p.readOnly && <p role="note" className="text-xs text-muted-foreground">Viewer: read only. You can read and copy, not edit.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="due" className="text-sm font-semibold">Due date (SLA)</label>
          <input id="due" type="datetime-local" value={toLocalInput(sel.dueAt)} onChange={(e) => p.onDue(fromLocalInput(e.target.value))} className={cn(field, "mt-1")} />
          <p role="status" className={cn("mt-1 text-xs", over ? "font-medium text-danger" : "text-muted-foreground")}>{over ? <IconAlert className="mr-1 inline size-4 align-text-bottom" /> : null}{dueLabel(sel, stages, now)}</p>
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
              <Button type="submit" variant="outline" disabled={!tag.trim()}>Add</Button>
            </form>
          </li>
        </ul>
      </div>
      </fieldset>

      <div>
        <h3 className="text-sm font-semibold">Activity</h3>
        <ol aria-label="Activity log" className="mt-1 max-h-48 space-y-1 overflow-auto text-xs">
          {[...sel.activity].reverse().map((a, k) => (
            <li key={k} className="flex gap-2"><time dateTime={new Date(a.at).toISOString()} className="shrink-0 text-muted-foreground">{new Date(a.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time><span>{a.text}</span></li>
          ))}
        </ol>
      </div>
    </div>
  );
}
