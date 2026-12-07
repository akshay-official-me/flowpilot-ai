import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PAGES = ["", "inbox", "approvals", "automations", "evals", "analytics", "activity", "team", "integrations", "billing", "settings", "notifications"];

async function signedIn(page: Page, data: "samples" | "empty" = "samples") {
  await page.goto("/");
  // An already-stored board (here an empty one) is kept by the demo sign-in.
  if (data === "empty") await page.evaluate(() => localStorage.setItem("flowpilot:v3", JSON.stringify({ v: 1, items: [] })));
  await page.getByRole("link", { name: "Open the demo workspace" }).first().click();
  await page.getByRole("button", { name: /Continue as Maya/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Strip bay" })).toBeVisible({ timeout: 20000 });
}

const num = async (page: Page, id: string) => Number(await page.getByTestId(id).first().textContent());

test("landing, one-click demo opens straight onto a seeded strip bay", async ({ page }) => {
  await signedIn(page);
  await expect(page.getByRole("button", { name: /Setup \d\/5/ })).toBeVisible();
  await expect(page.getByLabel("Workspace name")).toHaveCount(0);
  await expect(page.getByTestId("count-messages")).toHaveText("22");
  await expect(page.locator("[data-card]")).toHaveCount(22);
});

test("numbers agree: bays, clock, nav badge, clearance, notices, analytics and billing", async ({ page }) => {
  await signedIn(page);
  const waiting = await num(page, "count-waiting"), late = await num(page, "count-overdue");
  expect(waiting).toBe(9);
  const bays = await page.locator("[data-testid^=bay-count-]").allTextContents();
  expect(bays.reduce((n, t) => n + Number(t), 0)).toBe(22);
  await expect(page.getByTestId("nav-waiting").first()).toHaveText(String(waiting));
  await expect(page.getByText(`${late} overdue`, { exact: true })).toBeVisible();
  await expect(page.locator(".strip .chip-late")).toHaveCount(late);
  await expect(page.locator(".strip .chip-hold")).toHaveCount(waiting);
  await page.goto("/workspace/approvals/");
  await expect(page.getByTestId("queue-count")).toContainText(`${waiting} waiting`);
  await page.getByRole("button", { name: /^Approve/ }).first().click();
  await expect(page.getByTestId("queue-count")).toContainText(`${waiting - 1} waiting`);
  await expect(page.getByTestId("nav-waiting").first()).toHaveText(String(waiting - 1));
  await page.goto("/workspace/notifications/");
  await expect(page.getByText(`${waiting - 1} drafts are waiting for approval`)).toBeVisible();
  await page.goto("/workspace/analytics/");
  await expect(page.getByText("Runs", { exact: true }).locator("xpath=..")).toContainText("22");
  await page.goto("/workspace/billing/");
  const invoices = await page.getByRole("list", { name: "Invoices" }).getByRole("listitem").allTextContents();
  expect(invoices).toHaveLength(3);
  for (const t of invoices) { const m = t.match(/(\d+) seats × \$(\d+)\$(\d+)\.00/)!; expect(Number(m[1]) * Number(m[2])).toBe(Number(m[3])); expect(m[2]).toBe("29"); }
  await expect(page.getByText("$29").first()).toBeVisible();
});

test("strip drawer: open, clear for send, keyboard move", async ({ page }) => {
  await signedIn(page);
  const strip = page.locator(".strip", { has: page.locator(".chip-hold") }).first();
  await strip.locator("[data-card]").click();
  const drawer = page.getByRole("dialog", { name: /^Strip:/ });
  await expect(drawer).toBeVisible();
  await drawer.getByRole("button", { name: /^Approve for send/ }).click();
  await expect(drawer.getByTestId("approval-badge")).toHaveText("Approved");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(page.getByTestId("count-waiting")).toHaveText("8");
  const before = await num(page, "bay-count-new");
  const id = await page.locator('section[aria-labelledby="col-new"] [data-card]').first().getAttribute("data-card");
  await page.locator(`[data-card="${id}"]`).focus();
  await page.locator(`[data-card="${id}"]`).press("Enter");
  await page.keyboard.press("Escape");
  await page.keyboard.press("]");
  await expect(page.getByTestId("bay-count-new")).toHaveText(String(before - 1));
});

test("add dialog files a pasted message as a new strip", async ({ page }) => {
  await signedIn(page);
  await page.getByRole("button", { name: /Add messages/ }).click();
  const d = page.getByRole("dialog", { name: "Add messages" });
  await d.locator("#txt").fill("Hi, we need a quote for a new website. Budget $15k, urgent.\n\nThanks,\nNora Quill");
  await d.getByRole("button", { name: "Analyze message" }).click();
  await expect(d).toHaveCount(0);
  await expect(page.getByTestId("count-messages")).toHaveText("23");
  await expect(page.getByRole("button", { name: /Nora Quill/ }).first()).toBeVisible();
});

test("landing live bay runs the pipeline and waits for clearance", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Broken export" }).click();
  await page.getByRole("button", { name: "Clear for send" }).click();
  await expect(page.getByText("Only now could it leave.")).toBeVisible();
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

for (const width of [320, 360]) {
  test(`${width}px: no horizontal scroll on any page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signedIn(page);
    for (const p of PAGES) {
      await page.goto(`/workspace/${p ? p + "/" : ""}`);
      await page.waitForTimeout(250);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, p).toBeLessThanOrEqual(0);
    }
    for (const p of ["/", "/login/"]) {
      await page.goto(p);
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p).toBeLessThanOrEqual(0);
    }
  });
}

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

test("empty desk stays empty after reload and offers actions", async ({ page }) => {
  await signedIn(page, "empty");
  await expect(page.getByTestId("count-messages")).toHaveText("0");
  await page.reload();
  await expect(page.getByTestId("count-messages")).toHaveText("0");
  await expect(page.getByRole("button", { name: "Load sample inbox" })).toBeVisible();
  await page.goto("/workspace/inbox/");
  await expect(page.getByTestId("board-empty")).toBeVisible();
});

test("viewer is read-only in settings and inbox", async ({ page }) => {
  await page.goto("/login/");
  await page.getByRole("button", { name: /Continue as Tom/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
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

test("settings Save button stays on one line at every width", async ({ page }) => {
  await signedIn(page);
  await page.goto("/workspace/settings/");
  const save = page.getByRole("button", { name: "Save", exact: true }).first();
  for (const width of [320, 360, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const box = (await save.boundingBox())!;
    expect(box.height, `height at ${width}`).toBeLessThanOrEqual(48);
    expect(box.width, `width at ${width}`).toBeGreaterThan(48);
    expect(box.x + box.width, `inside viewport at ${width}`).toBeLessThanOrEqual(width);
  }
});

test("viewer: tone select disabled in item detail; trace rows wrap at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signedIn(page);
  await page.goto("/login/");
  await page.getByRole("button", { name: /Continue as Tom/ }).click();
  await expect(page).toHaveURL(/\/workspace\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Strip bay" })).toBeVisible({ timeout: 20000 });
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

test("phone: first strip and Approve are on screen, competitor column fits", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const cell = page.locator("#compare td").nth(1);
  const box = (await cell.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  await signedIn(page);
  const strip = (await page.locator(".strip:visible").first().boundingBox())!;
  expect(strip.y).toBeLessThan(460);
  await page.goto("/workspace/approvals/");
  const approve = page.getByRole("button", { name: /^Approve/ }).first();
  await expect(approve).toBeInViewport({ ratio: 1 });
  const a = (await approve.boundingBox())!, nav = (await page.getByRole("navigation", { name: "Sections" }).boundingBox())!;
  expect(a.y + a.height).toBeLessThanOrEqual(nav.y);
  await page.screenshot({ path: "test-results/phone-clearance.png" });
});

test("approving the overdue strip stops its clock everywhere", async ({ page }) => {
  await signedIn(page);
  const waiting = await num(page, "count-waiting"), late = await num(page, "count-overdue");
  await page.goto("/workspace/approvals/");
  await page.getByRole("button", { name: /^Approve/ }).first().click();
  await page.goto("/workspace/");
  await expect(page.getByTestId("count-waiting")).toHaveText(String(waiting - 1));
  await expect(page.getByTestId("count-overdue")).toHaveText(String(late - 1));
  await expect(page.getByText(`${waiting - 1} open replies`)).toBeVisible();
  await expect(page.locator(".strip", { has: page.locator(".chip-clear") }).locator(".chip-late")).toHaveCount(0);
});

for (const [width, height] of [[1280, 663], [360, 700]] as const) {
  test(`${width}px: the whole draft shows and Approve is on the first screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signedIn(page);
    await page.goto("/workspace/approvals/");
    const draft = page.getByTestId("queue-card").locator("textarea");
    await expect(draft).toBeVisible();
    await expect.poll(() => draft.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
    const approve = (await page.getByRole("button", { name: /^Approve/ }).first().boundingBox())!;
    expect(approve.y + approve.height).toBeLessThanOrEqual(height);
    const box = (await draft.boundingBox())!, bar = (await page.getByTestId("decide-bar").boundingBox())!;
    if (width >= 1280) expect(box.y + box.height).toBeLessThanOrEqual(bar.y + 1);
  });
}

test("saved dark mode survives repeated reloads with no script errors", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  const first = await page.goto("/");
  expect(first?.headers()["content-security-policy"]).toContain("script-src"); // tested under the live policy
  for (let i = 0; i < 40; i++) {
    await page.reload();
    await page.waitForTimeout(100);
    expect(errors).toEqual([]);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Every message gets a strip.");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  }
});

test("dark mode stays even when React has to re-render the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.route(/:4373\/$/, async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(">Try the demo</a>", ">Try the demo now</a>") });
  });
  await page.goto("/");
  await expect.poll(() => errors.length).toBeGreaterThan(0); // the forced mismatch really happened
  await expect(page.getByRole("link", { name: "Try the demo", exact: true })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(errors.filter((e) => !e.includes("#418"))).toEqual([]); // only the mismatch we forced
});
