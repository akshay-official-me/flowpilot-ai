import Link from "next/link";
import { CAT_LABEL, catColor } from "@/components/bay/cat";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, formatDuration, isOverdue } from "@/lib/pipeline";
import type { Ev } from "@/lib/ws";
import { outcomeMix } from "@/lib/wsa";

const WAITING = "repeating-linear-gradient(135deg, var(--hl) 0 4px, color-mix(in srgb, var(--hl) 55%, var(--card)) 4px 7px)";
const KEY = [["approved", "Approved", "var(--accent)"], ["rejected", "Rejected", "var(--danger)"], ["pending", "Waiting", WAITING]] as const;

/** Every run in range, by what arrived and where its draft ended up. Rows add up to the total line. */
export function Ledger({ events }: { events: Ev[] }) {
  const rows = [...new Set(events.map((e) => e.category))].map((c) => { const here = events.filter((e) => e.category === c); return { c, n: here.length, mix: outcomeMix(here) }; }).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...rows.map((r) => r.n)), all = outcomeMix(events);
  return (
    <div>
      <ul aria-label="Runs by category and outcome">
        {rows.map((r) => (
          <li key={r.c} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-x-3 border-b border-dashed border-border py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)_3rem]">
            <span className="flex items-center gap-2 font-semibold max-sm:col-span-2"><span aria-hidden className="h-4 w-1.5" style={{ background: catColor(r.c) }} />{CAT_LABEL[r.c] ?? r.c}</span>
            <div className="min-w-0">
              <div aria-hidden className="flex h-5 gap-[2px]" style={{ width: `${(r.n / max) * 100}%` }}>
                {KEY.map(([k, , fill]) => r.mix[k] > 0 && <span key={k} style={{ flex: r.mix[k], background: fill }} />)}
              </div>
              <p className="mt-1 font-mono text-[11px] text-muted-foreground">{KEY.filter(([k]) => r.mix[k] > 0).map(([k, name]) => `${r.mix[k]} ${name.toLowerCase()}`).join(" · ")}</p>
            </div>
            <span className="num text-right text-3xl font-bold leading-none">{r.n}</span>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t-[3px] border-foreground pt-2 text-sm">
        {KEY.map(([k, name, fill]) => <span key={k} className="flex items-center gap-1.5"><span aria-hidden className="size-3" style={{ background: fill }} />{name} <strong className="num text-lg">{all[k]}</strong></span>)}
        <span className="ml-auto">All runs <strong className="num text-2xl">{events.length}</strong></span>
      </p>
    </div>
  );
}

/** The open bays as they stand: one block per strip, most urgent first. Each block opens its record. */
export function BoardNow({ items, stages, now }: { items: Item[]; stages: StageDef[]; now: number }) {
  return (
    <div>
      <ul>
        {stages.slice(0, -1).map((s) => {
          const here = items.filter((i) => i.stage === s.id).sort((a, b) => b.score - a.score);
          const wait = here.length ? here.reduce((a, i) => a + Math.max(0, now - i.enteredAt), 0) / here.length : 0;
          return (
            <li key={s.id} className="grid gap-x-3 gap-y-2 border-b border-dashed border-border py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <div><p className="font-display text-xl font-semibold uppercase leading-none">{s.label}</p><p className="mt-1 font-mono text-[11px] text-muted-foreground">{here.length ? `${here.length} strip${here.length === 1 ? "" : "s"} · ${formatDuration(wait)} avg` : "empty"}</p></div>
              <ul className="flex flex-wrap content-start gap-1.5">
                {here.map((i) => {
                  const band = priorityLabel(i.score), late = isOverdue(i, stages, now);
                  return (
                    <li key={i.lead.id}>
                      <Link href={`/workspace/inbox/item/?id=${encodeURIComponent(i.lead.id)}`} title={`${i.analysis.fields.name ?? "Unknown sender"} · ${dueLabel(i, stages, now)}`} aria-label={`${i.analysis.fields.name ?? "Unknown sender"}, ${band} priority ${i.score}, ${dueLabel(i, stages, now)}`}
                        className={cn("num flex size-11 flex-col items-center justify-center border-b-[5px] bg-muted text-xl font-bold leading-none hover:-translate-y-0.5", late && "outline outline-2 outline-offset-1 outline-danger")}
                        style={{ borderBottomColor: band === "High" ? "var(--signal)" : band === "Medium" ? "var(--primary)" : "var(--c-spam)" }}>{i.score}</Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {[["High", "var(--signal)"], ["Medium", "var(--primary)"], ["Low", "var(--c-spam)"]].map(([n, c]) => <span key={n} className="flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-4" style={{ background: c }} />{n} priority</span>)}
        <span className="flex items-center gap-1.5"><span aria-hidden className="size-3 border-2 border-danger" />Reply overdue</span>
      </p>
    </div>
  );
}
