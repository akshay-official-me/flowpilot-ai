import { test, expect, type Page } from "@playwright/test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";

const view = (page: Page, name: string) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name }).click();
const samples = async (page: Page) => { await page.getByRole("button", { name: /load sample inbox/i }).click(); await expect(page.getByLabel("Pipeline board").getByText("Maria Keller")).toBeVisible(); };
const card = (page: Page, name: string) => page.getByLabel("Pipeline board").getByRole("button", { name: new RegExp(name) });
const fresh = async (page: Page) => { await page.goto("/"); await page.evaluate(() => localStorage.clear()); await page.reload(); };

const approveAll = async (page: Page) => {
  await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Approvals" }).click();
  const btn = page.getByRole("button", { name: "Approve", exact: true });
  while (await btn.count()) await btn.first().click();
  await expect(page.getByTestId("queue-empty")).toBeVisible();
};

test("board persists across reloads and can be reset", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await card(page, "Tom Alvarez").click();
  await page.getByLabel("Add a tag").fill("vip");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.reload();
  await expect(card(page, "Tom Alvarez")).toContainText("#vip");
  await page.getByRole("button", { name: "Reset saved board" }).click();
  await page.getByRole("button", { name: /Confirm: erase board/ }).click();
  await expect(page.getByText(/No messages yet/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/No messages yet/)).toBeVisible();
});

test("inbox import: mbox paste, .eml upload and CSV upload", async ({ page }) => {
  await fresh(page);
  const mbox = "From a@x.example Mon Jan  5 10:00:00 2026\nFrom: Alice Ng <alice@acme.example>\nSubject: Quote\n\nWe need a quote for a CRM sync, budget $6k.\n\nFrom b@y.example Tue Jan  6 10:00:00 2026\nFrom: Bob Ray <bob@beta.example>\nSubject: Refund broken invoice\n\nYour invoice export is broken, please refund.\n";
  await page.getByLabel("Message text").fill(mbox);
  await page.getByRole("button", { name: "Analyze message" }).click();
  await expect(page.getByText(/Detected MBOX: 2 message/)).toBeVisible();
  await expect(card(page, "Alice Ng")).toBeVisible();
  await expect(card(page, "Bob Ray")).toBeVisible();
  const eml = "From: Cara Diaz <cara@gamma.example>\nSubject: Partnership\nDate: Tue, 02 Jun 2026 09:30:00 +0000\n\nWe would like a reseller partnership.\n\nBest,\nCara Diaz\nGamma Co\n";
  await page.getByLabel(/Or import a file/).setInputFiles({ name: "mail.eml", mimeType: "message/rfc822", buffer: Buffer.from(eml) });
  await expect(page.getByText(/Imported 1 message\(s\) from mail.eml/)).toBeVisible();
  await expect(card(page, "Cara Diaz")).toBeVisible();
  const csv = "from,subject,message\nDan Poe <dan@delta.example>,Hello,\"Pricing for a team of 5, budget $3k\"\n";
  await page.getByLabel(/Or import a file/).setInputFiles({ name: "inbox.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await expect(card(page, "Dan Poe")).toBeVisible();
  await page.getByLabel(/Or import a file/).setInputFiles({ name: "bad.csv", mimeType: "text/csv", buffer: Buffer.from("a,b\n1,2\n") });
  await expect(page.getByRole("alert").filter({ hasText: "message column" })).toBeVisible();
});

test("search, filters, sort and bulk actions", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await page.getByLabel("Search messages").fill("dental");
  await expect(page.getByRole("status").filter({ hasText: "Showing 1 of 6" })).toBeVisible();
  await page.getByLabel("Search messages").fill("zzzz");
  await expect(page.getByText("No items match these filters.")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Filter by priority").selectOption("High");
  await expect(page.getByRole("status").filter({ hasText: /Showing \d of 6/ })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Overdue only").check();
  await expect(card(page, "Tom Alvarez")).toBeVisible();
  await expect(card(page, "Maria Keller")).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Select Tom Alvarez").check();
  await page.getByLabel("Select Jon Weiss").check();
  await expect(page.getByText("2 selected")).toBeVisible();
  await page.getByLabel("Move selected to stage").selectOption("replied");
  await expect(page.getByRole("region", { name: /Replied/ })).toContainText("Jon Weiss");
  await page.getByLabel("Tag to add to selected").fill("batch");
  await page.getByRole("button", { name: "Add tag" }).click();
  await expect(card(page, "Jon Weiss")).toContainText("#batch");
  await page.getByLabel("Filter by tag").selectOption("batch");
  await expect(page.getByRole("status").filter({ hasText: "Showing 2 of 6" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await approveAll(page);
  await view(page, "Board");
  const dl = page.waitForEvent("download");
  await page.getByLabel("Export format for selected").selectOption("json");
  await page.getByRole("button", { name: "Export selected" }).click();
  const file = await (await dl).path();
  expect(JSON.parse(readFileSync(file, "utf8")).count).toBe(2);
  await page.getByRole("button", { name: "Delete selected" }).click();
  await page.getByRole("button", { name: /Confirm delete 2/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Showing 4 of 4" })).toBeVisible();
});

test("SLA badges, editable due date and analytics", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await expect(card(page, "Tom Alvarez")).toContainText(/Overdue by/);
  await card(page, "Tom Alvarez").click();
  const due = page.getByLabel("Due date (SLA)");
  const future = new Date(Date.now() + 5 * 3600_000 - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  await due.fill(future);
  await expect(card(page, "Tom Alvarez")).toContainText(/Due in/);
  await expect(page.getByRole("list", { name: "Activity log" })).toContainText("Due date set");
  await view(page, "Analytics");
  await expect(page.getByRole("img", { name: /Bar chart of messages received per day/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Stacked bar of priority mix/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Average time in each stage/ })).toBeVisible();
  await page.getByText("Show data table").first().click();
  await expect(page.getByRole("table", { name: "Messages per day" })).toBeVisible();
  await expect(page.getByText("Total items").locator("..")).toContainText("6");
});

test("custom stages and automation rules", async ({ page }) => {
  await fresh(page);
  await view(page, "Automation");
  await page.getByLabel("New stage name").fill("Review");
  await page.getByRole("button", { name: "Add stage" }).click();
  await page.getByLabel("Stage 1 name").fill("Inbox");
  await page.getByRole("button", { name: "Save stages" }).click();
  await expect(page.getByText("Stages saved.")).toBeVisible();
  await page.getByLabel("Stage 2 name").fill("Inbox");
  await page.getByRole("button", { name: "Save stages" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Duplicate stage name" })).toBeVisible();
  await page.getByLabel("Stage 2 name").fill("Qualified");
  await page.getByLabel("Rule name").fill("Refunds");
  await page.getByLabel("Value", { exact: true }).fill("refund");
  await page.getByLabel("Target").fill("billing");
  await page.getByRole("button", { name: "Add rule" }).click();
  await expect(page.getByText("If message text contains “refund” → add tag “billing”")).toBeVisible();
  await page.getByLabel("Rule name").fill("");
  await page.getByRole("button", { name: "Add rule", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Give the rule a name" })).toBeVisible();
  await page.getByLabel("Then", { exact: true }).selectOption("stage");
  await page.getByLabel("Rule name").fill("Refund to review");
  await page.getByLabel("Value", { exact: true }).fill("refund");
  await page.getByLabel("Target").selectOption({ label: "Review" });
  await page.getByRole("button", { name: "Add rule", exact: true }).click();
  await page.getByLabel("Message text").fill("Please refund my last payment, thanks.\n\nBest,\nZoe Hart\nZed Co — zoe@zed.example");
  await page.getByRole("button", { name: "Analyze message" }).click();
  await view(page, "Board");
  await expect(page.getByRole("region", { name: /Review/ })).toContainText("Zoe Hart");
  await expect(card(page, "Zoe Hart")).toContainText("#billing");
  await card(page, "Zoe Hart").click();
  await expect(page.getByRole("list", { name: "Activity log" })).toContainText("rule “Refund to review”");
  await view(page, "Automation");
  await page.getByRole("button", { name: "Remove stage Review" }).click();
  await page.getByRole("button", { name: "Save stages" }).click();
  await view(page, "Board");
  await expect(page.getByRole("region", { name: /Inbox/ })).toContainText("Zoe Hart");
});

test("reply tone drafts and copy", async ({ page, context, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fresh(page);
  await samples(page);
  await card(page, "Tom Alvarez").click();
  await page.getByLabel("Reply tone").selectOption("formal");
  await page.getByRole("button", { name: "Generate draft" }).click();
  await expect(page.getByLabel(/Draft reply/)).toHaveValue(/^Dear Tom Alvarez,[\s\S]*apologise/);
  await page.getByLabel("Reply tone").selectOption("brief");
  await page.getByRole("button", { name: "Generate draft" }).click();
  const brief = await page.getByLabel(/Draft reply/).inputValue();
  expect(brief.length).toBeLessThan(200);
  await expect(page.getByText(/Demo mode: drafts come from tone templates, not AI/)).toBeVisible();
  await page.getByRole("button", { name: "Copy reply" }).click();
  await expect(page.getByRole("button", { name: /Copied/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Activity log" })).toContainText("Draft reply generated (brief, template)");
});

test("exports for Notion and Airtable", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await approveAll(page);
  await view(page, "Integrations");
  let dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download for Notion (CSV)" }).click();
  const d1 = await dl;
  expect(d1.suggestedFilename()).toBe("flowpilot-notion.csv");
  expect(readFileSync((await d1.path())!, "utf8").split("\r\n")[0]).toBe("Name,Status,Priority,Score,Category,Tags,Due,Assignee,Company,Email,Budget (USD),Summary,Draft reply");
  dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download for Airtable (JSON)" }).click();
  const bodies = JSON.parse(readFileSync((await (await dl).path())!, "utf8"));
  expect(bodies[0].records).toHaveLength(6);
  expect(bodies[0].typecast).toBe(true);
});

test("webhook delivery log: Discord JSON payload, failure, retry", async ({ page }) => {
  const got: { ct?: string; body: string }[] = [];
  let down = false;
  const mk = (): Server => createServer((req, res) => {
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST" };
    if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
    let body = ""; req.on("data", (c) => (body += c));
    req.on("end", () => { got.push({ ct: req.headers["content-type"], body }); res.writeHead(down ? 500 : 204, cors); res.end(); });
  });
  const srv = mk();
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  const port = (srv.address() as AddressInfo).port;
  try {
    await fresh(page);
    await samples(page);
    await approveAll(page);
    await view(page, "Integrations");
    await page.getByLabel(/Webhook URL/).fill(`http://127.0.0.1:${port}/api/webhooks/1/x`);
    await page.getByLabel("Payload format").selectOption("discord");
    await page.getByRole("button", { name: "Send to webhook" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Delivered" })).toBeVisible();
    const post = got.find((g) => g.body)!;
    expect(post.ct).toMatch(/application\/json/);
    expect(JSON.parse(post.body)).toMatchObject({ username: "FlowPilot", allowed_mentions: { parse: [] } });
    await expect(page.getByRole("table", { name: "Webhook delivery log" })).toContainText("Sent ✓");
    // failure: server answers 500 on every attempt (3 attempts)
    down = true;
    await page.getByRole("button", { name: "Send to webhook" }).click();
    await expect(page.getByRole("table", { name: "Webhook delivery log" })).toContainText("Failed ✗", { timeout: 10_000 });
    await expect(page.getByRole("table", { name: "Webhook delivery log" })).toContainText("HTTP 500");
    down = false;
    await page.getByRole("button", { name: /Retry delivery to/ }).first().click();
    await expect(page.getByRole("table", { name: "Webhook delivery log" })).not.toContainText("Failed ✗", { timeout: 10_000 });
    // retry with a different host is refused
    await page.getByLabel(/Webhook URL/).fill("https://example.com/other");
    await page.getByRole("button", { name: /Retry delivery to/ }).first().click();
    await expect(page.getByRole("alert").filter({ hasText: "Enter that endpoint" })).toBeVisible();
    // the URL is not persisted
    await page.reload();
    await approveAll(page);
    await view(page, "Integrations");
    await expect(page.getByLabel(/Webhook URL/)).toHaveValue("");
    await expect(page.getByRole("table", { name: "Webhook delivery log" })).toContainText("127.0.0.1:" + port);
  } finally { srv.close(); }
});

test("teams and generic templates send valid JSON", async ({ page }) => {
  const got: string[] = [];
  const srv = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { got.push(b); res.writeHead(200); res.end(); }); });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  const port = (srv.address() as AddressInfo).port;
  try {
    await fresh(page);
    await samples(page);
    await approveAll(page);
    await view(page, "Integrations");
    await page.getByLabel(/Webhook URL/).fill(`http://127.0.0.1:${port}/h`);
    await page.getByLabel("Payload format").selectOption("teams");
    await page.getByRole("button", { name: "Send to webhook" }).click();
    await expect.poll(() => got.length).toBe(1);
    expect(JSON.parse(got[0]).attachments[0].contentType).toBe("application/vnd.microsoft.card.adaptive");
  } finally { srv.close(); }
});

test("keyboard shortcuts and help dialog", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await page.locator("body").press("?");
  await expect(page.getByRole("dialog", { name: "Keyboard shortcuts" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator("body").press("/");
  await expect(page.getByLabel("Search messages")).toBeFocused();
  await page.getByLabel("Search messages").blur();
  await page.locator("body").press("j");
  await expect(page.getByRole("region", { name: /./ }).filter({ has: page.locator("#mv") })).toBeVisible();
  const before = await page.locator("#mv").inputValue();
  await page.locator("body").press("]");
  await expect(page.locator("#mv")).not.toHaveValue(before);
  await page.locator("body").press("x");
  await expect(page.getByText("1 selected")).toBeVisible();
  await page.locator("body").press("2");
  await expect(page.getByRole("img", { name: /Bar chart/ })).toBeVisible();
  await page.locator("body").press("?");
  await page.getByLabel("Single-key shortcuts enabled").uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.locator("body").press("1");
  await expect(page.getByRole("img", { name: /Bar chart/ })).toBeVisible(); // disabled: still on analytics
});

test("sample dataset gallery applies stages and rules on an empty board", async ({ page }) => {
  await fresh(page);
  await page.getByLabel("Sample dataset gallery").selectOption("recruiting");
  await page.getByRole("button", { name: /Load recruiting inbox/ }).click();
  await expect(page.getByRole("region", { name: /Applied/ })).toContainText("Priyanka Rao", { timeout: 10_000 });
  await expect(page.getByRole("region", { name: /Screening/ })).toBeVisible();
  await expect(card(page, "Priyanka Rao")).toContainText("#candidate");
  await expect(card(page, "Priyanka Rao")).toContainText("#senior");
  await page.getByLabel("Sample dataset gallery").selectOption("sales");
  await page.getByRole("button", { name: /Load sales leads/ }).click();
  await expect(page.getByRole("region", { name: /Applied/ })).toContainText("Helena Voss"); // stages stay, board was not empty
});

test("import over the 200-message cap shows a visible 'First 200 of N' message", async ({ page }) => {
  await fresh(page);
  const rows = ["message"];
  for (let i = 1; i <= 230; i++) rows.push(`"Hello, I would like a quote for project number ${i}, budget ${i}00 dollars."`);
  await page.getByLabel(/Or import a file/).setInputFiles({ name: "many.csv", mimeType: "text/csv", buffer: Buffer.from(rows.join("\n")) });
  await expect(page.getByText(/First 200 of 230 messages imported/)).toBeVisible();
});
