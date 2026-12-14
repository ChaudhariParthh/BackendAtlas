import { capabilities } from "./roadmap";
import { fields, readRoadmapInput } from "./roadmap-input";

// Free text stays in the local plan, including names supplied under Other.
export function publicSelections(form: FormData) {
  const entries: Record<string, string> = {};
  for (const key of ["application", "tool", ...Object.keys(fields), "version"]) {
    const value = form.get(key);
    if (value) entries[key] = String(value);
  }
  if (String(form.get("constraints") ?? "").trim()) entries.constraints = "present";
  for (const id of capabilities) {
    if (!form.has("cap-" + id)) continue;
    entries["cap-" + id] = "on";
    entries[id + "Status"] = String(form.get(id + "Status"));
  }
  return entries;
}

export function validatedSelections(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw Error("Invalid project");
  const form = new FormData();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value !== "string" || value.length > 32) throw Error("Invalid value");
    form.set(key, value);
  }
  const allowed = publicSelections(form);
  if (Object.keys(allowed).length !== Object.keys(raw).length ||
      Object.entries(allowed).some(([key, value]) => value !== form.get(key)))
    throw Error("Unexpected selection");
  for (const key of Object.keys(fields)) {
    if (form.get(key) === "other") form.set(key + "Name", "Unspecified");
  }
  if (form.has("cap-other")) form.set("customRequirement", "Private requirement");
  if (form.has("constraints")) form.set("constraints", "Private constraints");
  return readRoadmapInput(form);
}

export type Enrichment = {
  id: string;
  implementation: string;
  configure: string;
  prompt: string;
  verify: string;
  troubleshoot: string;
  sources: { title: string; url: string }[];
};
export type RoadmapAdvice = { architecture: string; tradeoffs: string; security: string; steps: Enrichment[] };
