import { test, expect } from "vitest";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
function records(folder: string) {
  return readdirSync("content/" + folder).map((f) => ({
    id: f.replace(/\.yaml$/, ""),
    ...parse(readFileSync("content/" + folder + "/" + f, "utf8")),
  }));
}
const tech = records("technologies"),
  cats = records("taxonomy");
test("stable IDs and taxonomy", () => {
  expect(cats.length).toBeGreaterThanOrEqual(30);
  for (const group of [cats, tech])
    expect(new Set(group.map((t) => t.id.toLowerCase())).size).toBe(
      group.length,
    );
  for (const c of cats) {
    let current = c;
    const seen = new Set();
    while (current.parent) {
      expect(seen.has(current.id)).toBe(false);
      seen.add(current.id);
      current = cats.find((x) => x.id === current.parent);
      expect(current).toBeDefined();
    }
  }
});
test.each(tech)(
  "$name has resolvable relationships, notes and official evidence",
  (t) => {
    expect(cats.some((c) => c.id === t.category)).toBe(true);
    for (const id of [...t.alternatives, ...t.compatible])
      expect(tech.some((r) => r.id === id)).toBe(true);
    expect(existsSync("content/notes/" + t.id + ".md")).toBe(true);
    expect(t.sources).toContain(t.docs);
    expect(Date.parse(t.verified)).toBeLessThanOrEqual(Date.now() + 86400000);
    expect(
      t.releases.filter(
        (release: { channel: string }) => release.channel === "stable",
      ),
    ).toHaveLength(1);
    expect(
      Object.keys(t.compatibility ?? {}).every((id) =>
        t.compatible.includes(id),
      ),
    ).toBe(true);
    expect(
      t.offerings.every(
        (offering: { evidence: unknown[] }) => offering.evidence.length > 0,
      ),
    ).toBe(true);
  },
);
