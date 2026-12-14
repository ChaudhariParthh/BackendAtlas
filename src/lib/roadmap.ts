export const applicationTypes = [
  "web", "saas", "commerce", "ai", "mobile", "internal", "community", "data", "other",
] as const;

export const developmentTools = [
  "lovable", "bolt", "codex", "cursor", "v0", "replit", "claude-code",
  "antigravity", "manual", "other",
] as const;

export const capabilities = [
  "api", "database", "authentication", "authorization", "payments", "realtime",
  "ai", "file-storage", "email", "notifications", "background-jobs", "caching",
  "search", "deployment", "other",
] as const;

export type Capability = typeof capabilities[number];
type NamedChoice<T extends string> = {
  kind: T | "other" | "unknown";
  name?: string;
};

export interface RoadmapInput {
  application: typeof applicationTypes[number];
  tool: typeof developmentTools[number];
  customRequirement?: string;
  environment: {
    language?: string;
    database?: NamedChoice<"none" | "sqlite" | "postgresql" | "mysql" | "mongodb">;
    integrationNames?: string;
    hosting?: string;
    constraints?: string;
    frontend: NamedChoice<"browser" | "nextjs" | "react" | "vue" | "astro" | "svelte" | "none">;
    // The intended backend runtime, even when the frontend uses a different runtime.
    runtime: NamedChoice<"python" | "node" | "bun" | "deno"> & { version?: string };
    backend: NamedChoice<"none" | "flask" | "express" | "fastify" | "existing">;
    integrations: "none" | "existing" | "unknown";
    deployment: "local" | "single-host" | "multi-host" | "serverless" | "other" | "unknown";
    storage: "persistent-local" | "ephemeral" | "shared" | "unknown";
    browserOrigin: "same-origin" | "cross-origin" | "unknown";
  };
  requirements: Partial<Record<Capability, "new" | "existing">>;
}

export type ArticleReference = { articleId: string; fragment?: string };
type EvidenceLevel = "tested-within-scope" | "documented" | "planning";

export interface RoadmapStep {
  id: string;
  title: string;
  prerequisites: readonly string[];
  evidence: EvidenceLevel;
  resources: readonly ArticleReference[];
}

export interface RoadmapRecipe {
  id: string;
  technologyIds: readonly string[];
  scope: Required<ArticleReference>;
  runtime: { kind: "python"; minimum: string; tested: string; technologyId: string };
  steps: readonly RoadmapStep[];
}

const notes = (fragment: string): Required<ArticleReference> => ({
  articleId: "stacks/self-hosted", fragment,
});
const tested = "tested-within-scope";
const planning = "planning";

export const recipes: readonly RoadmapRecipe[] = [{
  id: "single-host-notes",
  technologyIds: ["flask", "sqlite"],
  scope: notes("tested-environment"),
  runtime: { kind: "python", minimum: "3.9.0", tested: "3.10.6", technologyId: "flask" },
  steps: [
    { id: "setup", title: "Set up the backend", prerequisites: [], evidence: tested, resources: [notes("prepare-a-local-project")] },
    { id: "storage", title: "Configure the database", prerequisites: ["setup"], evidence: tested, resources: [notes("implement-the-notes-api")] },
    { id: "api", title: "Build core API endpoints", prerequisites: ["storage"], evidence: tested, resources: [notes("implement-the-notes-api")] },
    { id: "frontend", title: "Connect the frontend", prerequisites: ["api"], evidence: tested, resources: [notes("connect-a-browser-to-the-api")] },
    { id: "verify", title: "Verify and test", prerequisites: ["frontend"], evidence: tested, resources: [notes("run-and-verify-locally"), notes("browser-verification"), notes("troubleshooting")] },
    { id: "production", title: "Prepare for production", prerequisites: ["verify"], evidence: planning, resources: [notes("production-readiness")] },
  ],
}];

const conceptResources: Partial<Record<Capability, string>> = {
  api: "fundamentals/apis",
  database: "fundamentals/databases",
  authentication: "fundamentals/authentication",
  authorization: "fundamentals/authentication",
  "file-storage": "fundamentals/file-storage",
  "background-jobs": "fundamentals/queues",
  caching: "fundamentals/caching",
  deployment: "fundamentals/deployment",
  realtime: "stacks/live",
  ai: "stacks/ai",
  notifications: "fundamentals/queues",
  email: "fundamentals/queues",
};

export const supportingArticles = {
  environment: { articleId: "fundamentals/environment" },
  security: { articleId: "fundamentals/security" },
  webhook: { articleId: "fundamentals/webhooks" },
  deploy: { articleId: "fundamentals/deployment" },
  sqlite: { articleId: "guides/python-sqlite", fragment: "verify-the-result" },
  postgresql: { articleId: "guides/postgres-connection", fragment: "verify-a-transaction" },
} satisfies Record<string, ArticleReference>;

const dependencies: Partial<Record<Capability, Capability[]>> = {
  authorization: ["authentication"],
  api: ["database", "authentication", "authorization"],
  payments: ["api", "database", "authorization"],
  realtime: ["api", "authorization"],
  ai: ["api", "authorization"],
  "file-storage": ["api", "authorization"],
  email: ["background-jobs"],
  notifications: ["background-jobs", "email"],
  "background-jobs": ["database"],
  caching: ["database", "authorization"],
  search: ["database", "authorization"],
  other: ["api", "database"],
};

export function roadmapReferences(registry = recipes): ArticleReference[] {
  return [
    ...registry.flatMap((recipe) => [recipe.scope, ...recipe.steps.flatMap((step) => step.resources)]),
    ...Object.values(conceptResources).map((articleId) => ({ articleId })),
    ...Object.values(supportingArticles),
  ];
}

function versionParts(raw?: string): number[] | undefined {
  if (!raw || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(raw.trim())) return;
  return raw.trim().split(".").map(Number);
}

function compareVersions(left: number[], right: number[]): number {
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

export function orderRoadmapSteps(steps: readonly RoadmapStep[]): RoadmapStep[] {
  const byId = new Map(steps.map((step) => [step.id, step]));
  if (byId.size !== steps.length) throw new Error("Duplicate roadmap step ID");
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const ordered: RoadmapStep[] = [];
  function visit(id: string) {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new Error(`Roadmap prerequisite cycle at ${id}`);
    const step = byId.get(id);
    if (!step) throw new Error(`Missing roadmap prerequisite: ${id}`);
    visiting.add(id);
    step.prerequisites.forEach(visit);
    visiting.delete(id);
    visited.add(id);
    ordered.push(step);
  }
  steps.forEach(({ id }) => visit(id));
  return ordered;
}

interface RoadmapCatalog {
  technologies: ReadonlyMap<string, { runtimeVerified: boolean }>;
  articles: ReadonlyMap<string, { technologyIds: readonly string[]; fragments: ReadonlySet<string> }>;
}

export function validateRoadmapRegistry(catalog: RoadmapCatalog, registry = recipes) {
  orderRoadmapSteps(capabilities.map(id => ({
    id, title: id, prerequisites: dependencies[id] ?? [], evidence: planning, resources: [],
  })));
  if (new Set(registry.map(({ id }) => id)).size !== registry.length) throw new Error("Duplicate roadmap recipe ID");
  for (const recipe of registry) {
    orderRoadmapSteps(recipe.steps);
    for (const step of recipe.steps) {
      if (step.evidence === tested && !step.resources.some(
        ({ articleId, fragment }) => articleId === recipe.scope.articleId && fragment,
      )) throw new Error(`Tested step lacks a link within its blueprint scope: ${step.id}`);
    }
    const { minimum, tested: testedVersion, technologyId } = recipe.runtime;
    const min = versionParts(minimum);
    const baseline = versionParts(testedVersion);
    if (!min || !baseline || compareVersions(baseline, min) < 0 ||
        !recipe.technologyIds.includes(technologyId) || !catalog.technologies.get(technologyId)?.runtimeVerified) {
      throw new Error(`Invalid runtime evidence for ${recipe.id}`);
    }
    const scope = catalog.articles.get(recipe.scope.articleId);
    for (const id of recipe.technologyIds) {
      if (!catalog.technologies.has(id)) throw new Error(`Unknown roadmap technology: ${id}`);
      // Require the explicitly reviewed blueprint to cover the whole pairing.
      if (!scope?.technologyIds.includes(id)) throw new Error(`Technology ${id} outside blueprint scope: ${recipe.id}`);
    }
  }
  for (const { articleId, fragment } of roadmapReferences(registry)) {
    const article = catalog.articles.get(articleId);
    if (!article) throw new Error(`Unknown roadmap article: ${articleId}`);
    if (fragment && !article.fragments.has(fragment)) throw new Error(`Unknown roadmap fragment: ${articleId}#${fragment}`);
  }
}

export function selectRoadmap(input: RoadmapInput) {
  const env = input.environment;
  const recipe = recipes[0];
  const version = versionParts(env.runtime.version);
  const minimum = versionParts(recipe.runtime.minimum)!;
  const baseline = versionParts(recipe.runtime.tested)!;
  const reasons: string[] = [];
  if (input.application !== "web" && input.application !== "internal")
    reasons.push("The notes blueprint covers a small browser application on one host.");
  if (env.backend.kind !== "none" || env.integrations !== "none" ||
      (env.database && env.database.kind !== "none") || env.constraints ||
      capabilities.some((id) => input.requirements[id] === "existing"))
    reasons.push("Confirm and preserve existing or unknown backend integrations before choosing a new stack.");
  if (env.frontend.kind !== "browser" || env.browserOrigin !== "same-origin" ||
      (env.language && env.language !== "javascript"))
    reasons.push("The tested browser example requires a plain browser frontend served from the API origin.");
  if (env.runtime.kind !== recipe.runtime.kind || !version)
    reasons.push("Confirm the Python backend runtime and its full version.");
  else if (compareVersions(version, minimum) < 0 || version[0] !== minimum[0])
    reasons.push("The selected Python version is outside the recorded Flask 3.1 runtime scope.");
  if (env.deployment !== "local" && env.deployment !== "single-host")
    reasons.push("The SQLite blueprint needs one application host.");
  if (env.storage !== "persistent-local")
    reasons.push("The SQLite blueprint needs persistent local storage.");
  if (input.requirements.api !== "new" || input.requirements.database !== "new")
    reasons.push("The pilot covers a new API and relational database together.");
  // Access control and other capabilities can materially change the architecture.
  const additional = capabilities.filter((id) => id !== "api" && id !== "database" && id !== "deployment" && input.requirements[id] === "new");
  if (additional.length) reasons.push("The selected capabilities are outside the tested notes blueprint.");

  if (reasons.length) {
    const steps: RoadmapStep[] = [{
      id: "confirm-environment", title: "Confirm the environment and preserve existing integrations",
      prerequisites: [], evidence: planning, resources: [supportingArticles.environment],
    }];
    for (const id of capabilities) {
      const requirement = input.requirements[id];
      if (!requirement) continue;
      const articleId = conceptResources[id];
      const before = id === "deployment" ? capabilities.filter(key => key !== id) : dependencies[id] ?? [];
      steps.push({
        id: `capability-${id}`,
        title: requirement === "existing" ? `Verify the existing ${id} capability` : `Plan and verify ${id}`,
        prerequisites: ["confirm-environment", ...before.filter(key => input.requirements[key]).map(key => "capability-" + key)], evidence: planning,
        resources: articleId ? [{ articleId }] : [],
      });
    }
    return { kind: "planning" as const, reasons, steps: orderRoadmapSteps(steps) };
  }
  const matchesTestedRuntime = compareVersions(version!, baseline) === 0;
  const localTestScope = matchesTestedRuntime && env.deployment === "local";
  return {
    kind: "recipe" as const,
    recipeId: recipe.id,
    technologyIds: recipe.technologyIds,
    scope: recipe.scope,
    steps: orderRoadmapSteps(recipe.steps).map((step): RoadmapStep =>
      step.evidence === tested && !localTestScope ? { ...step, evidence: "documented" } : step),
  };
}
