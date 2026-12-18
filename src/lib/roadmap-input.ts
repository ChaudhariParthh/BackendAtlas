import { applicationTypes, capabilities, developmentTools, type RoadmapInput } from "./roadmap";

type Environment = RoadmapInput["environment"];
const fallback = { other: "Other", unknown: "Not sure" };
export const fields = {
  frontend: { browser: "Plain HTML / JS", nextjs: "Next.js", react: "React", vue: "Vue", astro: "Astro", svelte: "Svelte", none: "None", ...fallback },
  language: { javascript: "JavaScript", typescript: "TypeScript", dart: "Dart", swift: "Swift", kotlin: "Kotlin", ...fallback },
  runtime: { python: "Python", node: "Node.js", bun: "Bun", deno: "Deno", ...fallback },
  backend: { none: "None", flask: "Flask", express: "Express", fastify: "Fastify", existing: "Existing, framework unknown", ...fallback },
  database: { none: "None", sqlite: "SQLite", postgresql: "PostgreSQL", mysql: "MySQL", mongodb: "MongoDB", ...fallback },
  integrations: { none: "None", existing: "Existing services", unknown: "Not sure" },
  deployment: { local: "Local development", "single-host": "Single host", "multi-host": "Multiple hosts", serverless: "Serverless", ...fallback },
  storage: { "persistent-local": "Persistent local disk", ephemeral: "Ephemeral", shared: "Shared storage", unknown: "Not sure" },
  browserOrigin: { "same-origin": "Same origin", "cross-origin": "Separate origins", unknown: "Not sure" },
} as const;

export const environmentDefaults = {
  frontend: "unknown", language: "unknown", runtime: "unknown", backend: "none",
  database: "none", integrations: "none", deployment: "unknown", storage: "unknown", browserOrigin: "unknown",
} as const satisfies { [K in keyof typeof fields]: keyof typeof fields[K] };

export function syncEnvironmentIcons(root: ParentNode) {
  root.querySelectorAll<HTMLSelectElement>("select[data-environment-icon]").forEach(select => {
    const icon = select.selectedOptions[0]?.dataset.icon;
    const preview = select.parentElement?.querySelector<HTMLImageElement>("[data-icon-preview]");
    if (icon && preview && preview.getAttribute("src") !== icon) preview.setAttribute("src", icon);
  });
}

export function readRoadmapInput(data: FormData): RoadmapInput {
  function choice<T extends string>(key: string, options: readonly T[]): T {
    const value = options.find(option => option === data.get(key));
    if (!value) throw new Error("Check " + key);
    return value;
  }
  function field<K extends keyof typeof fields>(key: K) {
    return choice(key, Object.keys(fields[key]) as Array<keyof typeof fields[K] & string>);
  }
  function detail(key: string, required = false) {
    const value = String(data.get(key) ?? "").trim();
    if ((required && !value) || value.length > 160) throw new Error("Check " + key);
    return value || undefined;
  }
  function named<T extends string>(key: string, kind: T) {
    return { kind, name: kind === "other" ? detail(key + "Name", true) : undefined };
  }
  const frontend = named("frontend", field("frontend"));
  const runtime = named("runtime", field("runtime"));
  const integrations = field("integrations");
  const deployment = field("deployment");
  const version = runtime.kind === "unknown" ? undefined : detail("version");
  if (version && !/^\d{1,4}(\.\d{1,4}){0,2}$/.test(version)) throw new Error("Check version");
  const environment: Environment = {
    frontend, runtime: { ...runtime, version },
    language: frontend.kind === "none" ? undefined : field("language") === "other" ? detail("languageName", true) : field("language"),
    backend: named("backend", field("backend")),
    database: named("database", field("database")),
    integrations, integrationNames: integrations === "existing" ? detail("integrationNames") : undefined,
    deployment, hosting: deployment === "other" ? detail("deploymentName", true) : undefined,
    storage: field("storage"), browserOrigin: frontend.kind === "none" ? "unknown" : field("browserOrigin"),
    constraints: detail("constraints"),
  };
  const requirements: RoadmapInput["requirements"] = {};
  for (const id of capabilities) {
    if (data.has("cap-" + id)) requirements[id] = choice(id + "Status", ["existing", "new"] as const);
  }
  if (!Object.keys(requirements).length) throw new Error("Select a capability");
  return {
    application: choice("application", applicationTypes), tool: choice("tool", developmentTools),
    environment, requirements, customRequirement: requirements.other ? detail("customRequirement", true) : undefined,
  };
}
