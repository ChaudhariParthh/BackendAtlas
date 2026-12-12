import { catalog } from "../lib/catalog";
import { getCollection } from "astro:content";

export type Source = {
  title: string;
  url: string;
  section: string;
  text: string;
  aliases?: string[];
  related?: string[];
  official?: string[];
  kind?: "official";
};

function describeEvidence(e: {
  claim: string;
  source: string;
  checked: string;
  status: string;
}) {
  return `${e.claim} [${e.status}; checked ${e.checked}; official source: ${e.source}]`;
}
const stop = new Set(
  "what where when which how with from about that this those these does have should could would tell more some can the and for are you its them they one ones use using need want please explain difference compare versus".split(
    " ",
  ),
);
const words = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9]+(?:[+#]+|\.[a-z0-9]+)?/g) || [])
    .map((word) => word.replace(/(?<=[^sui])s$/, ""))
    .filter((word) => word.length > 1 && !stop.has(word));

export async function buildKnowledge(): Promise<Source[]> {
  const [{ tech, cats, articles, category }, notes] = await Promise.all([
    catalog(),
    getCollection("notes"),
  ]);
  const sources: Source[] = [];
  function add(
    title: string,
    url: string,
    section: string,
    body: string,
    metadata: Pick<Source, "aliases" | "related" | "official"> = {},
  ) {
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
          ...metadata,
        });
    }
  }
  for (const t of tech) {
    const url = "/technologies/" + t.id + "/";
    const note = notes.find((n) => n.id === t.id);
    const metadata = {
      aliases: [t.id, ...t.data.aliases],
      related: [
        category(t.data.category),
        ...t.data.subcategories,
        ...t.data.compatible,
        ...t.data.alternatives,
      ],
    };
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
        "Frameworks: " + (t.data.frameworks.join(", ") || "Unknown"),
        "Record reviewed: " + t.data.verified,
        "Compatible: " + t.data.compatible.join(", "),
        "Alternatives: " + t.data.alternatives.join(", "),
        ...Object.values(t.data.alternativeContext),
        "Official website: " + t.data.website,
        "Documentation: " + t.data.docs,
        ...(t.data.repo ? ["Repository: " + t.data.repo] : []),
        "Record sources: " + t.data.sources.join(", "),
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
      { ...metadata, official: [t.data.docs, ...t.data.sources] },
    );
    add(
      t.data.name,
      url,
      "Releases and runtime",
      [
        ...t.data.releases.map(
          (r) =>
            `${r.channel} version ${r.version}: ${describeEvidence(r.evidence)}`,
        ),
        t.data.runtime
          ? describeEvidence(t.data.runtime)
          : "Runtime requirements: unknown",
        ...t.data.compatible.map((id) => {
          const fact = t.data.compatibility[id];
          return `${id} compatibility: ${fact ? describeEvidence(fact) : "Integration details unverified"}`;
        }),
      ].join("\n"),
      {
        ...metadata,
        official: [
          ...t.data.releases.map((r) => r.evidence.source),
          ...(t.data.runtime ? [t.data.runtime.source] : []),
          ...Object.values(t.data.compatibility).map((fact) => fact.source),
        ],
      },
    );
    for (const o of t.data.offerings) {
      add(
        t.data.name,
        url,
        o.name + " offering evidence",
        [
          o.name,
          o.license,
          o.pricing,
          o.limitation ?? "",
          ...o.evidence.map(describeEvidence),
        ].join("\n"),
        { ...metadata, official: o.evidence.map((fact) => fact.source) },
      );
    }
    if (note?.data.example || note?.data.prerequisites) {
      const example = note.data.example;
      add(
        t.data.name,
        url,
        "Implementation prerequisites and test baseline",
        [
          "Prerequisites: " + (note.data.prerequisites ?? "Unknown"),
          example
            ? `Example versions: ${example.versions}. Status: ${example.status}. ${example.checked ? "Checked " + example.checked + ". " : ""}${example.details}`
            : "Example verification: unknown",
        ].join("\n"),
        metadata,
      );
    }
    add(t.data.name, url, "Implementation notes", note?.body || "", {
      ...metadata,
      official: [t.data.docs],
    });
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
      [
        a.data.summary,
        "Versions: " + (a.data.version ?? "Unknown"),
        "Prerequisites: " + (a.data.requires ?? "Unspecified"),
        "Record reviewed: " + (a.data.verified ?? "Unknown"),
        ...(a.data.example
          ? [
              `Example versions: ${a.data.example.versions}. Status: ${a.data.example.status}. ${a.data.example.checked ? "Checked " + a.data.example.checked + ". " : ""}${a.data.example.details}`,
            ]
          : []),
        "Official sources: " + (a.data.sources.join(", ") || "Unspecified"),
        a.body || "",
      ].join("\n"),
      { related: a.data.tech, official: a.data.sources },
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
  const query = new Set(words(question));
  const followUp =
    /\b(it|its|they|them|those|that|this|former|latter|same|what about|which one)\b/i.test(
      question,
    ) || query.size <= 2;
  const context = new Set(followUp ? words(previous).slice(0, 32) : []);
  const expansions = [
    ["beginner", "getting started", "installation", "prerequisites"],
    ["license", "licensing", "legal"],
    ["cost", "pricing", "free tier"],
    ["requirements", "runtime", "compatibility", "prerequisites"],
    ["release", "version", "stable", "prerelease"],
  ];
  const expanded = new Set(
    expansions.flatMap((group) => {
      const tokens = group.flatMap(words);
      return tokens.some((term) => query.has(term)) ? tokens : [];
    }),
  );
  const current = sources.find((source) => source.url === page);
  const currentPageQuestion =
    !!current && /\b(this|here|current)\b/i.test(question);
  const count = (terms: Set<string>, target: Set<string>) =>
    [...terms].filter((term) => target.has(term)).length;
  const ranked = sources
    .map((source) => {
      const names = new Set(
        words([source.title, ...(source.aliases ?? [])].join(" ")),
      );
      const headings = new Set(words(source.section));
      const body = new Set(words(source.text));
      const relations = new Set(words(source.related?.join(" ") ?? ""));
      const direct =
        count(query, names) * 7 +
        count(query, headings) * 3 +
        count(query, body) * 1.4 +
        count(query, relations) * 0.8;
      const contextual =
        count(context, names) * 3 + count(context, relations) * 0.4;
      const local = source.url === page && currentPageQuestion ? 5 : 0;
      return {
        source,
        score:
          direct +
          contextual +
          local +
          (direct || contextual || local ? count(expanded, headings) * 1.5 : 0),
      };
    })
    .filter(({ score }) => score >= 1.4)
    .sort((a, b) => b.score - a.score);
  const selected: Source[] = [];
  for (const { source } of ranked) {
    if (selected.filter((entry) => entry.url === source.url).length >= 3)
      continue;
    selected.push(source);
    if (selected.length === 7) break;
  }
  const official: Source[] = [];
  for (const source of selected) {
    for (const url of source.official ?? []) {
      if (
        !/^https:\/\//i.test(url) ||
        official.some((entry) => entry.url === url)
      )
        continue;
      official.push({
        title: source.title,
        section: "Official reference listed by BackendAtlas",
        url,
        kind: "official",
        text:
          "Official reference listed for " +
          source.section +
          ". Its live contents were not fetched. Cite the Atlas excerpt for the recorded claim.",
      });
      if (official.length === 4) return [...selected, ...official];
    }
  }
  return [...selected, ...official];
}
