import { catalog } from "../lib/catalog";
import { getCollection } from "astro:content";

export type Source = {
  title: string;
  url: string;
  section: string;
  text: string;
};
const stop = new Set(
  "what where when which how with from about that this does have should could would tell more some can the and for are you its".split(
    " ",
  ),
);
const words = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]+/g) || [])
    .map((word) => word.replace(/s$/, ""))
    .filter((word) => word.length > 1 && !stop.has(word));

export async function buildKnowledge(): Promise<Source[]> {
  const [{ tech, cats, articles, category }, notes] = await Promise.all([
    catalog(),
    getCollection("notes"),
  ]);
  const sources: Source[] = [];
  function add(title: string, url: string, section: string, body: string) {
    let heading = section;
    for (const part of body.split(/\n(?=#{1,4} )/)) {
      const match = part.match(/^#{1,4} (.+)\n/);
      if (match) heading = match[1];
      const cleaned = part.replace(/!\[[^\]]*\]\([^)]+\)/g, "").trim();
      for (let offset = 0; offset < cleaned.length; offset += 1050)
        sources.push({
          title,
          url,
          section: heading,
          text: cleaned.slice(offset, offset + 1200),
        });
    }
  }
  for (const t of tech) {
    const url = "/technologies/" + t.id + "/";
    add(
      t.data.name,
      url,
      category(t.data.category),
      [
        t.data.summary,
        t.data.useCase,
        t.data.feature,
        t.data.limitation,
        t.data.rationale,
        t.data.difficulty,
        t.data.language,
        "Compatible: " + t.data.compatible.join(", "),
        "Alternatives: " + t.data.alternatives.join(", "),
        ...t.data.offerings.map((o) =>
          [
            o.name,
            o.license,
            o.deployment,
            o.pricing,
            "Free tier: " + o.freeTier,
            "Self-hosting: " + o.selfHost,
          ].join(" · "),
        ),
      ].join("\n"),
    );
    add(
      t.data.name,
      url,
      "Implementation notes",
      notes.find((n) => n.id === t.id)?.body || "",
    );
  }
  for (const c of cats)
    add(
      c.data.name,
      "/categories/" + c.id + "/",
      "Category",
      c.data.description +
        " " +
        tech
          .filter((t) => t.data.category === c.id)
          .map((t) => t.data.name)
          .join(", "),
    );
  for (const a of articles)
    add(
      a.data.title,
      "/" + a.id + "/",
      a.data.topic,
      a.data.summary + "\n" + (a.body || ""),
    );
  add(
    "Compare technologies",
    "/compare/",
    "Comparison",
    "Compare technologies side by side by purpose, features, license, pricing, deployment, compatibility and limitations. Choose offerings with checkboxes.",
  );
  return sources;
}

export function retrieve(
  sources: Source[],
  question: string,
  page: string,
  previous: string,
) {
  const terms = [...new Set(words(question))];
  const follow = [...new Set(words(previous))].slice(0, 24);
  return sources
    .map((source) => {
      const title = new Set(words(source.title + " " + source.section));
      const body = new Set(words(source.text));
      const score = terms.reduce(
        (n, t) => n + (title.has(t) ? 4 : body.has(t) ? 1.4 : 0),
        0,
      );
      return {
        source,
        score:
          score +
          follow.reduce(
            (n, t) => n + (title.has(t) || body.has(t) ? 0.45 : 0),
            0,
          ) +
          (source.url === page ? 3 : 0),
      };
    })
    .filter((x) => x.score >= 1.4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 7)
    .map((x) => x.source);
}
