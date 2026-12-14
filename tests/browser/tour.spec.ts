import { expect, test, type Page } from "@playwright/test";
import { extendedChapters } from "../../src/tour/steps";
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
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  const errors: string[] = [];
  let assistantPosts = 0;
  let roadmapRequests = 0;
  await page.route("**/api/roadmap", route => {
    roadmapRequests++;
    return route.abort();
  });
  await page.route("**/api/ask", (route) => {
    if (route.request().method() === "POST") {
      assistantPosts++;
      return route.abort();
    }
    return route.fulfill({ json: { enabled: true, webResearch: false } });
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(tour(page)).toBeVisible({ timeout: 7000 });
  await page.getByRole("radio", { name: /Extended Tour/ }).check();
  await action(page, "start").click();
  const steps = extendedChapters.flatMap((chapter) => chapter.steps);
  expect(extendedChapters).toHaveLength(7);
  expect(steps).toHaveLength(39);
  const homeIds = [
    "hero",
    "quick-launch",
    "home-technologies",
    "featured-guides",
    "backend-stacks",
    "backend-path",
    "latest-atlas",
    "platform-values",
  ];
  expect(steps.slice(0, 8).map(({ id }) => id)).toEqual(homeIds);
  for (const [index, step] of steps.entries()) {
    const i = index + 1;
    await expect(page.locator(".tour-meta")).toHaveText(
      "Extended Tour · " + i + " of 39",
    );
    await expect(tour(page)).toHaveAttribute("data-step-id", step.id);
    if (i <= 8) await expect(page).toHaveURL(/\/$/);
    if (i === 4 || step.id === "roadmap-tool") {
      await page.reload();
      await expect(tour(page)).toHaveAttribute("data-step-id", step.id);
    }
    if (step.id === "sqlite-features")
      await expect(page.locator("#tab-features")).toHaveAttribute(
        "aria-selected",
        "true",
      );
    if (step.demo) {
      await expect(page.locator("[data-tour-preview]")).toHaveCount(1);
      if (step.demo.startsWith("roadmap"))
        await expect(page.locator("[data-roadmap] input:checked")).toHaveCount(
          0,
        );
      const sample = page.locator('[data-tour-preview="roadmap"]');
      if (step.demo === "roadmap-results")
        await expect(sample.locator(".results details[open]").first()).toContainText("Prerequisites");
      if (step.demo === "roadmap-prompts")
        await expect(sample.locator(".results pre").first()).toContainText("Coding handoff for Cursor");
      if (step.demo === "roadmap-verification")
        await expect(sample.locator(".results details[open]").first()).toContainText("Troubleshoot");
      if (step.demo === "roadmap-enrichment")
        await expect(sample.locator("[data-ai-status]")).toContainText("No request in this preview.");
      if (step.demo === "ask-web")
        await expect(page.locator(".tour-ask-preview")).toContainText(
          "Live web research is unavailable.",
        );
    }
    const rect = await page.locator(".tour-card").boundingBox();
    const highlight = await page.locator(".tour-ring").boundingBox();
    expect(highlight!.width).toBeGreaterThan(8);
    expect(highlight!.height).toBeGreaterThan(8);
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(361);
    await action(page, "next").click();
  }
  expect(assistantPosts).toBe(0);
  expect(roadmapRequests).toBe(0);
  await expect(page.locator("[data-tour-preview]")).toHaveCount(0);
  await expect(tour(page).getByRole("heading")).toHaveText("You're all set!");
  await action(page, "restart").click();
  await expect(page.locator(".tour-meta")).toContainText("1 of 39");
  const navigator = page.locator(".tour-index");
  const summary = navigator.locator(":scope > summary");
  await summary.focus();
  await expect(summary).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(navigator).toHaveAttribute("open", "");
  const practice = page
    .locator(".tour-chapters details")
    .filter({ hasText: "Guides, stacks" });
  const practiceSummary = practice.locator("summary");
  await expect(practiceSummary).toBeVisible();
  await practiceSummary.focus();
  await expect(practiceSummary).toBeFocused();
  await page.keyboard.press("Space");
  await expect(practice).toHaveAttribute("open", "");
  const apiStep = page.locator("[data-jump='api-fundamentals']");
  await expect(apiStep).toBeVisible();
  await apiStep.focus();
  await expect(apiStep).toBeFocused();
  await page.keyboard.press("Enter");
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
  await expect(page.locator(".tour-meta")).toContainText("1 of 39");
  await page.locator(".tour-index > summary").click();
  await page
    .locator(".tour-chapters summary")
    .filter({ hasText: "Technology discovery" })
    .click();
  await page
    .getByRole("button", {
      name: "Start chapter: Technology discovery and comparison",
    })
    .click();
  await expect(page.locator(".tour-meta")).toContainText("9 of 39");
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
  await page.locator(".tour-index > summary").click();
  await page
    .locator(".tour-chapters summary")
    .filter({ hasText: "Technology discovery" })
    .click();
  await page.locator("[data-jump='sql-category']").click();
  await expect(page.locator(".tour-meta")).toContainText("12 of 39");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(tour(page)).not.toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/categories\/sql-databases/);
  await expect(tour(page)).not.toBeVisible();
});

test("Extended visits Home first and skips missing targets in Day, Night and System", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  await page.emulateMedia({ colorScheme: "light" });
  for (const [preference, theme] of [
    ["light", "light"],
    ["dark", "dark"],
    ["system", "light"],
  ]) {
    await page.goto("/categories/");
    await page.locator(`[data-theme-option="${preference}"]`).click();
    await page.locator(".actions [data-quick-tour]").click();
    await action(page, "extended").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme-preference",
      preference,
    );
    await expect(tour(page)).toHaveAttribute("data-step-id", "hero");
    await page
      .locator('[data-tour="quick-launch"]')
      .evaluate((node) => node.removeAttribute("data-tour"));
    await action(page, "next").press("Enter");
    await expect(tour(page)).toHaveAttribute(
      "data-step-id",
      "home-technologies",
    );
    await action(page, "back").press("Enter");
    await expect(tour(page)).toHaveAttribute("data-step-id", "hero");
    await page.keyboard.press("Escape");
    await expect(tour(page)).not.toBeVisible();
  }
});

test("closing an isolated roadmap preview restores the original wizard", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("atlas-tour-seen", "1");
    sessionStorage.setItem(
      "atlas-tour-active",
      JSON.stringify({
        mode: "Extended",
        stepId: "roadmap-tool",
        visited: [],
        path: "/roadmap/",
      }),
    );
    window.addEventListener(
      "DOMContentLoaded",
      () => {
        const app = document.querySelector<HTMLInputElement>(
          '[data-roadmap] input[value="mobile"]',
        );
        if (app) {
          app.checked = true;
          app.dispatchEvent(new Event("change", { bubbles: true }));
        }
      },
      { once: true },
    );
  });
  await page.goto("/roadmap/");
  await expect(tour(page)).toHaveAttribute("data-step-id", "roadmap-tool");
  await expect(
    page.locator('[data-tour-preview="roadmap"] input:checked'),
  ).toHaveValue("web");
  await action(page, "close").click();
  await expect(page.locator("[data-tour-preview]")).toHaveCount(0);
  await expect(
    page.locator('[data-roadmap] input[value="mobile"]'),
  ).toBeChecked();
  await page.locator("[data-roadmap] [data-continue]").click();
  await expect(
    page.locator('[data-roadmap] [data-summary="application"]'),
  ).toHaveText("Mobile Application");
});
