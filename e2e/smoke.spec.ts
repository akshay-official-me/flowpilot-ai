import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { writeFileSync } from "node:fs";

const approveAll = async (page: Page) => {
  await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Approvals" }).click();
  const btn = page.getByRole("button", { name: "Approve", exact: true });
  while (await btn.count()) await btn.first().click();
  await expect(page.getByTestId("queue-empty")).toBeVisible();
};

test("home loads, theme toggles, BYOK panel shows privacy note", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("radio", { name: /own key/i }).click();
  await expect(page.getByText(/never saved, logged or sent anywhere except/i)).toBeVisible();
});

test("demo flow: load samples, move a card, export CSV, webhook validation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /load sample inbox/i }).click();
  const board = page.getByLabel("Pipeline board");
  await expect(board.getByText("Maria Keller")).toBeVisible();
  await board.getByRole("button", { name: /Maria Keller/ }).click();
  await expect(page.getByRole("region", { name: "Maria Keller" })).toContainText("$12,000");
  await page.getByLabel("Move to stage").selectOption("qualified");
  await expect(page.getByRole("region", { name: /Qualified/ })).toContainText("Maria Keller");
  await approveAll(page);
  await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Integrations" }).click();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await dl).suggestedFilename()).toBe("flowpilot-export.csv");
  await page.getByLabel(/Webhook URL/).fill("http://example.com/x");
  await page.getByRole("button", { name: "Send to webhook" }).click();
  await expect(page.getByText(/Webhook URL must start with/)).toBeVisible();
  await expect(page.locator("main [role=alert]")).toContainText("https://");
});

test("webhook delivery to a real local echo server (no-cors text/plain POST)", async ({ page }) => {
  const got: { method?: string; ct?: string; body: string }[] = [];
  const srv = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => { got.push({ method: req.method, ct: req.headers["content-type"], body }); res.writeHead(200); res.end("ok"); });
  });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  const port = (srv.address() as AddressInfo).port;
  try {
    await page.goto("/");
    await page.getByRole("button", { name: /load sample inbox/i }).click();
    await expect(page.getByLabel("Pipeline board").getByText("Maria Keller")).toBeVisible();
    await approveAll(page);
    await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Integrations" }).click();
    await page.getByLabel(/Webhook URL/).fill(`http://127.0.0.1:${port}/hook`);
    for (const fmt of ["slack", "generic"]) {
      await page.getByLabel("Payload format").selectOption(fmt);
      await page.getByRole("button", { name: "Send to webhook" }).click();
      await expect.poll(() => got.length, { timeout: 5000 }).toBe(fmt === "slack" ? 1 : 2);
    }
    expect(got[0].method).toBe("POST");
    expect(got[0].ct).toMatch(/^text\/plain/);
    const slack = JSON.parse(got[0].body);
    expect(slack.text).toContain("FlowPilot: 6 item(s)");
    expect(slack.text).toContain("Maria Keller");
    const generic = JSON.parse(got[1].body);
    expect(generic).toMatchObject({ source: "flowpilot-ai", count: 6 });
    expect(generic.items[0]).toHaveProperty("score");
    if (process.env.WEBHOOK_CAPTURE) writeFileSync(process.env.WEBHOOK_CAPTURE, JSON.stringify({ slack, generic: { ...generic, items: generic.items.slice(0, 1) } }, null, 2));
  } finally { srv.close(); }
});
