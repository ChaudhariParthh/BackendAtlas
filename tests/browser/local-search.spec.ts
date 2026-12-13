import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  for (const theme of ["Day", "Night"]) {
    test(`local list search at ${width} in ${theme}`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/guides/");
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");

      const guides = page.locator(".library > a:visible");
      const guideSearch = page.locator("#library-search");
      await guideSearch.fill("SQLite");
      await expect(guides).toHaveCount(2);
      for (const query of ["SQLite Python", "Python SQLite", "PYTHON / sQLite"]) {
        await guideSearch.fill(query);
        await expect(guides.getByRole("heading")).toHaveText(["Read SQLite records from Python"]);
      }

      for (const path of ["/guides/", "/explore/"]) {
        if (path === "/explore/") await page.goto(path);
        const isGuides = path === "/guides/";
        const input = page.locator(isGuides ? "#library-search" : "#query");
        const rows = isGuides ? guides : page.locator(".entry:visible");
        if (!isGuides) {
          for (const query of ["Flask", "Python Flask", "FLASK / python"]) {
            await input.fill(query);
            await expect(rows.getByRole("link", { name: "Flask", exact: true })).toBeVisible();
          }
        }
        await input.fill("sqlite zzzz-no-match");
        await expect(rows).toHaveCount(0);
        const fallback = page.getByRole("button", { name: "Search all articles" });
        await expect(fallback).toBeVisible();
        const audit = await new AxeBuilder({ page }).include(isGuides ? "#empty" : "#no-results")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        expect(audit.violations).toEqual([]);
        await fallback.press("Enter");
        await expect(page.locator("#global-query")).toBeFocused();
        await page.keyboard.press("Escape");
        await input.clear();
        await expect(rows).toHaveCount(isGuides ? 3 : 8);
        await expect(fallback).toBeHidden();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      }
      await page.goto("/guides/");
      await expect(page.getByRole("navigation", { name: "Find a guide by task" }).getByRole("link")).toHaveCount(5);
    });
  }
}
