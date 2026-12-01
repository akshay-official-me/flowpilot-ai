import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const VIEWS = ["Board", "Analytics", "Automation", "Integrations", "Approvals", "Evals"];

async function audit(page: Page, label: string) {
  await page.evaluate(axeSrc);
  const res = await page.evaluate(async () => {
    // @ts-expect-error axe injected
    const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] });
    return r.violations.map((v: { id: string; nodes: { target: unknown[] }[] }) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`);
  });
  expect(res, `axe ${label}`).toEqual([]);
  const small = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button,select,input:not([type=hidden]),a[href],summary,textarea")]
    .filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.visibility !== "hidden" && !e.closest(".sr-only") && cs.position !== "absolute" && (r.height < 43.5 || r.width < 43.5) && !(e as HTMLInputElement).type?.match(/checkbox|radio/); })
    .map((e) => `${e.tagName}${e.id ? "#" + e.id : ""} "${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
  expect(small, `touch targets ${label}`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const)
  for (const width of [360, 1280]) {
    test(`axe + 44px targets: ${scheme} ${width}px`, async ({ page, browserName }) => {
      test.setTimeout(120_000);
      test.skip(browserName !== "chromium", "axe-core crashes the Firefox page on this host (Page crashed); audited in Chromium");
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.getByRole("button", { name: /load sample inbox/i }).click();
      await page.getByLabel("Pipeline board").getByRole("button", { name: /Tom Alvarez/ }).click();
      await page.getByRole("button", { name: "Generate draft" }).click();
      await audit(page, "board+detail");
      for (const v of VIEWS.slice(1)) {
        await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: v }).click();
        if (v === "Analytics") await page.getByText("Show data table").first().click();
        if (v === "Approvals") await page.getByText("1. Classify").first().click();
        if (v === "Evals") { await page.getByRole("button", { name: /Run eval/ }).click(); await expect(page.getByTestId("eval-results")).toBeVisible(); }
        await audit(page, v);
      }
      await page.getByRole("navigation", { name: "Views" }).getByRole("button", { name: "Board" }).click();
      await page.locator("body").press("?");
      await audit(page, "help dialog");
    });
  }
