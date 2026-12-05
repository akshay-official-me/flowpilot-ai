"use client";
import { memo, useMemo } from "react";
import { cn } from "@/lib/cn";
import { priorityLabel, type Item, type StageDef } from "@/lib/flow";
import { dueLabel, isOverdue } from "@/lib/pipeline";
import { buildTrace } from "@/lib/trace";
import { CAT_LABEL, bandColor, catColor, nameOf } from "./cat";

export function TraceTicks({ item }: { item: Item }) {
  const steps = useMemo(() => buildTrace(item), [item]);
  const label = `Run trace evidence: ${steps.map((s) => `${s.label.toLowerCase()} ${Math.round(s.confidence * 100)}%`).join(", ")}`;
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex items-end gap-[3px]">
      {steps.map((s) => <span key={s.id} aria-hidden className="flex h-3.5 w-[7px] items-end overflow-hidden rounded-[1px] bg-muted"><span className="block w-full" style={{ height: `${Math.max(18, s.confidence * 100)}%`, background: bandColor(s.confidence) }} /></span>)}
    </span>
  );
}

export function ClearanceChip({ approval }: { approval: Item["approval"] }) {
  return <span className={cn("chip", approval === "approved" ? "chip-clear" : approval === "rejected" ? "chip-no" : "chip-hold")}>{approval === "approved" ? "✓ Cleared" : approval === "rejected" ? "Rejected" : "Needs clearance"}</span>;
}

type Props = { item: Item; stages: StageDef[]; now: number; on: boolean; checked: boolean; canDrag: boolean; onOpen: (id: string) => void; onToggle: (id: string) => void };

/** One message as a flight strip: category holder, priority score, sender, summary, reply clock, run trace and clearance. */
export const Strip = memo(function Strip({ item: i, stages, now, on, checked, canDrag, onOpen, onToggle }: Props) {
  const id = i.lead.id;
  const name = nameOf(i.analysis.fields.name);
  const over = isOverdue(i, stages, now);
  const timed = i.dueAt != null && i.stage !== stages[stages.length - 1]?.id;
  return (
    <li className="strip rise" data-on={on || checked} draggable={canDrag} style={{ ["--cat" as string]: catColor(i.analysis.category), viewTransitionName: `strip-${id.replace(/[^a-zA-Z0-9-]/g, "-")}` }}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", id); e.dataTransfer.effectAllowed = "move"; e.currentTarget.dataset.drag = "true"; }}
      onDragEnd={(e) => { delete e.currentTarget.dataset.drag; }}>
      <span aria-hidden className="holder" />
      <span className="score-block" data-band={priorityLabel(i.score)}><span className="score-n">{i.score}</span><span className="score-l">{priorityLabel(i.score)}</span></span>
      <div className="relative min-w-0">
        <button type="button" data-card={id} aria-haspopup="dialog" onClick={() => onOpen(id)} className="block h-full w-full min-w-0 px-3 py-2.5 text-left">
          <span className="font-display block break-words pr-8 text-[19px] font-semibold uppercase leading-tight">{name}</span>
          <span className="mt-0.5 block break-words pr-1 font-mono text-[10.5px] leading-snug text-muted-foreground">{CAT_LABEL[i.analysis.category] ?? i.analysis.category}{i.analysis.fields.company ? ` · ${i.analysis.fields.company}` : ""}</span>
          <span className="mt-1.5 line-clamp-2 block text-[13.5px] leading-snug">{i.analysis.summary}</span>
          <span className="mt-2 flex flex-wrap items-center gap-1.5">
            {timed && <span className={cn("chip", over && "chip-late")}>{over && <span aria-hidden className="blip-late size-1.5 rounded-full bg-danger" />}{dueLabel(i, stages, now)}</span>}
            <ClearanceChip approval={i.approval} />
            {i.tags.slice(0, 2).map((t) => <span key={t} className="chip">#{t}</span>)}
            <span className="ml-auto"><TraceTicks item={i} /></span>
          </span>
          {i.assignee && <span className="mt-1 block truncate font-mono text-[10.5px] text-muted-foreground">→ {i.assignee}</span>}
        </button>
        <label className="absolute right-0 top-0 grid size-11 cursor-pointer place-items-center"><input type="checkbox" className="size-[18px] accent-[var(--primary)]" checked={checked} onChange={() => onToggle(id)} aria-label={`Select ${name}`} /></label>
      </div>
    </li>
  );
});
