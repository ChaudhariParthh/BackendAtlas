import { catalog } from "../lib/catalog";
import { getCollection } from "astro:content";
import { evidenceLimits, referenceQuestions } from "./references";

import type { Source } from "./retrieval";
export { retrieve, type Source } from "./retrieval";

export const referenceSources: Source[] = referenceQuestions.map((entry) => ({
  referenceId: entry.id,
  title: entry.question,
  url: entry.source,
  section: entry.intent,
  aliases: [...entry.aliases, ...entry.variants],
  text: entry.answer + "\nEvidence scope: " + evidenceLimits[entry.evidence],
}));

function describeEvidence(e: {
  claim: string;
  source: string;
  checked: string;
  status: string;
}) {
  return `${e.claim} [${e.status}; checked ${e.checked}; official source: ${e.source}]`;
}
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
      if (match) heading = match[1].replace(/<[^>]+>/g, "").trim();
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
  return [...sources, ...referenceSources];
}
