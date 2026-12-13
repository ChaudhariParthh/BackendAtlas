import { expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`page navigation and wizard motion with ${reducedMotion}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      localStorage.setItem("atlas-tour-seen", "1");
      localStorage.setItem("atlas-theme", "light");
      addEventListener("pagereveal", (event) => {
        const reveal = event as Event & { viewTransition?: { ready: Promise<void> } };
        void reveal.viewTransition?.ready.then(() => {
          document.documentElement.dataset.pageTransition = "ready";
        }).catch(() => {});
      });
    });
    await page.goto("/roadmap/");
    const first = page.getByRole("heading", { name: "What are you building?" });
    await page.getByRole("radio", { name: "Web Application", exact: true }).press("Space");
    const animation = await page.locator("[data-continue]").evaluate((button) => {
      (button as HTMLButtonElement).click();
      return document.querySelector('[data-panel="2"]')?.getAnimations().map(({ effect }) => effect?.getTiming());
    });
    expect(animation).toEqual(reducedMotion === "reduce" ? [] : [expect.objectContaining({
      duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    })]);
    await page.getByRole("radio", { name: "Codex", exact: true }).press("Space");
    await page.getByRole("button", { name: "Back", exact: true }).press("Enter");
    await expect(first).toBeFocused();
    await expect(page.getByRole("radio", { name: "Web Application", exact: true })).toBeChecked();
    await page.getByRole("link", { name: "Back", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1")).toContainText("Everything beyond");
    const supportsNative = await page.evaluate(() => "onpageswap" in window && "onpagereveal" in window);
    if (supportsNative && reducedMotion === "no-preference" && test.info().project.name === "chromium") {
      await expect(page.locator("html")).toHaveAttribute("data-page-transition", "ready");
    }
    if (reducedMotion === "reduce") await expect(page.locator("html")).not.toHaveAttribute("data-page-transition", "ready");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.goBack();
    await expect(page).toHaveURL(/\/roadmap\/$/);
    await page.goForward();
    await expect(page.locator("h1")).toContainText("Everything beyond");
  });
}
