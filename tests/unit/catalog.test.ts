import { test, expect, vi } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
import { articleRoute, catalog, validateArticleRoutes } from "../../src/lib/catalog";
import { collections } from "../../src/content.config";

const { getCollection } = vi.hoisted(() => ({ getCollection: vi.fn() }));
vi.mock("astro:content", () => ({
  getCollection,
  defineCollection: (collection: unknown) => collection,
}));
vi.mock("astro/loaders", () => ({ glob: vi.fn() }));

const articleData = {
  title: "Example",
  summary: "A short summary",
  section: "guides",
  topic: "Example topic",
};
const exampleData = { versions: "Example 1.0", details: "Example fixture" };

test("article verification dates are optional ISO calendar dates", () => {
  const schema = collections.articles.schema;
  if (!schema || typeof schema === "function") throw new Error("Expected an article schema object");
  expect(schema.safeParse(articleData).success).toBe(true);
  expect(schema.safeParse({ ...articleData, verified: "2024-02-29" }).success).toBe(true);
  for (const verified of ["2025-02-29", "2024-04-31", "2024-2-09", "2024-02-29T10:00:00Z"])
    expect(schema.safeParse({ ...articleData, verified }).success).toBe(false);
});

test("both articles and notes require a valid checked date for tested examples only", () => {
  for (const entry of [
    { schema: collections.articles.schema, data: articleData },
    { schema: collections.notes.schema, data: { title: "Example note" } },
  ]) {
    const { schema, data } = entry;
    if (!schema || typeof schema === "function") throw new Error("Expected a collection schema object");
    const parse = (status: string, checked?: string) => schema.safeParse({
      ...data,
      example: { ...exampleData, status, checked },
    });
    expect(parse("tested", "2024-02-29").success).toBe(true);
    const missing = parse("tested");
    expect(missing.success).toBe(false);
    expect(missing.error?.issues[0].path).toEqual(["example", "checked"]);
    expect(parse("tested", "2025-02-29").success).toBe(false);
    expect(parse("unverified").success).toBe(true);
    expect(parse("unverified", "2024-02-29").success).toBe(true);
    expect(parse("unverified", "2025-02-29").success).toBe(false);
  }
});

function technology(id: string, relationships: {
  compatible?: string[];
  alternatives?: string[];
  subcategories?: string[];
  compatibility?: Record<string, unknown>;
  alternativeContext?: Record<string, string>;
} = {}) {
  return {
    id,
    data: {
      name: id, category: "frameworks", subcategories: [],
      compatible: [], alternatives: [], compatibility: {}, alternativeContext: {},
      ...relationships,
    },
  };
}

function catalogFixture(technologies: ReturnType<typeof technology>[], articleTech: string[] = []) {
  const collections = {
    technologies,
    taxonomy: ["frameworks", "apis"].map((id, order) => ({ id, data: { name: id, order } })),
    articles: [{ id: "guides/example", data: { tech: articleTech } }],
  };
  getCollection.mockImplementation(async (name: keyof typeof collections) => collections[name]);
  return catalog();
}

test("allows reciprocal and one-way relationships without inferring reverse edges", async () => {
  const a = technology("a", { compatible: ["b", "c"], alternatives: ["b"], subcategories: ["apis"] });
  const b = technology("b", { compatible: ["a"], alternatives: ["a"] });
  const c = technology("c");
  const result = await catalogFixture([a, b, c], ["a", "b"]);
  expect(result.tech).toEqual([a, b, c]);
  expect(result.tech.find((entry) => entry.id === "c")?.data.compatible).toEqual([]);
});

test.each(["compatible", "alternatives"] as const)("rejects duplicate and self-referencing %s targets", async (kind) => {
  await expect(catalogFixture([technology("a", { [kind]: ["b", "b"] }), technology("b")]))
    .rejects.toThrow(`Duplicate ${kind} relationship in a`);
  await expect(catalogFixture([technology("a", { [kind]: ["a"] })]))
    .rejects.toThrow(`Self-referencing ${kind} relationship in a`);
});

test("rejects repeated categories and article technology targets", async () => {
  for (const subcategories of [["frameworks"], ["apis", "apis"]])
    await expect(catalogFixture([technology("a", { subcategories })]))
      .rejects.toThrow("Duplicate category relationship in a");
  await expect(catalogFixture([technology("a")], ["a", "a"]))
    .rejects.toThrow("Duplicate technology relationship in guides/example");
});

test("retains missing-target and metadata-key validation", async () => {
  for (const relationships of [
    { compatible: ["missing"] },
    { alternatives: ["missing"] },
    { subcategories: ["missing"] },
    { compatibility: { b: {} } },
    { alternativeContext: { b: "Context" } },
  ])
    await expect(catalogFixture([technology("a", relationships), technology("b")]))
      .rejects.toThrow("Invalid relationship: a");
  await expect(catalogFixture([technology("a")], ["missing"]))
    .rejects.toThrow("Unknown technology in guides/example");
});

const article = (id: string, section = "guides", filePath = `content/articles/${id}.md`) =>
  ({ id, data: { section }, filePath });

test("canonical article routes preserve section, slug, and trailing slash", () => {
  const entry = article("guides/python-sqlite");
  expect(articleRoute(entry)).toEqual({
    params: { section: "guides", id: "python-sqlite" },
    href: "/guides/python-sqlite/",
  });
  expect(() => validateArticleRoutes([entry], ["guides\\python-sqlite.md"])).not.toThrow();
});

test.each(["guides/nested/example", "guides/Example", "guides/example_slug", "guides/a--b", "topics/example", "guides/example\n"])(
  "rejects invalid article ID %j",
  (id) => expect(() => articleRoute(article(id))).toThrow("Invalid article ID"),
);

test("rejects disagreement between article ID and frontmatter section", () => {
  expect(() => articleRoute(article("guides/example", "stacks"))).toThrow("frontmatter section");
});

test("rejects canonical collisions in loaded entries and source files", () => {
  const entry = article("guides/example");
  expect(() => validateArticleRoutes([entry, entry], ["guides/example.md"])).toThrow("Duplicate canonical");
  expect(() => validateArticleRoutes([entry], ["guides/example.md", "guides/example.mdx"])).toThrow("sources collide");
});

test("rejects source paths that Astro could normalize or omit", () => {
  const entry = article("guides/example");
  for (const source of ["guides/Example.md", "guides/nested/example.md"])
    expect(() => validateArticleRoutes([entry], [source])).toThrow("Invalid article source");
  expect(() => validateArticleRoutes([entry], ["guides/example.md", "guides/omitted.mdx"])).toThrow("did not load");
  expect(() => validateArticleRoutes([article("guides/renamed", "guides", entry.filePath)], ["guides/example.md"])).toThrow("does not match its source path");
});

function records(folder: string) {
  return readdirSync("content/" + folder).map((f) => ({
    id: f.replace(/\.yaml$/, ""),
    ...parse(readFileSync("content/" + folder + "/" + f, "utf8")),
  }));
}
const tech = records("technologies"),
  cats = records("taxonomy");
test("stable IDs and taxonomy", () => {
  expect(cats.length).toBeGreaterThanOrEqual(30);
  for (const group of [cats, tech])
    expect(new Set(group.map((t) => t.id.toLowerCase())).size).toBe(
      group.length,
    );
  for (const c of cats) {
    let current = c;
    const seen = new Set();
    while (current.parent) {
      expect(seen.has(current.id)).toBe(false);
      seen.add(current.id);
      current = cats.find((x) => x.id === current.parent);
      expect(current).toBeDefined();
    }
  }
});
test.each(tech)(
  "$name has resolvable relationships, notes and official evidence",
  (t) => {
    expect(cats.some((c) => c.id === t.category)).toBe(true);
    for (const id of [...t.alternatives, ...t.compatible])
      expect(tech.some((r) => r.id === id)).toBe(true);
    expect(existsSync("content/notes/" + t.id + ".md")).toBe(true);
    expect(t.sources).toContain(t.docs);
    expect(Date.parse(t.verified)).toBeLessThanOrEqual(Date.now() + 86400000);
    expect(
      t.releases.filter(
        (release: { channel: string }) => release.channel === "stable",
      ),
    ).toHaveLength(1);
    expect(
      Object.keys(t.compatibility ?? {}).every((id) =>
        t.compatible.includes(id),
      ),
    ).toBe(true);
    expect(
      t.offerings.every(
        (offering: { evidence: unknown[] }) => offering.evidence.length > 0,
      ),
    ).toBe(true);
  },
);
