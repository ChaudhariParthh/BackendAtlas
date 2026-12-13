import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [1440, 390, 320]) {
  for (const theme of ["Day", "Night", "System"]) {
    test(`roadmap selections and layout at ${width} in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: "light" });
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.goto("/roadmap/");
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Night" ? "dark" : "light");
      const root = page.locator("[data-roadmap]");
      const next = root.getByRole("button", { name: "Continue" });
      await expect(root.locator("aside:visible")).toHaveCount(0);
      await expect(root.getByRole("radio")).toHaveCount(9);
      await expect(next).toBeDisabled();
      const web = root.getByRole("radio", { name: "Web Application", exact: true });
      await web.focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("ArrowRight");
      await expect(root.getByRole("radio", { name: "SaaS Application" })).toBeChecked();
      await next.press("Enter");
      await expect(root.getByRole("heading", { name: /development tool did/ })).toBeFocused();
      await expect(root.getByText("Step 2 of 5")).toBeVisible();
      await expect(root.getByRole("radio")).toHaveCount(10);
      await root.getByRole("radio", { name: "Codex", exact: true }).press("Space");
      if (width < 1001) await root.getByText("Your Project Summary", { exact: true }).click();
      await expect(root.locator('[data-summary="tool"]')).toHaveText("Codex");
      await expect(root.locator('[data-summary="application"]')).toHaveText("SaaS Application");
      const audit = await new AxeBuilder({ page }).include("[data-roadmap]")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await expect(next).toBeDisabled();
      await root.getByRole("button", { name: "Back", exact: true }).press("Enter");
      await expect(root.getByRole("radio", { name: "SaaS Application" })).toBeChecked();
      await next.press("Enter");
      await expect(root.getByRole("radio", { name: "Codex", exact: true })).toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}
