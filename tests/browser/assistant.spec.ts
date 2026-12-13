import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("production knowledge includes every reference and each cited anchor exists", async ({
  request,
}) => {
  const indexResponse = await request.get("/atlas-knowledge.json");
  expect(indexResponse.ok()).toBe(true);
  const index = await indexResponse.json() as { referenceId?: number; url: string }[];
  const foundation = JSON.parse(readFileSync(
    new URL("../../content/assistant/reference-questions.json", import.meta.url),
    "utf8",
  )) as { id: number; source: string }[];
  const references = new Map(index.filter((source) => source.referenceId)
    .map((source) => [source.referenceId, source.url]));
  const checks = new Map<string, Promise<string>>();
  for (const entry of foundation) {
    expect(references.get(entry.id)).toBe(entry.source);
    const [path, anchor] = entry.source.split("#");
    if (!checks.has(path)) {
      checks.set(path, request.get(path).then(async (response) => {
        expect(response.ok(), path).toBe(true);
        return response.text();
      }));
    }
    expect(await checks.get(path), entry.source).toContain(`id="${anchor}"`);
  }
});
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
                "A lunar eclipse occurs when Earth casts its shadow on the Moon.",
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
                url: "/technologies/sqlite/#integration",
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
  await expect(page.locator(".ask-capability")).toHaveText(
    "General knowledge · Live search offline",
  );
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
  ).toHaveAttribute("href", "/technologies/sqlite/#integration");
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
    "A lunar eclipse",
  );
  expect(lastRequest?.mode).toBe("web");
  expect(lastRequest?.history).toEqual([]);
  await expect(
    page.locator(".ask-message.assistant").last().locator("a"),
  ).toHaveCount(0);
});

test("mode workspaces retain drafts, route concurrent replies, and clear independently", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  type Request = { mode: string; question: string; history: { content: string }[] };
  const posts: Request[] = [];
  let finishAtlas!: () => void;
  const atlasPending = new Promise<void>((resolve) => (finishAtlas = resolve));
  let finishWeb!: () => void;
  const webPending = new Promise<void>((resolve) => (finishWeb = resolve));
  await page.route("**/api/ask", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { enabled: true, webResearch: false } });
    const request = route.request().postDataJSON() as Request;
    posts.push(request);
    if (request.question === "Atlas question") await atlasPending;
    if (request.question === "Web question") await webPending;
    if (request.question === "Atlas follow-up")
      return route.fulfill({ status: 502, json: { error: "Provider failed." } });
    await route.fulfill({
      contentType: "application/x-ndjson",
      body: [
        { sources: [] },
        { delta: request.question + " answer" },
        ...(request.question === "Web follow-up"
          ? [{ delta: ("\n\nMore background information.").repeat(40) }]
          : []),
        { done: true },
      ]
        .map((event) => JSON.stringify(event) + "\n")
        .join(""),
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Ask AI", exact: true }).click();
  const atlas = page.getByRole("button", { name: "Atlas Knowledge" });
  const web = page.getByRole("button", { name: "Web Research" });
  const input = page.locator(".ask-form textarea");
  const history = page.locator(".ask-history");
  const status = page.locator(".ask-status");
  const capability = page.locator(".ask-capability");
  const send = async (question: string) => {
    await input.fill(question);
    await input.press("Enter");
  };
  await send("Atlas question");
  await input.fill("Atlas draft");
  await web.click();
  await expect(input).toHaveValue("");
  await expect(history).toBeEmpty();
  await send("Web question");
  await input.fill("Web draft");
  await expect.poll(() => posts.map(({ mode }) => mode)).toEqual(["atlas", "web"]);
  expect(posts.map(({ history }) => history)).toEqual([[], []]);
  finishAtlas();
  await atlas.click();
  await expect(history).toContainText("Atlas question answer");
  await expect(input).toHaveValue("Atlas draft");
  await expect(capability).toBeHidden();
  finishWeb();
  await send("Atlas follow-up");
  await expect(status).toHaveText("Provider failed.");
  expect(posts[2].history.map(({ content }) => content)).toEqual([
    "Atlas question", "Atlas question answer",
  ]);
  await web.click();
  await expect(input).toHaveValue("Web draft");
  await expect(history).toContainText("Web question answer");
  await expect(history).not.toContainText("Atlas");
  await expect(capability).toBeVisible();
  await expect(status).toHaveText("Response ready.");
  await send("Web follow-up");
  await expect(history).toContainText("Web follow-up answer");
  expect(posts[3].history.map(({ content }) => content)).toEqual([
    "Web question", "Web question answer",
  ]);
  await expect(status).toHaveText("Response ready.");
  const scroll = page.locator("#ask-panel .ask-scroll");
  const position = await scroll.evaluate((element) => {
    element.scrollTop = 70;
    return element.scrollTop;
  });
  expect(position).toBeGreaterThan(0);
  await atlas.click();
  await web.click();
  expect(await scroll.evaluate((element) => element.scrollTop)).toBe(position);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(history).toBeEmpty();
  await expect(input).toHaveValue("");
  await expect(capability).toBeVisible();
  await atlas.click();
  await expect(history).toContainText("Atlas question answer");
  await expect(status).toHaveText("Provider failed.");
});
