"use client";
import { useMemo, useState, type ReactNode } from "react";
import { DailyBars } from "@/components/app/charts";
import { BoardNow, Ledger } from "@/components/app/insight-figures";
import { useToast } from "@/components/app/toast";
import { Button } from "@/components/kit/ui";
import { Empty, PageHeader, Skeleton, field } from "@/components/kit/ui2";
import { computeAnalytics } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { download } from "@/lib/download";
import { syncRuns } from "@/lib/seed";
import { approvalRate, avgMs, byDay, since } from "@/lib/wsa";
import { logActivity, useWS } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Readout({ label, value, hint, alert }: { label: string; value: string; hint: string; alert?: boolean }) {
  return (
    <div className="border-l border-[var(--console-line)] px-4 py-3">
      <p className="font-mono text-[11px] uppercase tracking-[0.09em] text-console-mute">{label}</p>
      <p className={cn("num mt-1 text-5xl font-bold leading-none", alert && "text-[#ff9d66]")}>{value}</p>
      <p className="mt-1 text-xs text-console-mute">{hint}</p>
    </div>
  );
}

/** A ruled figure with its title in the margin, like a page of the tower log. */
function Figure({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-t-[3px] border-primary pb-6 pt-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div><h2 className="font-display text-3xl font-bold uppercase leading-none">{title}</h2><p className="mt-2 text-sm text-muted-foreground">{note}</p></div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function AnalyticsPage() {
  const ws = useWS();
  const w = useWorkspace();
  const { toast } = useToast();
  const [days, setDays] = useState(14);
  const ev = useMemo(() => since(syncRuns(ws?.events ?? [], w.items), days), [ws?.events, w.items, days]);
  if (!ws) return <Skeleton className="h-64" />;
  if (!ws.events.length) return <><PageHeader title="Analytics" /><Empty title="No runs yet" body="Analyze a few messages and this page fills with charts from your own runs." /></>;
  const series = byDay(ev, days), rate = approvalRate(ev);
  const board = computeAnalytics(w.items, w.stages, w.b.now);
  const peak = series.reduce((m, d) => (d.total > m.total ? d : m), series[0]);
  const csv = () => { download("flowpilot-runs.csv", ["time,user,category,urgency,mode,outcome,ms", ...ev.map((e) => [new Date(e.t).toISOString(), e.user, e.category, e.urgency, e.mode, e.outcome, e.ms].join(","))].join("\n"), "text/csv"); logActivity("exported run analytics", `${ev.length} runs`, "export"); toast("Runs CSV downloaded."); };
  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" sub="From this workspace's run history and the board as it stands. Sample messages have generated arrival times."
        actions={<><div><label htmlFor="range" className="sr-only">Time range</label><select id="range" value={days} onChange={(e) => setDays(Number(e.target.value))} className={field + " !w-auto"}><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={28}>Last 28 days</option></select></div><Button variant="outline" onClick={csv}>Export CSV</Button></>} />
      <div className="console-bar rise grid grid-cols-2 overflow-hidden rounded-xl lg:grid-cols-4">
        <Readout label="Runs" value={ev.length.toLocaleString("en-US")} hint={`last ${days} days · ${avgMs(ev)} ms each`} />
        <Readout label="Approval rate" value={`${Math.round(rate * 100)}%`} hint="of decided drafts" />
        <Readout label="Awaiting clearance" value={String(w.items.filter((i) => i.approval === "pending").length)} hint="on the board now" />
        <Readout label="Overdue" value={String(board.overdue)} hint="reply clocks past due" alert={board.overdue > 0} />
        <div aria-hidden className="runway col-span-full !h-[3px]" />
      </div>
      <Figure title="Runs per day" note={peak.total ? `Busiest: ${plural(peak.total, "run")} on ${peak.label}.` : "No runs in this range."}>
        <DailyBars data={series} label={`Runs per day over the last ${days} days. Busiest day ${peak.label} with ${peak.total}.`} />
      </Figure>
      <Figure title="Where every run went" note="What arrived, and what a person decided about the draft.">
        <Ledger events={ev} />
      </Figure>
      <Figure title="The board right now" note={`${plural(board.open, "open strip")}. The number on each block is its priority score; open one to work it.`}>
        <BoardNow items={w.items} stages={w.stages} now={w.b.now} />
      </Figure>
    </div>
  );
}
