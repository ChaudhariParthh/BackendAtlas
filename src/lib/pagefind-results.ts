import { normalizeSearch, searchTokens } from "./local-search";

type SectionResult = {
  url: string;
  title: string;
  excerpt: string;
  anchor?: { id: string; element: string };
};

export type PagefindPage = {
  url: string;
  excerpt: string;
  meta: { title?: string; type?: string };
  sub_results?: SectionResult[];
};

const articlePath = /^\/(guides|stacks|fundamentals|project)\/[^/]+\/$/;
const commonWords = new Set(["a", "an", "and", "for", "in", "is", "of", "the", "to", "with"]);

function localUrl(url: string, origin: string) {
  const candidate = URL.canParse(url, origin) ? new URL(url, origin) : null;
  return candidate?.origin === origin ? candidate : null;
}

function parseExcerpt(excerpt: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = excerpt;
  return template.content;
}

export function safeExcerpt(excerpt: string): DocumentFragment {
  const output = document.createDocumentFragment();
  for (const node of parseExcerpt(excerpt).childNodes) {
    if (node.nodeName === "MARK") {
      const mark = document.createElement("mark");
      mark.textContent = node.textContent;
      output.append(mark);
    } else {
      output.append(node.textContent ?? "");
    }
  }
  return output;
}

export function searchDestination(page: PagefindPage, query: string, origin = location.origin) {
  const url = localUrl(page.url, origin);
  if (!url) return null;
  const fallback = { href: url.href, title: "", excerpt: page.excerpt };
  // Article headings are always reachable. Technology profile sections can live in hidden tabs.
  if (!articlePath.test(url.pathname)) return fallback;

  const phrase = normalizeSearch(query);
  const words = [...new Set(searchTokens(query).filter((word) => !commonWords.has(word)))];
  let best = fallback;
  let bestScore = 0;
  for (const section of page.sub_results ?? []) {
    if (!section.anchor || !/^h[1-6]$/i.test(section.anchor.element)) continue;
    const target = localUrl(section.url, origin);
    if (!target || target.pathname !== url.pathname || target.search !== url.search) continue;
    try {
      if (!target.hash || decodeURIComponent(target.hash.slice(1)) !== section.anchor.id) continue;
    } catch {
      continue;
    }
    const heading = normalizeSearch(section.title);
    const excerpt = normalizeSearch(parseExcerpt(section.excerpt).textContent ?? "");
    const headingWords = new Set(heading.split(" "));
    const excerptWords = new Set(excerpt.split(" "));
    const score = words.reduce((total, word) =>
      total + (headingWords.has(word) ? 4 : 0) + (excerptWords.has(word) ? 2 : 0), 0)
      + (phrase && heading.includes(phrase) ? 20 : 0)
      + (phrase && excerpt.includes(phrase) ? 10 : 0);
    if (score <= bestScore) continue;
    best = { href: target.href, title: section.title, excerpt: section.excerpt };
    bestScore = score;
  }
  return best;
}
