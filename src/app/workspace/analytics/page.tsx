"use client";
import { useMemo, useState } from "react";
import { DailyBars, HBars, MixBar, Panel } from "@/components/app/charts";
import { useToast } from "@/components/app/toast";
import { CAT_LABEL, catColor } from "@/components/bay/cat";
import { Button } from "@/components/kit/ui";
import { Empty, PageHeader, Skeleton, field } from "@/components/kit/ui2";
import { computeAnalytics } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import { download } from "@/lib/download";
import { formatDuration } from "@/lib/pipeline";
import { syncRuns } from "@/lib/seed";
import { approvalRate, avgMs, byDay, byUser, categoryMix, outcomeMix, since } from "@/lib/wsa";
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

export default function AnalyticsPage() {
  const ws = useWS();
  const w = useWorkspace();
  const { toast } = useToast();
  const [days, setDays] = useState(14);
  const ev = useMemo(() => since(syncRuns(ws?.events ?? [], w.items), days), [ws?.events, w.items, days]);
  if (!ws) return <Skeleton className="h-64" />;
  if (!ws.events.length) return <><PageHeader title="Analytics" /><Empty title="No runs yet" body="Analyze a few messages and this page fills with charts from your own runs." /></>;
  const series = byDay(ev, days), mix = outcomeMix(ev), cats = categoryMix(ev), users = byUser(ev), rate = approvalRate(ev);
  const board = computeAnalytics(w.items, w.stages, w.b.now);
  // Strips sitting in each open bay right now, and how long they have been there.
  const open = w.stages.slice(0, -1).map((s) => { const here = w.items.filter((i) => i.stage === s.id); return { stage: s.label, count: here.length, avgMs: here.length ? here.reduce((a, i) => a + Math.max(0, w.b.now - i.enteredAt), 0) / here.length : 0 }; });
  const slow = open.filter((s) => s.count > 0).sort((a, b) => b.avgMs - a.avgMs)[0];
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
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel wide title="Runs per day" note={peak.total ? `Busiest: ${plural(peak.total, "run")} on ${peak.label}.` : "No runs in this range."}>
          <DailyBars data={series} label={`Runs per day over the last ${days} days. Busiest day ${peak.label} with ${peak.total}.`} />
        </Panel>
        <Panel title="What happened to drafts" note={`${plural(ev.length, "run")} in range.`}>
          <MixBar label={`Outcomes: ${mix.approved} approved, ${mix.rejected} rejected, ${mix.pending} pending`} parts={[{ name: "Approved", value: mix.approved, fill: "var(--accent)" }, { name: "Rejected", value: mix.rejected, fill: "var(--danger)" }, { name: "Pending", value: mix.pending, fill: "var(--hl)" }]} />
        </Panel>
        <Panel title="What arrived" note="By category.">
          <HBars label="Runs by category" rows={Object.entries(cats).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: CAT_LABEL[k] ?? k, value: v, fill: catColor(k) }))} />
        </Panel>
        <Panel title="Waiting in open bays" note={slow ? `Longest wait: ${slow.stage}, ${formatDuration(slow.avgMs)} on average.` : "Nothing is waiting in an open bay."}>
          <HBars label="Strips in each open bay now, with average time there" rows={open.map((s) => ({ name: s.stage, value: s.avgMs, text: s.count ? `${plural(s.count, "strip")} · ${formatDuration(s.avgMs)}` : "empty" }))} />
        </Panel>
        <Panel title="Priority on the board" note={`Average score ${board.avgScore} across ${plural(board.total, "strip")}.`}>
          <MixBar label={`Priority: ${board.priority.map((p) => `${p.count} ${p.label.toLowerCase()}`).join(", ")}`} parts={board.priority.map((p) => ({ name: p.label, value: p.count, fill: p.label === "High" ? "var(--signal)" : p.label === "Medium" ? "var(--primary)" : "var(--c-spam)" }))} />
        </Panel>
        <Panel wide title="Who ran them">
          <HBars label="Runs by person" rows={users.map((u) => ({ name: u.user, value: u.count, text: plural(u.count, "run") }))} />
        </Panel>
      </div>
    </div>
  );
}
