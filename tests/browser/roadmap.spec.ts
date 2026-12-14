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
      const settle = () => root.locator("[data-panel]:visible").evaluate(async panel => {
        await Promise.all(panel.getAnimations().map(animation => animation.finished));
      });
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
      await settle();
      const audit = await new AxeBuilder({ page }).include("[data-roadmap]")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await expect(next).toBeEnabled();
      await root.getByRole("button", { name: "Back", exact: true }).press("Enter");
      await expect(root.getByRole("radio", { name: "SaaS Application" })).toBeChecked();
      await next.press("Enter");
      await expect(root.getByRole("radio", { name: "Codex", exact: true })).toBeChecked();
      await next.press("Enter");
      await next.click();
      await expect(root).toHaveAttribute("data-step", "3");
      await root.getByRole("radio", { name: "React", exact: true }).press("Space");
      for (const [name, value] of Object.entries({
        language: "typescript", runtime: "python", backend: "flask", database: "sqlite",
        integrations: "existing", deployment: "single-host", storage: "persistent-local", browserOrigin: "same-origin",
      })) await root.locator(`[name="${name}"]`).selectOption(value);
      await root.locator("[name=version]").fill("3.10.6");
      await root.locator("[name=integrationNames]").fill("Mail service");
      for (const step of [3, 4]) {
        if (step === 4) {
          await next.press("Enter");
          await expect(root.getByRole("checkbox")).toHaveCount(15);
          await root.locator("[name=cap-api]").press("Space");
          await root.locator("[name=cap-database]").press("Space");
          await root.locator("[name=databaseStatus]").selectOption("existing");
          await root.locator("[name=cap-other]").press("Space");
          await root.locator("[data-continue]").click();
          await expect(root.locator("[name=customRequirement]")).toBeFocused();
          await root.locator("[name=customRequirement]").fill("Export CSV");
          await root.locator("[data-continue]").click();
          await expect(root.getByRole("heading", { name: "Implementation Roadmap" })).toBeFocused();
          await expect(root.getByRole("tab")).toHaveCount(4);
          const results = root.locator(".results");
          await results.locator("[data-complete-next]").click();
          await expect(results.locator("[data-count]")).toContainText("1 /");
          await results.getByRole("tab").first().press("ArrowRight");
          await expect(results.locator("pre").first()).toContainText("Codex");
          await results.getByRole("tab", { name: "Verification" }).click();
          await expect(results.getByRole("tabpanel")).toContainText("Troubleshoot");
          await results.getByRole("tab", { name: "Resources" }).click();
          await expect(results.getByRole("link").first()).toHaveAttribute("href", "/fundamentals/environment/");
          await results.getByRole("tab", { name: "Roadmap" }).click();
          await results.locator("summary").first().click();
          await settle();
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          const resultsAudit = await new AxeBuilder({ page }).include("[data-roadmap]")
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
          expect(resultsAudit.violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
          await results.locator("[data-modify]").click();
          await next.click();
          await next.click();
          await next.click();
          await expect(root.locator("[data-summary=requirements]")).toContainText("Database (existing)");
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await settle();
        const result = await new AxeBuilder({ page }).include("[data-roadmap]")
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        expect(result.violations.map(v => [v.id, v.nodes.map(n => [n.target, n.failureSummary])])).toEqual([]);
      }
      await root.locator("[data-back]").click();
      await expect(root.locator("[name=version]")).toHaveValue("3.10.6");
      await next.click();
      await expect(root.locator("[name=customRequirement]")).toHaveValue("Export CSV");
      await next.click();
      await expect(root.locator("[data-count]")).toContainText("1 /");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}
