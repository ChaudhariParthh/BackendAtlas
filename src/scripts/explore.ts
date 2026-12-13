import { matchesSearch, searchTokens } from "../lib/local-search";
const root = document.getElementById("directory")!;
const records = JSON.parse(root.dataset.records!) as {
  id: string;
  name: string;
  search: string;
  verified: string;
  offerings: Record<string, string>[];
  [k: string]: string | string[] | Record<string, string>[];
}[];
const form = document.querySelector<HTMLFormElement>("#facets")!,
  q = document.querySelector<HTMLInputElement>("#query")!,
  sort = document.querySelector<HTMLSelectElement>("#sort")!,
  active = document.querySelector<HTMLElement>("#active")!;
const params = new URLSearchParams(location.search);
q.value = params.get("q") || "";
sort.value = params.get("sort") === "recent" ? "recent" : "name";
const checks = [...form.querySelectorAll("input")];
const fieldsets = [...form.querySelectorAll("fieldset")];
const secondaryFields = fieldsets.filter((field) => field.hasAttribute("data-secondary"));
const secondaryChecks = new Set(secondaryFields.flatMap((field) => [...field.querySelectorAll("input")]));
const secondary = document.querySelector<HTMLDetailsElement>("#secondary-facets")!;
const secondaryCount = document.querySelector<HTMLElement>("#secondary-filter-count")!;
checks.forEach((c) => (c.checked = params.getAll(c.name).includes(c.value)));
const cmp = [...document.querySelectorAll<HTMLInputElement>(".compare-check")];
cmp.forEach((c) => (c.checked = params.getAll("pick").includes(c.value)));
const nextSteps = root.querySelector<HTMLElement>("[data-visible-limit]");
const nextStepLinks = [...(nextSteps?.querySelectorAll<HTMLElement>("[data-next-step-tech]") ?? [])];
const nextStepLimit = Number(nextSteps?.dataset.visibleLimit ?? 0);

function updateNextSteps(visible: Set<string>) {
  let count = 0;
  for (const link of nextStepLinks) {
    const related = link.dataset.nextStepTech?.split(" ").some((id) => visible.has(id));
    link.hidden = !related || count >= nextStepLimit;
    if (!link.hidden) count++;
  }
  if (nextSteps) nextSteps.hidden = count === 0;
}

function update() {
  const filters = new URLSearchParams(),
    tokens = searchTokens(q.value);
  if (q.value.trim()) filters.set("q", q.value);
  if (sort.value === "recent") filters.set("sort", "recent");
  const selected = checks.filter((c) => c.checked);
  secondaryCount.textContent = `(${selected.filter((check) => secondaryChecks.has(check)).length} active)`;
  selected.forEach((c) => filters.append(c.name, c.value));
  const ids = cmp.filter((c) => c.checked).map((c) => c.value);
  ids.forEach((id) => filters.append("pick", id));
  const link = document.querySelector<HTMLAnchorElement>("#compare-link")!;
  link.href = "/compare/" + (ids.length ? "?ids=" + ids.join(",") : "");
  link.textContent =
    "Open comparison" + (ids.length ? " (" + ids.length + ")" : "") + " →";
  history.replaceState(
    null,
    "",
    location.pathname + (filters.size ? "?" + filters : ""),
  );
  active.replaceChildren();
  for (const c of selected) {
    const b = document.createElement("button");
    b.textContent = c.value + " ×";
    b.onclick = () => {
      c.checked = false;
      update();
    };
    active.append(b);
  }
  if (q.value.trim() || selected.length) {
    const b = document.createElement("button");
    b.textContent = "Clear all";
    b.onclick = () => {
      checks.forEach((c) => (c.checked = false));
      q.value = "";
      update();
    };
    active.append(b);
  }
  const keys = new Set(selected.map((c) => c.name));
  const visible = new Set<string>();
  for (const r of [...records].sort((a, b) =>
    sort.value === "recent"
      ? b.verified.localeCompare(a.verified) || a.name.localeCompare(b.name)
      : a.name.localeCompare(b.name),
  )) {
    const row = document.querySelector<HTMLElement>(
      '[data-id="' + r.id + '"]',
    )!;
    row.hidden =
      !matchesSearch(r.search, tokens) ||
      ![...keys].every((k) =>
        filters
          .getAll(k)
          .some((v) => [r[k]].flat().some((value) => value === v)),
      );
    const offerKeys = {
      open: "openSource",
      free: "freeTier",
      host: "selfHost",
    };
    if (
      !r.offerings.some((o) =>
        Object.entries(offerKeys).every(
          ([key, field]) =>
            !filters.has(key) || filters.getAll(key).includes(o[field]),
        ),
      )
    )
      row.hidden = true;
    if (!row.hidden) visible.add(r.id);
    document.getElementById("records")!.append(row);
  }
  updateNextSteps(visible);
  const count = visible.size;
  document.getElementById("no-results")!.hidden = count > 0;
  document.getElementById("result-count")!.textContent =
    count + (count === 1 ? " technology" : " technologies");
}
form.onchange = q.oninput = sort.onchange = update;
cmp.forEach((c) => (c.onchange = update));
update();
const mobile = matchMedia("(max-width: 800px)");
function relocate() {
  document
    .querySelector(mobile.matches ? "#mobile-facets" : ".facets")!
    .append(form);
  secondary.hidden = !mobile.matches;
  if (mobile.matches) secondary.querySelector("div")!.append(...secondaryFields);
  else form.prepend(...fieldsets);
  if (!mobile.matches)
    (document.querySelector("#filters") as HTMLDialogElement).close();
}
relocate();
mobile.addEventListener("change", relocate);
