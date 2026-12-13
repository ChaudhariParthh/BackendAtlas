import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const queries = [
  ["Connect a browser to the API", "/stacks/self-hosted/#connect-a-browser-to-the-api", "Connect a browser to the API"],
  ["Connect frontend to backend", "/stacks/self-hosted/#4-connect-the-existing-frontend", "Connect the existing frontend"],
  ["Build with AI", "/stacks/self-hosted/#build-with-ai", "Build with AI"],
  ["Database is locked", "/stacks/self-hosted/#sqlite-storage", "SQLite storage"],
  ["Verify PostgreSQL connection", "/guides/postgres-connection/#prepare-the-connection", "Prepare the connection"],
  ["CORS", "/stacks/self-hosted/#adapt-this-to-your-existing-frontend", "Adapt this to your existing frontend"],
  ["Save form submissions", "/stacks/web/#components-and-data-flow", "Components and data flow"],
] as const;

test("Pagefind ranks useful article sections and resolves the indexed fragments", async ({ page, request }) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  await page.goto("/");
  await page.getByRole("button", { name: "Search directory" }).click();
  const input = page.locator("#global-query");
  const first = page.locator("#matches a").first();
  for (const [query, href, title] of queries) {
    await input.fill(query);
    await expect(first).toHaveJSProperty("href", new URL(href, page.url()).href);
    await expect(first).toContainText(title);
    await expect(first.locator("small mark").first()).toBeVisible();
    const [path, fragment] = href.split("#");
    const target = await request.get(path);
    expect(target.ok()).toBe(true);
    expect(await target.text()).toMatch(new RegExp(`<h[1-6][^>]* id="${fragment}"`));
  }
  await expect(page.locator("#matches")).toContainText("Showing results for “store form submissions”.");
  await input.fill("Upload user files");
  await expect(page.locator("#matches")).toHaveText("No results. Try a broader term.");
});

for (const width of [320, 390]) {
  test(`Pagefind fallback, controls and focus at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/guides/");
    await page.getByRole("button", { name: "Search directory" }).click();
    const dialog = page.getByRole("dialog", { name: "Search BackendAtlas" });
    const input = dialog.getByRole("searchbox");
    const links = page.locator("#matches a");
    await input.fill("Flask");
    await expect(links.first()).toHaveJSProperty("href", new URL("/technologies/flask/", page.url()).href);
    await input.fill("CORS");
    await expect(links.first()).toHaveJSProperty("href", new URL(queries[5][1], page.url()).href);
    await expect(input).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(links.last()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(links.first()).toBeFocused();
    const audit = await new AxeBuilder({ page }).include("#search")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(audit.violations).toEqual([]);
    expect(await dialog.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press("Enter");
    await expect(page.locator("#adapt-this-to-your-existing-frontend")).toBeInViewport();
  });
}
