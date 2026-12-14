export type Tour = "Essential" | "Extended";
export interface Step {
  id: string;
  title: string;
  text: string;
  target: string;
  route?: string;
  tab?: string;
  demo?: "roadmap-application" | "roadmap-tool" | "roadmap-environment" |
    "roadmap-capabilities" | "roadmap-results" | "roadmap-prompts" |
    "roadmap-verification" | "roadmap-enrichment" | "ask-atlas" | "ask-web";
}
type Chapter = { id: string; title: string; steps: Step[] };

const step = (
  id: string,
  title: string,
  text: string,
  target: string,
  route?: string,
  tab?: string,
): Step => ({ id, title, text, target, route, tab });

const essential = [
  step(
    "essential-explore",
    "Explore",
    "Find tools by the work you need to do. Explore lets you narrow the directory by category, language and hosting requirements.",
    "nav-explore",
  ),
  step(
    "essential-compare",
    "Compare",
    "Choose technologies to see their features, licensing and deployment options side by side.",
    "nav-compare",
  ),
  step(
    "essential-guides",
    "Integration guides",
    "Follow a worked example from prerequisites to a result you can verify.",
    "nav-guides",
  ),
  step(
    "essential-stacks",
    "Recommended stacks",
    "See which components belong together, what each one does and how data moves between them.",
    "nav-stacks",
  ),
  step(
    "essential-fundamentals",
    "Backend fundamentals",
    "Start with a concept such as APIs or caching, then follow its practical example and related tools.",
    "nav-fundamentals",
  ),
  step(
    "global-search",
    "Global search",
    "Open search here or press Ctrl K (⌘ K on Mac) to find a technology, category, guide, stack or concept.",
    "global-search",
  ),
  step(
    "appearance",
    "Appearance",
    "System follows your device. Day and Night keep your chosen appearance across visits.",
    "appearance",
  ),
  step(
    "github",
    "GitHub and contributions",
    "Open the source repository here. The Contribute page in the footer explains how to submit a sourced correction.",
    "github",
  ),
];

const sqlite = "/technologies/sqlite/";
const flask = "/technologies/flask/";
const compare = "/compare/?ids=postgresql,sqlite";
const notes = "/stacks/self-hosted/";
const guide = "/guides/python-sqlite/";
const home = (id: string, title: string, text: string, target = id) =>
  step(id, title, text, target, "/");

export const extendedChapters: Chapter[] = [
  {
    id: "home",
    title: "Home",
    steps: [
      home(
        "hero",
        "The backend atlas",
        "Start here to find backend tools, understand the trade-offs and see how they connect.",
        "intro",
      ),
      home(
        "quick-launch",
        "Quick Launch",
        "Choose what you want to build, from an API or database to authentication, real-time updates or deployment.",
      ),
      home(
        "home-technologies",
        "Explore Technologies",
        "Open a technology profile to see what the tool does, where it fits and how to start.",
      ),
      home(
        "featured-guides",
        "Featured Guides",
        "Start with a practical integration guide, such as verifying a PostgreSQL application connection.",
      ),
      home(
        "backend-stacks",
        "Backend Stacks",
        "Open Single-host notes to see Flask, SQLite and a browser client working together.",
      ),
      home(
        "backend-path",
        "Build Your Backend Path",
        "Create Your Backend Roadmap opens the builder. Application type and development tool selection are available today.",
      ),
      home(
        "latest-atlas",
        "Latest from Atlas",
        "Find guides, stack blueprints and practical notes, or open the changelog for project updates.",
      ),
      home(
        "platform-values",
        "Platform values",
        "BackendAtlas connects practical examples to sourced claims and shows where the evidence applies.",
      ),
    ],
  },
  {
    id: "discovery",
    title: "Technology discovery and comparison",
    steps: [
      step(
        "directory-search",
        "Search technologies",
        "Filter the current directory by names, aliases or metadata. Use global search to look inside articles.",
        "directory-query",
        "/explore/",
      ),
      step(
        "directory-controls",
        "Filters and sorting",
        "Narrow results by category, language and other facets. Sort alphabetically or by most recently verified.",
        "filters",
        "/explore/",
      ),
      step(
        "categories",
        "Category index",
        "Browse categories by purpose and record count. SQL Databases has records to explore.",
        "categories",
        "/categories/",
      ),
      step(
        "sql-category",
        "Browse SQL Databases",
        "Open a relational database profile or follow an implementation link for a practical example.",
        "category-entry",
        "/categories/sql-databases/",
      ),
      step(
        "compare-selection",
        "Select technologies",
        "Choose records to compare. This example uses PostgreSQL and SQLite, and the page URL carries the selection.",
        "picks",
        compare,
      ),
      step(
        "compare-table",
        "Read a comparison",
        "Read across a row to compare the same attribute. Separate offerings have separate columns where applicable.",
        "comparison",
        compare,
      ),
    ],
  },
  {
    id: "profiles",
    title: "Technology profiles and integrations",
    steps: [
      step(
        "sqlite-evidence",
        "SQLite profile and evidence",
        "Review the license, hosting and verification metadata. Use the official sources to check the scope of a claim.",
        "metadata",
        sqlite,
      ),
      step(
        "sqlite-features",
        "Features and compatibility",
        "See what SQLite does and review the documented compatibility and its constraints.",
        "panel-features",
        sqlite,
        "features",
      ),
      step(
        "sqlite-tradeoffs",
        "Pros and cons",
        "SQLite is easy to run locally. Concurrent writers take turns, which matters for write-heavy workloads.",
        "panel-pros-and-cons",
        sqlite,
        "pros-and-cons",
      ),
      step(
        "sqlite-alternatives",
        "Alternatives",
        "Use the comparison context to understand when another database may fit and what switching would involve.",
        "panel-alternatives",
        sqlite,
        "alternatives",
      ),
      step(
        "flask-integration",
        "Flask Integration",
        "Start with prerequisites and the example's verification scope. Continue into Single-host notes to connect a browser to Flask and SQLite.",
        "panel-integration",
        flask,
        "integration",
      ),
      step(
        "flask-code",
        "Code examples",
        "Copy a Flask example to try locally. Check the prerequisites and tested environment in Integration.",
        "panel-code-examples",
        flask,
        "code-examples",
      ),
    ],
  },
  {
    id: "practice",
    title: "Guides, stacks, fundamentals and practical implementation",
    steps: [
      step(
        "guide-tasks",
        "Find a guide by task",
        "Choose a task to jump to existing frontend, database, AI prompt, verification or troubleshooting material.",
        "#guide-tasks-title",
        "/guides/",
      ),
      step(
        "sqlite-verification",
        "Verify a SQLite integration",
        "Write and read a record with Python, then compare your result with the guide's expected output and tested scope.",
        "#verify-the-result",
        guide,
      ),
      step(
        "api-fundamentals",
        "Understand an API request",
        "Trace a browser request through an HTTP handler and see where the database fits.",
        "lesson",
        "/fundamentals/apis/",
      ),
      step(
        "notes-browser",
        "Connect a browser to the API",
        "Follow the Single-host notes blueprint to create and retrieve notes safely from a browser.",
        "#connect-a-browser-to-the-api",
        notes,
      ),
      step(
        "notes-prompts",
        "Build with AI",
        "Use the staged prompts to inspect, implement and verify changes in the frontend you already have.",
        "#build-with-ai",
        notes,
      ),
      step(
        "notes-troubleshooting",
        "Troubleshooting and production readiness",
        "Check the evidence before applying a fix. The production readiness section explains what still needs configuring and testing.",
        "#troubleshooting",
        notes,
      ),
    ],
  },
  {
    id: "roadmap",
    title: "Backend roadmap",
    steps: [
      {
        ...step(
          "roadmap-application",
          "Choose an application type",
          "Start with what you are building. The tour uses a sample that is separate from your own selections.",
          "roadmap-application",
          "/roadmap/",
        ),
        demo: "roadmap-application",
      },
      {
        ...step(
          "roadmap-tool",
          "Choose a development tool",
          "The selected tool shapes the coding handoff. You enter your actual framework and runtime in the next step.",
          "roadmap-tool",
          "/roadmap/",
        ),
        demo: "roadmap-tool",
      },
      ...([
        ["roadmap-environment", "Describe the actual environment", "Use the framework, runtime, hosting and storage your project uses. Keep unknown details explicit."],
        ["roadmap-capabilities", "Separate existing services from new work", "Select the capabilities you need and mark any that already exist so the plan preserves them."],
        ["roadmap-results", "Review the implementation plan", "Open steps to see prerequisites, implementation guidance and evidence. Completion records your confirmation."],
        ["roadmap-prompts", "Hand off one step at a time", "Review and copy a prompt for the tool you selected. Keep private details out of the handoff."],
        ["roadmap-verification", "Verify each step", "Check expected results, diagnosis guidance and source links before confirming completion."],
        ["roadmap-enrichment", "Review optional AI enrichment", "You can request supplemental guidance when the free provider is available. This preview makes no requests."],
      ] as const).map(([id, title, description]) => ({
        ...step(id, title, description, id, "/roadmap/"), demo: id,
      })),
    ],
  },
  {
    id: "assistant",
    title: "Ask AI",
    steps: [
      {
        ...step(
          "ask-atlas",
          "Atlas Knowledge",
          "Ask about backend engineering using Atlas material. Follow the cited pages and check which claims the sources support.",
          "ask-atlas",
          "/",
        ),
        demo: "ask-atlas",
      },
      {
        ...step(
          "ask-web",
          "Web Research",
          "This mode currently answers from general model knowledge and shows that live web research is unavailable. This preview sends no question.",
          "ask-web",
          "/",
        ),
        demo: "ask-web",
      },
    ],
  },
  {
    id: "resources",
    title: "Resources and completion",
    steps: essential.slice(5),
  },
];

export const tours: Record<Tour, Step[]> = {
  Essential: essential,
  Extended: extendedChapters.flatMap(({ steps }) => steps),
};
