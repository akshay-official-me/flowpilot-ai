"use client";
import { useState } from "react";
import { TraceView } from "@/components/trace-view";
import { Badge, Button, Card, field } from "@/components/kit/ui";
import type { Item } from "@/lib/flow";
import { pendingItems } from "@/lib/pipeline";

type Props = {
  items: Item[]; onApprove: (id: string, editedReply?: string) => void; onReject: (id: string, reason: string) => void; onReopen: (id: string) => void; onOpen: (id: string) => void; onLoad?: () => void;
};
const who = (i: Item) => i.analysis.fields.name ?? i.analysis.fields.company ?? "Unknown sender";

function QueueCard({ item, onApprove, onReject }: { item: Item; onApprove: Props["onApprove"]; onReject: Props["onReject"] }) {
  const id = item.lead.id;
  const [draft, setDraft] = useState(item.analysis.reply);
  const [reason, setReason] = useState("");
  const changed = draft.trim() !== item.analysis.reply && draft.trim() !== "";
  return (
    <li>
      <Card className="space-y-3" data-testid="queue-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold">{who(item)}</h3>
          <Badge>{item.mode === "recorded" ? "Recorded demo result" : item.mode === "heuristic" ? "Keyword heuristic" : "AI result"}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">{item.analysis.summary}</p>
        <TraceView item={item} heading="h4" />
        <div>
          <label htmlFor={`draft-${id}`} className="text-sm font-semibold">Draft reply (editable)</label>
          <textarea id={`draft-${id}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={5} maxLength={2000} className={`${field} mt-1`} />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Button onClick={() => onApprove(id, changed ? draft : undefined)} disabled={!draft.trim()}>{changed ? "Approve edited draft" : "Approve"}</Button>
          <div className="min-w-40 flex-1">
            <label htmlFor={`why-${id}`} className="sr-only">Reason for rejecting (optional)</label>
            <input id={`why-${id}`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="Reason to reject (optional)" className={field} />
          </div>
          <Button variant="outline" onClick={() => onReject(id, reason)}>Reject</Button>
        </div>
      </Card>
    </li>
  );
}

export function ApprovalsView({ items, onApprove, onReject, onReopen, onOpen, onLoad }: Props) {
  const pending = pendingItems(items);
  const decided = items.filter((i) => i.approval !== "pending");
  return (
    <div className="space-y-4">
      <Card className="space-y-1">
        <h2 className="text-sm font-semibold">Human approval queue</h2>
        <p className="text-xs text-muted-foreground">Nothing is exported or sent to a webhook until a person approves it. You can approve as is, edit the draft and approve, or reject. Rejections stay in the audit log and are never released. Editing an approved draft later sends it back here.</p>
        <p role="status" className="text-sm font-medium" data-testid="queue-count">{pending.length} waiting, {decided.filter((i) => i.approval === "approved").length} approved, {decided.filter((i) => i.approval === "rejected").length} rejected</p>
      </Card>
      {!items.length && <Card className="space-y-3 text-sm text-muted-foreground"><p>No messages yet. Load the samples or add your own, and each draft will wait here for your decision.</p>{onLoad && <Button onClick={onLoad}>Load sample inbox</Button>}</Card>}
      {!!items.length && !pending.length && <Card className="text-sm text-muted-foreground" data-testid="queue-empty">The queue is empty: every message has a decision.</Card>}
      <ul className="space-y-3">{pending.map((i) => <QueueCard key={i.lead.id} item={i} onApprove={onApprove} onReject={onReject} />)}</ul>
      {!!decided.length && (
        <Card className="space-y-2">
          <h3 className="text-sm font-semibold">Decisions and audit log</h3>
          <ul className="space-y-2">
            {decided.map((i) => (
              <li key={i.lead.id} className="rounded-lg border border-border p-2 text-sm" data-testid="decided">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1"><strong>{who(i)}</strong> <Badge className={i.approval === "rejected" ? "bg-red-500/15 text-red-700 dark:text-red-300" : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"}>{i.approval === "rejected" ? "Rejected" : "Approved"}</Badge></span>
                  <Button variant="ghost" onClick={() => onOpen(i.lead.id)} aria-label={`Open ${who(i)} on the board`}>Open</Button>
                  <Button variant="outline" onClick={() => onReopen(i.lead.id)} aria-label={`Send ${who(i)} back to the queue`}>Reopen</Button>
                </div>
                <details><summary className="inline-flex min-h-11 cursor-pointer items-center text-xs text-primary">Audit trail ({i.audit.length})</summary>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    {i.audit.map((a, k) => <li key={k}>{new Date(a.at).toISOString().slice(0, 16).replace("T", " ")} UTC · {a.action}{a.note ? ` · ${a.note}` : ""}{a.action === "edited" ? " (draft text changed; before/after kept)" : ""}</li>)}
                  </ul></details>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
