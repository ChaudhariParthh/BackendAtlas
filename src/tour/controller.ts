import { createPreview } from "./demos";
import { extendedChapters, tours, type Step, type Tour } from "./steps";
const dialog = document.querySelector<HTMLDialogElement>("#atlas-tour")!;
const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  dialog.querySelector<T>(selector)!;
const card = get(".tour-card"),
  ring = get(".tour-ring"),
  index = get<HTMLDetailsElement>(".tour-index");
const pointer = document.createElement("i");
pointer.className = "tour-pointer";
pointer.setAttribute("aria-hidden", "true");
dialog.append(pointer);
const stateKey = "atlas-tour-active";
type Progress = {
  mode: Tour;
  stepId: string;
  visited: string[];
  path: string;
};
let active: Progress | null = null,
  last: Tour = "Essential",
  seen = false;
let opener: HTMLElement | null = null,
  target: HTMLElement | null = null,
  drawer: HTMLDialogElement | null = null;
let previousHash: string | null = null,
  frame = 0,
  retry = 0;
let watch: ResizeObserver | null = null;
let preview: ReturnType<typeof createPreview>;
const positionOf = ({ mode, stepId }: Progress) =>
  tours[mode].findIndex((step) => step.id === stepId);
const isMode = (value: unknown): value is Tour =>
  value === "Essential" || value === "Extended";
function read(key: string, session = false) {
  try {
    return (session ? sessionStorage : localStorage).getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null, session = false) {
  try {
    const store = session ? sessionStorage : localStorage;
    if (value === null) store.removeItem(key);
    else store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function markSeen() {
  seen = true;
  write("atlas-tour-seen", "1");
  clearTimeout(retry);
}
function closeDrawer() {
  drawer?.close();
  drawer = null;
}
function restoreTab() {
  if (previousHash !== null) {
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + previousHash,
    );
    previousHash = null;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}
function unwatch() {
  watch?.disconnect();
  watch = null;
  cancelAnimationFrame(frame);
  window.removeEventListener("resize", resize);
  window.removeEventListener("scroll", schedule, true);
  target = null;
  preview?.remove();
  preview = undefined;
}
function display(screen: string) {
  dialog.dataset.screen = screen;
  for (const view of dialog.querySelectorAll<HTMLElement>("[data-view]")) {
    view.hidden = view.dataset.view !== screen;
    const h = view.querySelector("h2")!;
    if (view.hidden) h.removeAttribute("id");
    else h.id = "tour-title";
  }
  pointer.hidden = screen !== "step";
  if (screen !== "step") {
    card.removeAttribute("style");
    get(".tour-announcement").textContent = "";
  }
  if (!dialog.open) dialog.showModal();
}
function focusControl(action: string) {
  get<HTMLButtonElement>('[data-action="' + action + '"]').focus({
    preventScroll: true,
  });
}
function end(reason?: string) {
  if (reason) write("atlas-tour-" + reason, "1");
  setTourNavigation(false);
  active = null;
  write(stateKey, null, true);
  unwatch();
  restoreTab();
  index.open = false;
  delete dialog.dataset.stepId;
  dialog.close();
  closeDrawer();
  const fallback = document.querySelector<HTMLElement>(
    ".actions [data-quick-tour]",
  )!;
  const focus = opener?.getClientRects().length
    ? opener
    : fallback.getClientRects().length
      ? fallback
      : document.querySelector<HTMLElement>('[data-open="menu"]');
  focus?.focus({ preventScroll: true });
  opener = null;
}
export function offer() {
  if (seen || read("atlas-tour-seen") || active) return;
  if (
    document.hidden ||
    document.querySelector("dialog[open]") ||
    document.activeElement?.matches(
      "input,textarea,select,[contenteditable=true]",
    )
  ) {
    clearTimeout(retry);
    retry = window.setTimeout(offer, 600);
    return;
  }
  opener = document.activeElement as HTMLElement;
  markSeen();
  display("welcome");
  get<HTMLInputElement>('input[value="Essential"]').checked = true;
  get('[data-action="start"]').textContent = "Start Essential Tour";
  get<HTMLInputElement>('input[value="Essential"]').focus();
}
export function quick(button: HTMLElement) {
  opener = button;
  button.closest("dialog")?.close();
  markSeen();
  const saved = read("atlas-tour-last");
  get('[data-action="replay"]').hidden = !isMode(saved) && !played;
  display("menu");
  const r = button.getBoundingClientRect();
  if (r.width && innerWidth > 800) {
    card.style.position = "fixed";
    const width = card.offsetWidth,
      height = card.offsetHeight;
    const x = Math.max(10, r.right - width);
    const y = Math.max(
      10,
      r.bottom + 8 + height < innerHeight ? r.bottom + 8 : r.top - height - 8,
    );
    card.style.left = `clamp(10px, ${x}px, calc(100% - ${width}px - 10px))`;
    card.style.top = `clamp(10px, ${y}px, calc(100% - ${height}px - 10px))`;
  }
  focusControl("essential");
}
// Guided navigation draws its own transition. Disable native document
// snapshots while the spotlight is moving between static pages.
function setTourNavigation(on: boolean) {
  const existing = document.getElementById("atlas-tour-navigation");
  if (!on) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const style = document.createElement("style");
  style.id = "atlas-tour-navigation";
  style.textContent = "@view-transition { navigation: none; }";
  document.head.append(style);
}
let played = false;
function start(mode: Tour) {
  markSeen();
  played = true;
  last = mode;
  write("atlas-tour-last", mode);
  active = {
    mode,
    stepId: tours[mode][0].id,
    visited: [],
    path: location.pathname,
  };
  go(0);
}
function save() {
  return write(stateKey, JSON.stringify(active), true);
}
function go(position: number, direction = 1) {
  if (!active) return;
  setTourNavigation(true);
  const steps = tours[active.mode];
  if (position >= steps.length) {
    const mode = active.mode;
    last = mode;
    write("atlas-tour-completed-" + mode, "1");
    end("completed");
    display("complete");
    get(".tour-confirm").textContent =
      "You’ve completed the " + mode + " Tour.";
    get(".tour-extended").hidden = mode === "Extended";
    focusControl("restart");
    return;
  }
  if (position < 0) return;
  unwatch();
  restoreTab();
  index.open = false;
  const step = steps[position];
  active.stepId = step.id;
  const dest = step.route
    ? new URL(step.route, location.origin)
    : new URL(location.href);
  active.path = dest.pathname;
  const stored = save();
  if (
    dest.pathname !== location.pathname ||
    (step.route?.includes("?") &&
      dest.searchParams.get("ids") !==
        new URL(location.href).searchParams.get("ids"))
  ) {
    if (!stored) dest.searchParams.set("atlas-walk", JSON.stringify(active));
    location.assign(dest.href);
    return;
  }
  present(step, direction);
}
function present(step: Step, direction: number) {
  if (!active) return;
  const mobileNav =
    step.target.startsWith("nav-") &&
    !document.querySelector("nav.desktop")?.getClientRects().length;
  const mobileFilters =
    step.target === "filters" && matchMedia("(max-width:800px)").matches;
  const needed = mobileNav ? "menu" : mobileFilters ? "filters" : null;
  if (drawer?.id !== needed) closeDrawer();
  if (needed && !drawer) {
    dialog.close();
    drawer = document.getElementById(needed) as HTMLDialogElement;
    drawer.showModal();
  }
  if (step.tab) {
    previousHash = location.hash;
    history.replaceState(history.state, "", "#" + step.tab);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  if (step.demo) preview = createPreview(step.demo);
  const candidates = document.querySelectorAll<HTMLElement>(
    step.target.startsWith("#")
      ? step.target
      : '[data-tour="' + step.target + '"]',
  );
  target =
    (preview?.target ??
      Array.from(candidates).find(
        (el) =>
          el.getClientRects().length > 0 &&
          getComputedStyle(el).visibility !== "hidden",
      )) ||
    null;
  if (target && step.tab)
    target =
      target.querySelector<HTMLElement>(
        step.tab === "code-examples"
          ? "pre"
          : step.tab === "alternatives"
            ? "a"
            : "p",
      ) || target;
  if (target && step.target === "comparison")
    target = target.querySelector("thead") || target;
  if (!target) {
    const position = positionOf(active);
    const forward = direction > 0 || position === 0;
    go(position + (forward ? 1 : -1), forward ? 1 : -1);
    return;
  }
  const rect = target.getBoundingClientRect();
  if (rect.top < 8 || rect.bottom > innerHeight - 8)
    target.scrollIntoView({
      block: "center",
      inline: "nearest",
      behavior: "instant",
    });
  const { mode } = active;
  const steps = tours[mode];
  const position = positionOf(active);
  display("step");
  dialog.dataset.stepId = step.id;
  get("#tour-title").textContent = step.title;
  get(".tour-meta").textContent =
    mode + " Tour · " + (position + 1) + " of " + steps.length;
  get(".tour-description").textContent = step.text;
  const icon = /compare|comparison|picks/.test(step.target)
    ? 6
    : /search|query/.test(step.target)
      ? 3
      : step.target === "github"
        ? 5
        : step.target === "appearance"
          ? 4
          : /stack/.test(step.target)
            ? 8
            : /guide|lesson|fundamental/.test(step.target)
              ? 2
              : /filters|sort/.test(step.target)
                ? 7
                : /record|metadata|panel|categor/.test(step.target)
                  ? 1
                  : 0;
  dialog
    .querySelectorAll<HTMLElement>("[data-tour-icon]")
    .forEach((el) => (el.hidden = el.dataset.tourIcon !== String(icon)));
  const progress = get<HTMLProgressElement>("progress");
  progress.max = steps.length;
  progress.value = position + 1;
  index.hidden = mode !== "Extended";
  if (mode === "Extended") renderChapters(active, steps);
  get<HTMLButtonElement>('[data-action="back"]').disabled = position === 0;
  get('[data-action="next"]').textContent =
    position === steps.length - 1 ? "Finish" : "Next →";
  get(".tour-announcement").textContent =
    get(".tour-meta").textContent + ". " + step.title + ". " + step.text;
  layout();
  focusControl("next");
  watch = new ResizeObserver(schedule);
  watch.observe(card);
  watch.observe(target);
  window.addEventListener("resize", resize);
  window.addEventListener("scroll", schedule, true);
}

function renderChapters(state: Progress, steps: Step[]) {
  const list = get(".tour-chapters");
  list.replaceChildren();
  const completed = steps.filter(({ id }) => state.visited.includes(id)).length;
  get(".tour-index-count").textContent =
    `${completed} of ${steps.length} completed`;
  for (const chapter of extendedChapters) {
    const li = document.createElement("li");
    const group = document.createElement("details");
    const summary = document.createElement("summary");
    const jump = document.createElement("button");
    const entries = document.createElement("ol");
    const current = chapter.steps.some(({ id }) => id === state.stepId);
    group.open = current;
    if (current) li.dataset.currentChapter = "";
    summary.textContent = chapter.title;
    summary.tabIndex = 0;
    jump.type = "button";
    jump.className = "tour-chapter-jump";
    jump.textContent = "Start chapter";
    jump.setAttribute("aria-label", "Start chapter: " + chapter.title);
    jump.dataset.jump = chapter.steps[0].id;
    for (const step of chapter.steps) {
      const entry = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      const number = steps.indexOf(step) + 1;
      const visited = state.visited.includes(step.id);
      button.textContent = `${visited ? "✓ " : ""}${number}. ${step.title}`;
      if (visited)
        button.setAttribute(
          "aria-label",
          `${number}. ${step.title}, completed`,
        );
      if (step.id === state.stepId) button.setAttribute("aria-current", "step");
      button.dataset.jump = step.id;
      entry.append(button);
      entries.append(entry);
    }
    group.append(summary, jump, entries);
    li.append(group);
    list.append(li);
  }
}

function resize() {
  if (!active) return;
  const position = positionOf(active);
  const step = tours[active.mode][position];
  if (step.target.startsWith("nav-") || step.target === "filters") {
    go(position);
    return;
  }
  schedule();
}
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(layout);
}
const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
function layout() {
  if (!target) return;
  const r = target.getBoundingClientRect(),
    w = dialog.clientWidth,
    h = dialog.clientHeight;
  const left = clamp(r.left - 4, 1, w - 2),
    right = clamp(r.right + 4, left + 1, w - 1),
    top = clamp(r.top - 4, 1, h - 2),
    bottom = clamp(r.bottom + 4, top + 1, h - 1);
  Object.assign(ring.style, {
    left: left + "px",
    top: top + "px",
    width: right - left + "px",
    height: bottom - top + "px",
  });
  const gap = 14,
    pad = 10,
    cw = card.offsetWidth,
    midX = (left + right) / 2,
    midY = (top + bottom) / 2;
  const side =
    bottom + gap + card.scrollHeight < h - pad
      ? "bottom"
      : top - gap - card.scrollHeight > pad
        ? "top"
        : right + gap + cw < w - pad
          ? "right"
          : left - gap - cw > pad
            ? "left"
            : h - bottom >= top
              ? "bottom"
              : "top";
  const vertical = side === "top" || side === "bottom";
  const space =
    side === "top"
      ? top - gap - pad
      : side === "bottom"
        ? h - bottom - gap - pad
        : h - pad * 2;
  const maxHeight = Math.min(h - pad * 2, Math.max(132, space));
  card.style.maxHeight = maxHeight + "px";
  if (index.open && w < 1000) {
    const list = get(".tour-chapters");
    const fixedHeight = card.scrollHeight - list.offsetHeight;
    index.style.setProperty(
      "--tour-chapter-space",
      Math.max(48, maxHeight - fixedHeight) + "px",
    );
  } else {
    index.style.removeProperty("--tour-chapter-space");
  }
  const ch = card.offsetHeight;
  const x = clamp(
    vertical ? midX - cw / 2 : side === "right" ? right + gap : left - gap - cw,
    pad,
    w - cw - pad,
  );
  const y = clamp(
    vertical
      ? side === "bottom"
        ? bottom + gap
        : top - gap - ch
      : midY - ch / 2,
    pad,
    h - ch - pad,
  );
  card.style.left = x + "px";
  card.style.top = y + "px";
  // Dock the expanded index only when a side rail clears both the
  // spotlight and callout. Narrow screens keep it inside the card.
  index.dataset.dock =
    w >= 1000 && x > 242 && left > 242
      ? "left"
      : w >= 1000 && w - (x + cw) > 242 && w - right > 242
        ? "right"
        : "";
  const px = vertical
    ? clamp(midX, x + 15, x + cw - 15)
    : side === "right"
      ? x
      : x + cw;
  const py = vertical
    ? side === "bottom"
      ? y
      : y + ch
    : clamp(midY, y + 15, y + ch - 15);
  Object.assign(pointer.style, {
    left: px - 5 + "px",
    top: py - 5 + "px",
    transform:
      "rotate(" +
      { bottom: 45, top: 225, right: -45, left: 135 }[side] +
      "deg)",
  });
}
export function resume() {
  const url = new URL(location.href),
    fallback =
      document.documentElement.dataset.walk ||
      url.searchParams.get("atlas-walk");
  delete document.documentElement.dataset.walk;
  if (fallback) {
    url.searchParams.delete("atlas-walk");
    history.replaceState(history.state, "", url);
  }
  try {
    const data: Partial<Progress> | null = JSON.parse(
      fallback || read(stateKey, true) || "null",
    );
    if (
      !data ||
      !isMode(data.mode) ||
      data.path !== location.pathname ||
      typeof data.stepId !== "string" ||
      !tours[data.mode].some((step) => step.id === data.stepId) ||
      !Array.isArray(data.visited) ||
      !data.visited.every((id: unknown) => typeof id === "string")
    ) {
      write(stateKey, null, true);
      return;
    }
    active = {
      mode: data.mode,
      stepId: data.stepId,
      visited: data.visited,
      path: data.path,
    };
    last = data.mode;
    played = true;
    markSeen();
    go(positionOf(active));
  } catch {
    end();
  }
}
dialog.addEventListener("change", () => {
  get('[data-action="start"]').textContent =
    "Start " + get<HTMLInputElement>("input:checked").value + " Tour";
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog && dialog.dataset.screen === "menu") {
    end();
    return;
  }
  const button = (e.target as Element).closest<HTMLElement>(
    "[data-action],[data-jump]",
  );
  if (!button) return;
  if (button.dataset.jump !== undefined) {
    if (active) go(positionOf({ ...active, stepId: button.dataset.jump }));
    return;
  }
  switch (button.dataset.action) {
    case "later":
    case "skip":
    case "close":
      end(dialog.dataset.screen === "step" ? "skipped" : "dismissed");
      break;
    case "start":
      start(
        get<HTMLInputElement>("input:checked").value === "Extended"
          ? "Extended"
          : "Essential",
      );
      break;
    case "essential":
      start("Essential");
      break;
    case "extended":
      start("Extended");
      break;
    case "restart":
      start(last);
      break;
    case "replay": {
      const saved = read("atlas-tour-last");
      start(isMode(saved) ? saved : last);
      break;
    }
    case "back":
      if (active) go(positionOf(active) - 1, -1);
      break;
    case "next":
      if (active) {
        if (!active.visited.includes(active.stepId))
          active.visited.push(active.stepId);
        go(positionOf(active) + 1);
      }
      break;
  }
});
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  end(active ? "skipped" : "dismissed");
});
dialog.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    e.stopPropagation();
  }
  if (e.key === "Enter" || e.key === " ") {
    const summary = (e.target as HTMLElement).closest(".tour-index summary");
    if (summary?.parentElement instanceof HTMLDetailsElement) {
      e.preventDefault();
      if (!e.repeat) summary.parentElement.open = !summary.parentElement.open;
    }
  }
});
index.addEventListener("toggle", () => {
  if (index.open) {
    const list = get(".tour-chapters");
    const chapter = list.querySelector<HTMLElement>("[data-current-chapter]");
    if (chapter)
      list.scrollTop +=
        chapter.getBoundingClientRect().top - list.getBoundingClientRect().top;
  }
  schedule();
});
window.addEventListener("pagehide", () => {
  clearTimeout(retry);
  unwatch();
  dialog.close();
  closeDrawer();
  restoreTab();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) {
    setTourNavigation(false);
    active = null;
    resume();
  }
});
dialog.addEventListener(
  "wheel",
  (e) => {
    if (!card.contains(e.target as Node)) e.preventDefault();
  },
  { passive: false },
);
dialog.addEventListener(
  "touchmove",
  (e) => {
    if (!card.contains(e.target as Node)) e.preventDefault();
  },
  { passive: false },
);
window.addEventListener("popstate", () => {
  if (active) end();
});
