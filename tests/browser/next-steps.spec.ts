import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const flask = "/stacks/self-hosted/#connect-a-browser-to-the-api";
const sqlite = "/guides/python-sqlite/#write-and-read-a-record";
const postgres = "/guides/postgres-connection/#verify-a-transaction";

test("recommendations resolve to real article sections and have a stable order", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  await page.goto("/explore/");
  const panel = page.getByRole("navigation", { name: "Continue to implementation" });
  expect(await panel.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href"))))
    .toEqual([flask, sqlite, postgres]);
  for (const href of [flask, sqlite, postgres]) {
    const destination = new URL(href, page.url()).href;
    await panel.locator(`a[href="${href}"]`).click();
    await expect(page).toHaveURL(destination);
    await expect(page.locator("#" + href.split("#")[1])).toBeInViewport();
    await page.goBack();
  }

  await page.goto("/stacks/self-hosted/");
  const related = page.getByRole("navigation", { name: "Read next" });
  expect(await related.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href"))))
    .toEqual(["/fundamentals/apis/", "/fundamentals/databases/", "/guides/python-sqlite/", "/fundamentals/authentication/"]);
  await page.goto("/stacks/web/");
  await expect(related.getByRole("link").first()).toHaveAttribute("href", postgres);
  await page.goto("/guides/postgres-connection/");
  await expect(related.getByRole("link").first()).toHaveAttribute("href", "/fundamentals/caching/");
  const hrefs = await related.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).not.toContain("/guides/postgres-connection/");
  expect(hrefs).toEqual([...new Set(hrefs)]);
});

for (const width of [1440, 390, 320]) {
  for (const theme of ["Day", "Night"]) {
    test(`contextual implementation at ${width} in ${theme}`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/explore/");
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");
      const panel = page.getByRole("navigation", { name: "Continue to implementation" });
      if (width < 800) await page.getByRole("button", { name: "Filters", exact: true }).click();
      await page.getByRole("checkbox", { name: "SQL Databases", exact: true }).check();
      if (width < 800) await page.getByRole("button", { name: "Done", exact: true }).click();
      await expect(panel.getByRole("link").first()).toHaveAttribute("href", sqlite);
      await expect(panel.locator(`a[href="${postgres}"]`)).toBeVisible();
      await expect(panel.locator(`a[href="${flask}"]`)).toBeHidden();
      await page.locator("#query").fill("Flask");
      await expect(panel).toBeHidden();
      await page.getByRole("button", { name: "Clear all", exact: true }).click();
      await expect(panel.locator(`a[href="${flask}"]`)).toBeVisible();
      await page.locator("#query").fill("Flask");
      await expect(panel.getByRole("link").first()).toHaveAttribute("href", flask);
      await expect(panel.locator(`a[href="${postgres}"]`)).toBeHidden();

      for (const [path, destination] of [
        ["/explore/", flask],
        ["/categories/sql-databases/", sqlite],
        ["/stacks/web/", postgres],
      ]) {
        await page.goto(path);
        const link = page.locator(".next-steps").locator(`a[href="${destination}"]`);
        await expect(link).toBeVisible();
        await link.focus();
        await expect(link).toBeFocused();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const audit = await new AxeBuilder({ page }).include(".next-steps")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        expect(audit.violations).toEqual([]);
      }
      await page.goto("/categories/api-development/");
      await expect(page.getByText("No reviewed records yet.", { exact: false })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Implementation and guides" })).toHaveCount(0);
    });
  }
}
