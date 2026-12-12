import { expect, test } from "@playwright/test";
test("composer keeps newlines and IME input, sends once on Enter, and recovers after errors", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  const posts: string[] = [];
  let complete!: () => void;
  const response = new Promise<void>((resolve) => {
    complete = resolve;
  });
  await page.route("**/api/ask", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { enabled: true, webResearch: false } });
    posts.push(route.request().postDataJSON().question);
    await response;
    await route.fulfill({
      status: 502,
      json: { error: "The configured AI provider or model is unavailable." },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  const input = page.getByRole("textbox", {
    name: "Ask about backend technologies",
  });
  await input.fill(" ");
  await input.press("Enter");
  await input.fill("First line");
  await input.press("Shift+Enter");
  await input.pressSequentially("Second line");
  await input.dispatchEvent("compositionstart");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(input).toHaveValue("First line\nSecond line");
  expect(posts).toHaveLength(0);
  await input.dispatchEvent("compositionend");
  await input.press("Enter");
  await expect.poll(() => posts).toEqual(["First line\nSecond line"]);
  await input.fill("another draft");
  await input.press("Enter");
  expect(posts).toHaveLength(1);
  complete();
  await expect(page.locator(".ask-status")).toContainText(
    "model is unavailable",
  );
  await expect(
    page.getByRole("button", { name: "Send message" }),
  ).toBeEnabled();
});
test("dock persists, assistant streams safe citations, and tours take priority", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  let requests = 0;
  let lastRequest: { mode: string; history: { content: string }[] } | undefined;
  await page.route("**/api/ask", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { enabled: true, webResearch: false } });
    requests++;
    lastRequest = route.request().postDataJSON();
    if (lastRequest?.mode === "web")
      return route.fulfill({
        contentType: "application/x-ndjson",
        body:
          [
            { sources: [] },
            {
              delta:
                "**Live web research is unavailable.** This answer uses general AI knowledge.\n\nA lunar eclipse occurs when Earth casts its shadow on the Moon.",
            },
            { done: true },
          ]
            .map((event) => JSON.stringify(event))
            .join("\n") + "\n",
      });
    await route.fulfill({
      contentType: "application/x-ndjson",
      body:
        [
          {
            sources: [
              {
                title: "SQLite",
                url: "/technologies/sqlite/",
                section: "Overview",
              },
              {
                title: "SQLite",
                url: "https://sqlite.org/docs.html",
                section: "Official reference listed by BackendAtlas",
                kind: "official",
              },
            ],
          },
          {
            delta:
              "Use SQLite [1]. Official docs [2]. <img src=x onerror=alert(1)> [visit](https://example.com)",
          },
          { done: true },
        ]
          .map((value) => JSON.stringify(value))
          .join("\n") + "\n",
    });
  });
  await page.goto("/");
  const chip = page.getByRole("button", { name: "Ask AI", exact: true });
  await expect(chip).toBeVisible();
  const start = (await chip.boundingBox())!;
  await page.mouse.move(start.x + 40, start.y + 20);
  await page.mouse.down();
  await page.mouse.move(75, start.y - 80, { steps: 12 });
  await page.mouse.up();
  await expect(page.locator("#ask-panel")).not.toBeVisible();
  await page.reload();
  await expect(chip).toBeVisible();
  expect((await chip.boundingBox())!.x).toBeLessThan(100);
  await chip.click();
  await page.getByRole("button", { name: "Web Research" }).click();
  await expect(page.locator(".ask-status")).toContainText("unavailable");
  await expect(
    page.getByRole("button", { name: "Send message" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Atlas Knowledge" }).click();
  await page
    .getByRole("textbox", { name: "Ask about backend technologies" })
    .fill("Explain SQLite");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.locator(".ask-message.assistant a").first(),
  ).toHaveAttribute("href", "/technologies/sqlite/");
  await expect(page.locator(".ask-message.assistant a").nth(1)).toHaveAttribute(
    "href",
    "https://sqlite.org/docs.html",
  );
  await expect(page.locator(".ask-message.assistant img")).toHaveCount(0);
  expect(requests).toBe(1);
  await page.locator(".actions [data-quick-tour]").click();
  await expect(page.locator("#ask-panel")).not.toBeVisible();
  await page
    .locator("#atlas-tour")
    .getByRole("button", { name: "Close tour" })
    .click();
  await expect(page.locator("#ask-panel")).toBeVisible();
  await page.getByRole("button", { name: "Minimize" }).click();
  await expect(chip).toBeFocused();
  await page.reload();
  await chip.click();
  await expect(page.locator(".ask-message.assistant")).toContainText(
    "Use SQLite",
  );
  await page.getByRole("button", { name: "Web Research" }).click();
  const input = page.getByRole("textbox", {
    name: "Ask about backend technologies",
  });
  await input.fill("Explain an unrelated topic: lunar eclipses.");
  await input.press("Enter");
  await expect(page.locator(".ask-message.assistant").last()).toContainText(
    "Live web research is unavailable",
  );
  expect(lastRequest?.mode).toBe("web");
  expect(lastRequest?.history.map((turn) => turn.content)).toContain(
    "Explain SQLite",
  );
  await expect(
    page.locator(".ask-message.assistant").last().locator("a"),
  ).toHaveCount(0);
});
