export function normalizeSearch(value: string): string {
  return value.normalize("NFKD").toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function searchTokens(query: string): string[] {
  return normalizeSearch(query).split(" ").filter(Boolean);
}

export function matchesSearch(index: string, tokens: readonly string[]): boolean {
  return tokens.every((token) => index.includes(token));
}
