import { expect, test } from "@playwright/test";

test("roadmap enrichment stays optional, isolated and scoped to the current selections", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("atlas-tour-seen", "1"));
  let calls = 0;
  let chat = 0;
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/ask", route => {
    if (route.request().method() === "POST") chat++;
    return route.fulfill({ json: { enabled: true, webResearch: false } });
  });
  const advice = {
    architecture: "Keep the existing service boundary.", tradeoffs: "Review connection limits.",
    security: "Check access policy.",
    steps: ["confirm-environment", "capability-api", "verify", "production"].map(id => ({
      id, implementation: "Trace one request.", configure: "Confirm the service owner.",
      prompt: "Audit the existing routes.", verify: "Check status codes.", troubleshoot: "Inspect a failed response.", sources: [],
    })),
  };
  await page.route("**/api/roadmap", async route => {
    const body = route.request().postDataJSON();
    expect(body).not.toHaveProperty("history");
    expect(JSON.stringify(body)).not.toContain("private text");
    const n = ++calls;
    if (n === 1) return route.fulfill({ status: 429, json: { error: "limit" } });
    if (n === 2 || n === 3) await pending;
    return route.fulfill({ json: { advice } });
  });
  await page.goto("/roadmap/");
  const next = page.locator("[data-continue]");
  await page.locator("label:has([value=web])").click();
  await next.click();
  await page.locator("label:has([value=cursor])").click();
  await next.click();
  await page.locator("label:has([value=react])").click();
  for (const [key, value] of Object.entries({ language: "typescript", runtime: "node", backend: "express",
    database: "none", integrations: "none", deployment: "local", storage: "unknown", browserOrigin: "same-origin" }))
    await page.selectOption("[name=" + key + "]", value);
  await page.fill("[name=constraints]", "private text");
  await next.click();
  await page.check("[name=cap-api]");
  await page.selectOption("[name=apiStatus]", "existing");
  await next.click();
  await page.locator("[data-complete-next]").click();
  expect(calls).toBe(0);
  const enrich = page.locator("[data-enrich]");
  await enrich.click();
  await expect(page.locator("[data-ai-status]")).toContainText("Usage limit");
  await enrich.click();
  await expect.poll(() => calls).toBe(2);
  await enrich.click();
  await expect(page.locator("[data-ai-status]")).toContainText("Cancelled");
  await enrich.click();
  await expect.poll(() => calls).toBe(3);
  await page.locator("[data-modify]").click();
  release();
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.locator("[data-ai-overview]")).toBeHidden();
  await enrich.click();
  await expect(page.locator("[data-ai-overview]")).toContainText(advice.architecture);
  await expect(enrich).toBeDisabled();
  await expect(page.locator("[data-count]")).toContainText("1 /");
  await page.getByRole("tab", { name: "AI Handoff Prompts" }).click();
  await expect(page.locator(".results pre").first()).toContainText(advice.steps[0].prompt);
  await page.locator("[data-modify]").click();
  await page.locator("label:has([value=internal])").click();
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.locator("[data-ai-overview]")).toBeHidden();
  await expect(enrich).toBeEnabled();
  await page.locator("[data-complete-next]").click();
  await page.reload();
  await expect(page.locator("[data-roadmap]")).toHaveAttribute("data-step", "5");
  await expect(page.locator("[data-count]")).toContainText("1 /");
  await expect(page.locator("[data-ai-overview]")).toBeHidden();
  expect(calls).toBe(4);
  expect(chat).toBe(0);
});
