import { test, expect } from "@playwright/test";
import { readdirSync } from "node:fs";

test("comparison counts technologies and preserves offering-specific evidence", async ({
  page,
  request,
}) => {
  await page.goto("/compare/?ids=postgresql");
  await expect(page.locator("#comparison")).toHaveText(
    "Select at least two technologies to compare.",
  );
  await page.getByRole("checkbox", { name: "SQLite", exact: true }).check();
  const table = page.getByRole("table");
  await expect(
    table.getByRole("columnheader", { name: "PostgreSQL hosted by Neon" }),
  ).toBeVisible();
  await expect(table.getByRole("row", { name: /^Limitations/ })).toContainText(
    "compute can be suspended",
  );
  await expect(table.getByRole("row", { name: /^Pricing/ })).not.toContainText(
    "compute can be suspended",
  );
  const response = await request.get("/atlas-knowledge.json");
  expect(response.ok()).toBe(true);
  const chunks = (await response.json()) as { url: string; text: string }[];
  const prisma = chunks
    .filter((chunk) => chunk.url === "/technologies/prisma/")
    .map((chunk) => chunk.text)
    .join("\n");
  expect(prisma).toContain("stable version 7.10.1");
  expect(prisma).toContain("prerelease version 8.0.0-rc.28");
  expect(prisma).toContain("https://www.prisma.io/docs/orm/release-status");
});
test("theme defaults to System and follows OS changes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  const system = page.getByRole("button", { name: "System" });
  await expect(system).toHaveAttribute("aria-pressed", "true");
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Day" }).click();
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  await system.click();
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(system).toHaveAttribute("aria-pressed", "true");
});
test("production routes, assets, console and internal links", async ({
  page,
  request,
}) => {
  const errors: string[] = [],
    links = new Set<string>();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  for (const file of readdirSync("dist/client", { recursive: true })
    .map(String)
    .filter((f) => f.endsWith("index.html"))) {
    await page.goto(
      "/" + file.replaceAll("\\", "/").replace(/index\.html$/, ""),
    );
    await expect(page.locator("h1")).toHaveCount(1);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        file + " at " + width,
      ).toBe(true);
    }
    for (const a of await page
      .locator('a[href^="/"]')
      .evaluateAll((as) =>
        as.map((a) => a.getAttribute("href")!.split("#")[0]),
      ))
      links.add(a);
  }
  for (const url of links)
    expect((await request.get(url)).ok(), url).toBe(true);
  expect(errors).toEqual([]);
});
for (const width of [320, 768, 1440])
  test("reader journey at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath("home.png") });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Day" }).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.keyboard.press("Control+k");
    await page.locator("#global-query").fill("SQLite");
    await expect(page.locator("#matches a").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/explore/");
    await page.locator("#query").fill("sqlite");
    await expect(page.locator("#result-count")).toHaveText("1 technology");
    await page.locator(".entry:visible h3 a").click();
    await page.getByRole("tab", { name: "Integration", exact: true }).click();
    await expect(page.getByRole("tabpanel")).toContainText("sqlite3");
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/#code-examples$/);
    await page.goto("/compare/?ids=postgresql,sqlite");
    await expect(page.locator("table")).toContainText("Public domain");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
