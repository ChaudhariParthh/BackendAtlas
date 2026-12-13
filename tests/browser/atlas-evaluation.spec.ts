import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { expect, test } from "@playwright/test";
import { retrieve, type Source } from "../../src/assistant/retrieval";

function fixture<T>(path: string) {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as T;
}

const original = fixture<{
  id: number;
  question: string;
  aliases: string[];
  variants: string[];
  source: string;
  evidence: string;
}[]>("../../content/assistant/reference-questions.json");
const heldOut = fixture<{
  id: string;
  category: string;
  question: string;
  previous?: string;
  expectedRoutes: string[];
  expected: string;
}[]>("../fixtures/atlas-evaluation.json");

test("evaluate the production Atlas index on original and held-out questions", async ({ request }) => {
  const response = await request.get("/atlas-knowledge.json");
  expect(response.ok()).toBe(true);
  const sources = await response.json() as Source[];
  const runtimePhrases = new Set(original.flatMap((entry) =>
    [entry.question, ...entry.aliases, ...entry.variants].map((p) => p.trim().toLowerCase()),
  ));
  expect(heldOut).toHaveLength(50);
  expect(new Set(heldOut.map((entry) => entry.id)).size).toBe(50);
  const categoryResults: Record<string, { cases: number; first: number; relevant: number }> = {};
  const durations: number[] = [];
  let maxEvidence = 0;
  function excerpts(question: string, previous = "") {
    const start = performance.now();
    const results = retrieve(sources, question, "/", previous);
    durations.push(performance.now() - start);
    const evidence = results.filter((source) => !source.kind);
    const characters = evidence.reduce((sum, source) => sum + source.text.length, 0);
    maxEvidence = Math.max(maxEvidence, characters);
    expect(characters).toBeLessThanOrEqual(3200);
    expect(evidence.length).toBeLessThanOrEqual(4);
    expect(evidence.filter((source) => source.referenceId).length).toBeLessThanOrEqual(1);
    return evidence;
  }
  for (const entry of original) {
    const reference = excerpts(entry.question).find((source) => source.referenceId);
    expect(reference?.referenceId, entry.question).toBe(entry.id);
    expect(reference?.url).toBe(entry.source);
    expect(reference?.text).toContain("Evidence scope:");
  }
  const misses: string[] = [];
  for (const entry of heldOut) {
    expect(runtimePhrases.has(entry.question.trim().toLowerCase()), entry.id).toBe(false);
    expect(entry.expected).toBeTruthy();
    const evidence = excerpts(entry.question, entry.previous);
    const stats = categoryResults[entry.category] ??= { cases: 0, first: 0, relevant: 0 };
    stats.cases++;
    const matches = (source: Source) => entry.expectedRoutes.includes(source.url.split("#")[0]);
    const relevant = entry.expectedRoutes.length ? evidence.some(matches) : evidence.length === 0;
    if (!relevant) misses.push(`${entry.id}: ${evidence.map((source) => source.url).join(", ")}`);
    if (relevant) stats.relevant++;
    if (entry.expectedRoutes.length ? evidence[0] && matches(evidence[0]) : relevant) stats.first++;
  }
  expect(Object.values(categoryResults).map((stats) => stats.cases)).toEqual(Array(10).fill(5));
  const relevant = Object.values(categoryResults).reduce((sum, stats) => sum + stats.relevant, 0);
  durations.sort((a, b) => a - b);
  console.info(JSON.stringify({
    original: "100/100",
    heldOut: relevant,
    categoryResults,
    misses,
    maxEvidence,
    p50Ms: durations[74],
    p95Ms: durations[142],
  }, null, 2));
  // Preserve the measured Phase D baseline while reporting individual misses.
  expect(relevant).toBeGreaterThanOrEqual(39);
});
