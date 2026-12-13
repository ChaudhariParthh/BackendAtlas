export const evidenceLimits = {
  "tested-example": "Atlas tested the cited exercise in its recorded environment. The user's application and adaptations require separate verification.",
  documented: "The linked Atlas page documents the concept or integration. This reference does not establish an execution result for the proposed setup.",
  "unverified-example": "The linked example was reviewed but its live PostgreSQL execution remains unverified by Atlas.",
  supplementary: "The Atlas link supports the underlying pattern. Tool-specific, project-specific, and uncatalogued guidance is supplementary and requires independent verification.",
};

type ReferenceQuestion = {
  id: number;
  category: string;
  question: string;
  intent: string;
  aliases: string[];
  variants: string[];
  source: string;
  evidence: keyof typeof evidenceLimits;
  answer: string;
};

// Additional Git-tracked question sets enter the same build and runtime index.
export const referenceQuestions = Object.values(
  import.meta.glob<ReferenceQuestion[]>("../../content/assistant/*.json", {
    eager: true,
    import: "default",
  }),
).flat();
