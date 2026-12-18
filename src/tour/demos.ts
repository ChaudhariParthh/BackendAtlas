import type { Step } from "./steps";
import { readRoadmapInput, syncEnvironmentIcons } from "../lib/roadmap-input";
import { roadmapResults } from "../scripts/roadmap-results";

type Preview = { target: HTMLElement; remove: () => void };

function removeIds(element: HTMLElement) {
  element.removeAttribute("id");
  element
    .querySelectorAll("[id]")
    .forEach((child) => child.removeAttribute("id"));
}

type Demo = NonNullable<Step["demo"]>;
type RoadmapDemo = Extract<Demo, `roadmap-${string}`>;
const panels: Record<RoadmapDemo, number> = {
  "roadmap-application": 1, "roadmap-tool": 2, "roadmap-environment": 3,
  "roadmap-capabilities": 4, "roadmap-results": 5, "roadmap-prompts": 5,
  "roadmap-verification": 5, "roadmap-enrichment": 5,
};

function roadmapPreview(demo: RoadmapDemo): Preview | undefined {
  const original = document.querySelector<HTMLElement>("[data-roadmap]");
  if (!original) return;
  const copy = original.cloneNode(true) as HTMLElement;
  const panel = panels[demo];
  const heading = copy.querySelector<HTMLElement>(`[data-panel="${panel}"] h2`);
  const sample = copy.querySelector<HTMLInputElement>(
    'input[name="application"][value="web"]',
  );
  if (!heading || !sample) return;
  const progress = copy.querySelector("#roadmap-progress-label");
  copy.removeAttribute("data-roadmap");
  copy.dataset.tourPreview = "roadmap";
  copy.inert = true;
  copy.hidden = false;
  copy.dataset.step = String(panel);
  copy.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
    // Keep the sample radio group separate, even while the original is hidden.
    input.name = "tour-preview-" + input.name;
    if (input.matches("[type=radio], [type=checkbox]")) input.checked = false;
    else input.value = "";
  });
  copy.querySelectorAll("select").forEach(select => { select.selectedIndex = 0; });
  copy.querySelectorAll<HTMLElement>("[data-when]").forEach(field => { field.hidden = true; });
  sample.checked = true;
  if (panel >= 3) {
    const selections: Record<string, string> = {
      tool: "cursor", frontend: "browser", language: "javascript", runtime: "python",
      version: "3.10.6", backend: "none", database: "none", integrations: "none",
      deployment: "local", storage: "persistent-local", browserOrigin: "same-origin",
      "cap-api": "on", "cap-database": "on", apiStatus: "new", databaseStatus: "new",
    };
    const form = new FormData();
    form.set("application", "web");
    for (const [name, value] of Object.entries(selections)) {
      form.set(name, value);
      copy.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
        `[name="tour-preview-${name}"], select[name="${name}"]`,
      ).forEach(control => {
        if (control instanceof HTMLInputElement && ["radio", "checkbox"].includes(control.type))
          control.checked = control.value === value;
        else control.value = value;
      });
    }
    const show = (selector: string) => {
      const element = copy.querySelector<HTMLElement>(selector)!;
      element.hidden = false;
      const control = element.matches("select") ? element : element.querySelector("input, select");
      control?.removeAttribute("disabled");
    };
    syncEnvironmentIcons(copy);
    copy.querySelectorAll<HTMLElement>('[data-when="frontend:!none"]').forEach(field => {
      field.hidden = false;
      field.querySelector("select")?.removeAttribute("disabled");
    });
    for (const selector of ['[data-when="runtime:!unknown"]', '[name=apiStatus]', '[name=databaseStatus]']) show(selector);
    copy.querySelector("[data-summary=tool]")!.textContent = "Cursor";
    copy.querySelector("[data-summary=environment]")!.textContent = "Plain browser · Python 3.10.6 · Local";
    copy.querySelector("[data-summary=requirements]")!.textContent = panel >= 4 ? "New API and database" : "Not selected";
    if (panel === 5) {
      const results = roadmapResults(copy, () => {}, true);
      results.generate(readRoadmapInput(form), form);
      results.showView(demo === "roadmap-prompts" ? 1 : demo === "roadmap-verification" ? 2 : 0);
      if (demo === "roadmap-results") copy.querySelector<HTMLDetailsElement>(".results details")!.open = true;
      copy.querySelector("[data-ai-status]")!.textContent = "Optional free-provider suggestions. No request in this preview.";
    }
  } else {
    for (const key of ["tool", "environment", "requirements"])
      copy.querySelector(`[data-summary=${key}]`)!.textContent = "Not selected";
  }
  copy.querySelectorAll<HTMLElement>("[data-panel]").forEach((section) => {
    section.hidden = Number(section.dataset.panel) !== panel;
  });
  copy
    .querySelectorAll<HTMLElement>(
      "[data-side], [data-back]",
    )
    .forEach((element) => {
      element.hidden = panel === 1;
    });
  copy.querySelector<HTMLElement>("[data-home]")!.hidden = panel !== 1;
  copy.querySelector<HTMLElement>(".controls")!.hidden = panel === 5;
  copy.querySelector<HTMLElement>(".progress")!.hidden = panel === 5;
  copy.querySelector<HTMLButtonElement>("[data-continue]")!.disabled = panel === 2;
  copy.querySelectorAll("summary + p").forEach((text) => {
    text.textContent = "Sample selections for the tour.";
  });
  copy.querySelector<HTMLDetailsElement>(".summary details")!.open = true;
  copy
    .querySelectorAll("[data-summary=application], [data-application-caption]")
    .forEach((text) => {
      text.textContent = sample.dataset.label || "";
    });
  copy.querySelectorAll(".progress-track span").forEach((segment, index) => {
    segment.toggleAttribute("data-filled", index < panel);
  });
  if (progress) progress.textContent = `Step ${panel} of 5`;
  copy.querySelectorAll<HTMLElement>("[data-goto]").forEach((button) => {
    button.removeAttribute("aria-current");
    button.toggleAttribute("data-complete", Number(button.dataset.goto) < panel);
  });
  copy
    .querySelector(`[data-goto="${panel}"]`)
    ?.setAttribute("aria-current", "step");
  const wasHidden = original.hidden;
  const target = demo === "roadmap-enrichment" ? copy.querySelector<HTMLElement>("[data-enrich]")! :
    demo === "roadmap-prompts" || demo === "roadmap-verification" ?
      copy.querySelector<HTMLElement>("[role=tab][aria-selected=true]")! : heading;
  removeIds(copy);
  original.hidden = true;
  original.after(copy);
  return {
    target,
    remove: () => {
      copy.remove();
      original.hidden = wasHidden;
    },
  };
}

function assistantPreview(web: boolean): Preview | undefined {
  const original = document.querySelector("#ask-panel");
  const header = original?.querySelector(".ask-head")?.cloneNode(true) as
    HTMLElement | undefined;
  const modes = original?.querySelector(".ask-modes")?.cloneNode(true) as
    HTMLElement | undefined;
  if (!header || !modes) return;
  removeIds(header);
  header.querySelectorAll("button").forEach((button) => button.remove());
  header.querySelector("small")!.textContent = "Tour preview";
  modes.querySelectorAll<HTMLElement>("[data-mode]").forEach((tab) => {
    tab.setAttribute(
      "aria-pressed",
      String(tab.dataset.mode === (web ? "web" : "atlas")),
    );
  });
  const preview = document.createElement("div");
  preview.className = "tour-ask-preview";
  preview.dataset.tourPreview = "assistant";
  preview.inert = true;
  const example = document.createElement("p");
  example.className = "ask-scroll";
  example.textContent = web
    ? "Live web research is unavailable."
    : "Example source: SQLite · BackendAtlas technology profile";
  preview.append(header, modes, example);
  document.body.append(preview);
  return { target: preview, remove: () => preview.remove() };
}

export function createPreview(demo: NonNullable<Step["demo"]>) {
  return demo in panels
    ? roadmapPreview(demo as RoadmapDemo)
    : assistantPreview(demo === "ask-web");
}
