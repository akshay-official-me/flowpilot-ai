"use client";
import { Card } from "@/components/kit/ui";
import { computeAnalytics } from "@/lib/analytics";
import type { Item, StageDef } from "@/lib/flow";
import { formatDuration } from "@/lib/pipeline";

const PRIO_FILL = { High: "fill-red-600 dark:fill-red-400", Medium: "fill-amber-600 dark:fill-amber-400", Low: "fill-slate-500 dark:fill-slate-400" } as const;

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-primary">Show data table</summary>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Analytics data table, scrollable">
        <table className="mt-1 w-full text-left text-xs"><caption className="sr-only">{caption}</caption>
          <thead><tr>{head.map((h) => <th key={h} scope="col" className="border-b border-border py-1 pr-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="py-1 pr-3 font-normal">{c}</th> : <td key={j} className="py-1 pr-3 tabular-nums">{c}</td>))}</tr>)}</tbody>
        </table>
      </div>
    </details>
  );
}
const Kpi = ({ label, value, warn }: { label: string; value: string | number; warn?: boolean }) => (
  <Card className="p-4"><p className="text-xs text-muted-foreground">{label}</p><p className={`mt-1 text-2xl font-semibold tabular-nums ${warn ? "text-red-700 dark:text-red-300" : ""}`}>{value}</p></Card>
);

export function AnalyticsView({ items, stages, now }: { items: Item[]; stages: StageDef[]; now: number }) {
  const a = computeAnalytics(items, stages, now);
  if (!items.length) return <Card className="py-16 text-center text-muted-foreground">No data yet. Load the sample inbox or a dataset to see analytics.</Card>;
  const maxV = Math.max(1, ...a.volume.map((v) => v.count));
  const peak = a.volume.reduce((m, v) => (v.count > m.count ? v : m), a.volume[0]);
  const W = 640, H = 200, L = 28, B = 28, T = 16, bw = (W - L) / a.volume.length;
  const hi = a.priority.find((p) => p.label === "High")!.count;
  const totalP = a.priority.reduce((s, p) => s + p.count, 0) || 1;
  const segs = a.priority.map((p, k) => ({ ...p, x: (640 * a.priority.slice(0, k).reduce((t, q) => t + q.count, 0)) / totalP, w: (640 * p.count) / totalP }));
  const maxT = Math.max(1, ...a.stageTime.map((s) => s.avgMs));
  const slow = a.stageTime.reduce((m, s) => (s.avgMs > m.avgMs ? s : m), a.stageTime[0]);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Total items" value={a.total} /><Kpi label="Open (not in last stage)" value={a.open} />
        <Kpi label="Overdue" value={a.overdue} warn={a.overdue > 0} /><Kpi label="Average priority score" value={a.avgScore} />
      </div>
      <p className="text-xs text-muted-foreground">Timestamps of sample and dataset items are generated when you load them (spread over recent days) so the charts have history; imported emails use their Date header; pasted messages use the time you add them.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <h2 className="text-sm font-semibold">Message volume, last 14 days</h2>
          <p className="text-xs text-muted-foreground">{peak.count ? `Busiest day: ${peak.day} with ${peak.count} message(s).` : "No messages in this window."}</p>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bar chart of messages received per day over 14 days. Busiest day ${peak.day} with ${peak.count}.`} className="mt-2 w-full">
            {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W} y1={T + (H - B - T) * (1 - f)} y2={T + (H - B - T) * (1 - f)} className="stroke-border" /><text x={L - 4} y={T + (H - B - T) * (1 - f) + 4} textAnchor="end" className="fill-muted-foreground text-[10px]">{Math.round(maxV * f)}</text></g>)}
            {a.volume.map((v, k) => {
              const h = ((H - B - T) * v.count) / maxV;
              return (
                <g key={v.day}>
                  <rect x={L + k * bw + 4} y={H - B - h} width={bw - 8} height={h} rx={2} className="fill-indigo-600 dark:fill-indigo-400" />
                  {v.count > 0 && <text x={L + k * bw + bw / 2} y={H - B - h - 3} textAnchor="middle" className="fill-foreground text-[10px]">{v.count}</text>}
                  {k % 2 === 1 && <text x={L + k * bw + bw / 2} y={H - 10} textAnchor="middle" className="fill-muted-foreground text-[10px]">{v.day.slice(5)}</text>}
                </g>
              );
            })}
          </svg>
          <Table caption="Messages per day" head={["Day (UTC)", "Messages"]} rows={a.volume.map((v) => [v.day, v.count])} />
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">How much is high priority?</h2>
          <p className="text-xs text-muted-foreground">{hi} of {a.total} item(s) are High priority (score 70+).</p>
          <svg viewBox="0 0 640 70" role="img" aria-label={`Stacked bar of priority mix: ${a.priority.map((p) => `${p.count} ${p.label}`).join(", ")}.`} className="mt-3 w-full">
            {segs.map((p) => <g key={p.label}><rect x={p.x} y={8} width={p.w} height={36} className={PRIO_FILL[p.label]} />{p.w > 40 && <text x={p.x + p.w / 2} y={31} textAnchor="middle" className="fill-white text-[14px] font-semibold dark:fill-black">{p.count}</text>}</g>)}
          </svg>
          <ul className="mt-1 flex flex-wrap gap-4 text-xs">{a.priority.map((p) => <li key={p.label} className="flex items-center gap-1"><svg width="10" height="10" aria-hidden><rect width="10" height="10" className={PRIO_FILL[p.label]} /></svg>{p.label}: {p.count}</li>)}</ul>
          <Table caption="Priority mix" head={["Priority", "Items"]} rows={a.priority.map((p) => [p.label, p.count])} />
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Where do items wait longest?</h2>
          <p className="text-xs text-muted-foreground">{slow.avgMs ? `Longest average stay: ${slow.stage} (${formatDuration(slow.avgMs)}).` : "No time recorded yet."}</p>
          <svg viewBox={`0 0 640 ${stages.length * 36 + 8}`} role="img" aria-label={`Average time in each stage: ${a.stageTime.map((s) => `${s.stage} ${formatDuration(s.avgMs)}`).join(", ")}.`} className="mt-2 w-full">
            {a.stageTime.map((s, k) => { const w = (400 * s.avgMs) / maxT; return (
              <g key={s.stage}>
                <text x={0} y={k * 36 + 24} className="fill-foreground text-[13px]">{s.stage.length > 16 ? s.stage.slice(0, 15) + "…" : s.stage}</text>
                <rect x={150} y={k * 36 + 8} width={Math.max(w, s.avgMs ? 2 : 0)} height={24} rx={2} className="fill-teal-700 dark:fill-teal-400" />
                <text x={150 + w + 6} y={k * 36 + 25} className="fill-foreground text-[12px]">{s.count ? formatDuration(s.avgMs) : "–"}</text>
              </g>
            ); })}
          </svg>
          <Table caption="Average time in stage" head={["Stage", "Average time", "Items counted"]} rows={a.stageTime.map((s) => [s.stage, s.count ? formatDuration(s.avgMs) : "–", s.count])} />
        </Card>
      </div>
    </div>
  );
}
