import MarkdownIt from "markdown-it";
type Citation = {
  title: string;
  url: string;
  section: string;
  kind?: "official";
};
type Turn = {
  role: "user" | "assistant";
  content: string;
  sources?: Citation[];
  failed?: boolean;
};
const dock = document.querySelector<HTMLElement>("#ask-dock")!;
const find = <T extends HTMLElement = HTMLElement>(s: string) =>
  dock.querySelector<T>(s)!;
const panel = find("#ask-panel"),
  chip = find<HTMLButtonElement>(".ask-chip"),
  input = find<HTMLTextAreaElement>("textarea");
const status = find(".ask-status"),
  history = find(".ask-history"),
  scroll = find(".ask-scroll");
const markdown = new MarkdownIt({ html: false, linkify: false }).disable([
  "image",
  "link",
  "autolink",
]);
const modeButtons = [
  ...dock.querySelectorAll<HTMLButtonElement>("[data-mode]"),
];
type Mode = "atlas" | "web";
type Workspace = {
  turns: Turn[];
  running: AbortController | null;
  draft: string;
  status: string;
  scrollTop: number | null;
};
const emptyWorkspace = (): Workspace => ({
  turns: [],
  running: null,
  draft: "",
  status: "",
  scrollTop: null,
});
const workspaces = { atlas: emptyWorkspace(), web: emptyWorkspace() };
const modes = ["atlas", "web"] as const;
let mode: Mode = "atlas";
let expanded = false;
for (const key of modes) {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem("atlas-ask-conversation-" + key) || "null",
    );
    if (Array.isArray(saved?.turns)) workspaces[key].turns = saved.turns.slice(-12);
    if (typeof saved?.draft === "string") workspaces[key].draft = saved.draft;
    if (typeof saved?.scrollTop === "number")
      workspaces[key].scrollTop = saved.scrollTop;
  } catch {}
}
function save(key: Mode) {
  const { turns, draft, scrollTop } = workspaces[key];
  try {
    sessionStorage.setItem(
      "atlas-ask-conversation-" + key,
      JSON.stringify({ turns: turns.slice(-12), draft, scrollTop }),
    );
  } catch {}
}
function align() {
  if (panel.hidden) return;
  const bound = chip.getBoundingClientRect(),
    w = panel.offsetWidth,
    h = panel.offsetHeight;
  panel.style.left =
    Math.max(
      8,
      Math.min(
        innerWidth - w - 8,
        dock.dataset.side === "right" ? bound.right - w : bound.left,
      ),
    ) + "px";
  panel.style.top =
    Math.max(
      8,
      Math.min(
        innerHeight - h - 8,
        dock.dataset.vertical === "bottom" ? bound.bottom - h : bound.top,
      ),
    ) + "px";
  panel.style.setProperty(
    "--ask-origin",
    (dock.dataset.vertical || "bottom") + " " + (dock.dataset.side || "right"),
  );
}
export function openAssistant() {
  panel.hidden = false;
  dock.dataset.open = "";
  chip.setAttribute("aria-expanded", "true");
  align();
  showWorkspace();
  input.focus({ preventScroll: true });
}
function close() {
  rememberWorkspace();
  panel.hidden = true;
  delete dock.dataset.open;
  chip.setAttribute("aria-expanded", "false");
  chip.focus({ preventScroll: true });
}
function citationHref(source: Citation) {
  if (source.kind !== "official")
    return /^\/(?!\/)[a-z0-9/-]+\/(?:#[a-z0-9-]+)?$/.test(source.url) ? source.url : null;
  if (!/^https:\/\//i.test(source.url)) return null;
  try {
    const url = new URL(source.url);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
function render() {
  const workspace = workspaces[mode];
  const { turns, running } = workspace;
  find(".ask-welcome").hidden = turns.length > 0;
  history.replaceChildren();
  for (const [i, turn] of turns.entries()) {
    const article = document.createElement("article");
    article.className = "ask-message " + turn.role;
    article.setAttribute(
      "aria-label",
      turn.role === "assistant" ? "Ask AI response" : "Your message",
    );
    if (turn.role === "user") article.textContent = turn.content;
    else {
      article.innerHTML = markdown.render(turn.content);
      const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          n.parentElement?.closest("pre,code")
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT,
      });
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (const node of nodes) {
        const parts = node.data.split(/(\[\d{1,2}\])/g);
        if (parts.length === 1) continue;
        node.replaceWith(
          ...parts.map((part, j) => {
            if (j % 2 === 0) return document.createTextNode(part);
            const source = turn.sources?.[Number(part.slice(1, -1)) - 1];
            const href = source && citationHref(source);
            if (!href) return document.createTextNode(part);
            const a = document.createElement("a");
            a.href = href;
            a.title = source.title + " · " + source.section;
            if (source.kind === "official") {
              a.rel = "noreferrer";
              a.setAttribute("aria-label", a.title);
            }
            a.textContent = part;
            return a;
          }),
        );
      }
      for (const table of article.querySelectorAll("table")) {
        const wrapper = document.createElement("div");
        wrapper.className = "ask-table";
        table.before(wrapper);
        wrapper.append(table);
      }
      if (i === turns.length - 1 && !running) {
        const actions = document.createElement("div");
        actions.className = "ask-message-actions";
        for (const label of ["Copy", turn.failed ? "Retry" : "Regenerate"]) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = label;
          b.onclick = () => {
            if (label === "Copy") {
              void navigator.clipboard.writeText(turn.content).then(
                () => setStatus(workspace, "Copied."),
                () => setStatus(workspace, "Could not copy the response."),
              );
              return;
            }
            const question = turns[i - 1]?.content;
            if (question) {
              turns.splice(i - 1);
              void send(question);
            }
          };
          actions.append(b);
        }
        article.append(actions);
      }
    }
    history.append(article);
  }
  scroll.scrollTop = workspace.scrollTop ?? scroll.scrollHeight;
}
function rememberScroll() {
  const workspace = workspaces[mode];
  if (scroll.clientHeight)
    workspace.scrollTop =
      scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 2
        ? null
        : scroll.scrollTop;
}
function rememberWorkspace() {
  workspaces[mode].draft = input.value;
  rememberScroll();
  save(mode);
}
function setStatus(workspace: Workspace, message: string) {
  workspace.status = message;
  if (workspaces[mode] === workspace) status.textContent = message;
}
function refresh(key: Mode, keepScroll = true) {
  if (mode !== key || panel.hidden) return;
  if (keepScroll) rememberScroll();
  controls();
  render();
}
function showWorkspace() {
  const workspace = workspaces[mode];
  input.value = workspace.draft;
  status.textContent = workspace.status;
  find(".ask-capability").hidden =
    mode !== "web" || dock.dataset.webResearch === "true";
  refresh(mode, false);
}
async function send(question: string) {
  const key = mode;
  const workspace = workspaces[key];
  const value = question.trim();
  if (!value || workspace.running) return;
  const previous = workspace.turns
    .slice(-6)
    .filter((t) => !t.failed)
    .map(({ role, content }) => ({ role, content: content.slice(0, 1200) }));
  const answer: Turn = { role: "assistant", content: "" };
  workspace.turns = [...workspace.turns.slice(-10), { role: "user", content: value }, answer];
  const call = new AbortController();
  workspace.running = call;
  workspace.draft = "";
  workspace.scrollTop = null;
  input.value = "";
  setStatus(workspace, key === "atlas" ? "Finding relevant Atlas sources…" : "Generating response…");
  refresh(key, false);
  let completed = false;
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      signal: call.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: key,
        question: value,
        history: previous,
        page: location.pathname,
      }),
    });
    if (!response.ok)
      throw Error((await response.json()).error || "Ask AI is unavailable.");
    const reader = response
      .body!.pipeThrough(new TextDecoderStream())
      .getReader();
    let buffer = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (workspace.running !== call) return;
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const data = JSON.parse(line);
          if (data.error) throw Error(data.error);
          if (data.sources) answer.sources = data.sources;
          if (data.delta) {
            answer.content += data.delta;
            setStatus(workspace, "Generating response…");
          }
          if (data.done) completed = true;
        }
        refresh(key);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (!completed) throw Error("The response was interrupted.");
    if (workspace.running === call) setStatus(workspace, "Response ready.");
  } catch (e) {
    if (workspace.running !== call) return;
    answer.failed = true;
    setStatus(workspace, call.signal.aborted
      ? "Generation stopped."
      : e instanceof Error
        ? e.message
        : "Ask AI is unavailable.");
  } finally {
    if (workspace.running === call) {
      workspace.running = null;
      refresh(key);
      save(key);
    }
  }
}
function controls() {
  const { running } = workspaces[mode];
  find<HTMLButtonElement>('[type="submit"]').disabled = !!running;
  find('[data-ask="stop"]').hidden = !running;
}
function clear() {
  const workspace = workspaces[mode];
  workspace.running?.abort();
  workspace.running = null;
  workspaces[mode] = emptyWorkspace();
  showWorkspace();
  save(mode);
  input.focus();
}
for (const b of modeButtons)
  b.onclick = () => {
    const next = b.dataset.mode === "web" ? "web" : "atlas";
    if (next === mode) return;
    rememberWorkspace();
    mode = next;
    for (const option of modeButtons)
      option.setAttribute("aria-pressed", String(option === b));
    showWorkspace();
  };
const title = document.querySelector("main h1")?.textContent?.trim() || "";
const suggestions = location.pathname.startsWith("/technologies/")
  ? [`What are the trade-offs of ${title}?`, `How do I start using ${title}?`]
  : location.pathname.startsWith("/guides/")
    ? [
        "What are the prerequisites for this guide?",
        "What does this guide help me build?",
      ]
    : [
        "Compare SQLite and PostgreSQL",
        "Explain a backend concept",
        "Find a guide for using SQLite with Python",
        "Recommend a stack for a small web app",
      ];
for (const value of suggestions) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = value;
  button.onclick = () => {
    input.value = value;
    input.focus();
  };
  find(".ask-suggestions").append(button);
}
const composer = find<HTMLFormElement>("form");
let composing = false;
input.addEventListener("compositionstart", () => {
  composing = true;
});
input.addEventListener("compositionend", () => {
  composing = false;
});
input.addEventListener("keydown", (e) => {
  if (
    e.key !== "Enter" ||
    e.shiftKey ||
    composing ||
    e.isComposing ||
    e.keyCode === 229
  )
    return;
  e.preventDefault();
  if (!e.repeat && !workspaces[mode].running && input.value.trim()) composer.requestSubmit();
});
composer.onsubmit = (e) => {
  e.preventDefault();
  if (!composing) void send(input.value);
};
for (const action of ["min", "close"])
  find('[data-ask="' + action + '"]').onclick = close;
for (const action of ["new", "clear"])
  find('[data-ask="' + action + '"]').onclick = clear;
find('[data-ask="reset"]').onclick = () => {
  dock.dispatchEvent(new Event("ask-reset"));
  align();
};
find('[data-ask="stop"]').onclick = () => workspaces[mode].running?.abort();
find('[data-ask="expand"]').onclick = () => {
  expanded = !expanded;
  panel.toggleAttribute("data-expanded", expanded);
  find('[data-ask="expand"]').setAttribute("aria-pressed", String(expanded));
  align();
};
panel.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    close();
  }
});
window.addEventListener("resize", align);
window.addEventListener("pagehide", () => {
  rememberWorkspace();
  for (const key of modes) workspaces[key].running?.abort();
});
