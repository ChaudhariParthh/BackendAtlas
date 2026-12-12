import { expect, test } from "@playwright/test";
test("dock persists, assistant streams safe citations, and tours take priority", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  let requests = 0;
  await page.route("**/api/ask", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { enabled: true, webResearch: false } });
    requests++;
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
            ],
          },
          {
            delta:
              "Use SQLite [1]. <img src=x onerror=alert(1)> [visit](https://example.com)",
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
  ).toBeDisabled();
  await page.getByRole("button", { name: "Atlas Knowledge" }).click();
  await page
    .getByRole("textbox", { name: "Ask about backend technologies" })
    .fill("Explain SQLite");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".ask-message.assistant a")).toHaveAttribute(
    "href",
    "/technologies/sqlite/",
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
});
