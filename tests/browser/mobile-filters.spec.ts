import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.use({ hasTouch: true });

for (const width of [320, 390]) {
  for (const theme of ["Day", "Night"]) {
    test(`Explore mobile filters at ${width} in ${theme}`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/explore/");
      await page.getByRole("button", { name: theme, exact: true }).tap();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");
      const opener = page.getByRole("button", { name: "Filters", exact: true });
      const drawer = page.locator("#filters");
      const summary = page.locator("#secondary-facets summary");
      const language = page.locator('#facets input[name="language"][value="Python"]');
      const category = page.locator('#facets input[name="category"][value="Backend Frameworks"]');
      await opener.tap();
      await expect(category).toBeVisible();
      await expect(drawer.getByText("Use case", { exact: true })).toBeVisible();
      await expect(language).toBeHidden();
      await expect(summary).toHaveText("More filters (0 active)");
      await category.tap();
      await summary.focus();
      await page.keyboard.press("Enter");
      await expect(language).toBeVisible();
      await language.tap();
      await expect(summary).toHaveText("More filters (1 active)");
      const audit = await new AxeBuilder({ page }).include("#filters")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await summary.tap();
      await expect(language).toBeHidden();
      await drawer.getByRole("button", { name: "Done" }).tap();
      await expect(page.locator("#result-count")).toHaveText("1 technology");
      await expect(page.getByRole("navigation", { name: "Continue to implementation" }))
        .toContainText("Single-host notes");
      await page.getByRole("combobox", { name: "Sort technologies" }).selectOption("recent");
      await page.locator('.compare-check[value="flask"]').tap();
      await expect(page.locator("#compare-link")).toHaveAttribute("href", "/compare/?ids=flask");
      await opener.tap();
      await expect(summary).toHaveText("More filters (1 active)");
      await summary.tap();
      await expect(language).toBeChecked();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(drawer).toBeHidden();
      await expect(summary).toBeHidden();
      await expect(language).toBeVisible();
      await expect(language).toBeChecked();
      await expect(category).toBeChecked();
      await page.setViewportSize({ width, height: 900 });
      await opener.tap();
      await expect(language).toBeChecked();
      await drawer.getByRole("button", { name: "Done" }).tap();
      await page.getByRole("button", { name: "Clear all", exact: true }).tap();
      await expect(page.locator("#result-count")).toHaveText("8 technologies");
      await expect(page.locator("#sort")).toHaveValue("recent");
      await expect(page.locator("#compare-link")).toHaveAttribute("href", "/compare/?ids=flask");
      await opener.tap();
      await expect(summary).toHaveText("More filters (0 active)");
      await expect(category).not.toBeChecked();
      await expect(language).not.toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}
