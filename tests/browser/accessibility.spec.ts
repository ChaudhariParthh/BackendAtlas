import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("contrast and accessibility on core layouts", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    await page.goto("/");
    await page
      .getByRole("button", { name: theme === "light" ? "Day" : "Night" })
      .click();
    for (const path of [
      "/",
      "/explore/",
      "/compare/",
      "/technologies/sqlite/",
      "/guides/python-sqlite/",
    ]) {
      await page.goto(path);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
        theme + path,
      ).toEqual([]);
    }
  }
});
for (const width of [1440, 390, 320]) {
  for (const theme of ["Day", "Night"]) {
    test(`Guides task navigation at ${width} in ${theme}`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/guides/");
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");
      const tasks = page.getByRole("navigation", { name: "Find a guide by task" });
      await page.getByRole("searchbox", { name: "Search Integration guides" }).focus();
      for (const link of await tasks.getByRole("link").all()) {
        await page.keyboard.press("Tab");
        await expect(link).toBeFocused();
        await expect(link).toHaveCSS("outline-style", "solid");
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const audit = await new AxeBuilder({ page }).include(".guide-tasks")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await page.keyboard.press("Enter");
      await expect(page.locator("h2#troubleshooting")).toBeInViewport();
    });
  }
}

test("drawer filters, comparison selection and navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/explore/");
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page.getByLabel("SQL Databases", { exact: true }).check();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("#result-count")).toHaveText("2 technologies");
  await page.locator(".entry:visible .compare-check").first().check();
  await page.locator(".entry:visible .compare-check").last().check();
  await page.locator("#compare-link").click();
  await expect(page.locator("table")).toContainText(
    "PostgreSQL hosted by Neon",
  );
  await page.getByLabel("Open navigation").click();
  await page.locator("#menu").getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
});
