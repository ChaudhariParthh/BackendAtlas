import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const width of [1440, 390, 320]) {
  for (const theme of ["Day", "Night"]) {
    test(`Flask entry point at ${width} in ${theme}`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/technologies/flask/");
      await page.getByRole("button", { name: theme, exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");
      await expect(page.getByRole("tab")).toHaveCount(7);
      const overview = page.getByRole("tabpanel", { name: "Overview" });
      const summary = await page.locator(".lead").innerText();
      expect(await overview.innerText()).not.toContain(summary);
      await expect(overview.getByRole("heading", { name: "Use case" })).toBeVisible();
      await expect(overview.getByRole("link", { name: "Runtime source" })).toBeVisible();

      await page.getByRole("link", { name: "Start building" }).press("Enter");
      await expect(page).toHaveURL(/#integration$/);
      await expect(page.getByRole("tab", { name: "Integration" })).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("heading", { name: "Integration", exact: true })).toBeInViewport();
      const integration = page.getByRole("tabpanel", { name: "Integration" });
      await expect(integration).toHaveAttribute("data-tour", "panel-integration");
      await expect(integration).toHaveText(/Before you begin[\s\S]*python -m pip install Flask[\s\S]*Example baseline:[\s\S]*Continue with Single-host notes/);
      await expect(integration).toContainText("returned HTTP 200 with ok=true on /health");
      const integrationCode = await integration.locator("pre").first().textContent();
      await integration.getByRole("button", { name: "Copy", exact: true }).first().click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(integrationCode);
      const audit = await new AxeBuilder({ page }).include("#integration")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(audit.violations).toEqual([]);
      await page.goBack();
      await expect(overview).toBeVisible();
      await page.goForward();
      await expect(page.getByRole("tabpanel", { name: "Integration" })).toBeVisible();
      await page.reload();
      await page.getByRole("tab", { name: "Integration" }).press("ArrowRight");
      const examples = page.getByRole("tabpanel", { name: "Code examples" });
      const code = await examples.locator("pre").first().textContent();
      await examples.getByRole("button", { name: "Copy" }).first().click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.goto("/technologies/flask/#integration");
      await page.getByRole("link", { name: "Continue with Single-host notes" }).click();
      await expect(page).toHaveURL(/\/stacks\/self-hosted\/#connect-a-browser-to-the-api$/);
      await expect(page.locator("#connect-a-browser-to-the-api")).toBeInViewport();
    });

    test(`Flask tabs at ${width} in ${theme}`, async ({ page, context }) => {
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/technologies/flask/#alternatives");
      await page.getByRole("button", { name: theme, exact: true }).click();
      const strip = page.getByRole("tablist", { name: "Technology sections" });
      const tab = (name: string) => strip.getByRole("tab", { name, exact: true });
      const offsets = () => page.evaluate(() => ({
        strip: document.querySelector("technology-tabs nav")!.getBoundingClientRect().top,
        panel: document.querySelector("[role=tabpanel]:not([hidden])")!.getBoundingClientRect().top,
      }));
      const selected = page.locator('[role="tab"][aria-selected="true"]');
      const revealed = () => selected.evaluate((el) => {
        const tabBounds = el.getBoundingClientRect();
        const navBounds = el.parentElement!.getBoundingClientRect();
        return tabBounds.left >= navBounds.left - 1 && tabBounds.right <= navBounds.right + 1;
      });
      await expect(selected).toHaveText("Alternatives");
      await expect.poll(revealed).toBe(true);
      const cue = strip.locator("..");
      if (width < 1440) {
        await expect(cue).toHaveAttribute("data-more-left", "");
        await expect(cue).not.toHaveAttribute("data-more-right");
      }

      await tab("Alternatives").press("Home");
      await expect(tab("Overview")).toBeFocused();
      await expect(tab("Overview")).toHaveCSS("outline-style", "solid");
      await expect.poll(revealed).toBe(true);
      if (width < 1440) {
        await expect(cue).toHaveAttribute("data-more-right", "");
        await expect(cue).not.toHaveAttribute("data-more-left");
        await strip.scrollIntoViewIfNeeded();
        const bounds = (await strip.boundingBox())!;
        const touch = await context.newCDPSession(page);
        await touch.send("Emulation.setTouchEmulationEnabled", { enabled: true });
        const y = Math.round(bounds.y + bounds.height / 2);
        const x = Math.round(bounds.x + bounds.width - 24);
        await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        for (const distance of [35, 70, 105, 140]) {
          await touch.send("Input.dispatchTouchEvent", {
            type: "touchMove", touchPoints: [{ x: x - distance, y }],
          });
        }
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await expect.poll(() => strip.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
        await expect(cue).toHaveAttribute("data-more-left", "");
      }

      await page.evaluate(() => window.scrollTo(0, 0));
      await tab("Overview").press("ArrowRight");
      await expect(tab("Features")).toBeFocused();
      await tab("Features").press("ArrowLeft");
      await expect(tab("Overview")).toBeFocused();
      await tab("Overview").press("ArrowRight");
      await tab("Features").press("ArrowRight");
      await expect(tab("Integration")).toBeFocused();
      await expect.poll(revealed).toBe(true);
      const integrationHeight = (await page.locator("#integration").boundingBox())!.height;
      const originalOffsets = await offsets();
      await tab("Integration").press("End");
      await expect(tab("Alternatives")).toBeFocused();
      await expect.poll(revealed).toBe(true);
      const alternatives = page.locator("#alternatives");
      expect((await alternatives.boundingBox())!.height).toBeLessThan(integrationHeight);
      expect(await alternatives.locator("..").evaluate((el) => el.clientHeight))
        .toBe(Math.round((await alternatives.boundingBox())!.height));
      expect(await offsets()).toEqual(originalOffsets);
      await expect(page.locator("#integration")).toHaveCSS("display", "none");
      await page.goBack();
      await expect(selected).toHaveText("Integration");
      await page.goForward();
      await expect(selected).toHaveText("Alternatives");
      await expect.poll(revealed).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}
