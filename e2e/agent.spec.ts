import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { readFileSync } from "node:fs";

const view = (page: Page, name: string) => page.getByRole("navigation", { name: "Views" }).getByRole("button", { name }).click();
const fresh = async (page: Page) => { await page.goto("/"); await page.evaluate(() => localStorage.clear()); await page.reload(); };
const samples = async (page: Page) => { await page.getByRole("button", { name: /load sample inbox/i }).click(); await expect(page.getByLabel("Pipeline board").getByText("Maria Keller")).toBeVisible(); };

test("agent run trace: four expandable steps with confidence and rationale", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await page.getByLabel("Pipeline board").getByRole("button", { name: /Maria Keller/ }).click();
  const trace = page.getByTestId("trace").first();
  for (const s of ["1. Classify", "2. Extract", "3. Score", "4. Draft"]) await expect(trace.getByText(s)).toBeVisible();
  await expect(trace).toContainText("% evidence");
  await trace.getByText("1. Classify").click();
  await expect(trace).toContainText("Cue words for “sales lead”");
  await trace.getByText("4. Draft").click();
  await expect(trace).toContainText("pre-recorded sample reply (not generated live)");
  await expect(trace).toContainText("not a probability from the model");
});

test("approval gate: nothing exports or sends until approved; edit and reject are audited", async ({ page }) => {
  await fresh(page);
  await samples(page);
  await view(page, "Integrations");
  await expect(page.getByTestId("held-note")).toContainText("6 item(s) are held back");
  await expect(page.getByRole("button", { name: "Download CSV" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send to webhook" })).toBeDisabled();

  await view(page, "Approvals");
  await expect(page.getByTestId("queue-count")).toContainText("6 waiting");
  const first = page.getByTestId("queue-card").filter({ hasText: "Maria Keller" });
  await first.getByLabel("Draft reply (editable)").fill("Hi Maria, edited by a human. Best regards");
  await first.getByRole("button", { name: "Approve edited draft" }).click();
  const spam = page.getByTestId("queue-card").filter({ hasText: "Unknown sender" });
  await spam.getByLabel("Reason for rejecting (optional)").fill("clearly spam");
  await spam.getByRole("button", { name: "Reject" }).click();
  await expect(page.getByTestId("queue-count")).toContainText("4 waiting, 1 approved, 1 rejected");
  const rej = page.getByTestId("decided").filter({ hasText: "Rejected" });
  await rej.getByText(/Audit trail/).click();
  await expect(rej).toContainText("rejected · clearly spam");
  const app = page.getByTestId("decided").filter({ hasText: "Maria Keller" });
  await app.getByText(/Audit trail/).click();
  await expect(app).toContainText("edited");

  // only the approved item is exported; the rejected one never leaves
  await view(page, "Integrations");
  await expect(page.getByTestId("held-note")).toContainText("5 item(s) are held back");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  const csv = readFileSync((await (await dl).path())!, "utf8");
  expect(csv).toContain("Hi Maria, edited by a human");
  expect(csv.trim().split("\r\n")).toHaveLength(2);

  // editing an approved draft sends it back to the queue
  await view(page, "Board");
  await page.getByLabel("Pipeline board").getByRole("button", { name: /Maria Keller/ }).click();
  await expect(page.getByTestId("approval-badge")).toHaveText("Approved");
  await page.getByLabel("Draft reply (editable)").fill("Hi Maria, changed again. Best");
  await expect(page.getByTestId("approval-badge")).toHaveText("Awaiting approval");
});

test("approval survives reload and the webhook only carries approved items", async ({ page }) => {
  const got: string[] = [];
  const srv = createServer((req, res) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { got.push(b); res.writeHead(200); res.end("ok"); }); });
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  const port = (srv.address() as AddressInfo).port;
  try {
    await fresh(page);
    await samples(page);
    await view(page, "Approvals");
    await page.getByTestId("queue-card").filter({ hasText: "Tom Alvarez" }).getByRole("button", { name: "Approve", exact: true }).click();
    await page.reload();
    await view(page, "Approvals");
    await expect(page.getByTestId("queue-count")).toContainText("5 waiting, 1 approved");
    await view(page, "Integrations");
    await page.getByLabel(/Webhook URL/).fill(`http://127.0.0.1:${port}/hook`);
    await page.getByLabel("Payload format").selectOption("generic");
    await page.getByRole("button", { name: "Send to webhook" }).click();
    await expect.poll(() => got.length, { timeout: 5000 }).toBe(1);
    const j = JSON.parse(got[0]);
    expect(j.count).toBe(1);
    expect(j.items[0].id).toBe("s2");
  } finally { srv.close(); }
});

test("empty approval queue shows an empty state", async ({ page }) => {
  await fresh(page);
  await view(page, "Approvals");
  await expect(page.getByText("No messages yet.")).toBeVisible();
});

test("eval panel: runs the keyword heuristic and shows accuracy per category", async ({ page }) => {
  await fresh(page);
  await view(page, "Evals");
  await expect(page.getByTestId("eval-empty")).toBeVisible();
  await page.getByRole("button", { name: /Run eval \(keyword heuristic/ }).click();
  await expect(page.getByTestId("eval-results")).toBeVisible();
  await expect(page.getByTestId("eval-overall")).toContainText(/\d+% overall category accuracy \(\d+\/18\)/);
  for (const c of ["sales lead", "support request", "partnership", "spam", "other"]) await expect(page.getByRole("table", { name: "Accuracy per true category" })).toContainText(c);
  await expect(page.getByRole("table", { name: "Accuracy per extracted field" })).toContainText("urgency");
  await page.getByText(/^Misses \(/).click();
  await expect(page.getByText(/expected “/).first()).toBeVisible();
});

test("edit a rule in place (keeps position and enabled state)", async ({ page }) => {
  await fresh(page);
  await view(page, "Automation");
  const rules = page.locator("li").filter({ has: page.getByRole("button", { name: /^Edit rule/ }) });
  await expect(rules).toHaveCount(3);
  await page.getByRole("button", { name: "Edit rule Angry customers to support lead" }).click();
  await expect(page.getByText(/Editing “Angry customers/)).toBeVisible();
  await page.getByLabel("Rule name").fill("Angry to escalations");
  await page.getByLabel("Target").fill("Escalations");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(rules).toHaveCount(3);
  await expect(rules.nth(2)).toContainText("Angry to escalations");
  await expect(rules.nth(2)).toContainText("assign to Escalations");
  await expect(page.getByLabel("Enable rule Angry to escalations")).not.toBeChecked();
  await page.reload();
  await view(page, "Automation");
  await expect(rules.nth(2)).toContainText("Angry to escalations");
  // validation applies while editing, and cancel restores the add form
  await page.getByRole("button", { name: "Edit rule Hot leads" }).click();
  await page.getByLabel("Rule name").fill("");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Give the rule a name" })).toBeVisible();
  await page.getByRole("button", { name: "Cancel edit" }).click();
  await expect(page.getByRole("button", { name: "Add rule", exact: true })).toBeVisible();
});
