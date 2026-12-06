"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { update, useWS } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";

/** Onboarding as a small dismissible pill, never a block above the work. */
export function SetupPill() {
  const ws = useWS()!;
  const { items, b } = useWorkspace();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const me = ws.session!.name;
  const steps = [
    ["Load some messages", items.length > 0, "/workspace/"],
    ["Approve one reply", items.some((i) => i.approval === "approved"), "/workspace/approvals/"],
    ["Export or send approved work", b.deliveries.length > 0 || ws.activity.some((a) => a.kind === "export" && a.actor === me), "/workspace/integrations/"],
    ["Invite a teammate", ws.activity.some((a) => a.actor === me && a.verb === "invited"), "/workspace/team/"],
    ["Choose your approval policy", ws.activity.some((a) => a.target === "approval policy"), "/workspace/settings/"],
  ] as const;
  const done = steps.filter((s) => s[1]).length;
  if (ws.checklistDismissed || done === steps.length) return null;
  return (
    <div ref={ref} className="sm:relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border border-border bg-card px-3 text-sm font-semibold hover:border-foreground/40">
        <span aria-hidden className="flex gap-[3px] max-sm:hidden">{steps.map((s, k) => <span key={k} className={`h-3.5 w-1.5 rounded-[1px] ${k < done ? "bg-accent" : "bg-border"}`} />)}</span>
        Setup {done}/{steps.length}
      </button>
      {open && (
        <div className="rise absolute right-0 z-30 mt-2 w-[min(19rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-card p-2 shadow-xl max-sm:top-full">
          <ul>{steps.map(([t, d, href]) => <li key={t}><Link href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-muted"><span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border text-[11px] ${d ? "border-accent bg-accent text-background" : "border-foreground/40"}`}>{d ? "✓" : ""}</span><span className={d ? "text-muted-foreground line-through" : ""}>{t}</span><span className="sr-only">{d ? " (done)" : " (to do)"}</span></Link></li>)}</ul>
          <button type="button" onClick={() => update((x) => ({ ...x, checklistDismissed: true }))} className="min-h-11 w-full rounded-lg text-sm text-muted-foreground underline hover:bg-muted">Hide setup</button>
        </div>
      )}
    </div>
  );
}
