import { expect, test, type Page } from "@playwright/test";
const tour = (page: Page) => page.locator("#atlas-tour");
const action = (page: Page, name: string) =>
  tour(page).locator('[data-action="' + name + '"]:visible');
test("first visit, Essential walkthrough, completion and manual replay", async ({
  page,
}) => {
  await page.goto("/");
  await expect(tour(page)).not.toBeVisible();
  await expect(tour(page)).toBeVisible({ timeout: 7000 });
  await expect(
    page.getByRole("radio", { name: /Essential Tour/ }),
  ).toBeChecked();
  await action(page, "start").click();
  await expect(tour(page).getByRole("heading")).toHaveText("Explore");
  await action(page, "next").click();
  await action(page, "back").click();
  await expect(tour(page).getByRole("heading")).toHaveText("Explore");
  for (let i = 0; i < 8; i++) await action(page, "next").click();
  await expect(tour(page).getByRole("heading")).toHaveText("You're all set!");
  await expect(action(page, "extended")).toBeVisible();
  await action(page, "close").click();
  await page.reload();
  await page.waitForTimeout(3750);
  await expect(tour(page)).not.toBeVisible();
  await page.locator("footer [data-quick-tour]").click();
  await action(page, "replay").click();
  await expect(page.locator(".tour-meta")).toContainText("Essential Tour");
  await action(page, "skip").click();
  await expect(tour(page)).not.toBeVisible();
});
test("Extended opens directly and visits each live target", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(tour(page)).toBeVisible({ timeout: 7000 });
  await page.getByRole("radio", { name: /Extended Tour/ }).check();
  await action(page, "start").click();
  for (let i = 1; i <= 22; i++) {
    await expect(page.locator(".tour-meta")).toHaveText(
      "Extended Tour · " + i + " of 22",
    );
    if (i === 4) {
      await page.reload();
      await expect(page.locator(".tour-meta")).toContainText("4 of 22");
    }
    if (i === 10)
      await expect(page.locator("#tab-features")).toHaveAttribute(
        "aria-selected",
        "true",
      );
    const rect = await page.locator(".tour-card").boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(361);
    await action(page, "next").click();
  }
  await expect(tour(page).getByRole("heading")).toHaveText("You're all set!");
  await action(page, "restart").click();
  await expect(page.locator(".tour-meta")).toContainText("1 of 22");
  await page.locator(".tour-index summary").click();
  await page.locator("[data-jump='18']").click();
  await expect(page).toHaveURL(/fundamentals\/apis/);
  await page.keyboard.press("Escape");
  await expect(tour(page)).not.toBeVisible();
  expect(errors).toEqual([]);
});
test("welcome waits for search, and missing targets can be skipped", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(3800);
  await expect(tour(page)).not.toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tour(page)).toBeVisible();
  await action(page, "later").click();
  await page.locator(".actions [data-quick-tour]").click();
  await page.evaluate(() =>
    document
      .querySelectorAll('[data-tour="nav-explore"]')
      .forEach((el) => el.removeAttribute("data-tour")),
  );
  await action(page, "essential").click();
  await expect(tour(page).getByRole("heading")).toHaveText("Compare");
  await action(page, "close").click();
  await expect(tour(page)).not.toBeVisible();
});

test("manual tours survive restricted storage and restore page interaction", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, key, {
        get() {
          throw new DOMException("Blocked", "SecurityError");
        },
      });
    }
  });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/guides/");
  await page.locator("footer [data-quick-tour]").click();
  await action(page, "extended").click();
  await expect(page.locator(".tour-meta")).toContainText("1 of 22");
  await page.locator(".tour-index summary").click();
  await page.locator("[data-jump='15']").click();
  await expect(page.locator(".tour-meta")).toContainText("16 of 22");
  await expect(page).not.toHaveURL(/atlas-walk/);
  await page.keyboard.press("Escape");
  await expect(tour(page)).not.toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.locator("#search")).toBeVisible();
});
test("browser Back and Forward exit a cross-page walk safely", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".actions [data-quick-tour]").click();
  await action(page, "extended").click();
  await page.locator(".tour-index summary").click();
  await page.locator("[data-jump='3']").click();
  await expect(page.locator(".tour-meta")).toContainText("4 of 22");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(tour(page)).not.toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/categories\/sql-databases/);
  await expect(tour(page)).not.toBeVisible();
});
