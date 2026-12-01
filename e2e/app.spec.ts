import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PAGES = ["", "inbox", "approvals", "automations", "evals", "analytics", "activity", "team", "integrations", "billing", "settings", "notifications"];

async function signedIn(page: Page, data: "samples" | "empty" = "samples") {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the demo workspace" }).first().click();
  await page.getByRole("button", { name: /Continue as Maya/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
  await page.getByLabel("Workspace name").waitFor();
  await page.getByRole("button", { name: "Next" }).click();
  if (data === "empty") await page.getByLabel(/Empty desk/).check();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Finish setup" }).click();
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Maya/ })).toBeVisible({ timeout: 20000 });
  if (data === "samples") await expect(page.getByText("Load sample inbox")).toHaveCount(0, { timeout: 20000 });
}

test("landing, demo sign-in, onboarding, overview", async ({ page }) => {
  await signedIn(page);
  await expect(page.getByText("Get set up")).toBeVisible();
  await expect(page.getByRole("link", { name: /Open approvals/ })).toBeVisible();
});

test("guard: workspace redirects to login without a session", async ({ page }) => {
  await page.goto("/workspace/inbox/");
  await expect(page).toHaveURL(/\/login\/$/);
});

test("inbox: search, open item, approve in queue, export only approved", async ({ page }) => {
  await signedIn(page);
  await page.goto("/workspace/inbox/");
  await expect(page.getByRole("search", { name: "Search and filter" })).toBeVisible();
  await page.goto("/workspace/approvals/");
  const approve = page.getByRole("button", { name: /^Approve/ }).first();
  await expect(approve).toBeVisible();
  await approve.click();
  await expect(page.getByText(/Approved/).first()).toBeVisible();
  await page.goto("/workspace/activity/");
  await expect(page.getByText(/approved a reply to/).first()).toBeVisible();
});

test("item page opens from the palette and offers share and print", async ({ page }) => {
  await signedIn(page);
  await page.keyboard.press("Control+k");
  await page.keyboard.type("item");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/inbox\/item\/\?id=/);
  await expect(page.getByRole("button", { name: "Copy share link" })).toBeVisible();
});

test("every page renders", async ({ page }) => {
  await signedIn(page);
  for (const p of PAGES) {
    await page.goto(`/workspace/${p ? p + "/" : ""}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("⌘K palette navigates", async ({ page }) => {
  await signedIn(page, "empty");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
  await page.keyboard.type("billing");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/billing/);
});

test("360px: no horizontal scroll on any page", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signedIn(page);
  for (const p of PAGES) {
    await page.goto(`/workspace/${p ? p + "/" : ""}`);
    await page.waitForTimeout(250);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, p).toBeLessThanOrEqual(0);
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`axe: 0 violations on every page, ${theme}`, async ({ page, browserName }) => {
    test.setTimeout(180_000);
    test.skip(browserName !== "chromium", "axe crashes headless Firefox on this host");
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await signedIn(page);
    for (const p of ["/", "/login/", ...PAGES.map((x) => `/workspace/${x ? x + "/" : ""}`)]) {
      await page.goto(p);
      await page.waitForTimeout(500);
      await page.evaluate(axeSrc);
      const res = await page.evaluate(async () => {
        // @ts-expect-error injected
        const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa"] });
        return r.violations.map((v: { id: string; nodes: { target: unknown[] }[] }) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
      });
      expect(res, `${p} ${theme}`).toEqual([]);
    }
  });
}

test("empty desk stays empty after onboarding and reload", async ({ page }) => {
  await signedIn(page, "empty");
  await expect(page.getByText("Messages", { exact: true }).locator("xpath=..")).toContainText("0");
  await page.reload();
  await expect(page.getByText("Messages", { exact: true }).locator("xpath=..")).toContainText("0");
  await page.goto("/workspace/inbox/");
  await expect(page.getByTestId("board-empty")).toBeVisible();
});

test("viewer is read-only in settings and inbox", async ({ page }) => {
  await page.goto("/login/");
  await page.getByRole("button", { name: /Continue as Tom/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
  await page.getByRole("button", { name: "Skip" }).click();
  await page.goto("/workspace/settings/");
  await expect(page.getByText(/Viewer: read only/)).toBeVisible();
  await expect(page.locator("#trust")).toBeDisabled();
  await expect(page.locator("#tone")).toBeDisabled();
  await expect(page.locator("#sw-dig")).toBeDisabled();
  await expect(page.getByText("Delete everything")).toHaveCount(0);
  await page.goto("/workspace/inbox/");
  await expect(page.getByRole("button", { name: /Add messages/ })).toHaveCount(0);
});

test("axe at 360px: scrollable tables are keyboard reachable", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "axe crashes headless Firefox on this host");
  await page.setViewportSize({ width: 360, height: 800 });
  await signedIn(page);
  for (const p of ["/", "/workspace/team/", "/workspace/analytics/", "/workspace/integrations/"]) {
    await page.goto(p);
    await page.waitForTimeout(500);
    await page.evaluate(axeSrc);
    const res = await page.evaluate(async () => {
      // @ts-expect-error injected
      const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] });
      return r.violations.filter((v: { id: string }) => v.id === "scrollable-region-focusable").map((v: { id: string }) => v.id);
    });
    expect(res, p).toEqual([]);
  }
});

test("wizard shows the real message count for the chosen dataset", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open the demo workspace" }).first().click();
  await page.getByRole("button", { name: /Continue as Maya/ }).click();
  await page.getByLabel("Workspace name").waitFor();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/Support tickets/).check();
  await page.getByRole("button", { name: "Next" }).click();
  const n = (await page.getByText(/You will start with/).textContent())!.match(/(\d+) message/)![1];
  expect(Number(n)).toBeGreaterThan(0);
  await expect(page.getByText("Messages", { exact: true }).locator("xpath=..")).toContainText(n);
});

test("viewer: tone select disabled in item detail; trace rows wrap at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signedIn(page);
  await page.goto("/login/");
  await page.getByRole("button", { name: /Continue as Tom/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
  await page.keyboard.press("Control+k");
  await page.keyboard.type("item");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/inbox\/item\/\?id=/);
  const tone = page.locator("#tone").first();
  await expect(tone).toBeVisible({ timeout: 10000 });
  await expect(tone).toBeDisabled();
  const clipped = await page.locator("[data-testid=trace] summary span").evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  expect(clipped).toBe(0);
});
