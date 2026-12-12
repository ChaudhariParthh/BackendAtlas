import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
});

function pixels(page: Page) {
  return page
    .locator(".hero-terrain")
    .evaluate((c) => (c as HTMLCanvasElement).toDataURL());
}

for (const reducedMotion of [undefined, "no-preference", "reduce"] as const) {
  test(`the canvas and sandstone highlights move without interaction (${reducedMotion ?? "native preference"})`, async ({
    page,
  }) => {
    if (reducedMotion) await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => localStorage.setItem("atlas-theme", "dark"));
    await page.goto("/");
    await expect(page.locator("[data-terrain-control]")).toHaveAccessibleName(
      "Pause terrain animation",
    );
    await expect(
      page.locator("[data-terrain-control] svg").first(),
    ).toBeVisible();
    const canvas = page.locator(".hero-terrain");
    await expect(canvas).toBeVisible();
    expect(
      await page
        .locator(".terrain-field")
        .evaluate((el) => getComputedStyle(el, "::before").display),
    ).toBe("none");
    const sample = () =>
      canvas.evaluate((element) => {
        const { width, height } = element as HTMLCanvasElement;
        const { data } = (element as HTMLCanvasElement)
          .getContext("2d")!
          .getImageData(0, 0, width, height);
        const contours: number[] = [],
          highlights: number[] = [];
        for (let x = Math.floor(width / 2); x < width; x += 16) {
          for (let y = 0; y < height; y++) {
            const index = y * width + x;
            const alpha = data[index * 4 + 3];
            if (alpha > 12) contours.push(index);
            // Night base ink is below 60 alpha even at full coverage.
            if (alpha > 95) highlights.push(index);
          }
        }
        return {
          contours: contours.join(","),
          highlights: highlights.join(","),
        };
      });
    let previous = await sample();
    expect(previous.highlights.length).toBeGreaterThan(0);
    for (let i = 0; i < 2; i++) {
      const first = previous;
      await expect
        .poll(async () => {
          previous = await sample();
          return (
            previous.contours !== first.contours &&
            previous.highlights !== first.highlights
          );
        })
        .toBe(true);
    }
  });
}

test("playback keeps its paused frame and starts again on refresh and return visits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    localStorage.setItem("atlas-terrain-paused", "true");
    localStorage.setItem("atlas-terrain-user-paused", "true");
  });
  await page.goto("/");
  const control = page.locator("[data-terrain-control]");
  const expectAutomaticPlayback = async () => {
    await expect(control).toHaveAccessibleName("Pause terrain animation");
    const initial = await pixels(page);
    await expect.poll(async () => (await pixels(page)) !== initial).toBe(true);
  };
  await expectAutomaticPlayback();
  await page.reload();
  await expectAutomaticPlayback();
  for (let i = 0; i < 3; i++) {
    await control.click();
    await expect(control).toHaveAccessibleName("Resume terrain animation");
    await expect(control.locator("svg").last()).toBeVisible();
    const paused = await pixels(page);
    await page.waitForTimeout(180);
    expect((await pixels(page)) === paused).toBe(true);
    await control.evaluate((button) => {
      const canvas =
        document.querySelector<HTMLCanvasElement>(".hero-terrain")!;
      const before = canvas.toDataURL();
      document.addEventListener(
        "click",
        () => {
          button.setAttribute(
            "data-test-resumed-at-paused-frame",
            String(canvas.toDataURL() === before),
          );
        },
        { once: true },
      );
    });
    await control.click();
    await expect(control).toHaveAttribute(
      "data-test-resumed-at-paused-frame",
      "true",
    );
    await expect(control.locator("svg").first()).toBeVisible();
    await expect.poll(async () => (await pixels(page)) !== paused).toBe(true);
  }
  await control.click();
  await expect(control).toHaveAccessibleName("Resume terrain animation");
  await page.reload();
  await expectAutomaticPlayback();
  await control.click();
  await page
    .getByRole("link", { name: "Explore Technologies", exact: true })
    .click();
  await page.goBack();
  await expectAutomaticPlayback();
});

test("terrain autoplays with reduced motion and follows the palette while manually paused", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await page.goto("/");
  const control = page.locator("[data-terrain-control]");
  await expect(control).toHaveAccessibleName("Pause terrain animation");
  const initial = await pixels(page);
  await expect.poll(async () => (await pixels(page)) !== initial).toBe(true);
  await control.click();
  await expect(control).toHaveAccessibleName("Resume terrain animation");
  const still = await pixels(page);
  await page.waitForTimeout(120);
  expect((await pixels(page)) === still).toBe(true);
  await page.getByRole("button", { name: "Day", exact: true }).click();
  await expect.poll(async () => (await pixels(page)) !== still).toBe(true);
  await control.focus();
  await page.keyboard.press("Enter");
  await expect(control).toHaveAccessibleName("Pause terrain animation");
  const moving = await pixels(page);
  await expect.poll(async () => (await pixels(page)) !== moving).toBe(true);
  await control.click();
  const paused = await pixels(page);
  await page.waitForTimeout(100);
  expect((await pixels(page)) === paused).toBe(true);
  await page
    .getByRole("link", { name: "Explore Technologies", exact: true })
    .click();
  await page.goBack();
  await expect(control).toHaveAccessibleName("Pause terrain animation");
  const returned = await pixels(page);
  await expect.poll(async () => (await pixels(page)) !== returned).toBe(true);
  await expect(page.locator(".hero-terrain")).toHaveCount(1);
});

test("static contour fallback remains available if the canvas context fails", async ({
  page,
  request,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        return this.matches(".hero-terrain")
          ? null
          : Reflect.apply(original, this, args);
      },
    });
  });
  await page.goto("/");
  await expect(page.locator("[data-terrain-control]")).toBeHidden();
  const fallback = page.locator(".terrain-field");
  await expect(fallback).toBeVisible();
  expect(
    await fallback.evaluate((el) => getComputedStyle(el, "::before").maskImage),
  ).toContain("atlas-contours.svg");
  const response = await request.get("/atlas-contours.svg");
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain("<path");
  await page.getByRole("button", { name: /Search technologies/ }).click();
  await expect(page.locator("#global-query")).toBeVisible();
});

test("contours and illumination repeat exactly across three six-second cycles", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 640, height: 700 });
  await page.clock.install({ time: new Date("2025-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2025-01-01T12:00:02Z"));
  await page.goto("/");
  await page.locator("[data-terrain-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.runFor(32);
  const initial = await pixels(page);
  for (let i = 0; i < 3; i++) {
    await page.clock.runFor(i ? 5904 : 5952);
    const before = await pixels(page);
    expect(before === initial).toBe(false);
    await page.clock.runFor(48);
    expect((await pixels(page)) === initial).toBe(true);
    await page.clock.runFor(48);
    const after = await pixels(page);
    expect(after === initial || after === before).toBe(false);
  }
});
