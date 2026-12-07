"use client";
import { useState } from "react";
import { CAT_LABEL, catColor } from "@/components/bay/cat";
import { TraceTicks } from "@/components/bay/strip";
import { TraceView } from "@/components/trace-view";
import { Badge, Button, field } from "@/components/kit/ui";
import { DraftBox } from "@/components/kit/draft-box";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, isOverdue, pendingItems, sortItems } from "@/lib/pipeline";

type Props = {
  items: Item[]; stages: StageDef[]; now: number; readOnly?: boolean;
  onApprove: (id: string, editedReply?: string) => void; onReject: (id: string, reason: string) => void; onReopen: (id: string) => void; onOpen: (id: string) => void; onLoad?: () => void;
};
const who = (i: Item) => i.analysis.fields.name ?? i.analysis.fields.company ?? "Unknown sender";

/** The one draft on the desk: what arrived, what we would send, and the two calls a person can make. */
function QueueCard({ item, stages, now, readOnly, onApprove, onReject }: { item: Item; stages: StageDef[]; now: number; readOnly?: boolean; onApprove: Props["onApprove"]; onReject: Props["onReject"] }) {
  const id = item.lead.id;
  const [draft, setDraft] = useState(item.analysis.reply);
  const [reason, setReason] = useState("");
  const changed = draft.trim() !== item.analysis.reply && draft.trim() !== "";
  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card" data-testid="queue-card" aria-labelledby={`q-${id}`}>
      <div className="strip rise !rounded-none !border-0 !border-b !shadow-none hover:!transform-none" style={{ ["--cat" as string]: catColor(item.analysis.category) }}>
        <span aria-hidden className="holder !rounded-none" />
        <span className="score-block" data-band={priorityLabel(item.score)}><span className="score-n">{item.score}</span><span className="score-l">{priorityLabel(item.score)}</span></span>
        <div className="min-w-0 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 id={`q-${id}`} className="font-display text-2xl font-bold uppercase leading-none">{who(item)}</h2><Badge>{item.mode === "recorded" ? "Recorded demo result" : item.mode === "heuristic" ? "Keyword heuristic" : "AI result"}</Badge></div>
          <p className="mt-1 text-sm text-muted-foreground max-sm:line-clamp-2">{item.analysis.summary}</p>
          <p className="mt-1.5 flex flex-wrap gap-1.5"><span className="chip">{CAT_LABEL[item.analysis.category]}</span><span className={cn("chip", isOverdue(item, stages, now) && "chip-late")}>{dueLabel(item, stages, now)}</span></p>
        </div>
      </div>
      <div className="grid items-start gap-3 p-3 sm:gap-4 sm:p-4 xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] [&>*]:min-w-0">
        <div><h3 className="kicker">What arrived</h3><pre tabIndex={0} aria-label="Original message" className="mt-1 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-[11.5px] leading-relaxed">{item.lead.text}</pre></div>
        <div className="flex flex-col"><label htmlFor={`draft-${id}`} className="kicker">Draft reply (editable)</label><DraftBox id={`draft-${id}`} readOnly={readOnly} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} className={`${field} mt-1`} /></div>
      </div>
      {/* On phones the two calls stay pinned above the section bar, so a decision never needs scrolling. */}
      <div data-testid="decide-bar" className="flex items-center gap-2 border-y border-dashed border-border bg-bay px-3 py-2 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-[calc(4rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:border-t-2 max-lg:border-solid max-lg:border-t-foreground sm:px-4 lg:sticky lg:bottom-0 lg:z-10">
        <Button onClick={() => onApprove(id, changed ? draft : undefined)} disabled={!draft.trim() || readOnly} className="whitespace-nowrap !bg-accent !text-background max-lg:order-last"><span>Approve<span className="max-sm:sr-only">{changed ? " edited draft" : " for send"}</span></span> ✓</Button>
        <label htmlFor={`why-${id}`} className="sr-only">Reason for rejecting (optional)</label>
        <input id={`why-${id}`} value={reason} disabled={readOnly} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason (optional)" className={cn(field, "!w-auto min-w-0 flex-1")} />
        <Button variant="outline" className="max-lg:order-first" disabled={readOnly} onClick={() => onReject(id, reason)}>Reject</Button>
      </div>
      <div className="p-4"><TraceView item={item} heading="h3" /></div>
    </article>
  );
}

export function ApprovalsView({ items, stages, now, readOnly, onApprove, onReject, onReopen, onOpen, onLoad }: Props) {
  const pending = sortItems(pendingItems(items), "due");
  const decided = items.filter((i) => i.approval !== "pending");
  const approved = decided.filter((i) => i.approval === "approved").length;
  const [pick, setPick] = useState<string | null>(null);
  const [stamp, setStamp] = useState<{ n: number; text: string; ok: boolean } | null>(null);
  const current = pending.find((i) => i.lead.id === pick) ?? pending[0];
  const decide = (id: string, ok: boolean, fn: () => void) => {
    const k = pending.findIndex((i) => i.lead.id === id);
    setPick((pending[k + 1] ?? pending[k - 1])?.lead.id ?? null);
    setStamp({ n: (stamp?.n ?? 0) + 1, text: who(pending[k]), ok });
    fn();
  };
  return (
    <div className="space-y-3 max-lg:pb-14">
      <div className="console-bar flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl px-3 py-2 sm:px-4">
        <p role="status" className="font-display text-base font-semibold uppercase sm:text-xl" data-testid="queue-count">{pending.length} waiting, {approved} approved, {decided.length - approved} rejected</p>
        {stamp ? <p key={stamp.n} className="flex items-center gap-3 text-sm"><span className={cn("stamp text-base", stamp.ok ? "!text-[#52dca2]" : "!text-[#ff958d]")}>{stamp.ok ? "Cleared" : "Held"}</span>{stamp.text}</p> : <p className="text-sm text-console-mute max-sm:hidden">Nothing is exported or sent until a person approves it.</p>}
      </div>
      {!items.length && <div className="space-y-3 rounded-xl border-2 border-dashed border-border bg-bay p-8 text-center text-sm text-muted-foreground"><p>No messages yet. Load the samples or add your own, and each draft will wait here for your decision.</p>{onLoad && <Button onClick={onLoad}>Load sample inbox</Button>}</div>}
      {!!items.length && !pending.length && <div className="radar-grid rounded-xl border-2 border-dashed border-border bg-bay p-10 text-center" data-testid="queue-empty"><span className="stamp text-3xl">All clear</span><p className="mt-4 text-sm text-muted-foreground">The queue is empty: every message has a decision.</p></div>}
      {current && (
        <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)] [&>*]:min-w-0">
          <section aria-labelledby="hold-h" className="rounded-xl bg-bay p-2">
            <h2 id="hold-h" className="font-display px-1 pb-1 text-base font-semibold uppercase sm:pb-2 sm:text-lg">Holding short <span className="num">{pending.length}</span></h2>
            <ol className="flex gap-2 overflow-x-auto p-1 lg:max-h-[44rem] lg:flex-col lg:overflow-y-auto">
              {pending.map((i) => (
                <li key={i.lead.id} className="strip shrink-0 max-lg:w-56 hover:!transform-none data-[on=true]:!transform-none" data-on={i.lead.id === current.lead.id} style={{ ["--cat" as string]: catColor(i.analysis.category) }}>
                  <span aria-hidden className="holder" /><span className="score-block" data-band={priorityLabel(i.score)}><span className="score-n !text-2xl">{i.score}</span></span>
                  <button type="button" aria-current={i.lead.id === current.lead.id} onClick={() => setPick(i.lead.id)} className="min-h-14 min-w-0 px-2.5 py-2 text-left">
                    <span className="font-display block truncate text-base font-semibold uppercase leading-tight">{who(i)}</span>
                    <span className="mt-1 flex items-center justify-between gap-2"><span className={cn("truncate font-mono text-[10.5px]", isOverdue(i, stages, now) ? "font-semibold text-danger" : "text-muted-foreground")}>{dueLabel(i, stages, now)}</span><span className="max-sm:hidden"><TraceTicks item={i} /></span></span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <QueueCard key={current.lead.id + current.analysis.reply} item={current} stages={stages} now={now} readOnly={readOnly} onApprove={(id, e) => decide(id, true, () => onApprove(id, e))} onReject={(id, r) => decide(id, false, () => onReject(id, r))} />
        </div>
      )}
      {!!decided.length && (
        <section aria-labelledby="log-h" className="rounded-xl border border-border bg-card p-4">
          <h2 id="log-h" className="font-display text-xl font-semibold uppercase">Decisions and audit log</h2>
          <ul className="mt-2 grid gap-2 md:grid-cols-2">
            {decided.map((i) => (
              <li key={i.lead.id} className="rounded-lg border border-border p-2 text-sm" data-testid="decided">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1"><strong>{who(i)}</strong> <span className={cn("chip", i.approval === "rejected" ? "chip-no" : "chip-clear")}>{i.approval === "rejected" ? "Rejected" : "Approved"}</span></span>
                  <Button variant="ghost" onClick={() => onOpen(i.lead.id)} aria-label={`Open ${who(i)}`}>Open</Button>
                  <Button variant="outline" disabled={readOnly} onClick={() => onReopen(i.lead.id)} aria-label={`Send ${who(i)} back to the queue`}>Reopen</Button>
                </div>
                <details><summary className="inline-flex min-h-11 cursor-pointer items-center text-xs text-primary">Audit trail ({i.audit.length})</summary>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    {i.audit.map((a, k) => <li key={k}>{new Date(a.at).toISOString().slice(0, 16).replace("T", " ")} UTC · {a.action}{a.note ? ` · ${a.note}` : ""}{a.action === "edited" ? " (draft text changed; before/after kept)" : ""}</li>)}
                  </ul></details>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
