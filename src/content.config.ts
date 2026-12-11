import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
const load = (base: string, pattern: string) =>
  glob({ base: "./content/" + base, pattern });
const str = z.string().min(1),
  ids = z.array(str),
  url = z.url();
const fact = z.enum(["Yes", "No", "Unknown", "Not applicable"]);
const offerings = z
  .array(
    z.object({
      name: str,
      license: str,
      openSource: fact,
      freeTier: fact,
      selfHost: fact,
      deployment: str,
      pricing: str,
      source: url.optional(),
    }),
  )
  .min(1);
export const collections = {
  taxonomy: defineCollection({
    loader: load("taxonomy", "*.yaml"),
    schema: z.object({
      name: str,
      description: str,
      order: z.number(),
      parent: str.optional(),
    }),
  }),
  technologies: defineCollection({
    loader: load("technologies", "*.yaml"),
    schema: z.object({
      name: str,
      summary: str,
      aliases: ids,
      logo: z.object({ file: str, source: url }).optional(),
      category: str,
      subcategories: ids.default([]),
      useCase: str,
      feature: str,
      language: str,
      frameworks: ids,
      difficulty: str,
      rationale: str,
      offerings,
      limitation: str,
      website: url,
      docs: url,
      repo: url.optional(),
      sources: z.array(url).min(1),
      verified: z.iso.date(),
      alternatives: ids,
      compatible: ids,
    }),
  }),
  notes: defineCollection({
    loader: load("notes", "*.md"),
    schema: z.object({ title: str }),
  }),
  articles: defineCollection({
    loader: load("articles", "**/*.{md,mdx}"),
    schema: z.object({
      title: str,
      summary: str,
      section: z.enum(["guides", "stacks", "fundamentals", "project"]),
      topic: str,
      tech: ids.default([]),
      requires: str.optional(),
      version: str.optional(),
      difficulty: str.optional(),
      verified: str.optional(),
      sources: z.array(url).default([]),
    }),
  }),
};
