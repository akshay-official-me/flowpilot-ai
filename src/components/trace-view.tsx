"use client";
import { useMemo } from "react";
import { cn } from "@/lib/cn";
import type { Item } from "@/lib/flow";
import { buildTrace, TRACE_NOTE } from "@/lib/trace";

const band = (c: number) => (c >= 0.75 ? "high" : c >= 0.5 ? "medium" : "low");
/** Visible, expandable agent run trace: classify > extract > score > draft, each with confidence and rationale. */
export function TraceView({ item, heading = "h3" }: { item: Item; heading?: "h3" | "h4" }) {
  const steps = useMemo(() => buildTrace(item), [item]);
  const H = heading;
  return (
    <div data-testid="trace">
      <H className="font-display text-lg font-semibold uppercase">Agent run trace</H>
      <ol className="mt-1 space-y-1">
        {steps.map((s, k) => (
          <li key={s.id}>
            <details className="rounded-lg border border-border">
              <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1 text-sm">
                <span className="font-medium">{k + 1}. {s.label}</span>
                <span className="min-w-0 flex-1 basis-40 break-words text-muted-foreground">{s.output}</span>
                <span className={cn("chip", band(s.confidence) === "high" ? "!border-accent !text-accent" : band(s.confidence) === "medium" ? "!border-warn !text-warn" : "!border-danger !text-danger")}>
                  {Math.round(s.confidence * 100)}% evidence ({band(s.confidence)})
                </span>
              </summary>
              <ul className="list-disc space-y-1 px-3 pb-3 pl-7 text-xs text-muted-foreground">{s.rationale.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </details>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-xs text-muted-foreground">{TRACE_NOTE}</p>
    </div>
  );
}
