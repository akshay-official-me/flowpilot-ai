"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Item } from "./flow";
import { applyRules, type Rule } from "./pipeline";
import { emptyState, loadState, saveState, STORAGE_KEY, type Persisted } from "./store";

/** Board state with localStorage persistence. Loads after mount (static export), saves debounced. */
export function useBoard() {
  const [st, setSt] = useState<Persisted>(emptyState);
  const [hydrated, setHydrated] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const first = useRef(true);
  const dirty = useRef(false);
  const latest = useRef(st);

  useEffect(() => {
    const s = loadState();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage after mount
    if (s) setSt(s);
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    if (first.current) { first.current = false; if (!dirty.current && !st.items.length && !localStorage.getItem(STORAGE_KEY)) return; }
    const t = setTimeout(() => setSaveError(saveState(st)), 250);
    return () => clearTimeout(t);
  }, [st, hydrated]);
  useEffect(() => {
    latest.current = st;
  }, [st]);
  useEffect(() => {
    // flush a pending debounced save if the tab is closed or reloaded
    const flush = () => { if (hydrated && (dirty.current || latest.current.items.length || localStorage.getItem(STORAGE_KEY))) saveState(latest.current); };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [hydrated]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);

  const patch = useCallback((fn: (s: Persisted) => Persisted) => { dirty.current = true; setNow(Date.now()); setSt(fn); }, []);
  /** Insert or replace items; enabled automation rules run on each one. */
  const upsert = useCallback((incoming: Item[]) => patch((s) => {
    const t = Date.now();
    const ruled = incoming.map((i) => applyRules(i, s.rules, s.stages, t));
    const ids = new Set(ruled.map((i) => i.lead.id));
    return { ...s, items: [...s.items.filter((i) => !ids.has(i.lead.id)), ...ruled] };
  }), [patch]);
  const mutate = useCallback((ids: string[], fn: (i: Item, t: number) => Item) => patch((s) => {
    const t = Date.now(), set = new Set(ids);
    return { ...s, items: s.items.map((i) => (set.has(i.lead.id) ? fn(i, t) : i)) };
  }), [patch]);
  const remove = useCallback((ids: string[]) => patch((s) => ({ ...s, items: s.items.filter((i) => !ids.includes(i.lead.id)) })), [patch]);
  const setRules = useCallback((rules: Rule[]) => patch((s) => ({ ...s, rules })), [patch]);
  const reset = useCallback(() => { try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ } setSt(emptyState()); setSaveError(null); }, []);
  return { ...st, hydrated, saveError, now, patch, upsert, mutate, remove, setRules, reset };
}
