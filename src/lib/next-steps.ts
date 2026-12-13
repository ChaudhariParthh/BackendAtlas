import type { CollectionEntry } from "astro:content";
import MarkdownIt from "markdown-it";
import { articleRoute } from "./catalog";

type Article = CollectionEntry<"articles">;
export type NextStep = {
  href: string;
  title: string;
  description: string;
  technologies: readonly string[];
};

const markdown = new MarkdownIt();
const byId = (a: Article, b: Article) => a.id.localeCompare(b.id, "en");

function toLink(article: Article, fragment = ""): NextStep {
  return {
    href: articleRoute(article).href + fragment,
    title: article.data.title,
    description: article.data.summary,
    technologies: article.data.tech,
  };
}

const preferred = [
  { articleId: "stacks/self-hosted", technology: "flask", fragment: "#connect-a-browser-to-the-api", description: "Call a Flask API from the browser." },
  { articleId: "guides/python-sqlite", technology: "sqlite", fragment: "#write-and-read-a-record", description: "Write and read a SQLite record from Python." },
  { articleId: "guides/postgres-connection", technology: "postgresql", fragment: "#verify-a-transaction", description: "Verify a PostgreSQL connection and transaction." },
] as const;

export function implementationLinks(articles: readonly Article[]): NextStep[] {
  const usable = articles.filter(({ data }) => data.section === "guides" || data.section === "stacks");
  const handled = new Set<string>();
  const selected = preferred.flatMap(({ articleId, technology, fragment, description }) => {
    const article = usable.find(({ id, data }) => id === articleId && data.tech.includes(technology));
    if (!article) return [];
    handled.add(article.id);
    return [{ ...toLink(article, fragment), description, technologies: [technology] }];
  });
  return [...selected, ...usable.filter(({ id }) => !handled.has(id)).sort(byId).map((article) => toLink(article))];
}

export function articleNextSteps(current: Article, articles: readonly Article[]): NextStep[] {
  const candidates = articles.filter(({ id, data }) => id !== current.id && data.section !== "project");
  const byRoute = new Map(candidates.map((article) => [articleRoute(article).href, article]));
  const seen = new Set<string>();
  const links: NextStep[] = [];
  for (const block of markdown.parse(current.body ?? "", {})) {
    for (const token of block.children ?? []) {
      if (token.type !== "link_open") continue;
      const href = token.attrGet("href");
      if (typeof href !== "string") continue;
      const [route, fragment] = href.split("#", 2);
      const article = byRoute.get(route);
      if (!article || seen.has(article.id)) continue;
      seen.add(article.id);
      links.push(toLink(article, fragment ? "#" + fragment : ""));
    }
  }

  const technologies = new Set(current.data.tech);
  const shared = candidates
    .filter(({ id }) => !seen.has(id))
    .map((article) => ({ article, count: article.data.tech.filter((id) => technologies.has(id)).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count
      || Number(a.article.data.section === current.data.section) - Number(b.article.data.section === current.data.section)
      || byId(a.article, b.article));
  return [...links, ...shared.map(({ article }) => toLink(article))].slice(0, 4);
}
