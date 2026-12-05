"use client";
import Link from "next/link";
import { Button, Card } from "@/components/kit/ui";
import { Avatar, PageHeader, Stat, ago } from "@/components/kit/ui2";
import { pendingItems, isOverdue } from "@/lib/pipeline";
import { syncRuns } from "@/lib/seed";
import { approvalRate, since } from "@/lib/wsa";
import { update, useWS } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

export default function Overview() {
  const ws = useWS()!;
  const w = useWorkspace();
  const { items, b } = w;
  const pending = pendingItems(items);
  const overdue = items.filter((i) => isOverdue(i, w.stages, b.now)).length;
  const week = since(syncRuns(ws.events, items), 7);
  const first = ws.session!.name.split(" ")[0];
  const hour = new Date().getHours();
  const checklist = [
    ["Load some messages", items.length > 0, "/workspace/inbox/"],
    ["Approve one reply", items.some((i) => i.approval === "approved"), "/workspace/approvals/"],
    ["Export or send approved work", b.deliveries.length > 0 || ws.activity.some((a) => a.kind === "export" && a.actor === ws.session!.name), "/workspace/integrations/"],
    ["Invite a teammate", ws.activity.some((a) => a.actor === ws.session!.name && a.verb === "invited"), "/workspace/team/"],
    ["Choose your approval policy", ws.activity.some((a) => a.target === "approval policy"), "/workspace/settings/"],
  ] as const;
  const done = checklist.filter((c) => c[1]).length;
  return (
    <div className="space-y-5">
      <PageHeader title={`${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, ${first}`} sub={`${ws.settings.workspace} · ${pending.length} awaiting your approval${overdue ? ` · ${overdue} overdue` : ""}`} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Messages" value={String(items.length)} hint="on your board" />
        <Stat label="Awaiting approval" value={String(pending.length)} hint={pending.length ? "nothing is sent until approved" : "queue is clear"} tone={pending.length ? "warn" : "ok"} />
        <Stat label="Overdue" value={String(overdue)} hint="past their SLA" tone={overdue ? "warn" : "ok"} />
        <Stat label="Approval rate (7d)" value={week.length ? `${Math.round(approvalRate(week) * 100)}%` : "–"} hint="from run history" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] [&>*]:min-w-0">
        <Card className="space-y-3"><div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Needs your decision</h2><Link href="/workspace/approvals/" className="inline-flex min-h-11 items-center text-sm underline">Open approvals</Link></div>
          {pending.length ? <ul className="divide-y divide-border">{pending.slice(0, 5).map((i) => (
            <li key={i.lead.id}><Link href={`/workspace/inbox/item/?id=${encodeURIComponent(i.lead.id)}`} className="flex min-h-11 items-center gap-3 py-2 text-sm hover:bg-muted"><span className="min-w-0 flex-1 truncate"><strong className="font-medium">{i.analysis.fields.name ?? "Unknown sender"}</strong> <span className="text-muted-foreground">{i.analysis.summary}</span></span><span className="kicker shrink-0">score {i.score}</span></Link></li>
          ))}</ul> : <p className="text-sm text-muted-foreground">{items.length ? "All caught up." : "No messages yet. Load a sample inbox from the Inbox page."}</p>}
          {!items.length && <Button onClick={() => void w.loadSamples()} disabled={w.busy}>Load sample inbox</Button>}
        </Card>
        {!ws.checklistDismissed && (
          <Card className="space-y-2"><div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Get set up</h2><span className="kicker">{done}/{checklist.length}</span></div>
            <progress className="sr-only" value={done} max={checklist.length} />
            <ul className="space-y-1 text-sm">{checklist.map(([t, d, href]) => <li key={t}><Link href={href} className="flex min-h-11 items-center gap-2 hover:underline"><span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border text-[11px] ${d ? "border-accent bg-accent text-background" : "border-foreground/40"}`}>{d ? "✓" : ""}</span><span className={d ? "text-muted-foreground line-through" : ""}>{t}</span><span className="sr-only">{d ? " (done)" : " (to do)"}</span></Link></li>)}</ul>
            <Button variant="ghost" onClick={() => update((x) => ({ ...x, checklistDismissed: true }))}>Hide checklist</Button></Card>
        )}
      </div>
      <Card className="space-y-2"><div className="flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Recent activity</h2><Link href="/workspace/activity/" className="inline-flex min-h-11 items-center text-sm underline">Full log</Link></div>
        <ul className="divide-y divide-border">{ws.activity.slice(0, 6).map((a) => <li key={a.id} className="flex items-center gap-3 py-2 text-sm"><Avatar name={a.actor} /><p className="min-w-0 flex-1"><strong className="font-medium">{a.actor}</strong> {a.verb} <span className="text-muted-foreground">{a.target}</span></p><span className="shrink-0 text-xs text-muted-foreground">{ago(a.t)}</span></li>)}</ul></Card>
    </div>
  );
}
