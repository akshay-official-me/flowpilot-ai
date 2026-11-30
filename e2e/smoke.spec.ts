import { test, expect } from "@playwright/test";

test("home loads, theme toggles, BYOK panel shows privacy note", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("radio", { name: /own key/i }).click();
  await expect(page.getByText(/never saved, logged or sent anywhere except/i)).toBeVisible();
});
