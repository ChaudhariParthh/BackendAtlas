export interface FencedCodeBlock {
  language: string;
  code: string;
}

/** Extract fenced examples from Markdown regardless of Windows or Unix line endings. */
export function extractFencedCodeBlocks(markdown: string): FencedCodeBlock[] {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  return Array.from(
    normalized.matchAll(/```(\w+)\n([\s\S]*?)```/g),
    ([, language, code]) => ({ language, code: code.trimEnd() }),
  );
}
