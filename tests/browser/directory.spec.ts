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
test("all technology profiles render their Markdown code examples", async ({ page }) => {
  for (const id of ["flask", "express", "fastify", "prisma", "drizzle", "sqlalchemy", "postgresql", "sqlite"]) {
    await page.goto(`/technologies/${id}/`);
    await page.getByRole("tab", { name: "Code examples", exact: true }).click();
    await expect(page.getByRole("tabpanel")).toBeVisible();
    await expect(page.getByRole("tabpanel").locator("pre").first()).toBeVisible();
    await expect(page.getByRole("tabpanel").locator("pre").first()).not.toBeEmpty();
  }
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
test("Guides tasks link to existing sections and preserve guide search", async ({ page }) => {
  await page.goto("/guides/");
  const search = page.getByRole("searchbox", { name: "Search Integration guides" });
  const navigator = page.getByRole("navigation", { name: "Find a guide by task" });
  const listings = page.locator(".library > a");
  await expect(listings.getByRole("heading")).toHaveText([
    "Verify a PostgreSQL application connection",
    "Read SQLite records from Python",
    "Store your first record with SQLite",
  ]);
  await expect(listings.locator("small").last()).toContainText("2026-12-12");
  await search.fill("SQLite");
  await expect(page.locator(".library > a:visible")).toHaveCount(2);
  await expect(navigator.getByRole("link")).toHaveCount(5);
  await search.clear();
  for (const [task, destination, heading] of [
    ["Connect a frontend", "/stacks/self-hosted/#connect-a-browser-to-the-api", "Connect a browser to the API"],
    ["Work with a database", "/guides/python-sqlite/#decide-whether-sqlite-fits", "Decide whether SQLite fits"],
    ["Build with AI", "/stacks/self-hosted/#build-with-ai", "Build with AI"],
    ["Verify your implementation", "/guides/postgres-connection/#verify-a-transaction", "Verify a transaction"],
    ["Troubleshoot", "/stacks/self-hosted/#troubleshooting", "Troubleshooting"],
  ]) {
    const link = navigator.getByRole("link", { name: new RegExp("^" + task) });
    await expect(link).toHaveAttribute("href", destination);
    await link.click();
    await expect(page).toHaveURL(new URL(destination, page.url()).href);
    await expect(page.locator("#" + destination.split("#")[1])).toHaveText(heading);
    await page.goBack();
  }
});

test("production routes, assets, console and internal links", async ({
  page,
  request,
}) => {
  const errors: string[] = [],
    links = new Set<string>();
  const articlePaths = new Set(
    readdirSync("content/articles", { recursive: true }).map(String)
      .filter((file) => /\.(md|mdx)$/.test(file))
      .map((file) => "/" + file.replaceAll("\\", "/").replace(/\.(md|mdx)$/, "/")),
  );
  const articleIds = new Map<string, string[]>();
  const articleFragments = new Set<string>();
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
    const path = "/" + file.replaceAll("\\", "/").replace(/index\.html$/, "");
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);
    if (articlePaths.has(path))
      articleIds.set(path, await page.locator("[id]").evaluateAll((elements) =>
        elements.map((element) => element.id),
      ));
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
      .locator('a[href^="/"], a[href^="#"]')
      .evaluateAll((as) =>
        as.map((a) => a.getAttribute("href")!),
      )) {
      const [target, fragment] = a.split("#", 2);
      if (target) links.add(target);
      const articlePath = target || path;
      if (fragment && articlePaths.has(articlePath))
        articleFragments.add(articlePath + "#" + fragment);
    }
  }
  expect(new Set(articleIds.keys())).toEqual(articlePaths);
  for (const href of articleFragments) {
    const [path, fragment] = href.split("#", 2);
    expect(articleIds.get(path), href).toContain(decodeURIComponent(fragment));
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
