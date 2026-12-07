import { describe, expect, it } from "vitest";
import { DATASETS } from "../src/lib/datasets";
import { demoAnalyze, heuristicAnalyze } from "../src/lib/demo";
import { LABELLED } from "../src/lib/evals";
import { greetingName, readSignature } from "../src/lib/extract";
import { DEFAULT_STAGES, priorityLabel, scorePriority } from "../src/lib/flow";
import { approveItem, dueLabel, isOverdue, onClock, pendingItems, sendBack } from "../src/lib/pipeline";
import { demoBoard } from "../src/lib/seed";
import { buildTrace } from "../src/lib/trace";

const NOW = Date.UTC(2026, 11, 6, 0, 0, 0);
const all = DATASETS.flatMap((d) => d.leads);
const read = (id: string) => heuristicAnalyze(all.find((l) => l.id === id)!);

describe("reading a signature", () => {
  it("keeps an apostrophe name and the company on the same line", () => {
    const a = read("d-sup-4");
    expect(a.fields).toMatchObject({ name: "Liam O'Connor", company: "Harbor Foods", deadline: "Friday", interest: "Export error" });
    expect(a.signals.urgency).toBe("medium");
    expect(a.signals.sentiment).toBe("neutral");
    expect(a.reply).toMatch(/^Hi Liam,/);
    expect(a.reply).toContain("export error");
    expect(a.reply).toContain("Friday");
    expect(a.reply).toMatch(/Best regards,\nThe support team$/);
  });
  it("handles the common shapes", () => {
    expect(readSignature("Hi\n\nThanks,\nTom Alvarez\ntom@x.example")).toEqual({ name: "Tom Alvarez", company: null });
    expect(readSignature("Hi\n\nBest,\nAnaïs van der Berg — Northwind Ltd — a@x.example")).toEqual({ name: "Anaïs van der Berg", company: "Northwind Ltd" });
    expect(readSignature("Hi\n\nRegards,\nDr. Helena Voss\nBrightpath Dental")).toEqual({ name: "Dr. Helena Voss", company: "Brightpath Dental" });
    expect(readSignature("Please call me.")).toEqual({ name: null, company: null });
    expect(greetingName("Dr. Helena Voss")).toBe("Dr. Voss");
  });
  it("reads a name from every signed dataset message and never truncates it", () => {
    for (const l of all) {
      const a = heuristicAnalyze(l);
      if (a.category === "spam") continue;
      expect(a.fields.name, l.id).toBeTruthy();
      expect(l.text, l.id).toContain(a.fields.name!);
    }
  });
  it("does not claim full evidence when the company is missing, and writes a specific draft", () => {
    const text = "Hi, our export is broken.\n\nThanks,\nSam";
    const [item] = demoBoard(NOW).items;
    const extract = buildTrace({ ...item, lead: { id: "z", source: "support", text }, analysis: heuristicAnalyze({ id: "z", source: "support", text }) }).find((s) => s.id === "extract")!;
    expect(extract.confidence).toBeLessThan(1);
    for (const i of demoBoard(NOW).items) if (i.analysis.category !== "spam") expect(i.analysis.reply, i.lead.id).not.toContain("We've received your message");
  });
});

describe("evals on the built-in labelled set", () => {
  it("urgency agrees with at least 16 of 18 labels", () => {
    const hits = LABELLED.filter((c) => heuristicAnalyze(c.lead).signals.urgency === c.label.urgency).length;
    expect(hits).toBeGreaterThanOrEqual(16);
  });
});

describe("the seeded board obeys its own rules", () => {
  const items = demoBoard(NOW).items;
  it("qualifies every hot lead still waiting and nothing else", () => {
    for (const i of pendingItems(items)) expect(i.stage, `${i.lead.id} score ${i.score}`).toBe(i.score >= 70 ? "qualified" : "new");
  });
  it("puts spam in Closed as rejected, and only approved work in Replied", () => {
    for (const i of items) {
      if (i.analysis.category === "spam") expect([i.stage, i.approval]).toEqual(["closed", "rejected"]);
      if (i.stage === "replied") expect(i.approval).toBe("approved");
    }
    expect([items.length, pendingItems(items).length, items.filter((i) => i.approval === "approved").length]).toEqual([22, 9, 11]);
  });
  it("stops the reply clock on approval and restarts it on reopen", () => {
    const late = items.find((i) => isOverdue(i, DEFAULT_STAGES, NOW))!;
    const done = approveItem(late, NOW);
    expect(isOverdue(done, DEFAULT_STAGES, NOW)).toBe(false);
    expect(onClock(done, DEFAULT_STAGES)).toBe(false);
    expect(dueLabel(done, DEFAULT_STAGES, NOW)).toBe("Clock stopped");
    expect(isOverdue(sendBack(done, [], DEFAULT_STAGES, NOW), DEFAULT_STAGES, NOW)).toBe(true);
    const closed = items.find((i) => i.stage === "closed" && i.approval === "approved")!;
    expect(sendBack(closed, [], DEFAULT_STAGES, NOW).stage).toBe("new");
  });
  it("labels only the pre-recorded samples as recorded", () => {
    for (const i of items) expect(i.mode, i.lead.id).toBe(/^s\d$/.test(i.lead.id) ? "recorded" : "heuristic");
  });
  it("recorded samples sign off with a team", () => {
    for (const l of ["s1", "s2", "s3", "s5", "s6"]) expect(demoAnalyze({ id: l, source: "lead", text: "" }).analysis.reply).toMatch(/team$/);
  });
});

describe("Design QA round of 7 Dec", () => {
  const read = (id: string) => demoAnalyze(all.find((l) => l.id === id)!).analysis;
  it("words the sender's date as a sentence, not a field readout", () => {
    expect(read("d-sup-4").reply).toContain("I know you need this by Friday, and I'll update you before then.");
    for (const l of all) expect(demoAnalyze(l).analysis.reply).not.toMatch(/noted your timing/i);
  });
  it("does not rank a sender who is only browsing as High", () => {
    const a = read("d-sal-5");
    expect(a.signals.buying_intent).toBe(false);
    expect(priorityLabel(scorePriority(a))).toBe("Medium");
  });
});
