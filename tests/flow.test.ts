import { describe, it, expect, vi } from "vitest";
import { parseAnalysis, scorePriority, priorityLabel, csvCell, toCSV, validateWebhookUrl, webhookPayload, sendWebhook, analyzeWithAI, type Item } from "../src/lib/flow";
import { SAMPLE_LEADS, SAMPLE_ANALYSES } from "../src/lib/samples";
import { demoAnalyze, heuristicAnalyze } from "../src/lib/demo";

const good = { category: "sales_lead", summary: "s", fields: { name: "A", budget_usd: "$5,000" }, signals: { urgency: "high", buying_intent: true }, reply: "Hi" };
const items = (): Item[] => SAMPLE_LEADS.map((lead) => ({ lead, analysis: SAMPLE_ANALYSES[lead.id], score: scorePriority(SAMPLE_ANALYSES[lead.id]), stage: "new", mode: "recorded", createdAt: 0, enteredAt: 0, stageTimes: {}, dueAt: null, tags: [], assignee: null, activity: [], approval: "approved", audit: [] }));

describe("parseAnalysis", () => {
  it("validates and coerces", () => {
    const a = parseAnalysis(good);
    expect(a.fields.budget_usd).toBe(5000);
    expect(a.signals.sentiment).toBe("neutral");
    expect(a.fields.email).toBeNull();
  });
  it("rejects bad category, non-objects and missing reply", () => {
    expect(() => parseAnalysis({ ...good, category: "x" })).toThrow(/category/);
    expect(() => parseAnalysis("no")).toThrow();
    expect(() => parseAnalysis({ ...good, reply: "" })).toThrow(/reply/);
  });
});

describe("scorePriority", () => {
  it("ranks urgent high-budget sales above low-key support, spam is zero", () => {
    const s = (id: string) => scorePriority(SAMPLE_ANALYSES[id]);
    expect(s("s1")).toBe(90);
    expect(s("s2")).toBe(65);
    expect(s("s4")).toBe(0);
    expect(s("s1")).toBeGreaterThan(s("s6"));
    expect(s("s6")).toBeGreaterThan(s("s5"));
  });
  it("clamps and labels", () => {
    expect(priorityLabel(80)).toBe("High");
    expect(priorityLabel(40)).toBe("Medium");
    expect(priorityLabel(39)).toBe("Low");
    expect(scorePriority(parseAnalysis({ ...good, fields: { budget_usd: 99999 }, signals: { urgency: "high", buying_intent: true } }))).toBeLessThanOrEqual(100);
  });
});

describe("csv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("l1\nl2")).toBe('"l1\nl2"');
    expect(csvCell(null)).toBe("");
  });
  it("neutralises formula injection but keeps numbers", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@x")).toBe("'@x");
    expect(csvCell(-5)).toBe("-5");
  });
  it("exports a header and one row per item", () => {
    const rows = toCSV(items()).trim().split("\r\n");
    expect(rows[0].startsWith("id,source,stage")).toBe(true);
    expect(rows.length).toBeGreaterThan(6); // multi-line replies are quoted, so physical lines >= items+1
    expect(toCSV(items())).toContain("maria@brightsmile.example");
  });
});

describe("webhook", () => {
  it("requires https (localhost http ok)", () => {
    expect(() => validateWebhookUrl("http://example.com/x")).toThrow(/https/);
    expect(() => validateWebhookUrl("nope")).toThrow();
    expect(validateWebhookUrl("https://hooks.slack.com/services/T/B/x").hostname).toBe("hooks.slack.com");
    expect(validateWebhookUrl("http://localhost:5678/hook").port).toBe("5678");
  });
  it("rejects embedded credentials and escapes slack text", () => {
    expect(() => validateWebhookUrl("https://u:p@example.com/x")).toThrow(/username/);
    const it = items(); it[0].analysis = { ...it[0].analysis, summary: "<!channel> hi & bye" };
    expect((webhookPayload(it, "slack") as { text: string }).text).toContain("&lt;!channel&gt; hi &amp; bye");
  });
  it("heuristic urgency ignores download/countdown", () => {
    expect(heuristicAnalyze({ id: "z", source: "lead", text: "Please send the download link" }).signals.urgency).toBe("medium");
  });
  it("builds slack and generic payloads", () => {
    expect((webhookPayload(items(), "slack") as { text: string }).text).toContain("Maria Keller");
    expect((webhookPayload(items(), "generic") as { count: number }).count).toBe(6);
  });
  it("posts text/plain no-cors", async () => {
    const f = vi.fn().mockResolvedValue({});
    await sendWebhook("https://example.com/h", items(), "generic", f as unknown as typeof fetch);
    expect(f.mock.calls[0][1]).toMatchObject({ method: "POST", mode: "no-cors" });
    expect(f.mock.calls[0][1].headers["content-type"]).toContain("text/plain");
  });
});

describe("demo + ai", () => {
  it("uses recordings for samples and heuristic for pasted text", () => {
    expect(demoAnalyze(SAMPLE_LEADS[0]).mode).toBe("recorded");
    const h = demoAnalyze({ id: "x", source: "lead", text: "Need a quote, budget $4k, start asap.\n\nThanks,\nSam Lee\nsam@x.example" });
    expect(h.mode).toBe("heuristic");
    expect(h.analysis.fields.budget_usd).toBe(4000);
    expect(h.analysis.fields.email).toBe("sam@x.example");
    expect(heuristicAnalyze({ id: "y", source: "lead", text: "CLICK HERE crypto" }).category).toBe("spam");
  });
  it("retries once on invalid model JSON then succeeds", async () => {
    const replies = ["not json", "```json\n" + JSON.stringify(good) + "\n```"];
    const f = vi.fn().mockImplementation(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: replies.shift() } }] }) }));
    vi.stubGlobal("fetch", f);
    const a = await analyzeWithAI({ provider: "openai", apiKey: "k" }, SAMPLE_LEADS[0]);
    expect(a.category).toBe("sales_lead");
    expect(f).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
