import { test, expect } from "@playwright/test";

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
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  expect((await dl).suggestedFilename()).toBe("flowpilot-export.csv");
  await page.getByLabel(/Webhook URL/).fill("http://example.com/x");
  await page.getByRole("button", { name: "Send to webhook" }).click();
  await expect(page.getByText(/Webhook URL must start with/)).toBeVisible();
  await expect(page.locator("main [role=alert]")).toContainText("https://");
});
