"use client";
import { useState, type ReactNode } from "react";
import type { DayPoint } from "@/lib/wsa";

/* The one chart set. Drawn in HTML so labels stay real-size text on a phone instead of shrinking with a drawing. */

/** A ruled instrument panel: condensed title, one plain-language reading, then the chart. */
export function Panel({ title, note, children, wide }: { title: string; note?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <section className={`min-w-0 border border-border border-t-4 border-t-primary bg-card p-4 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="font-display text-xl font-semibold uppercase leading-none tracking-wide">{title}</h2>
      {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

const hatch = "repeating-linear-gradient(135deg, var(--hl) 0 4px, color-mix(in srgb, var(--hl) 55%, var(--card)) 4px 7px)";

/** Stacked daily columns: approved (solid) under rejected or pending (hatched amber). */
export function DailyBars({ data, label }: { data: DayPoint[]; label: string }) {
  const [pick, setPick] = useState<number | null>(null);
  const top = Math.ceil(Math.max(4, ...data.map((d) => d.total)) / 4) * 4;
  const peak = data.reduce((m, d, i) => (d.total > data[m].total ? i : m), 0);
  const step = data.length > 20 ? 7 : data.length > 10 ? 4 : 2;
  const shown = pick === null ? null : data[pick];
  return (
    <div>
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-1">
        <div aria-hidden className="relative h-40 font-mono text-[11px] text-muted-foreground">
          {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-1 -translate-y-1/2" style={{ top: `${(1 - f) * 100}%` }}>{top * f}</span>)}
        </div>
        <div role="img" aria-label={label} className="relative flex h-40 items-end border-b-2 border-foreground/40">
          {[1, 0.5].map((f) => <span key={f} aria-hidden className="absolute inset-x-0 border-t border-dashed border-border" style={{ top: `${(1 - f) * 100}%` }} />)}
          {data.map((d, i) => (
            <div key={d.day} onPointerEnter={() => setPick(i)} onPointerDown={() => setPick(i)} onPointerLeave={(e) => { if (e.pointerType === "mouse") setPick(null); }}
              className="relative flex h-full min-w-0 flex-1 flex-col justify-end px-[1px] sm:px-[2px]" style={{ opacity: pick === null || pick === i ? 1 : 0.4 }}>
              {i === peak && d.total > 0 && <span className="num absolute inset-x-0 -translate-y-full text-center text-sm font-bold" style={{ bottom: `calc(${(d.total / top) * 100}% - 1.15rem)`, transform: "none" }}>{d.total}</span>}
              {d.other > 0 && <span className="block w-full rounded-t-[2px]" style={{ height: `${(d.other / top) * 100}%`, background: hatch }} />}
              {d.approved > 0 && <span className="block w-full bg-primary" style={{ height: `${(d.approved / top) * 100}%` }} />}
            </div>
          ))}
        </div>
        <span />
        <div aria-hidden className="relative h-5 font-mono text-[11px] text-muted-foreground">
          {data.map((d, i) => ((data.length - 1 - i) % step === 0 ? <span key={d.day} className="absolute top-1 whitespace-nowrap" style={i === data.length - 1 ? { right: 0 } : { left: `${((i + 0.5) / data.length) * 100}%`, transform: "translateX(-50%)" }}>{d.label}</span> : null))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span aria-hidden className="size-3 bg-primary" />Approved</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="size-3" style={{ background: hatch }} />Rejected or pending</span>
        <span className="min-h-4" aria-live="polite">{shown ? `${shown.label}: ${shown.total} run${shown.total === 1 ? "" : "s"}, ${shown.approved} approved` : ""}</span>
      </div>
      <details className="mt-1"><summary className="min-h-11 cursor-pointer py-3 text-xs font-medium underline">Show the numbers</summary>
        <div className="max-h-56 overflow-auto" tabIndex={0} role="region" aria-label="Runs per day, table"><table className="w-full text-left text-xs tabular-nums"><thead><tr><th scope="col" className="py-1 pr-2">Day</th><th scope="col" className="pr-2">Approved</th><th scope="col" className="pr-2">Other</th><th scope="col">Total</th></tr></thead><tbody>{[...data].reverse().map((d) => <tr key={d.day} className="border-t border-border"><td className="py-1 pr-2">{d.label}</td><td className="pr-2">{d.approved}</td><td className="pr-2">{d.other}</td><td>{d.total}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}

/** Horizontal bars with the reading at the tip. */
export function HBars({ rows, label }: { rows: { name: string; value: number; text?: string; fill?: string }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul aria-label={label} className="space-y-3">
      {rows.map((r) => (
        <li key={r.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">{r.name}</span><span className="shrink-0 font-mono text-xs text-muted-foreground">{r.text ?? r.value}</span></div>
          <div aria-hidden className="mt-1 h-3 bg-muted"><div className="h-full" style={{ width: `${(r.value / max) * 100}%`, background: r.fill ?? "var(--primary)" }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Segmented bar for part-to-whole. Names and numbers carry the meaning, not colour alone. */
export function MixBar({ parts, label }: { parts: { name: string; value: number; fill: string }[]; label: string }) {
  const sum = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div role="img" aria-label={label} className="flex h-5 gap-[2px] overflow-hidden bg-muted">
        {parts.map((p) => p.value > 0 && <div key={p.name} style={{ width: `${(p.value / sum) * 100}%`, background: p.fill }} />)}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {parts.map((p) => <li key={p.name} className="flex items-center gap-2"><span aria-hidden className="size-3 shrink-0" style={{ background: p.fill }} />{p.name}<span className="ml-auto font-mono text-xs text-muted-foreground">{p.value} · {Math.round((p.value / sum) * 100)}%</span></li>)}
      </ul>
    </div>
  );
}
