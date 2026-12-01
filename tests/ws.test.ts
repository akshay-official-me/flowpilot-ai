import { describe, expect, it } from "vitest";
import { approvalRate, byDay, categoryMix, outcomeMix, since } from "../src/lib/wsa";
import { seedEvents } from "../src/lib/ws";
import { decodeShare } from "../src/lib/share";

const NOW = Date.UTC(2026, 11, 1, 12);
describe("workspace history", () => {
  it("seeds the same events every time", () => {
    expect(seedEvents(NOW)).toEqual(seedEvents(NOW));
    expect(seedEvents(NOW).length).toBeGreaterThan(50);
  });
  it("buckets one point per day and keeps totals", () => {
    const ev = seedEvents(NOW, 28);
    const days = byDay(ev, 28, NOW);
    expect(days).toHaveLength(28);
    expect(days.reduce((a, d) => a + d.total, 0)).toBe(since(ev, 28, NOW).length);
  });
  it("outcome and category mixes add up", () => {
    const ev = seedEvents(NOW);
    const o = outcomeMix(ev);
    expect(o.approved + o.rejected + o.pending).toBe(ev.length);
    expect(Object.values(categoryMix(ev)).reduce((a, b) => a + b, 0)).toBe(ev.length);
    expect(approvalRate(ev)).toBeGreaterThan(0);
  });
  it("rejects a garbage share link", async () => {
    await expect(decodeShare("not-a-snapshot")).rejects.toThrow();
  });
});
