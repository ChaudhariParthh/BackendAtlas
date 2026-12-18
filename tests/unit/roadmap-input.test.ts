import { expect, test } from "vitest";
import { environmentDefaults, readRoadmapInput } from "../../src/lib/roadmap-input";
import { selectRoadmap } from "../../src/lib/roadmap";
import { publicSelections, validatedSelections } from "../../src/lib/roadmap-request";

function selections() {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    application: "web", tool: "cursor", frontend: "browser", language: "javascript",
    runtime: "python", version: "3.10.6", backend: "none", database: "none",
    integrations: "none", deployment: "single-host", storage: "persistent-local",
    browserOrigin: "same-origin", "cap-api": "on", apiStatus: "new",
    "cap-database": "on", databaseStatus: "new",
  })) data.set(key, value);
  return data;
}

test("existing storage and constraints keep the pilot from replacing an existing stack", () => {
  const data = selections();
  const pilot = selectRoadmap(readRoadmapInput(data));
  data.set("database", "postgresql");
  expect(selectRoadmap(readRoadmapInput(data))).not.toEqual(pilot);
  data.set("database", "none");
  data.set("constraints", "Must use managed storage");
  expect(selectRoadmap(readRoadmapInput(data))).not.toEqual(pilot);
});

test("default environment yields planning guidance and survives the enrichment payload", () => {
  const data = selections();
  for (const [key, value] of Object.entries(environmentDefaults)) data.set(key, value);
  data.delete("version");
  const input = readRoadmapInput(data);
  expect(input.environment).toMatchObject({
    frontend: { kind: "unknown" }, language: "unknown", runtime: { kind: "unknown" },
    backend: { kind: "none" }, database: { kind: "none" }, integrations: "none",
    deployment: "unknown", storage: "unknown", browserOrigin: "unknown",
  });
  expect(input.environment.runtime.version).toBeUndefined();
  expect(selectRoadmap(input).kind).toBe("planning");
  expect(validatedSelections(publicSelections(data))).toEqual(input);
});

test("ignore inactive details and require valid custom input and capability states", () => {
  const data = selections();
  data.set("runtime", "unknown");
  data.set("frontend", "none");
  data.set("integrationNames", "inactive");
  data.set("customRequirement", "inactive");
  const input = readRoadmapInput(data);
  expect(input.environment.runtime.version).toBeUndefined();
  expect(input.environment.language).toBeUndefined();
  expect(input.environment.browserOrigin).toBe("unknown");
  expect(input.environment.integrationNames).toBeUndefined();
  expect(input.customRequirement).toBeUndefined();
  data.set("cap-other", "on");
  data.set("otherStatus", "existing");
  data.set("customRequirement", "   ");
  expect(() => readRoadmapInput(data)).toThrow("customRequirement");
  data.set("customRequirement", "Export data");
  expect(readRoadmapInput(data).requirements.other).toBe("existing");
  data.set("apiStatus", "invalid");
  expect(() => readRoadmapInput(data)).toThrow("apiStatus");
});
