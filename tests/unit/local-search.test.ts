import { expect, test } from "vitest";
import { matchesSearch, normalizeSearch, searchTokens } from "../../src/lib/local-search";

test("local search normalizes case, punctuation and accents and requires every query token", () => {
  const index = normalizeSearch("Read SQLite records from Pýthon");
  for (const query of ["SQLite", "SQLite Python", "python—SQLITE", "  "]) {
    expect(matchesSearch(index, searchTokens(query))).toBe(true);
  }
  expect(matchesSearch(index, searchTokens("SQLite missing"))).toBe(false);
});
