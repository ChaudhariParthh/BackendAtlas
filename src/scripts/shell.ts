import { safeExcerpt, searchDestination, type PagefindPage } from "../lib/pagefind-results";
const root = document.documentElement;
const themeButtons = document.querySelectorAll<HTMLButtonElement>(
  "[data-theme-option]",
);
const media = matchMedia("(prefers-color-scheme: light)");

function applyTheme() {
  const preference = root.dataset.themePreference;
  root.dataset.theme =
    preference === "light" || preference === "dark"
      ? preference
      : media.matches
        ? "light"
        : "dark";
  for (const button of themeButtons) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.themeOption === preference),
    );
  }
}

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    const preference = button.dataset.themeOption!;
    root.dataset.themePreference = preference;
    applyTheme();
    try {
      localStorage.setItem("atlas-theme", preference);
    } catch {}
  });
}
media.addEventListener("change", applyTheme);
applyTheme();
function openDialog(id: string) {
  const d = document.getElementById(id) as HTMLDialogElement;
  d.showModal();
  d.querySelector<HTMLInputElement>("input")?.focus();
}
document
  .querySelectorAll<HTMLElement>("[data-open]")
  .forEach((b) => (b.onclick = () => openDialog(b.dataset.open!)));
document.querySelectorAll("dialog").forEach((d) => {
  d.querySelector<HTMLButtonElement>(".close")?.addEventListener("click", () =>
    d.close(),
  );
  d.onclick = (e) => {
    if (
      e.target === d &&
      !(
        e.offsetX >= 0 &&
        e.offsetX < d.clientWidth &&
        e.offsetY >= 0 &&
        e.offsetY < d.clientHeight
      )
    )
      d.close();
  };
});
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openDialog("search");
  }
});
const q = document.querySelector<HTMLInputElement>("#global-query")!,
  matches = document.querySelector<HTMLElement>("#matches")!;
let seq = 0;
const pagefindPath = "/pagefind/pagefind.js";
type SearchEngine = {
  options: (options: { ranking: Record<string, number | Record<string, number>> }) => Promise<void>;
  search: (query: string) => Promise<{ results: { id: string; data: () => Promise<PagefindPage> }[] }>;
};
let searchEngine: Promise<SearchEngine> | undefined;

function loadSearchEngine(): Promise<SearchEngine> {
  return searchEngine ??= import(/* @vite-ignore */ pagefindPath).then(async (engine) => {
    await engine.options({
      ranking: {
        termFrequency: 0.35,
        pageLength: 0.3,
        termSimilarity: 2,
        metaWeights: { article_summary: 3, article_topic: 2, article_sections: 3 },
      },
    });
    return engine;
  }).catch((error) => {
    searchEngine = undefined;
    throw error;
  });
}

q.oninput = async () => {
  const ticket = ++seq,
    term = q.value.trim();
  matches.textContent = term
    ? "Searching…"
    : "Start typing to search the atlas.";
  if (!term) return;
  try {
    const engine = await loadSearchEngine();
    let query = term;
    let result = await engine.search(query);
    if (!result.results.length && /^save\s/i.test(query)) {
      query = query.replace(/^save\b/i, "store");
      result = await engine.search(query);
    }
    if (result.results.length > 1 && /^[\p{L}]{2,}$/u.test(query)) {
      // Keep Pagefind's ordering within each group, but prefer exact matches to stems.
      const exact = await engine.search(`"${query}"`);
      const exactById = new Map(exact.results.map((entry) => [entry.id, entry]));
      const ranked = result.results;
      result = { results: [
        ...ranked.flatMap((entry) => exactById.get(entry.id) ?? []),
        ...ranked.filter((entry) => !exactById.has(entry.id)),
      ] };
    }
    const pages = await Promise.all(
      result.results
        .slice(0, 24)
        .map((r) => r.data()),
    );
    if (ticket !== seq) return;
    matches.replaceChildren();
    if (pages.length && query !== term) {
      const note = document.createElement("small");
      note.textContent = `Showing results for “${query}”.`;
      matches.append(note);
    }
    for (const group of new Set<string>(
      pages.map((p) => p.meta.type || "Pages"),
    )) {
      const h = document.createElement("h3");
      h.textContent = group;
      matches.append(h);
      for (const p of pages.filter((p) => (p.meta.type || "Pages") === group)) {
        const destination = searchDestination(p, query);
        if (!destination) continue;
        const a = document.createElement("a");
        a.href = destination.href;
        a.className = "search-result";
        a.textContent = p.meta.title?.split(" | ")[0] || p.url;
        if (destination.title) a.append(" · ", destination.title);
        const small = document.createElement("small");
        small.append(safeExcerpt(destination.excerpt));
        a.append(small);
        matches.append(a);
      }
    }
    if (!matches.querySelector("a")) matches.textContent = "No results. Try a broader term.";
  } catch {
    if (ticket === seq)
      matches.textContent =
        "Search index unavailable. Browse Explore or build the local index.";
  }
};
document.querySelector("#search")!.addEventListener("keydown", (e) => {
  const k = e as KeyboardEvent;
  if (!["ArrowDown", "ArrowUp"].includes(k.key)) return;
  k.preventDefault();
  const links = [...matches.querySelectorAll("a")];
  if (!links.length) return;
  const current = links.indexOf(document.activeElement as HTMLAnchorElement);
  const next = k.key === "ArrowDown" ? current + 1 : current < 0 ? links.length - 1 : current - 1;
  links[(next + links.length) % links.length].focus();
});
const nav = document.querySelector<HTMLElement>("nav.desktop")!,
  indicator = nav.querySelector<HTMLElement>(".indicator")!;
function position(link: HTMLElement | null) {
  indicator.style.width = (link?.offsetWidth ?? 0) + "px";
  indicator.style.transform = "translateX(" + (link?.offsetLeft ?? 0) + "px)";
}
let hovered: HTMLAnchorElement | null = null;
let selected: HTMLAnchorElement | null = null;
const reset = () => position(
  selected ?? hovered ?? nav.querySelector("a:focus-visible") ?? nav.querySelector("[aria-current]"),
);
reset();
document.fonts.ready.then(reset);
window.addEventListener("resize", reset);
window.addEventListener("pageshow", () => {
  hovered = selected = null;
  reset();
});
const clearHover = () => {
  hovered = null;
  reset();
};
nav.addEventListener("pointerleave", clearHover);
nav.addEventListener("pointercancel", clearHover);
nav.addEventListener("focusin", reset);
nav.addEventListener("focusout", () => queueMicrotask(reset));
nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || !matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;
    hovered = link;
    reset();
  });
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    selected = link;
    reset();
  });
});
document.querySelectorAll("pre").forEach((pre) => {
  const btn = document.createElement("button");
  btn.className = "copy";
  btn.textContent = "Copy";
  pre.before(btn);
  btn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent || "");
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Select code to copy";
    }
    setTimeout(() => (btn.textContent = "Copy"), 1500);
  };
});
