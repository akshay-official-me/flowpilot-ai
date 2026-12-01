"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { NAV } from "./nav";
import { useCanEdit } from "@/lib/ws";
import { useWorkspace } from "@/lib/workspace";
import { cn } from "@/lib/cn";

type Cmd = { id: string; label: string; hint: string; run: () => void };

/** ⌘K command palette on a native <dialog>: type to filter, ↑↓ to move, Enter to run, Esc to close. Pages, actions and documents. */
export function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const can = useCanEdit();
  const { items, setModal, loadSamples, ai, sampleLeft } = useWorkspace();
    const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const lid = useId();
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => { if (d?.open) d.close(); }; }, []);
  const go = (href: string) => () => router.push(href);
  const cmds = useMemo<Cmd[]>(() => [
    ...NAV.map((n) => ({ id: n.href, label: `Go to ${n.label}`, hint: "Page", run: go(n.href) })),
    { id: "samples", label: sampleLeft ? `Load ${sampleLeft} sample messages` : "Sample messages are loaded", hint: "Action", run: () => { router.push("/workspace/inbox/"); if (sampleLeft && can) void loadSamples(); } },
    { id: "import", label: "Import messages (CSV, .eml, .mbox)", hint: "Action", run: go("/workspace/inbox/#import") },
    { id: "keys", label: "Keyboard shortcuts", hint: "Help", run: () => setModal({ k: "help" }) },
    { id: "theme", label: "Toggle light / dark", hint: "Action", run: () => { const d = document.documentElement; const on = !d.classList.contains("dark"); d.classList.toggle("dark", on); try { localStorage.setItem("theme", on ? "dark" : "light"); } catch { /* private mode */ } } },
    { id: "ai", label: `AI mode: ${ai.mode === "demo" ? "Demo (switch in Settings)" : "Own key"}`, hint: "Settings", run: go("/workspace/settings/#ai") },
    ...items.map((d) => ({ id: d.lead.id, label: `${d.analysis.fields.name ?? "Unknown"}: ${d.lead.text.slice(0, 50)}`, hint: "Item", run: go(`/workspace/inbox/item/?id=${encodeURIComponent(d.lead.id)}`) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [items, q, ai.mode, sampleLeft]);
  const shown = cmds.filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 9);
  const at = Math.min(i, shown.length - 1);
  const exec = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };
  return (
    <dialog ref={ref} aria-label="Command palette" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }} className="mx-auto mt-[12vh] w-[calc(100%-1.5rem)] max-w-xl rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/50 print:hidden">
      <div className="border-b border-border p-2">
        <label htmlFor={`${lid}-in`} className="sr-only">Type a command or search</label>
        <input id={`${lid}-in`} autoFocus value={q} role="combobox" aria-expanded aria-controls={lid} aria-activedescendant={shown[at] ? `${lid}-${at}` : undefined} placeholder="Type a command, page or message…" autoComplete="off"
          onChange={(e) => { setQ(e.target.value); setI(0); }}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((at + 1) % shown.length); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((at - 1 + shown.length) % shown.length); } else if (e.key === "Enter") { e.preventDefault(); exec(shown[at]); } }}
          className="min-h-11 w-full bg-transparent px-3 text-base outline-none" />
      </div>
      <ul id={lid} role="listbox" aria-label="Commands" className="max-h-80 overflow-y-auto p-1.5">
        {shown.map((c, n) => (
          <li key={c.id} id={`${lid}-${n}`} role="option" aria-selected={n === at} onMouseMove={() => setI(n)} onClick={() => exec(c)} className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm", n === at && "bg-primary/10")}>
            <span className="min-w-0 flex-1 truncate">{c.label}</span><span className="kicker">{c.hint}</span>
          </li>
        ))}
        {!shown.length && <li className="p-4 text-sm text-muted-foreground">Nothing matches “{q}”.</li>}
      </ul>
      <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">↑↓ move · Enter run · Esc close · shortcuts: g then o/i/a/r/e/n/s</p>
    </dialog>
  );
}
