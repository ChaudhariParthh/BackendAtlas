import { readFileSync, readdirSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { expect, it, vi } from "vitest";
import foundation from "../../content/assistant/reference-questions.json";
import { referenceSources, retrieve } from "../../src/assistant/knowledge";
import { evidenceLimits, referenceQuestions } from "../../src/assistant/references";

vi.mock("astro:content", () => ({}));
vi.mock("../../src/lib/catalog", () => ({}));

it("preserves the 100 IDs and validates editorial metadata and evidence scope", () => {
  expect(foundation.map((entry) => entry.id))
    .toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
  expect(new Set(referenceQuestions.map((entry) => entry.id)).size)
    .toBe(referenceQuestions.length);
  const categories = new Map<string, number>();
  const answers = new Set<string>();
  for (const entry of foundation) {
    categories.set(entry.category, (categories.get(entry.category) ?? 0) + 1);
    for (const value of [entry.question, entry.intent, ...entry.aliases, ...entry.variants])
      expect(value.trim(), `question ${entry.id}`).not.toBe("");
    expect(entry.aliases.length).toBeGreaterThan(0);
    expect(entry.variants.length).toBeGreaterThan(0);
    expect(entry.answer.length).toBeGreaterThan(100);
    expect(Object.hasOwn(evidenceLimits, entry.evidence)).toBe(true);
    expect(answers.has(entry.answer)).toBe(false);
    answers.add(entry.answer);
  }
  expect([...categories.values()]).toEqual(Array(10).fill(10));
});

it("resolves every source to a catalog record and its declared section", () => {
  const technologyPage = readFileSync("src/pages/technologies/[id].astro", "utf8");
  for (const entry of referenceQuestions) {
    const match = entry.source.match(/^\/([a-z-]+)\/([a-z-]+)\/#([a-z0-9-]+)$/);
    expect(match, `question ${entry.id}`).not.toBeNull();
    const [, section, name, anchor] = match!;
    if (section === "technologies") {
      expect(["overview", "integration"]).toContain(anchor);
      expect(technologyPage).toContain(`"${anchor[0].toUpperCase() + anchor.slice(1)}"`);
      const note = readFileSync(`content/notes/${name}.md`, "utf8");
      if (entry.evidence === "tested-example") expect(note).toContain("status: tested");
    } else {
      const folder = "content/articles/" + section;
      const file = readdirSync(folder).find((value) => value.replace(/\.mdx?$/, "") === name);
      expect(file, entry.source).toBeTruthy();
      const article = readFileSync(folder + "/" + file, "utf8");
      const headings = [...article.matchAll(/^#{1,6} +(.+)$/gm)].map((heading) =>
        heading[1].replace(/<[^>]+>/g, "").trim().toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/ +/g, "-"),
      );
      expect(headings, entry.source).toContain(anchor);
      if (entry.evidence === "tested-example")
        expect(article).toMatch(/status: tested|## Tested environment/);
      if (entry.evidence === "unverified-example")
        expect(article).toContain("status: unverified");
    }
  }
});

it("finds a relevant curated source within the existing context budget for all originals", () => {
  let exact = 0;
  const misses: string[] = [];
  const start = performance.now();
  for (const entry of foundation) {
    const results = retrieve(referenceSources, entry.question, "/", "");
    const refs = results.filter((source) => source.referenceId);
    expect(refs.length, entry.question).toBeLessThanOrEqual(1);
    expect(results.filter((source) => !source.kind).length).toBeLessThanOrEqual(4);
    expect(results.reduce((sum, source) => sum + source.text.length, 0)).toBeLessThanOrEqual(3200);
    const found = refs[0];
    if (found?.referenceId === entry.id) exact++;
    else misses.push(`${entry.id}→${found?.referenceId ?? "none"}`);
    for (const variant of entry.variants)
      expect(retrieve(referenceSources, variant, "/", "").find((source) => source.referenceId)?.referenceId, variant).toBe(entry.id);
  }
  console.info(`Curated retrieval: ${exact}/100 exact reference IDs in ${(performance.now() - start).toFixed(0)} ms. Other results: ${misses.join(", ")}`);
  expect(misses).toEqual([]);
});
