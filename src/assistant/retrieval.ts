export type Source = {
  title: string;
  url: string;
  section: string;
  text: string;
  aliases?: string[];
  related?: string[];
  official?: string[];
  kind?: "official";
  referenceId?: number;
};

const stop = new Set(
  "what where when which how with from about that this those these does have should could would tell more some can the and for are you its them they one ones use using need want please explain difference compare versus mera meri mere hai hain ho hua kaise karun mujhe lekin agar baad mein nahi qué cómo puedo para con que como".split(
    " ",
  ),
);
const words = (text: string) =>
  (text.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+(?:[+#]+|\.[\p{L}\p{M}\p{N}]+)?/gu) || [])
    .map((word) => word.replace(/(?<=[^sui])s$/, ""))
    .filter((word) => word.length > 1 && !stop.has(word));

const concepts = [
  ["db", "database", "डेटाबेस", "base de datos", "banco de dados"],
  ["login", "sign in", "authentication", "लॉगिन", "iniciar sesión"],
  ["deploy", "deployment", "host", "publish", "तैनात", "desplegar", "publicar"],
  ["error", "failure", "troubleshooting", "समस्या", "fehler", "gayab", "missing"],
  ["connect", "integration", "jodna", "जोड़ना", "conectar", "conectar con"],
  ["save", "persist", "store", "sangrah", "सहेजना", "guardar", "salvar"],
  ["frontend", "website", "browser", "interfaz", "फ्रंटएंड"],
  ["backend", "server", "बैकएंड", "servidor"],
] as const;
const conceptTerms = concepts.map((group) => new Set(words(group.join(" ")).filter(
  (term) => term === "db" || term.length >= 3,
)));
const tokenIndex = new WeakMap<Source[], ReturnType<typeof indexTerms>>();

function indexTerms(sources: Source[]) {
  const subjects = new Set<string>();
  const entries = sources.map((source) => {
    const names = new Set(words([source.title, ...(source.aliases ?? [])].join(" ")));
    if (!source.referenceId && /^\/technologies\/[^/]+\/$/.test(source.url))
      for (const term of names) subjects.add(term);
    return {
      source,
      names,
      headings: new Set(words(source.section)),
      body: new Set(words(source.text)),
      relations: new Set(words(source.related?.join(" ") ?? "")),
    };
  });
  return { entries, subjects, vocabulary: new Set(entries.flatMap(({ names, headings, body }) =>
    [...names, ...headings, ...body],
  )) };
}

// Repair a single insertion, deletion, replacement or adjacent transposition.
function oneEdit(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) return oneEdit(b, a);
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  if (a.length < b.length) return a.slice(start) === b.slice(start + 1);
  return a.slice(start + 1) === b.slice(start + 1) ||
    (a[start] === b[start + 1] && a[start + 1] === b[start] &&
      a.slice(start + 2) === b.slice(start + 2));
}

function correction(word: string, candidates: Iterable<string>) {
  let match: string | undefined;
  for (const candidate of candidates) {
    if (!oneEdit(word, candidate)) continue;
    if (match) return undefined;
    match = candidate;
  }
  return match;
}

export function retrieve(
  sources: Source[],
  question: string,
  page: string,
  previous: string,
  previousAnswer = "",
  allowedRoutes?: ReadonlySet<string>,
) {
  if (!sources.length) return [];
  const query = new Set(words(question));
  let index = tokenIndex.get(sources);
  if (!index) {
    index = indexTerms(sources);
    tokenIndex.set(sources, index);
  }
  for (const term of [...query].slice(0, 32)) {
    if (!/^[a-z]{5,}$/.test(term) || index.vocabulary.has(term)) continue;
    const corrected = correction(term, index.subjects) ?? correction(term, index.vocabulary);
    if (corrected) query.add(corrected);
  }
  const overview = /^(what is|what's|explain|describe)\s/i.test(question.trim());
  const namedSubject = [...query].some((term) => index.subjects.has(term));
  const followUp = !namedSubject && (
    /\b(it|its|they|them|those|that|this|former|latter|same|what about|which one|then|ab|iska|uska|isse|eso|esa|isso)\b|इसे|इसका|उसका|फिर/u.test(question.toLowerCase()) ||
    query.size <= 2
  );
  const subjectTerms = (message: string) => words(message).filter((term) => index.subjects.has(term));
  const userSubjects = followUp
    ? previous.split("\n").map(subjectTerms).find((terms) => terms.length) ?? []
    : [];
  const context = new Set((userSubjects.length ? userSubjects :
    followUp ? subjectTerms(previousAnswer) : []).slice(0, 8));
  const translated = conceptTerms.filter((group) => [...query].some((term) => group.has(term)));
  const expansions = [
    ["beginner", "getting started", "installation", "prerequisites"],
    ["license", "licensing", "legal"],
    ["cost", "pricing", "free tier"],
    ["requirements", "runtime", "compatibility", "prerequisites"],
    ["release", "version", "stable", "prerelease"],
  ];
  const expanded = new Set(
    expansions.flatMap((group) => {
      const tokens = group.flatMap(words);
      return tokens.some((term) => query.has(term)) ? tokens : [];
    }),
  );
  const current = sources.find((source) => source.url === page);
  const currentPageQuestion =
    !!current && /\b(this|here|current)\b/i.test(question);
  const count = (terms: Set<string>, target: Set<string>) =>
    [...terms].filter((term) => target.has(term)).length;
  const ranked = index.entries
    .filter(({ source }) => !allowedRoutes || allowedRoutes.has(source.url.split("#")[0]))
    .map(({ source, names, headings, body, relations }) => {
      const named = count(query, names);
      const profile = source.url.startsWith("/technologies/") && named > 0;
      const direct =
        named * 7 +
        (profile && overview && source.text.includes("Record reviewed:") ? 5 : 0) +
        count(query, headings) * 3 +
        count(query, body) * 1.4 +
        count(query, relations) * 0.8;
      const coverage = query.size ? named / query.size : 0;
      const referenceFit = source.referenceId && named >= 2 && coverage >= 0.5
        ? named * coverage
        : 0;
      const contextual =
        count(context, names) * 3 + count(context, relations) * 0.4;
      const local = source.url === page && currentPageQuestion ? 5 : 0;
      const relatedConcepts = translated.reduce((score, group) => {
        const terms = [...group];
        if (terms.some((term) => query.has(term) && (names.has(term) || headings.has(term))))
          return score;
        if (terms.some((term) => names.has(term) || headings.has(term))) return score + 2;
        return terms.some((term) => body.has(term)) ? score + 0.4 : score;
      }, 0);
      return {
        source,
        score:
          direct +
          contextual +
          referenceFit +
          local +
          relatedConcepts +
          (direct || contextual || local ? count(expanded, headings) * 1.5 : 0),
      };
    })
    .filter(({ score }) => score >= 1.4)
    .sort((a, b) => b.score - a.score);
  const selected: Source[] = [];
  let remaining = 3200;
  for (const { source, score } of ranked) {
    if (score < ranked[0].score * 0.55) break;
    if (source.referenceId && selected.some((entry) => entry.referenceId))
      continue;
    const samePage = selected.filter((entry) => entry.url === source.url);
    if (samePage.length >= 2 || samePage.some((entry) => entry.section === source.section))
      continue;
    if (source.text.length > remaining) continue;
    selected.push(source);
    remaining -= source.text.length;
    if (selected.length === 4) break;
  }
  const official: Source[] = [];
  for (const source of selected) {
    for (const url of source.official ?? []) {
      if (
        !/^https:\/\//i.test(url) ||
        official.some((entry) => entry.url === url)
      )
        continue;
      official.push({
        title: source.title,
        section: "Official reference listed by BackendAtlas",
        url,
        kind: "official",
        text:
          "Official reference listed for " +
          source.section +
          ". Its live contents were not fetched. Cite the Atlas excerpt for the recorded claim.",
      });
      if (official.length === 2) return [...selected, ...official];
      break;
    }
  }
  return [...selected, ...official];
}
