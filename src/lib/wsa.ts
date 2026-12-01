import type { Category } from "./flow";
import type { Ev } from "./ws";

const DAY = 86_400_000;
export const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export type DayPoint = { day: string; label: string; approved: number; other: number; total: number };
export function byDay(events: Ev[], days: number, now = Date.now()): DayPoint[] {
  const pts: DayPoint[] = [];
  for (let i = days - 1; i >= 0; i--) { const t = now - i * DAY; pts.push({ day: dayKey(t), label: new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), approved: 0, other: 0, total: 0 }); }
  const ix = new Map(pts.map((p, i) => [p.day, i]));
  for (const e of events) { const i = ix.get(dayKey(e.t)); if (i === undefined) continue; const p = pts[i]; p.total++; if (e.outcome === "approved") p.approved++; else p.other++; }
  return pts;
}
export const since = (events: Ev[], days: number, now = Date.now()) => events.filter((e) => e.t >= now - days * DAY);
export function categoryMix(events: Ev[]): Record<Category, number> {
  const m: Record<Category, number> = { sales_lead: 0, support_request: 0, partnership: 0, spam: 0, other: 0 };
  for (const e of events) m[e.category]++;
  return m;
}
export function outcomeMix(events: Ev[]) { const m = { approved: 0, rejected: 0, pending: 0 }; for (const e of events) m[e.outcome]++; return m; }
/** Approval rate among decided runs (pending runs are not counted). */
export const approvalRate = (events: Ev[]) => { const d = events.filter((e) => e.outcome !== "pending"); return d.length ? d.filter((e) => e.outcome === "approved").length / d.length : 0; };
export const avgMs = (events: Ev[]) => (events.length ? Math.round(events.reduce((a, e) => a + e.ms, 0) / events.length) : 0);
export function byUser(events: Ev[]): { user: string; count: number }[] {
  const m = new Map<string, number>(); for (const e of events) m.set(e.user, (m.get(e.user) ?? 0) + 1);
  return [...m].map(([user, count]) => ({ user, count })).sort((a, b) => b.count - a.count);
}
export const monthStart = (now = Date.now()) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
