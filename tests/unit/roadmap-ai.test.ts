import { afterEach, expect, test, vi } from "vitest";
import type { APIContext } from "astro";
import { publicSelections, validatedSelections } from "../../src/lib/roadmap-request";
import { roadmapTask, validateAdvice } from "../../src/assistant/roadmap";
import { POST } from "../../src/pages/api/roadmap";

vi.mock("../../src/assistant/knowledge-index", () => ({ knowledgeIndex: async () => [] }));
const project = {
  "application": "web",
  "tool": "cursor",
  "frontend": "browser",
  "language": "javascript",
  "runtime": "python",
  "version": "3.10.6",
  "backend": "none",
  "database": "none",
  "integrations": "none",
  "deployment": "local",
  "storage": "persistent-local",
  "browserOrigin": "same-origin",
  "cap-api": "on",
  "apiStatus": "new",
  "cap-database": "on",
  "databaseStatus": "new"
};
const task = roadmapTask(validatedSelections(project), [{
  title: "Single-host notes", section: "Set up Flask", url: "/stacks/self-hosted/",
  text: "Set up the backend using Flask with SQLite. Configure the database.",
}]);
const valid = {
  architecture: "Keep the browser separate from storage.", tradeoffs: "Review write contention.",
  security: "Limit file access.",
  steps: task.steps.map(({ id }) => ({
    id, implementation: "Use a fixture.", configure: "Choose a directory.",
    prompt: "Inspect the service.", verify: "Expect a successful read.", troubleshoot: "Compare paths.", sources: [] as string[],
  })),
};

test("redacts free text and rejects unknown inputs, history and invalid runtime data", () => {
  const data = new FormData();
  for (const [k,v] of Object.entries(project)) data.set(k,v);
  for (const key of ["constraints", "customRequirement", "integrationNames", "frontendName"]) data.set(key,"private");
  expect(JSON.stringify(publicSelections(data))).not.toContain("private");
  expect(() => validatedSelections({ ...project, history: "secret" })).toThrow();
  expect(() => validatedSelections({ ...project, runtime: "bad" })).toThrow();
  expect(() => validatedSelections({ ...project, version: "bad" })).toThrow();
  expect(() => validatedSelections({ ...project, constraints: "raw" })).toThrow();
});

test("step-scoped references resolve locally and invented evidence or dependencies fail closed", () => {
  const response = structuredClone(valid);
  const i = task.steps.findIndex(step => step.evidence.length);
  expect(i).toBeGreaterThanOrEqual(0);
  response.steps[i].sources = [task.steps[i].evidence[0].ref];
  expect(validateAdvice(response, task).steps[i].sources[0].url).toBe("/stacks/self-hosted/");
  response.steps[i].sources = ["invented"];
  expect(() => validateAdvice(response, task)).toThrow();
  for (const invalid of [{ id: "other" }, { prerequisites: [] }, { evidence: "tested" },
    { verify: "Already verified" }, { implementation: "Install Django" }, { prompt: "https://example.org" }]) {
    const copy = structuredClone(valid);
    Object.assign(copy.steps[0], invalid);
    expect(() => validateAdvice(copy, task)).toThrow();
  }
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
let address = 0;
async function post(input: unknown = project, clientAddress = String(++address), signal?: AbortSignal) {
  const url = new URL("http://localhost/api/roadmap");
  const request = new Request(url, { method: "POST", signal, headers: { origin: url.origin, "content-type": "application/json" }, body: JSON.stringify(input) });
  return POST({ request, url, clientAddress } as APIContext);
}
function configure() {
  vi.stubEnv("AI_ASSISTANT_ENABLED", "true");
  vi.stubEnv("OPENROUTER_MODEL", "openrouter/free");
  vi.stubEnv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1");
  vi.stubEnv("OPENROUTER_API_KEY", "test-credential");
}
test("one free request without chat history or credentials in the project", async () => {
  configure();
  const provider = vi.fn(async (_url: URL, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    expect(body.messages).toHaveLength(2);
    expect(body.model).toBe("openrouter/free");
    expect(body.max_tokens).toBe(4900);
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema.schema.properties.steps.items.properties.id.enum)
      .toEqual(task.steps.map(step => step.id));
    expect(JSON.stringify(body)).not.toContain("test-credential");
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(valid) } }] });
  });
  vi.stubGlobal("fetch", provider);
  expect((await post({ ...project, history: [] })).status).toBe(400);
  expect((await post("x".repeat(5000))).status).toBe(413);
  expect((await post()).status).toBe(200);
  expect(provider).toHaveBeenCalledTimes(1);
  vi.stubEnv("OPENROUTER_MODEL", "unapproved");
  expect((await post()).status).toBe(503);
  expect(provider).toHaveBeenCalledTimes(1);
});
test("bounds a large planning task with unsupported requirements and runtime conflicts", () => {
  const plan = roadmapTask(validatedSelections({
    ...project, application: "commerce", backend: "express", database: "postgresql",
    "cap-payments": "on", paymentsStatus: "new", "cap-other": "on", otherStatus: "new",
    "cap-authorization": "on", authorizationStatus: "existing",
  }), []);
  expect(plan.steps.some(s => s.id === "capability-payments")).toBe(true);
  expect(plan.messages[1].content).toContain("runtime differs");
  expect(plan.maxTokens).toBeLessThanOrEqual(8192);
  expect(plan.steps.every(s => s.evidence.length === 0)).toBe(true);
});
test.each([429, 504, 502, 200])("sanitizes provider failure %i", async status => {
  configure();
  vi.stubGlobal("fetch", async () => Response.json({ choices: [{ finish_reason: "stop", message: { content: "test-credential" } }] }, { status }));
  const response = await post();
  expect(response.status).toBe(status === 200 ? 502 : status);
  expect(await response.text()).not.toContain("test-credential");
});

test.each(["cancel", "deadline"] as const)("blocks overlapping requests and releases the slot on %s", async mode => {
  configure();
  const controller = new AbortController();
  if (mode === "deadline") vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  let started!: () => void;
  const ready = new Promise<void>(resolve => { started = resolve; });
  const provider = vi.fn((_url: URL, init: RequestInit) => new Promise((_resolve, reject) => {
    init.signal!.addEventListener("abort", () => reject(init.signal!.reason), { once: true });
    started();
  }));
  vi.stubGlobal("fetch", provider);
  const first = post(project, mode, mode === "cancel" ? controller.signal : undefined);
  await ready;
  expect((await post(project, mode)).status).toBe(429);
  controller.abort();
  expect((await first).status).toBe(mode === "cancel" ? 499 : 504);
  expect(provider).toHaveBeenCalledTimes(1);
  vi.restoreAllMocks();
  vi.stubGlobal("fetch", async () => Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(valid) } }] }));
  expect((await post(project, mode)).status).toBe(200);
});
