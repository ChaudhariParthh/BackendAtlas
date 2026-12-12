export type Tour = "Essential" | "Extended";
export interface Step {
  title: string;
  text: string;
  target: string;
  route?: string;
  tab?: string;
}
const step = (
  title: string,
  text: string,
  target: string,
  route?: string,
  tab?: string,
): Step => ({ title, text, target, route, tab });
const essential = [
  step(
    "Explore",
    "Find tools by the work you need to do. Explore lets you narrow the directory by category, language and hosting requirements.",
    "nav-explore",
  ),
  step(
    "Compare",
    "Choose technologies to see their features, licensing and deployment options side by side.",
    "nav-compare",
  ),
  step(
    "Integration guides",
    "Follow a worked example from prerequisites to a result you can verify.",
    "nav-guides",
  ),
  step(
    "Recommended stacks",
    "See which components belong together, what each one does and how data moves between them.",
    "nav-stacks",
  ),
  step(
    "Backend fundamentals",
    "Start with a concept such as APIs or caching, then follow its practical example and related tools.",
    "nav-fundamentals",
  ),
  step(
    "Global search",
    "Open search here or press Ctrl K (⌘ K on Mac) to find a technology, category, guide, stack or concept.",
    "global-search",
  ),
  step(
    "Appearance",
    "System follows your device. Day and Night keep your chosen appearance across visits.",
    "appearance",
  ),
  step(
    "GitHub and contributions",
    "Open the source repository here. The Contribute page in the footer explains how to submit a sourced correction.",
    "github",
  ),
];
const profile = "/technologies/sqlite/";
export const tours: Record<Tour, Step[]> = {
  Essential: essential,
  Extended: [
    step(
      "The backend atlas",
      "Start at the homepage to search the directory or jump into a practical integration guide.",
      "intro",
      "/",
    ),
    essential[0],
    step(
      "Category index",
      "Each populated category shows its purpose and actual number of records. Open SQL Databases to browse relational tools.",
      "categories",
      "/categories/",
    ),
    step(
      "Browse a category",
      "This listing contains reviewed SQL databases. Open a name to inspect the technology and its sources.",
      "category-entry",
      "/categories/sql-databases/",
    ),
    step(
      "Search technologies",
      "Find a tool by name, alias or purpose. The result count and URL update as you type.",
      "directory-query",
      "/explore/",
    ),
    step(
      "Filter the directory",
      "Combine category, language and hosting requirements. Availability filters apply to individual offerings.",
      "filters",
      "/explore/",
    ),
    step(
      "Sort results",
      "Choose alphabetical order or bring recently verified records to the top.",
      "sort",
      "/explore/",
    ),
    step(
      "Technology records",
      "Each row summarizes the tool and its offerings. The Compare checkbox adds it to a shareable selection.",
      "record",
      "/explore/",
    ),
    step(
      "Technology profile",
      "SQLite’s record identifies its license, self-hosting support and verification date. Official links are above these facts.",
      "metadata",
      profile,
    ),
    step(
      "Features and compatibility",
      "This section lists the core capability, language and tools that work with SQLite.",
      "panel-features",
      profile,
      "features",
    ),
    step(
      "Advantages and limitations",
      "Weigh the operational benefit against the constraint. SQLite’s concurrent writers take turns.",
      "panel-pros-and-cons",
      profile,
      "pros-and-cons",
    ),
    step(
      "Integration",
      "Check prerequisites, follow the setup instructions and use the troubleshooting notes if a query fails.",
      "panel-integration",
      profile,
      "integration",
    ),
    step(
      "Code examples",
      "Use the copy control beside a snippet to try the local SQLite example.",
      "panel-code-examples",
      profile,
      "code-examples",
    ),
    step(
      "Alternatives",
      "Follow an alternative to investigate a different database for the same job.",
      "panel-alternatives",
      profile,
      "alternatives",
    ),
    step(
      "Select technologies",
      "Select or remove technologies to change the comparison. The URL carries your selection.",
      "picks",
      "/compare/?ids=postgresql,sqlite",
    ),
    step(
      "Read a comparison",
      "Read across a row to compare the same attribute. Hosted offerings have their own columns.",
      "comparison",
      "/compare/?ids=postgresql,sqlite",
    ),
    step(
      "Follow an integration guide",
      "Check the Python and SQLite requirements, then create a record and read it back using a bound parameter.",
      "guide",
      "/guides/python-sqlite/",
    ),
    step(
      "Trace a stack",
      "Follow the request from client to HTTP handler to database. The article explains integration order and limits.",
      "stack",
      "/stacks/web/",
    ),
    step(
      "Learn a concept",
      "This lesson follows an API request from a browser to a handler and database. Read next offers more concepts and guides.",
      "lesson",
      "/fundamentals/apis/",
    ),
    ...essential.slice(5),
  ],
};
