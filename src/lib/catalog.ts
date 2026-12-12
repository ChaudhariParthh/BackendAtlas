import { getCollection } from "astro:content";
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
    if (
      ![t.data.category, ...t.data.subcategories].every((id) =>
        categoryIds.has(id),
      ) ||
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
  for (const a of articles)
    if (a.data.tech.some((id) => !technologyIds.has(id)))
      throw Error("Unknown technology in " + a.id);
  return { tech, cats, articles, category };
}
