import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const theme of ["dark", "light"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`search header and directory arrows stay aligned at ${width}px (${theme})`, async ({ page }) => {
      await page.addInitScript((preference) => {
        localStorage.setItem("atlas-theme", preference);
        localStorage.setItem("atlas-tour-seen", "1");
      }, theme);
      await page.setViewportSize({ width, height: 900 });

      await page.goto("/guides/");
      await page.getByRole("button", { name: "Search directory" }).click();
      const dialog = page.getByRole("dialog", { name: "Search BackendAtlas" });
      const title = dialog.locator("#search-title");
      const close = dialog.getByRole("button", { name: "Close search" });
      const titleBox = await title.boundingBox();
      const closeBox = await close.boundingBox();
      expect(titleBox).not.toBeNull();
      expect(closeBox).not.toBeNull();
      expect(Math.abs(
        titleBox!.y + titleBox!.height / 2 - closeBox!.y - closeBox!.height / 2,
      )).toBeLessThan(3);
      expect(await dialog.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(width);
      let audit = await new AxeBuilder({ page }).include("#search")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await close.click();

      const guide = page.locator(".library > a.line").first();
      const guideArrow = guide.locator(".listing-arrow");
      const [guideBox, guideTextBox, guideArrowBox] = await Promise.all([
        guide.boundingBox(), guide.locator(":scope > span:not(.listing-arrow)").boundingBox(), guideArrow.boundingBox(),
      ]);
      expect(guideBox).not.toBeNull();
      expect(guideTextBox).not.toBeNull();
      expect(guideArrowBox).not.toBeNull();
      expect(guideArrowBox!.x).toBeGreaterThanOrEqual(guideTextBox!.x + guideTextBox!.width - 1);
      expect(await page.locator("body").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(width);
      audit = await new AxeBuilder({ page }).include(".library")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);

      await page.goto("/categories/sql-databases/");
      const category = page.locator("[data-tour='category-entry']").first();
      const description = category.locator(":scope > span:not(.listing-arrow)");
      const arrow = category.locator(".listing-arrow");
      const [categoryBox, descriptionBox, arrowBox] = await Promise.all([
        category.boundingBox(), description.boundingBox(), arrow.boundingBox(),
      ]);
      expect(categoryBox).not.toBeNull();
      expect(descriptionBox).not.toBeNull();
      expect(arrowBox).not.toBeNull();
      expect(arrowBox!.x).toBeGreaterThanOrEqual(descriptionBox!.x + descriptionBox!.width - 1);
      expect(await page.locator("body").evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(width);
      audit = await new AxeBuilder({ page }).include("[data-tour='category-entry']")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
    });
  }
}
