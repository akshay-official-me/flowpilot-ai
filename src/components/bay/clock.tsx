"use client";
import { cn } from "@/lib/cn";
import type { Item, StageDef } from "@/lib/flow";
import { dueLabel, isOverdue, onClock } from "@/lib/pipeline";
import { catColor, nameOf } from "./cat";

const H = 3_600_000, NOW = 24;
const initials = (name: string | null) => (name ?? "").replace(/^(?:Dr|Mr|Mrs|Ms|Mx|Prof)\.? /, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
/** Square-root scale on both sides of "now", so the next few hours get the most room. */
export const clockX = (msFromNow: number) => {
  const h = msFromNow / H;
  return h < 0 ? NOW - (NOW - 2) * Math.min(1, Math.sqrt(-h / 12)) : NOW + (98 - NOW) * Math.min(1, Math.sqrt(h / 72));
};
const TICKS: [number, string, boolean][] = [[-4, "−4h", true], [0, "Now", false], [4, "+4h", false], [12, "+12h", true], [24, "+24h", false], [48, "+48h", true], [72, "72h+", false]];

/** Every open reply plotted by when it is due. Late ones sit left of the runway line. */
export function ResponseClock({ items, stages, now, cursor, onOpen }: { items: Item[]; stages: StageDef[]; now: number; cursor: string | null; onOpen: (id: string) => void }) {
  const open = items.filter((i) => onClock(i, stages)).map((i) => ({ i, x: clockX(i.dueAt! - now) })).sort((a, b) => a.x - b.x);
  const lanes: number[] = [];
  const placed = open.map((o) => {
    let lane = lanes.findIndex((last) => o.x - last >= 9.5);
    if (lane < 0) lane = lanes.length < 4 ? lanes.length : lanes.indexOf(Math.min(...lanes));
    lanes[lane] = o.x;
    return { ...o, lane };
  });
  const late = open.filter((o) => isOverdue(o.i, stages, now)).length;
  const h = Math.max(2, lanes.length) * 30 + 12;
  return (
    <section aria-labelledby="clock-h" className="console-bar overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-3">
        <h2 id="clock-h" className="font-display text-lg font-semibold uppercase tracking-wide">Response clock</h2>
        <p className="font-mono text-[11px] text-console-mute">{open.length} open {open.length === 1 ? "reply" : "replies"} · <span className={late ? "font-semibold text-[#ff9d66]" : ""}>{late} overdue</span> · tap a mark to open it</p>
      </div>
      <div className="mx-4 mb-1 mt-2">
        <div className="relative" style={{ height: h }}>
          <div aria-hidden className="absolute inset-y-0 left-0 rounded-sm bg-[rgb(255_120_60/0.13)]" style={{ width: `${NOW}%` }} />
          {TICKS.map(([t, , minor]) => t !== 0 && <span key={t} aria-hidden className={cn("absolute inset-y-0 w-px bg-[var(--console-line)]", minor && "max-sm:hidden")} style={{ left: `${clockX(t * H)}%` }} />)}
          <span aria-hidden className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-[repeating-linear-gradient(180deg,#ffc14a_0_8px,transparent_8px_13px)]" style={{ left: `${NOW}%` }} />
          <ul>{placed.map(({ i, x, lane }) => {
            const label = `${nameOf(i.analysis.fields.name)}, score ${i.score}, ${dueLabel(i, stages, now).toLowerCase()}`;
            return (
              <li key={i.lead.id}>
                <button type="button" onClick={() => onOpen(i.lead.id)} aria-label={`Open ${label}`} title={label} className={cn("num absolute grid h-6 w-7 -translate-x-1/2 place-items-center rounded-[2px] border-b-[3px] bg-[#f4f8fb] text-[15px] font-bold leading-none text-[#0d1b27] hover:z-10 hover:scale-125", cursor === i.lead.id && "z-10 scale-125 ring-2 ring-[#ffc14a]")} style={{ left: `${x}%`, top: 6 + lane * 30, borderBottomColor: catColor(i.analysis.category) }}>{initials(i.analysis.fields.name)}</button>
              </li>
            );
          })}</ul>
          {!open.length && <p className="absolute inset-0 grid place-items-center pl-[24%] text-sm text-console-mute">No replies on the clock.</p>}
        </div>
        <div aria-hidden className="relative h-6 border-t border-[var(--console-line)] font-mono text-[10px] text-console-mute">
          <span className="absolute left-0 top-1 uppercase text-[#ff9d66]">Late</span>
          {TICKS.map(([t, l, minor]) => <span key={t} className={cn("absolute top-1 -translate-x-1/2 whitespace-nowrap", t === 0 && "font-semibold uppercase text-[#ffc14a]", t === 72 && "!-translate-x-full", (minor || t === -4) && "max-sm:hidden")} style={{ left: `${clockX(t * H)}%` }}>{l}</span>)}
        </div>
      </div>
    </section>
  );
}
