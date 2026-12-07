import { describe, it, expect } from "vitest";
import { demoAnalyze } from "../src/lib/demo";
import { DATASETS } from "../src/lib/datasets";
import { computeAnalytics } from "../src/lib/analytics";
import { toAirtableBodies, toJSON, toNotionCSV, renderExport } from "../src/lib/exporters";
import { DEFAULT_STAGES, scorePriority, sendWebhook, webhookPayload, type Lead } from "../src/lib/flow";
import { decodeQP, parseCSV, parseInbox } from "../src/lib/inbox";
import { addTag, applyRules, applyStageEdit, DEFAULT_RULES, DEFAULT_SLA, dueLabel, filterItems, isOverdue, makeItem, moveItem, NO_FILTERS, recalcDue, removeTag, ruleMatches, sortItems, validateRule, validateStages, type Rule } from "../src/lib/pipeline";
import { templateReply } from "../src/lib/reply";
import { deserialize, emptyState, serialize } from "../src/lib/store";
import { SAMPLE_ANALYSES, SAMPLE_LEADS } from "../src/lib/samples";

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const H = 3_600_000;
const sample = (id: string, ageHours = 0) => { const l = SAMPLE_LEADS.find((x) => x.id === id)!; const a = SAMPLE_ANALYSES[id]; return makeItem(l, a, scorePriority(a), "recorded", { now: NOW, ageHours }); };
const rule = (o: Partial<Rule>): Rule => ({ id: "r", name: "t", enabled: true, field: "text", op: "contains", value: "x", action: "tag", target: "t", ...o });

describe("inbox import", () => {
  it("parses RFC4180 CSV with quotes and newlines", () => {
    expect(parseCSV('a,b\r\n"x, y","line1\nline2"\r\n"he said ""hi""",z')).toEqual([["a", "b"], ["x, y", "line1\nline2"], ['he said "hi"', "z"]]);
  });
  it("imports CSV with message column, subject, from, date, type", () => {
    const r = parseInbox("from,subject,date,type,message\nmaria@x.example,Quote,2026-01-02T10:00:00Z,support,\"Need a quote, budget $5k\"\n,,,,\n", "mail.csv");
    expect(r.format).toBe("csv");
    expect(r.messages).toHaveLength(1);
    expect(r.messages[0].text).toContain("From: maria@x.example");
    expect(r.messages[0].source).toBe("support");
    expect(r.messages[0].receivedAt).toBe(Date.UTC(2026, 0, 2, 10));
  });
  it("rejects CSV without a message column", () => { expect(() => parseInbox("a,b\n1,2", "x.csv")).toThrow(/message column/); });
  it("parses an .eml with MIME subject and quoted-printable body", () => {
    const eml = "From: Ana =?UTF-8?Q?Garc=C3=ADa?= <ana@x.example>\nSubject: =?UTF-8?B?UXVvdGUgcGxlYXNl?=\nDate: Tue, 02 Jun 2026 09:30:00 +0000\nContent-Transfer-Encoding: quoted-printable\n\nHello=2C need a quote =E2=80=94 budget $2k.=\n Thanks";
    const r = parseInbox(eml);
    expect(r.format).toBe("eml");
    expect(r.messages[0].text).toContain("Subject: Quote please");
    expect(r.messages[0].text).toContain("need a quote — budget $2k. Thanks");
    expect(r.messages[0].receivedAt).toBe(Date.UTC(2026, 5, 2, 9, 30));
  });
  it("picks text/plain from multipart and strips html fallback", () => {
    const eml = 'From: a@x.example\nSubject: Hi\nContent-Type: multipart/alternative; boundary="B"\n\n--B\nContent-Type: text/html\n\n<p>HTML only</p>\n--B\nContent-Type: text/plain\n\nPlain body\n--B--\n';
    expect(parseInbox(eml).messages[0].text).toContain("Plain body");
    const html = 'From: a@x.example\nContent-Type: multipart/alternative; boundary="B"\n\n--B\nContent-Type: text/html\n\n<p>Only <b>html</b></p>\n--B--\n';
    expect(parseInbox(html).messages[0].text).toContain("Only html");
  });
  it("splits an mbox into messages", () => {
    const mbox = "From a@x.example Mon Jan  5 10:00:00 2026\nFrom: A <a@x.example>\nSubject: One\n\nFirst body\n\nFrom b@y.example Tue Jan  6 10:00:00 2026\nFrom: B <b@y.example>\nSubject: Refund broken\n\nSecond body\n";
    const r = parseInbox(mbox);
    expect(r.format).toBe("mbox");
    expect(r.messages).toHaveLength(2);
    expect(r.messages[1].source).toBe("support");
  });
  it("splits plain text on --- separators and keeps single messages whole", () => {
    expect(parseInbox("one\n\n---\n\ntwo").messages.map((m) => m.text)).toEqual(["one", "two"]);
    expect(parseInbox("just one message").messages).toHaveLength(1);
  });
  it("decodes QP", () => { expect(decodeQP("caf=C3=A9=\n!")).toBe("café!"); });
});

describe("SLA and overdue", () => {
  it("sets due from urgency and flags overdue except in the last stage", () => {
    const hi = sample("s2", 9); // high urgency: 4h SLA, 9h old
    expect(hi.dueAt).toBe(NOW - 9 * H + 4 * H);
    expect(isOverdue(hi, DEFAULT_STAGES, NOW)).toBe(true);
    expect(dueLabel(hi, DEFAULT_STAGES, NOW)).toBe("Overdue by 5h");
    const done = moveItem(hi, "closed", DEFAULT_STAGES, NOW);
    expect(isOverdue(done, DEFAULT_STAGES, NOW)).toBe(false);
    expect(dueLabel(done, DEFAULT_STAGES, NOW)).toBe("Done");
    expect(dueLabel(sample("s1", 2), DEFAULT_STAGES, NOW)).toBe("Due in 22h");
  });
  it("recalculates open items only", () => {
    const a = sample("s2", 9), c = moveItem(sample("s1", 30), "closed", DEFAULT_STAGES, NOW);
    const [ra, rc] = recalcDue([a, c], { ...DEFAULT_SLA, high: 48 }, DEFAULT_STAGES, NOW);
    expect(ra.dueAt).toBe(a.createdAt + 48 * H);
    expect(rc.dueAt).toBe(c.dueAt);
  });
});

describe("moves, tags, activity", () => {
  it("tracks time in stage and logs", () => {
    const i = sample("s1", 0);
    const m = moveItem(i, "qualified", DEFAULT_STAGES, NOW + 3 * H);
    expect(m.stageTimes.new).toBe(3 * H);
    expect(m.activity.at(-1)?.text).toBe("Moved New → Qualified");
    expect(moveItem(m, "qualified", DEFAULT_STAGES, NOW)).toBe(m);
  });
  it("normalises, dedupes and removes tags", () => {
    let i = addTag(sample("s1"), " Big Budget! ", NOW);
    i = addTag(i, "big-budget", NOW);
    expect(i.tags).toEqual(["big-budget"]);
    expect(removeTag(i, "big-budget", NOW).tags).toEqual([]);
  });
});

describe("search, filters, sort", () => {
  const items = [sample("s1", 2), sample("s2", 9), sample("s3", 6), sample("s4", 30)];
  const tagged = items.map((i) => (i.lead.id === "s3" ? addTag(i, "partner", NOW) : i));
  it("searches name, company, text and tags", () => {
    const f = (q: string) => filterItems(tagged, { ...NO_FILTERS, q }, DEFAULT_STAGES, NOW).map((i) => i.lead.id);
    expect(f("brightsmile")).toEqual(["s1"]);
    expect(f("PARTNER")).toEqual(["s3"]);
    expect(f("invoice export")).toEqual(["s2"]);
    expect(f("nomatch")).toEqual([]);
  });
  it("filters by priority, tag, stage and overdue", () => {
    const f = (p: Partial<typeof NO_FILTERS>) => filterItems(tagged, { ...NO_FILTERS, ...p }, DEFAULT_STAGES, NOW).map((i) => i.lead.id);
    expect(f({ priority: "High" })).toEqual(["s1"]);
    expect(f({ priority: "Medium" })).toEqual(["s2"]);
    expect(f({ tag: "partner" })).toEqual(["s3"]);
    expect(f({ overdue: true })).toEqual(["s2"]);
    expect(f({ stage: "closed" })).toEqual([]);
  });
  it("sorts by priority, due and newest", () => {
    expect(sortItems(items, "priority")[0].lead.id).toBe("s1");
    expect(sortItems(items, "due")[0].lead.id).toBe("s2");
    expect(sortItems(items, "newest")[0].lead.id).toBe("s1");
  });
});

describe("automation rules", () => {
  it("matches text, enum, and numeric conditions", () => {
    const i = sample("s1");
    expect(ruleMatches(rule({ value: "dental" }), i)).toBe(true);
    expect(ruleMatches(rule({ field: "category", op: "equals", value: "sales_lead" }), i)).toBe(true);
    expect(ruleMatches(rule({ field: "score", op: "gte", value: "90" }), i)).toBe(true);
    expect(ruleMatches(rule({ field: "score", op: "gte", value: "91" }), i)).toBe(false);
    expect(ruleMatches(rule({ field: "budget", op: "lte", value: "5000" }), i)).toBe(false);
    expect(ruleMatches(rule({ field: "budget", op: "gte", value: "abc" }), i)).toBe(false);
    expect(ruleMatches(rule({ field: "budget", op: "gte", value: "1" }), sample("s2"))).toBe(false); // no budget
    expect(ruleMatches(rule({ value: "" }), i)).toBe(false);
  });
  it("applies stage, tag and assign actions in order and logs them", () => {
    const rules: Rule[] = [rule({ id: "1", name: "hot", field: "score", op: "gte", value: "70", action: "stage", target: "qualified" }), rule({ id: "2", name: "big", field: "budget", op: "gte", value: "10000", action: "tag", target: "big-budget" }), rule({ id: "3", name: "neg", field: "sentiment", op: "equals", value: "negative", action: "assign", target: "Support lead" }), rule({ id: "4", name: "off", enabled: false, value: "dental", action: "tag", target: "nope" })];
    const a = applyRules(sample("s1"), rules, DEFAULT_STAGES, NOW);
    expect(a.stage).toBe("qualified");
    expect(a.tags).toEqual(["big-budget"]);
    expect(a.activity.map((x) => x.text)).toEqual(expect.arrayContaining(["Moved New → Qualified (rule “hot”)", "Tag added: big-budget (rule “big”)"]));
    const b = applyRules(sample("s2"), rules, DEFAULT_STAGES, NOW);
    expect(b.assignee).toBe("Support lead");
    expect(applyRules(a, rules, DEFAULT_STAGES, NOW)).toEqual(a); // idempotent
  });
  it("validates rules", () => {
    expect(validateRule(rule({ name: "" }), DEFAULT_STAGES)).toMatch(/name/);
    expect(validateRule(rule({ field: "score", op: "gte", value: "x" }), DEFAULT_STAGES)).toMatch(/number/);
    expect(validateRule(rule({ field: "score", op: "contains" }), DEFAULT_STAGES)).toMatch(/comparison/);
    expect(validateRule(rule({ action: "stage", target: "zzz" }), DEFAULT_STAGES)).toMatch(/stage/);
    expect(validateRule(rule({ action: "assign", target: "" }), DEFAULT_STAGES)).toMatch(/assign/);
    expect(validateRule(rule({}), DEFAULT_STAGES)).toBeNull();
  });
  it("default rules put the hot sample lead in Qualified", () => {
    expect(applyRules(sample("s1"), DEFAULT_RULES, DEFAULT_STAGES, NOW).stage).toBe("qualified");
  });
});

describe("custom stages", () => {
  it("validates", () => {
    expect(validateStages([{ id: "a", label: "A" }])).toMatch(/2/);
    expect(validateStages([{ id: "a", label: "A" }, { id: "b", label: "a" }])).toMatch(/Duplicate/);
    expect(validateStages([{ id: "a", label: "" }, { id: "b", label: "B" }])).toMatch(/empty/);
    expect(validateStages(DEFAULT_STAGES)).toBeNull();
  });
  it("renames, adds, reorders and removes with item hand-off and rule disable", () => {
    const items = [moveItem(sample("s1"), "replied", DEFAULT_STAGES, NOW)];
    const rules = [rule({ action: "stage", target: "replied" })];
    const r = applyStageEdit(DEFAULT_STAGES, items, rules, [{ id: "closed", label: "Done" }, { id: "new", label: "Inbox" }, { id: null, label: "Inbox" }], NOW);
    expect("error" in r && r.error).toMatch(/Duplicate/);
    const ok = applyStageEdit(DEFAULT_STAGES, items, rules, [{ id: "new", label: "Inbox" }, { id: null, label: "Review" }, { id: "closed", label: "Done" }], NOW);
    if ("error" in ok) throw new Error(ok.error);
    expect(ok.stages.map((s) => s.label)).toEqual(["Inbox", "Review", "Done"]);
    expect(ok.stages[1].id).toBe("review");
    expect(ok.items[0].stage).toBe("new");
    expect(ok.items[0].activity.at(-1)?.text).toContain("removed");
    expect(ok.rules[0].enabled).toBe(false);
  });
});

describe("reply drafts", () => {
  it("varies by tone and category, and never invents facts", () => {
    const i = sample("s2");
    const [f, fr, br] = (["formal", "friendly", "brief"] as const).map((t) => templateReply(i, t));
    expect(f).toMatch(/^Dear Tom Alvarez,/);
    expect(fr).toMatch(/^Hi Tom,/);
    expect(br.length).toBeLessThan(fr.length);
    expect(f).toContain("apologise");
    expect(f).toContain("plan around tomorrow.");
    expect(templateReply(sample("s4"), "formal")).toContain("No reply needed");
  });
});

describe("analytics", () => {
  it("computes volume, priority mix, stage time and overdue", () => {
    const items = [sample("s1", 2), sample("s2", 9), moveItem(sample("s3", 30), "closed", DEFAULT_STAGES, NOW)];
    const a = computeAnalytics(items, DEFAULT_STAGES, NOW);
    expect(a.total).toBe(3); expect(a.open).toBe(2); expect(a.overdue).toBe(1);
    expect(a.volume).toHaveLength(14);
    expect(a.volume.reduce((s, v) => s + v.count, 0)).toBe(3);
    expect(a.priority.map((p) => p.count)).toEqual([1, 1, 1]);
    expect(a.stageTime[0].avgMs).toBe(((2 + 9 + 30) * H) / 3); // s1, s2 still in New; s3 spent 30h there before closing
  });
  it("handles empty boards", () => { const a = computeAnalytics([], DEFAULT_STAGES, NOW); expect(a.avgScore).toBe(0); expect(a.stageTime.every((s) => s.avgMs === 0)).toBe(true); });
});

describe("exports", () => {
  const items = [addTag(sample("s1"), "vip", NOW), sample("s4")];
  it("Notion CSV has the expected columns and neutralises formulas", () => {
    const csv = toNotionCSV(items, DEFAULT_STAGES).split("\r\n");
    expect(csv[0]).toBe("Name,Status,Priority,Score,Category,Tags,Due,Assignee,Company,Email,Budget (USD),Summary,Draft reply");
    expect(csv[1].startsWith("Maria Keller,New,High,90,sales lead,vip,")).toBe(true);
    const evil = { ...sample("s5"), analysis: { ...SAMPLE_ANALYSES.s5, fields: { ...SAMPLE_ANALYSES.s5.fields, name: "=HYPERLINK(\"x\")" } } };
    expect(toNotionCSV([evil], DEFAULT_STAGES)).toContain("\"'=HYPERLINK");
  });
  it("Airtable bodies chunk records by 10 with typecast", () => {
    const many = Array.from({ length: 23 }, () => sample("s1"));
    const b = toAirtableBodies(many, DEFAULT_STAGES);
    expect(b.map((x) => x.records.length)).toEqual([10, 10, 3]);
    expect(b[0].typecast).toBe(true);
    expect(b[0].records[0].fields).toMatchObject({ Name: "Maria Keller", Status: "New", Score: 90, "Budget (USD)": 12000 });
  });
  it("JSON export is valid and includes activity", () => {
    const j = JSON.parse(toJSON(items, DEFAULT_STAGES));
    expect(j.count).toBe(2); expect(j.items[0].activity[0].text).toMatch(/Added/); expect(j.items[0].tags).toEqual(["vip"]);
    expect(JSON.parse(renderExport("airtable", items, DEFAULT_STAGES))[0].records).toHaveLength(2);
    expect(renderExport("csv", items, DEFAULT_STAGES).startsWith("id,source,stage")).toBe(true);
  });
});

describe("webhook templates and retry", () => {
  const items = [sample("s1"), { ...sample("s3"), analysis: { ...SAMPLE_ANALYSES.s3, summary: "<!channel> @everyone hi" } }];
  it("builds discord, teams and generic payloads", () => {
    const d = webhookPayload(items, "discord") as { content: string; allowed_mentions: { parse: string[] }; username: string };
    expect(d.allowed_mentions.parse).toEqual([]);
    expect(d.content).toContain("Maria Keller");
    expect(d.content.length).toBeLessThanOrEqual(1900);
    const t = webhookPayload(items, "teams") as { type: string; attachments: { contentType: string; content: { type: string; body: unknown[] } }[] };
    expect(t.type).toBe("message");
    expect(t.attachments[0].contentType).toBe("application/vnd.microsoft.card.adaptive");
    expect(t.attachments[0].content.body).toHaveLength(3);
    expect(webhookPayload(items, "generic")).toMatchObject({ source: "flowpilot-ai", count: 2 });
    expect((webhookPayload(items, "slack") as { text: string }).text).toContain("&lt;!channel&gt;");
  });
  it("retries network failures with backoff then reports attempts", async () => {
    let calls = 0;
    const f = (async () => { calls++; if (calls < 3) throw new TypeError("fail"); return new Response("ok"); }) as unknown as typeof fetch;
    expect((await sendWebhook("https://example.com/h", items, "slack", f, { retries: 2, delayMs: 1 })).attempts).toBe(3);
    const bad = (async () => { throw new TypeError("down"); }) as unknown as typeof fetch;
    await expect(sendWebhook("https://example.com/h", items, "generic", bad, { retries: 2, delayMs: 1 })).rejects.toMatchObject({ attempts: 3, message: expect.stringContaining("Network error") });
  });
  it("discord checks the HTTP status: retries 5xx, stops on 4xx", async () => {
    let n = 0;
    const f5 = (async () => { n++; return n < 2 ? new Response("x", { status: 503 }) : new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    expect((await sendWebhook("https://discord.com/api/webhooks/1/x", items, "discord", f5, { retries: 2, delayMs: 1 })).attempts).toBe(2);
    let m = 0;
    const f4 = (async () => { m++; return new Response("", { status: 404 }); }) as unknown as typeof fetch;
    await expect(sendWebhook("https://discord.com/api/webhooks/1/x", items, "discord", f4, { retries: 2, delayMs: 1 })).rejects.toMatchObject({ attempts: 1, message: "Endpoint answered HTTP 404" });
    expect(m).toBe(1);
  });
});

describe("persistence", () => {
  it("round-trips the board", () => {
    const s = { ...emptyState(), items: [addTag(sample("s1", 3), "vip", NOW)], deliveries: [{ id: "w1", at: NOW, host: "hooks.slack.com", format: "slack" as const, itemIds: ["s1"], status: "failed" as const, attempts: 3, error: "boom" }] };
    expect(deserialize(serialize(s))).toEqual(s);
  });
  it("rejects garbage, wrong versions and bad items; heals bad stages", () => {
    expect(deserialize(null)).toBeNull();
    expect(deserialize("not json")).toBeNull();
    expect(deserialize(JSON.stringify({ v: 2 }))).toBeNull();
    const s = JSON.parse(serialize({ ...emptyState(), items: [sample("s1")] }));
    s.items.push({ lead: { id: 5 }, analysis: {} }, { lead: { id: "x", text: "t" }, analysis: { category: "bogus" } });
    s.items[0].stage = "ghost"; s.stages = [{ id: "only", label: "One" }];
    const d = deserialize(JSON.stringify(s))!;
    expect(d.items).toHaveLength(1);
    expect(d.stages).toEqual(DEFAULT_STAGES);
    expect(d.items[0].stage).toBe("new");
  });
  it("never serialises an API key", () => { expect(serialize(emptyState())).not.toMatch(/apiKey|sk-/); });
});

describe("datasets", () => {
  it("each dataset has unique ids and analyses without crashing; spam is detected", () => {
    const ids = new Set<string>();
    for (const ds of DATASETS) for (const l of ds.leads as Lead[]) {
      expect(ids.has(l.id)).toBe(false); ids.add(l.id);
      const a = demoAnalyze(l).analysis;
      expect(a.reply.length).toBeGreaterThan(5);
    }
    expect(DATASETS.map((d) => d.id)).toEqual(["support", "sales", "recruiting"]);
    expect(demoAnalyze(DATASETS[1].leads[5]).analysis.category).toBe("spam");
  });
  it("heuristic extracts name, company, email and budget from dataset signatures", () => {
    const a = demoAnalyze(DATASETS[1].leads[0]).analysis;
    expect(a.fields).toMatchObject({ name: "Helena Voss", company: "Voss Freight", email: "helena@vossfreight.example", budget_usd: 45000 });
  });
  it("dataset rules fire on their own data", () => {
    const sales = DATASETS[1];
    const lead = sales.leads[0];
    const a = demoAnalyze(lead).analysis;
    const it = applyRules(makeItem(lead, a, scorePriority(a), "heuristic", { now: NOW, stage: sales.stages![0].id }), sales.rules!, sales.stages!, NOW);
    expect(it.tags).toContain("enterprise");
  });
});
