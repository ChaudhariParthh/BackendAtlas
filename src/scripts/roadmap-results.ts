import { buildRoadmap, retainProgress, type Roadmap } from "../lib/roadmap-guidance";
import type { RoadmapInput } from "../lib/roadmap";
import { publicSelections, type RoadmapAdvice } from "../lib/roadmap-request";

const labels = { "tested-within-scope": "Tested in example", documented: "Documented", planning: "Planning" };
type Step = Roadmap["steps"][number];

export function roadmapResults(root: HTMLElement, modify: () => void, preview = false) {
  const section = root.querySelector<HTMLElement>(".results")!;
  const template = section.querySelector("template")!.content;
  const links: Record<string, { title: string; href: string }> = JSON.parse(section.dataset.links!);
  const panel = section.querySelector<HTMLElement>("[role=tabpanel]")!;
  const tabs = Array.from(section.querySelectorAll<HTMLButtonElement>("[role=tab]"));
  const next = section.querySelector<HTMLButtonElement>("[data-complete-next]")!;
  let plan: Roadmap;
  let completed = new Map<string, string>();
  let view = 0;
  let context = "";
  const enrich = section.querySelector<HTMLButtonElement>("[data-enrich]")!;
  const status = section.querySelector<HTMLElement>("[data-ai-status]")!;
  const overview = section.querySelector<HTMLElement>("[data-ai-overview]")!;
  const disclosure = status.textContent!;
  let active: AbortController | undefined;
  let advice: RoadmapAdvice | undefined;
  let selections: Record<string, string>;
  let fingerprint = "";

  function progress() {
    const total = plan.steps.length;
    const current = plan.steps.find(step => !completed.has(step.id));
    section.querySelector("[data-count]")!.textContent = `${completed.size} / ${total} confirmed · ${Math.round(completed.size / total * 100)}%`;
    const meter = section.querySelector("progress")!;
    meter.max = total;
    meter.value = completed.size;
    next.hidden = view !== 0 || !current;
    next.title = current ? "Confirm: " + current.title : "";
    next.setAttribute("aria-label", current ? "Mark as Complete: " + current.title : "All confirmed");
    panel.querySelectorAll("details").forEach((card, i) => {
      const step = plan.steps[i];
      const done = completed.has(step.id);
      card.toggleAttribute("data-current", step === current);
      card.toggleAttribute("data-done", done);
      card.querySelector(".number")!.textContent = done ? "✓" : String(i + 1);
      const toggle = card.querySelector<HTMLButtonElement>("[data-confirm]");
      if (toggle) {
        toggle.disabled = !step.prerequisites.every(id => completed.has(id));
        toggle.textContent = done ? "Undo completion" : toggle.disabled ? "Confirm prerequisites first" : "Mark as Complete";
      }
    });
  }

  function toggle(step: Step) {
    if (completed.has(step.id)) completed.delete(step.id);
    else completed.set(step.id, step.signature);
    completed = retainProgress(plan, completed);
    progress();
  }

  function resources(parent: HTMLElement, step: Step) {
    for (const ref of step.resources) {
      const article = links[ref.articleId];
      const a = document.createElement("a");
      a.href = article.href + (ref.fragment ? "#" + ref.fragment : "");
      a.textContent = article.title + (ref.fragment ? " · " + ref.fragment.replaceAll("-", " ") : "");
      parent.append(a);
    }
    if (!step.resources.length) paragraph(parent, "Evidence", "No dedicated Atlas source. Confirm the contract in the official documentation for your chosen service.");
  }

  function paragraph(parent: HTMLElement, label: string, text: string) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = label + ". ";
    p.append(strong, text);
    parent.append(p);
  }

  function prompt(parent: HTMLElement, step: Step) {
    const pre = document.createElement("pre");
    pre.textContent = context + "\n" + step.prompt;
    const addition = advice?.steps.find(item => item.id === step.id);
    if (addition) pre.textContent += "\nSupplementary AI suggestion (check against the plan): " + addition.prompt;
    const copy = template.querySelector("button")!.cloneNode(true) as HTMLButtonElement;
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pre.textContent!);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Select and copy the text above";
      }
    });
    parent.append(pre, copy);
  }

  function render(index: number) {
    view = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(index === i));
      tab.tabIndex = index === i ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", tabs[index].id);
    panel.replaceChildren();
    plan.steps.forEach((step, i) => {
      const card = template.querySelector("details")!.cloneNode(true) as HTMLDetailsElement;
      card.dataset.id = step.id;
      card.querySelector("strong")!.textContent = step.title;
      card.querySelector("small")!.textContent = step.purpose;
      card.querySelector(".badge")!.textContent = labels[step.evidence];
      const body = card.querySelector<HTMLElement>(".body")!;
      if (index === 0) {
        const names = step.prerequisites.map(id => plan.steps.find(s => s.id === id)!.title);
        paragraph(body, "Prerequisites", names.join(" · ") || "Confirm your project details and baseline tests.");
        paragraph(body, "Where it fits", step.boundary);
        if (step.guidance) paragraph(body, "Project fit", step.guidance);
        paragraph(body, "Implementation", step.action);
        paragraph(body, "Configure manually", step.manual);
      }
      if (index === 0 || index === 2) {
        paragraph(body, "Verify", step.verify);
        paragraph(body, "Troubleshoot", step.diagnose);
      }
      const extra = advice?.steps[i];
      if (extra && index === 0) {
        paragraph(body, "AI integration suggestion", extra.implementation);
        paragraph(body, "AI configuration suggestion", extra.configure);
      }
      if (extra && (index === 0 || index === 2)) {
        paragraph(body, "AI check to review", extra.verify);
        paragraph(body, "AI diagnostic suggestion", extra.troubleshoot);
      }
      if (index === 0 || index === 3) {
        resources(body, step);
        if (extra?.sources.length) {
          paragraph(body, "Atlas excerpts used by AI", "Check the source for its original scope.");
          for (const source of extra.sources) {
            const link = document.createElement("a");
            link.href = source.url;
            link.textContent = source.title;
            body.append(link);
          }
        }
      }
      if (index === 0 || index === 1) prompt(body, step);
      if (index === 0 || index === 2) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.confirm = "";
        button.addEventListener("click", () => toggle(step));
        body.append(button);
      }
      card.open = index !== 0 && i === 0;
      panel.append(card);
    });
    progress();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => render(i));
    tab.addEventListener("keydown", event => {
      const keys: Record<string, number> = { Home: 0, End: tabs.length - 1, ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const target = keys[event.key];
      tabs[target].focus();
      render(target);
    });
  });
  next.addEventListener("click", () => {
    const step = plan.steps.find(item => !completed.has(item.id));
    if (step) toggle(step);
    if (next.hidden) tabs[0].focus();
  });
  section.querySelector("[data-modify]")!.addEventListener("click", modify);
  function leave() {
    if (!active) return;
    active.abort();
    active = undefined;
    enrich.textContent = "Enrich with AI";
    status.textContent = "Cancelled. A submitted request may still count toward your quota.";
  }
  if (!preview) window.addEventListener("pagehide", leave);
  enrich.addEventListener("click", async () => {
    if (preview) return;
    if (active) return leave();
    if (advice) return;
    const request = new AbortController();
    active = request;
    enrich.textContent = "Cancel enrichment";
    status.textContent = "Preparing suggestions. You can keep using your roadmap.";
    const timeout = window.setTimeout(() => request.abort(), 95000);
    try {
      const response = await fetch("/api/roadmap", {
        method: "POST", signal: request.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selections),
      });
      const result = await response.json();
      if (active !== request) return;
      if (!response.ok) {
        status.textContent = response.status === 429 ? "Usage limit reached. Try later."
          : response.status === 504 ? "Enrichment timed out."
          : result.error === "invalid" ? "The AI response failed validation. Your original plan is available."
          : result.error === "length" ? "The AI response exceeded its budget. Your original plan is available."
          : "AI is unavailable. You can continue with your roadmap.";
        return;
      }
      const suggestion: RoadmapAdvice = result.advice;
      if (suggestion.steps.length !== plan.steps.length || plan.steps.some((s, i) => suggestion.steps[i].id !== s.id))
        throw Error("Mismatched roadmap");
      advice = suggestion;
      overview.hidden = false;
      paragraph(overview, "Architecture", advice.architecture);
      paragraph(overview, "Trade-offs", advice.tradeoffs);
      paragraph(overview, "Release checks", advice.security);
      status.textContent = "Supplementary AI suggestions. Review commands and constraints locally. Evidence labels apply only to the original plan.";
      enrich.disabled = true;
      const expanded = Array.from(panel.querySelectorAll("details"), card => card.open);
      render(view);
      panel.querySelectorAll("details").forEach((card, i) => { card.open = expanded[i]; });
    } catch {
      if (active === request) status.textContent = request.signal.aborted
        ? "Enrichment timed out." : "Could not load suggestions. Your roadmap is still available.";
    } finally {
      clearTimeout(timeout);
      if (active === request) {
        active = undefined;
        enrich.textContent = advice ? "AI added" : "Enrich with AI";
      }
    }
  });
  function generate(input: RoadmapInput, form: FormData) {
    const key = JSON.stringify(input);
    if (key !== fingerprint) {
      leave();
      fingerprint = key;
      advice = undefined;
      selections = publicSelections(form);
      overview.replaceChildren();
      overview.hidden = true;
      enrich.disabled = false;
      enrich.textContent = "Enrich with AI";
      status.textContent = disclosure;
    }
    plan = buildRoadmap(input);
    completed = retainProgress(plan, completed);
    context = input.tool === "manual" ? "Manual development checklist" : "Coding handoff for " + root.querySelector("[data-summary=tool]")!.textContent;
    section.querySelector("[data-scope]")!.textContent = plan.kind === "recipe"
      ? "Single-host notes · Atlas tested the local example on Windows with Python 3.10.6, Flask 3.1.3 and SQLite 3.37.2. Other environments require verification."
      : "Planning guidance for your stack. " + plan.scenario;
    const issues = section.querySelector<HTMLElement>("[data-roadmap-issues]")!;
    issues.replaceChildren(...plan.issues.map(issue => {
      const item = document.createElement("li");
      item.textContent = issue;
      return item;
    }));
    issues.hidden = plan.issues.length === 0;
    render(0);
  }
  return {
    generate, leave, showView: render,
    confirmations: () => [...completed],
    restoreConfirmations: (entries: [string, string][]) => { completed = new Map(entries); },
  };
}
