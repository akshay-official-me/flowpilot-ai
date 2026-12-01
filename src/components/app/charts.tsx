"use client";
import { useId, useState } from "react";
import type { DayPoint } from "@/lib/wsa";

/** Stacked daily bars (answered + not found). Hand-drawn SVG: bars from zero, the peak labelled, a table behind a disclosure. */
export function DailyBars({ data, label }: { data: DayPoint[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const W = 640, H = 200, pl = 28, pb = 22, pt = 18;
  const max = Math.max(4, ...data.map((d) => d.total));
  const top = Math.ceil(max / 4) * 4;
  const bw = (W - pl) / data.length;
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / top);
  const peak = data.reduce((m, d, i) => (d.total > data[m].total ? i : m), 0);
  const step = data.length > 20 ? 7 : data.length > 10 ? 3 : 2;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} className="h-auto w-full">
        <title id={id}>{label}</title>
        {[0, 1, 2, 3, 4].map((i) => { const v = (top / 4) * i; return <g key={i}><line x1={pl} x2={W} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" /><text x={pl - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="var(--muted-foreground)">{v}</text></g>; })}
        {data.map((d, i) => {
          const x = pl + i * bw + bw * 0.14, w = bw * 0.72;
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pl + i * bw} y={pt} width={bw} height={H - pt - pb} fill="transparent" />
              <rect x={x} y={y(d.approved)} width={w} height={Math.max(0, y(0) - y(d.approved))} rx="2" fill="var(--primary)" opacity={hover === null || hover === i ? 1 : 0.45} />
              {d.other > 0 && <rect x={x} y={y(d.total)} width={w} height={y(d.approved) - y(d.total)} rx="2" fill="var(--hl)" stroke="var(--foreground)" strokeWidth="0.6" opacity={hover === null || hover === i ? 1 : 0.45} />}
              {i % step === data.length % step || i === data.length - 1 ? <text x={x + w / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--muted-foreground)">{d.label}</text> : null}
            </g>
          );
        })}
        <text x={pl + peak * bw + bw / 2} y={y(data[peak].total) - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--foreground)">{data[peak].total}</text>
      </svg>
      <p className="mt-1 min-h-5 text-xs text-muted-foreground" aria-live="polite">{hover !== null ? `${data[hover].label}: ${data[hover].total} runs, ${data[hover].approved} approved` : "Dark bars: approved. Amber: rejected or still pending."}</p>
      <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-xs font-medium underline">Show the numbers</summary>
        <div className="max-h-56 overflow-auto"><table className="w-full text-left text-xs tabular-nums"><thead><tr><th className="py-1 pr-3">Day</th><th className="pr-3">Approved</th><th className="pr-3">Rejected or pending</th><th>Total</th></tr></thead><tbody>{data.map((d) => <tr key={d.day} className="border-t border-border"><td className="py-1 pr-3">{d.day}</td><td className="pr-3">{d.approved}</td><td className="pr-3">{d.other}</td><td>{d.total}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}

/** Horizontal bars with the value at the tip; one accent, sorted. */
export function HBars({ rows, label, total }: { rows: { name: string; value: number }[]; label: string; total?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div role="img" aria-label={label}>
      <ul className="space-y-2.5">
        {rows.map((r, i) => (
          <li key={r.name}>
            <div className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate">{r.name}</span><span className="tabular-nums text-muted-foreground">{r.value}{total ? ` · ${Math.round((r.value / total) * 100)}%` : ""}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: i === 0 ? "var(--primary)" : "color-mix(in srgb, var(--primary) 45%, var(--muted-foreground))" }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Segmented bar for part-to-whole (confidence mix). Shapes + labels carry meaning, not colour alone. */
export function MixBar({ parts, label }: { parts: { name: string; value: number; fill: string }[]; label: string }) {
  const sum = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div role="img" aria-label={label} className="flex h-4 overflow-hidden rounded-full border border-border">
        {parts.map((p) => p.value > 0 && <div key={p.name} style={{ width: `${(p.value / sum) * 100}%`, background: p.fill }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {parts.map((p) => <li key={p.name} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm border border-foreground/30" style={{ background: p.fill }} />{p.name}<span className="ml-auto tabular-nums text-muted-foreground">{p.value} · {Math.round((p.value / sum) * 100)}%</span></li>)}
      </ul>
    </div>
  );
}
