import { expect, test } from "@playwright/test";

const ids = ["drizzle", "express", "fastify", "flask", "postgresql", "prisma", "sqlalchemy", "sqlite"];
const fragments = ["overview", "features", "integration", "code-examples", "pricing-and-licensing", "pros-and-cons", "alternatives"];

for (const width of [1440, 390, 320]) {
  for (const theme of ["Day", "Night"]) {
    test(`all profiles at ${width} in ${theme}`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
      await page.setViewportSize({ width, height: 900 });
      for (const id of ids) {
        await test.step(id, async () => {
          await page.goto(`/technologies/${id}/`);
          await page.getByRole("button", { name: theme, exact: true }).click();
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "Day" ? "light" : "dark");
          const overview = page.getByRole("tabpanel", { name: "Overview" });
          expect(await overview.innerText()).not.toContain(await page.locator(".lead").innerText());
          await expect(overview.getByRole("heading", { name: "Versions and runtime" })).toBeVisible();
          const tabs = page.getByRole("tab");
          expect(await tabs.evaluateAll((links) => links.map((link) => link.getAttribute("aria-controls")))).toEqual(fragments);
          await expect(page.getByRole("link", { name: "Add to comparison" })).toHaveAttribute("href", "/compare/?ids=" + id);
          await page.getByRole("link", { name: "Start building" }).click();
          await expect(page).toHaveURL(/#integration$/);
          const integration = page.getByRole("tabpanel", { name: "Integration" });
          await expect(integration).toHaveAttribute("data-tour", "panel-integration");
          await expect(integration).toHaveText(/Before you begin[\s\S]*Example baseline:/);
          await expect(integration.getByRole("link", { name: "Continue with Single-host notes" })).toHaveCount(id === "flask" ? 1 : 0);
          await page.reload();
          await expect(integration).toBeVisible();
          await page.getByRole("tab", { name: "Integration", exact: true }).press("ArrowRight");
          const code = page.getByRole("tabpanel", { name: "Code examples" });
          const expected = await code.locator("pre").first().textContent();
          await code.getByRole("button", { name: "Copy", exact: true }).first().click();
          // Windows may convert clipboard line feeds to CRLF.
          await expect.poll(() => page.evaluate(async () =>
            (await navigator.clipboard.readText()).replaceAll("\r\n", "\n"),
          )).toBe(expected);
          await page.getByText("Official sources", { exact: true }).click();
          await expect(page.locator("details[open]").getByRole("link").first()).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        });
      }
    });
  }
}
