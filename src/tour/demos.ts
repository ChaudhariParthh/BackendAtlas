import type { Step } from "./steps";

type Preview = { target: HTMLElement; remove: () => void };

function removeIds(element: HTMLElement) {
  element.removeAttribute("id");
  element
    .querySelectorAll("[id]")
    .forEach((child) => child.removeAttribute("id"));
}

function roadmapPreview(tool: boolean): Preview | undefined {
  const original = document.querySelector<HTMLElement>("[data-roadmap]");
  if (!original) return;
  const copy = original.cloneNode(true) as HTMLElement;
  const panel = tool ? 2 : 1;
  const heading = copy.querySelector<HTMLElement>(`[data-panel="${panel}"] h2`);
  const sample = copy.querySelector<HTMLInputElement>(
    'input[name="application"][value="web"]',
  );
  if (!heading || !sample) return;
  const progress = copy.querySelector("#roadmap-progress-label");
  removeIds(copy);
  copy.removeAttribute("data-roadmap");
  copy.dataset.tourPreview = "roadmap";
  copy.inert = true;
  copy.hidden = false;
  copy.dataset.step = String(panel);
  copy.querySelectorAll<HTMLInputElement>("input").forEach((input) => {
    // Keep the sample radio group separate, even while the original is hidden.
    input.name = "tour-preview-" + input.name;
    input.checked = input === sample;
  });
  copy.querySelectorAll<HTMLElement>("[data-panel]").forEach((section) => {
    section.hidden = Number(section.dataset.panel) !== panel;
  });
  copy
    .querySelectorAll<HTMLElement>(
      "[data-side], [data-back], [data-checkpoint]",
    )
    .forEach((element) => {
      element.hidden = !tool;
    });
  copy.querySelector<HTMLElement>("[data-home]")!.hidden = tool;
  copy.querySelector<HTMLButtonElement>("[data-continue]")!.disabled = tool;
  copy.querySelectorAll("summary + p").forEach((text) => {
    text.textContent = "Sample selections for the tour.";
  });
  copy.querySelector<HTMLDetailsElement>(".summary details")!.open = true;
  copy
    .querySelectorAll("[data-summary=application], [data-application-caption]")
    .forEach((text) => {
      text.textContent = sample.dataset.label || "";
    });
  copy.querySelector("[data-summary=tool]")!.textContent = "Not selected";
  copy.querySelectorAll(".progress-track span").forEach((segment, index) => {
    segment.toggleAttribute("data-filled", index < panel);
  });
  if (progress) progress.textContent = `Step ${panel} of 5`;
  copy.querySelectorAll("[data-goto]").forEach((button) => {
    button.removeAttribute("aria-current");
  });
  copy
    .querySelector(`[data-goto="${panel}"]`)
    ?.setAttribute("aria-current", "step");
  const wasHidden = original.hidden;
  original.hidden = true;
  original.after(copy);
  return {
    target: heading,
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
  return demo === "roadmap-application" || demo === "roadmap-tool"
    ? roadmapPreview(demo === "roadmap-tool")
    : assistantPreview(demo === "ask-web");
}
