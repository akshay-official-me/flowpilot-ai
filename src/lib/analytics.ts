// Analytics derived from the board. Days are UTC so results are deterministic.
import { priorityLabel, type Item, type StageDef } from "./flow";
import { isOverdue } from "./pipeline";

const DAY = 86_400_000;
export type Analytics = {
  total: number; open: number; overdue: number; avgScore: number;
  volume: { day: string; count: number }[];
  priority: { label: "High" | "Medium" | "Low"; count: number }[];
  stageTime: { stage: string; avgMs: number; count: number }[];
};
export function computeAnalytics(items: Item[], stages: StageDef[], now: number, days = 14): Analytics {
  const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);
  const today = Math.floor(now / DAY) * DAY;
  const volume = Array.from({ length: days }, (_, k) => ({ day: dayKey(today - (days - 1 - k) * DAY), count: 0 }));
  for (const i of items) { const v = volume.find((x) => x.day === dayKey(i.createdAt)); if (v) v.count++; }
  const last = stages[stages.length - 1]?.id;
  const priority = (["High", "Medium", "Low"] as const).map((label) => ({ label, count: items.filter((i) => priorityLabel(i.score) === label).length }));
  const stageTime = stages.map((s) => {
    const ts = items.map((i) => (i.stageTimes[s.id] ?? 0) + (i.stage === s.id ? Math.max(0, now - i.enteredAt) : 0)).filter((t, k) => t > 0 || items[k].stage === s.id);
    return { stage: s.label, avgMs: ts.length ? ts.reduce((a, b) => a + b, 0) / ts.length : 0, count: ts.length };
  });
  return {
    total: items.length, open: items.filter((i) => i.stage !== last).length, overdue: items.filter((i) => isOverdue(i, stages, now)).length,
    avgScore: items.length ? Math.round(items.reduce((a, i) => a + i.score, 0) / items.length) : 0, volume, priority, stageTime,
  };
}
