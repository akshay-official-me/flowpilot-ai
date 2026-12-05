"use client";
import { useMemo, useState } from "react";
import { AnalyticsView } from "@/components/analytics-view";
import { DailyBars, HBars, MixBar } from "@/components/app/charts";
import { useToast } from "@/components/app/toast";
import { Button, Card } from "@/components/kit/ui";
import { Empty, PageHeader, Skeleton, Stat, field } from "@/components/kit/ui2";
import { download } from "@/lib/download";
import { syncRuns } from "@/lib/seed";
import { approvalRate, avgMs, byDay, byUser, categoryMix, outcomeMix, since } from "@/lib/wsa";
import { logActivity, useWS } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

const NAMES: Record<string, string> = { sales_lead: "Sales lead", support_request: "Support", partnership: "Partnership", spam: "Spam", other: "Other" };

export default function AnalyticsPage() {
  const ws = useWS();
  const w = useWorkspace();
  const { toast } = useToast();
  const [days, setDays] = useState(28);
  const ev = useMemo(() => since(syncRuns(ws?.events ?? [], w.items), days), [ws?.events, w.items, days]);
  if (!ws) return <Skeleton className="h-64" />;
  if (!ws.events.length) return <><PageHeader title="Analytics" /><Empty title="No runs yet" body="Analyze a few messages and this page fills with charts from your own runs." /></>;
  const series = byDay(ev, days), mix = outcomeMix(ev), cats = categoryMix(ev), users = byUser(ev), rate = approvalRate(ev);
  const peak = series.reduce((m, d) => (d.total > m.total ? d : m), series[0]);
  const csv = () => { download("flowpilot-runs.csv", ["time,user,category,urgency,mode,outcome,ms", ...ev.map((e) => [new Date(e.t).toISOString(), e.user, e.category, e.urgency, e.mode, e.outcome, e.ms].join(","))].join("\n"), "text/csv"); logActivity("exported run analytics", `${ev.length} runs`, "export"); toast("Runs CSV downloaded."); };
  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" sub="Computed from this workspace's run history: one run for each sample message, plus every message you analyze here."
        actions={<><div><label htmlFor="range" className="sr-only">Time range</label><select id="range" value={days} onChange={(e) => setDays(Number(e.target.value))} className={field + " !w-auto"}><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={28}>Last 28 days</option></select></div><Button variant="outline" onClick={csv}>Export CSV</Button></>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Runs" value={ev.length.toLocaleString()} hint={`last ${days} days`} />
        <Stat label="Approval rate" value={`${Math.round(rate * 100)}%`} hint="of decided drafts" tone={rate > 0.75 ? "ok" : "warn"} />
        <Stat label="Awaiting review" value={String(mix.pending)} hint="not yet approved or rejected" />
        <Stat label="Mean latency" value={`${avgMs(ev)} ms`} hint="mean per run; demo mode is local" />
      </div>
      <Card className="space-y-2"><h2 className="font-display text-lg font-semibold">Runs per day</h2>
        <p className="text-sm text-muted-foreground">{peak.total ? `Peak: ${peak.total} runs on ${peak.label}.` : "No runs in this range."}</p>
        <DailyBars data={series} label={`Runs per day over the last ${days} days. Peak ${peak.total} on ${peak.label}.`} /></Card>
      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">What happens to drafts?</h2>
          <MixBar label={`Outcomes: ${mix.approved} approved, ${mix.rejected} rejected, ${mix.pending} pending`} parts={[{ name: "Approved", value: mix.approved, fill: "var(--accent)" }, { name: "Rejected", value: mix.rejected, fill: "var(--danger)" }, { name: "Pending", value: mix.pending, fill: "var(--hl)" }]} /></Card>
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">What kind of messages?</h2>
          <HBars label="Runs by category" rows={Object.entries(cats).filter(([, v]) => v > 0).map(([k, v]) => ({ name: NAMES[k] ?? k, value: v }))} /></Card>
        <Card className="space-y-3"><h2 className="font-display text-lg font-semibold">Who runs the most?</h2>
          <HBars label="Runs by person" rows={users.map((u) => ({ name: u.user, value: u.count }))} /></Card>
      </div>
      <h2 className="font-display pt-4 text-xl font-semibold">Current board</h2>
      <AnalyticsView items={w.items} stages={w.stages} now={w.b.now} />
    </div>
  );
}
