"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconCheck, IconClose } from "@/components/kit/icons";

type T = { id: number; msg: string; tone: "ok" | "error"; undo?: () => void };
const Ctx = createContext<{ toast: (msg: string, o?: { tone?: "ok" | "error"; undo?: () => void }) => void }>({ toast: () => {} });
export const useToast = () => useContext(Ctx);

/** Toasts: a polite live region, 5s timeout (8s with an Undo), dismissible, stacked bottom-right (bottom-centre on phones). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const n = useRef(0);
  const drop = useCallback((id: number) => setList((l) => l.filter((x) => x.id !== id)), []);
  const toast = useCallback((msg: string, o: { tone?: "ok" | "error"; undo?: () => void } = {}) => {
    const id = ++n.current;
    setList((l) => [...l.slice(-3), { id, msg, tone: o.tone ?? "ok", undo: o.undo }]);
    setTimeout(() => drop(id), o.undo ? 8000 : 5000);
  }, [drop]);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] z-[60] lg:bottom-3 flex flex-col items-center gap-2 sm:left-auto sm:right-4 sm:items-end print:hidden">
        {list.map((t) => (
          <div key={t.id} className={cn("rise pointer-events-auto flex max-w-sm items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm shadow-lg", t.tone === "error" ? "border-danger" : "border-border")}>
            {t.tone === "ok" ? <IconCheck className="shrink-0 text-accent" width={16} height={16} /> : <span aria-hidden className="shrink-0 font-bold text-danger">!</span>}
            <span className="min-w-0 flex-1">{t.msg}</span>
            {t.undo && <button type="button" onClick={() => { t.undo?.(); drop(t.id); }} className="min-h-11 rounded px-2 font-medium text-primary underline">Undo</button>}
            <button type="button" aria-label="Dismiss notification" onClick={() => drop(t.id)} className="inline-flex size-11 shrink-0 items-center justify-center rounded hover:bg-muted"><IconClose width={14} height={14} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
