"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/kit/ui";

export const SHORTCUTS: [string, string][] = [
  ["?", "Open this help"], ["/", "Focus search"], ["n", "Focus the message box (new message)"],
  ["j / k", "Select next / previous card"], ["[ / ]", "Move selected card to previous / next stage"],
  ["x", "Tick or untick the selected card for bulk actions"], ["g then o / i / a / r / e / n / s", "Go to Overview, Inbox, Approvals, Automations, Evals, Analytics, Settings"], ["⌘K / Ctrl K", "Command palette"],
  ["e", "Download CSV (selected cards, or all)"], ["Esc", "Close dialog or details"],
];
export function HelpDialog({ open, onClose, enabled, setEnabled }: { open: boolean; onClose: () => void; enabled: boolean; setEnabled: (v: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="help-h" className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-5 text-foreground backdrop:bg-black/50">
      <h2 id="help-h" className="text-lg font-semibold">Keyboard shortcuts</h2>
      <table className="mt-3 w-full text-left text-sm"><caption className="sr-only">Keyboard shortcuts</caption>
        <thead className="sr-only"><tr><th scope="col">Keys</th><th scope="col">Action</th></tr></thead>
        <tbody>{SHORTCUTS.map(([k, d]) => <tr key={k} className="border-t border-border"><th scope="row" className="py-1.5 pr-3 font-normal"><kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs">{k}</kbd></th><td>{d}</td></tr>)}</tbody>
      </table>
      <label className="mt-4 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />Single-key shortcuts enabled</label>
      <p className="text-xs text-muted-foreground">Shortcuts are ignored while you type in a field. Turn them off if they clash with assistive technology.</p>
      <div className="mt-3 flex justify-end"><Button onClick={onClose}>Close</Button></div>
    </dialog>
  );
}
