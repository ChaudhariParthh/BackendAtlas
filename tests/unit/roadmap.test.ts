import { describe, expect, test } from "vitest";
import {
  orderRoadmapSteps, recipes, roadmapReferences, selectRoadmap, validateRoadmapRegistry,
  type RoadmapInput,
} from "../../src/lib/roadmap";

const input: RoadmapInput = {
  application: "web",
  tool: "cursor",
  environment: {
    frontend: { kind: "browser" }, runtime: { kind: "python", version: "3.10.6" },
    backend: { kind: "none" }, integrations: "none", deployment: "local",
    storage: "persistent-local", browserOrigin: "same-origin",
  },
  requirements: { api: "new", database: "new" },
};

test("selects one recipe independently of development tool and requirement order", () => {
  const result = selectRoadmap(input);
  expect(result).toMatchObject({ kind: "recipe", recipeId: "single-host-notes", technologyIds: ["flask", "sqlite"] });
  expect(result.steps.map(({ id }) => id)).toEqual(["setup", "storage", "api", "frontend", "verify", "production"]);
  expect(result.steps[0].evidence).toBe("tested-within-scope");
  expect(result.steps.at(-1)?.evidence).toBe("planning");
  expect(selectRoadmap({ ...input, tool: "v0", requirements: { database: "new", api: "new" } })).toEqual(result);
});

describe("scope boundaries", () => {
  test.each<Partial<RoadmapInput["environment"]>>([
    { frontend: { kind: "unknown" } },
    { frontend: { kind: "other", name: "Custom" } },
    { frontend: { kind: "nextjs" } },
    { runtime: { kind: "node", version: "22.12.0" } },
    { runtime: { kind: "python", version: "3.x" } },
    { runtime: { kind: "python", version: "3.8.19" } },
    { runtime: { kind: "python", version: "4.0.0" } },
    { backend: { kind: "flask" } },
    { integrations: "unknown" },
    { integrations: "existing" },
    { browserOrigin: "cross-origin" },
    { deployment: "multi-host" },
    { storage: "ephemeral" },
  ])("uses planning guidance for %j", (change) => {
    const actual = selectRoadmap({ ...input, environment: { ...input.environment, ...change } });
    expect(actual.kind).toBe("planning");
    expect(actual).not.toHaveProperty("technologyIds");
  });

  test("distinguishes planning and existing capabilities without picking a provider", () => {
    const result = selectRoadmap({ ...input, requirements: { api: "existing", payments: "new" } });
    expect(result.steps.map(({ title }) => title)).toEqual([
      "Confirm the environment and preserve existing integrations",
      "Verify the existing api capability",
      "Plan and verify payments",
    ]);
    expect(result.steps.at(-1)?.resources).toEqual([]);
    expect(selectRoadmap({ ...input, requirements: { ...input.requirements, authentication: "new" } }).kind).toBe("planning");
  });

  test("uses documented evidence outside the recorded local runtime session", () => {
    for (const change of [{ deployment: "single-host" as const }, { runtime: { kind: "python" as const, version: "3.11.0" } }]) {
      const result = selectRoadmap({ ...input, environment: { ...input.environment, ...change } });
      expect(result.kind).toBe("recipe");
      expect(result.steps[0].evidence).toBe("documented");
    }
  });
});

test("detects prerequisite cycles, duplicate IDs and missing steps", () => {
  const [a, b] = recipes[0].steps;
  expect(orderRoadmapSteps([b, a]).map(({ id }) => id)).toEqual([a.id, b.id]);
  expect(() => orderRoadmapSteps([a, a])).toThrow(/duplicate/i);
  expect(() => orderRoadmapSteps([b])).toThrow(/missing/i);
  expect(() => orderRoadmapSteps([{ ...a, prerequisites: [b.id] }, b])).toThrow(/cycle/i);
});

test("validates article, anchor, runtime and scoped technology evidence", () => {
  const articles = new Map(roadmapReferences().map(({ articleId }) => [
    articleId, { technologyIds: ["flask", "sqlite"], fragments: new Set<string>() },
  ]));
  for (const { articleId, fragment } of roadmapReferences()) {
    if (fragment) articles.get(articleId)!.fragments.add(fragment);
  }
  const technologies = new Map([["flask", { runtimeVerified: true }], ["sqlite", { runtimeVerified: true }]]);
  const catalog = { articles, technologies };
  expect(() => validateRoadmapRegistry(catalog)).not.toThrow();
  technologies.delete("sqlite");
  expect(() => validateRoadmapRegistry(catalog)).toThrow(/unknown roadmap technology/i);
  technologies.set("sqlite", { runtimeVerified: true });
  const recipe = recipes[0];
  expect(() => validateRoadmapRegistry(catalog, [{ ...recipe, runtime: { ...recipe.runtime, minimum: "3.11.0" } }])).toThrow(/runtime evidence/i);
  const scope = articles.get(recipe.scope.articleId)!;
  scope.technologyIds = ["flask"];
  expect(() => validateRoadmapRegistry(catalog)).toThrow(/outside blueprint scope/i);
  scope.technologyIds = ["flask", "sqlite"];
  scope.fragments.delete(recipe.scope.fragment);
  expect(() => validateRoadmapRegistry(catalog)).toThrow(/unknown roadmap fragment/i);
  scope.fragments.add(recipe.scope.fragment);
  articles.delete("fundamentals/apis");
  expect(() => validateRoadmapRegistry(catalog)).toThrow(/unknown roadmap article/i);
});
