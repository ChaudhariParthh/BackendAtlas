import { getCollection } from "astro:content";

type ArticleRouteEntry = {
  id: string;
  data: { section: string };
  filePath?: string;
};

const articleIdPattern =
  /^(guides|stacks|fundamentals|project)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export function articleRoute(article: ArticleRouteEntry) {
  const match = articleIdPattern.exec(article.id);
  if (!match || match[0] !== article.id)
    throw new Error(`Invalid article ID "${article.id}": expected section/lowercase-kebab-case`);
  const [, section, id] = match;
  if (section !== article.data.section)
    throw new Error(`Article "${article.id}" does not match frontmatter section "${article.data.section}"`);
  return { params: { section, id }, href: `/${article.id}/` };
}

export function validateArticleRoutes(
  articles: readonly ArticleRouteEntry[],
  sourcePaths: readonly string[],
) {
  const sources = new Map<string, string>();
  for (const path of sourcePaths) {
    const source = path.replaceAll("\\", "/");
    const id = source.replace(/\.(md|mdx)$/i, "");
    if (!articleIdPattern.test(id))
      throw new Error(`Invalid article source "${source}": expected section/lowercase-kebab-case.md or .mdx`);
    const previous = sources.get(id);
    if (previous)
      throw new Error(`Article sources collide at /${id}/: "${previous}" and "${source}"`);
    sources.set(id, source);
  }

  const routes = new Set<string>();
  for (const article of articles) {
    const { href } = articleRoute(article);
    if (routes.has(href)) throw new Error(`Duplicate canonical article route: ${href}`);
    routes.add(href);
    const source = sources.get(article.id);
    if (!source || article.filePath?.replaceAll("\\", "/") !== `content/articles/${source}`)
      throw new Error(`Article "${article.id}" does not match its source path "${article.filePath}"`);
    sources.delete(article.id);
  }
  if (sources.size)
    throw new Error(`Article source did not load at its canonical ID: ${[...sources.values()].join(", ")}`);
}

export async function catalog() {
  const [tech, cats, articles] = await Promise.all([
    getCollection("technologies"),
    getCollection("taxonomy"),
    getCollection("articles"),
  ]);
  tech.sort((a, b) => a.data.name.localeCompare(b.data.name));
  cats.sort((a, b) => a.data.order - b.data.order);
  const category = (id: string) =>
    cats.find((c) => c.id === id)?.data.name ?? id;
  const technologyIds = new Set(tech.map((t) => t.id));
  const categoryIds = new Set(cats.map((c) => c.id));
  for (const t of tech) {
    const categories = [t.data.category, ...t.data.subcategories];
    for (const [kind, targets] of [
      ["category", categories],
      ["compatible", t.data.compatible],
      ["alternatives", t.data.alternatives],
    ] as const) {
      if (new Set(targets).size !== targets.length)
        throw Error(`Duplicate ${kind} relationship in ${t.id}`);
      if (kind !== "category" && targets.includes(t.id))
        throw Error(`Self-referencing ${kind} relationship in ${t.id}`);
    }
    if (
      !categories.every((id) => categoryIds.has(id)) ||
      [...t.data.compatible, ...t.data.alternatives].some(
        (id) => !technologyIds.has(id),
      ) ||
      Object.keys(t.data.compatibility).some(
        (id) => !t.data.compatible.includes(id),
      ) ||
      Object.keys(t.data.alternativeContext).some(
        (id) => !t.data.alternatives.includes(id),
      )
    )
      throw Error("Invalid relationship: " + t.id);
  }
  for (const a of articles) {
    if (new Set(a.data.tech).size !== a.data.tech.length)
      throw Error(`Duplicate technology relationship in ${a.id}`);
    if (a.data.tech.some((id) => !technologyIds.has(id)))
      throw Error("Unknown technology in " + a.id);
  }
  return { tech, cats, articles, category };
}
