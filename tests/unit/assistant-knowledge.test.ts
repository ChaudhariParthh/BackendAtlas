import type { APIContext } from "astro";
import { afterEach, describe, expect, it, vi } from "vitest";
import { retrieve, type Source } from "../../src/assistant/knowledge";
import { POST } from "../../src/pages/api/ask";

vi.mock("astro:content", () => ({}));
vi.mock("../../src/lib/catalog", () => ({}));
vi.mock("node:fs/promises", () => ({
  readFile: async () => JSON.stringify(index),
}));

const sqlite = {
  title: "SQLite",
  url: "/technologies/sqlite/",
  section: "Licensing",
  text: "SQLite is in the public domain.",
  official: ["https://sqlite.org/copyright.html"],
};
const postgres = {
  title: "PostgreSQL",
  url: "/technologies/postgresql/",
  section: "Licensing",
  text: "PostgreSQL uses the PostgreSQL License.",
  aliases: ["postgres"],
};
const index: Source[] = [postgres, sqlite];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function ask(question: string, mode = "atlas") {
  vi.stubEnv("DEV", false);
  vi.stubEnv("AI_ASSISTANT_ENABLED", "true");
  vi.stubEnv("LLM_API_KEY", "test-key");
  vi.stubEnv("LLM_BASE_URL", "http://127.0.0.1:31415");
  vi.stubEnv("LLM_MODEL", "auto");
  const url = new URL("http://localhost:4321/api/ask");
  return POST({
    url,
    clientAddress: "127.0.0.1",
    request: new Request(url, {
      method: "POST",
      headers: { origin: url.origin, "content-type": "application/json" },
      body: JSON.stringify({
        question,
        mode,
        history: [{ role: "user", content: "I am looking at SQLite." }],
      }),
    }),
  } as APIContext);
}

describe("Atlas Knowledge retrieval", () => {
  it("ranks an explicit alias above the current page for a new topic", () => {
    expect(
      retrieve(
        index,
        "What is the license for Postgres?",
        sqlite.url,
        "SQLite",
      )[0],
    ).toBe(postgres);
  });

  it("resolves an elliptical follow-up and keeps official references separate", () => {
    const results = retrieve(
      index,
      "What about its license?",
      "/",
      "SQLite for a local app",
    );
    expect(results[0]).toBe(sqlite);
    expect(results).toContainEqual(
      expect.objectContaining({
        kind: "official",
        url: "https://sqlite.org/copyright.html",
      }),
    );
  });

  it("does not attach unrelated pages to an out-of-catalog question", () => {
    expect(
      retrieve(index, "Why do eclipses happen?", sqlite.url, "SQLite"),
    ).toEqual([]);
  });

  it("forwards contextual Atlas evidence to auto and streams validated references", async () => {
    const upstream = vi.fn(
      async (_url: URL, _init: RequestInit) =>
        new Response(
          'data: {"choices":[{"delta":{"content":"Public domain [1]."}}]}\n\ndata: [DONE]\n\n',
          { headers: { "content-type": "text/event-stream" } },
        ),
    );
    vi.stubGlobal("fetch", upstream);
    const response = await ask("What about its license?");
    expect(response.status).toBe(200);
    const stream = (await response.text())
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(stream[0].sources[0].url).toBe(sqlite.url);
    expect(stream[0].sources).toContainEqual(
      expect.objectContaining({ kind: "official" }),
    );
    expect(stream[1].delta).toBe("Public domain [1].");
    expect(stream[2].done).toBe(true);
    const request = JSON.parse(String(upstream.mock.calls[0][1].body));
    expect(request.model).toBe("auto");
    expect(request.messages[1].content).toContain("SQLite");
    expect(JSON.parse(request.messages[2].content).evidence[0].title).toBe(
      "SQLite",
    );
  });

  it("supports general answers without inventing a web capability", async () => {
    const upstream = vi.fn(async (_url: URL, _init: RequestInit) =>
      Response.json({
        choices: [{ message: { content: "Here is an explanation." } }],
      }),
    );
    vi.stubGlobal("fetch", upstream);
    const response = await ask("Can you explain that another way?", "web");
    const stream = (await response.text())
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    expect(stream[0].sources).toEqual([]);
    expect(stream[1].delta).toContain("Live web research is unavailable");
    expect(stream[2].delta).toContain("Here is an explanation.");
    expect(stream[3].done).toBe(true);
    const request = JSON.parse(String(upstream.mock.calls[0][1].body));
    expect(request.tools).toBeUndefined();
    expect(request.messages[1].content).toContain("SQLite");
    expect(request.messages[2].content).toBe(
      "Can you explain that another way?",
    );
  });
});
