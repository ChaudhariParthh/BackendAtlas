import type { APIRoute } from "astro";
import { readFile } from "node:fs/promises";
import { atlasEvidenceRules, conversationalStyle } from "../../assistant/conversation";
import {
  buildKnowledge,
  retrieve,
  type Source,
} from "../../assistant/knowledge";
import {
  events,
  providerFailure,
  readCompletion,
  requestCompletion,
  retryAfter,
  settings,
} from "../../assistant/provider";

export const prerender = false;
const recent = new Map<string, number[]>();
let active = 0;
let index: Promise<Source[]> | undefined;
let refreshAt = 0;
function knowledgeIndex() {
  if (!index || (import.meta.env.DEV && Date.now() >= refreshAt)) {
    refreshAt = Date.now() + 30_000;
    const loading = import.meta.env.DEV
      ? buildKnowledge()
      : readFile("dist/client/atlas-knowledge.json", "utf8")
          .then((text) => JSON.parse(text) as Source[])
          .catch(buildKnowledge);
    index = loading;
    loading.catch(() => {
      if (index === loading) index = undefined;
    });
  }
  return index;
}
const outputLimit = "The model reached its output limit. Try a narrower question.";
const emptyAnswer = "The model returned no answer text. Please retry.";
const error = (status: number, message: string, retry?: string) =>
  Response.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(retry && { "Retry-After": retry }),
      },
    },
  );
export const GET: APIRoute = () =>
  Response.json(
    { enabled: Boolean(settings().connection), webResearch: false },
    { headers: { "Cache-Control": "no-store" } },
  );

export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  const config = settings();
  if (!config.connection) return error(503, "Ask AI is unavailable.");
  if (request.headers.get("origin") !== url.origin)
    return error(403, "Use Ask AI from BackendAtlas.");
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return error(415, "Expected JSON.");
  let data;
  try {
    const reader = request
      .body!.pipeThrough(new TextDecoderStream())
      .getReader();
    let body = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        body += value;
        if (body.length > 18000) {
          await reader.cancel();
          return error(413, "This conversation is too long.");
        }
      }
    } finally {
      reader.releaseLock();
    }
    data = JSON.parse(body);
  } catch {
    return error(400, "The request could not be read.");
  }
  if (
    !data ||
    typeof data.question !== "string" ||
    !data.question.trim() ||
    data.question.length > 2000
  )
    return error(400, "Enter a question of up to 2,000 characters.");
  if (data.mode !== "atlas" && data.mode !== "web")
    return error(400, "Choose Atlas Knowledge or Web Research.");
  const atlas = data.mode === "atlas";
  const history = Array.isArray(data.history)
    ? (data.history as unknown[])
        .slice(-6)
        .filter(
          (
            m: unknown,
          ): m is { role: "user" | "assistant"; content: string } => {
            if (!m || typeof m !== "object") return false;
            const turn = m as Record<string, unknown>;
            return (
              (turn.role === "user" || turn.role === "assistant") &&
              typeof turn.content === "string"
            );
          },
        )
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }))
    : [];
  const now = Date.now();
  for (const [address, times] of recent)
    if (now - times[times.length - 1] >= 60000) recent.delete(address);
  const times = (recent.get(clientAddress) || []).filter(
    (t) => now - t < 60000,
  );
  if (times.length >= config.perMinute || active >= config.concurrent)
    return error(
      429,
      "Ask AI is busy or at its usage limit. Try again shortly.",
      "60",
    );
  recent.set(clientAddress, [...times, now]);
  active++;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  request.signal.addEventListener("abort", cancel, { once: true });
  if (request.signal.aborted) cancel();
  const deadline = setTimeout(() => abort.abort(new DOMException("Deadline", "TimeoutError")), 55000);
  const timedOut = () => abort.signal.reason?.name === "TimeoutError";
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    active--;
    clearTimeout(deadline);
    request.signal.removeEventListener("abort", cancel);
  };
  try {
    const knowledge = atlas ? await knowledgeIndex() : [];
    abort.signal.throwIfAborted();
    const sources = retrieve(
      knowledge,
      data.question,
      typeof data.page === "string" ? data.page : "",
      history
        .filter((m) => m.role === "user")
        .slice(-2)
        .map((m) => m.content)
        .reverse()
        .join("\n"),
      history.filter((m) => m.role === "assistant").at(-1)?.content,
    );
    const system = atlas
      ? "You are BackendAtlas's knowledge assistant.\n" + conversationalStyle + "\n" + atlasEvidenceRules
      : "You are a general-purpose AI assistant.\n" + conversationalStyle +
        "\nLive search is unavailable. Answer from general knowledge. Never claim to have performed research, invent citations or include source links. Flag uncertainty or the need for current information.";
    const upstream = await requestCompletion(
      config.connection,
      [
        { role: "system", content: system },
        ...history,
        {
          role: "user",
          content: atlas
            ? JSON.stringify({
                question: data.question,
                evidence: sources.map((s, i) => ({
                  id: i + 1,
                  title: s.title,
                  section: s.section,
                  text: s.kind === "official" ? undefined : s.text,
                })),
              })
            : data.question,
        },
      ],
      abort.signal,
      atlas,
    );
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel();
      release();
      const { status, message } = providerFailure(upstream.status);
      const retry = retryAfter(upstream.headers.get("Retry-After"));
      return error(
        status,
        message,
        retry ?? (status === 429 ? "60" : undefined),
      );
    }
    const encode = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: object) =>
          controller.enqueue(encode.encode(JSON.stringify(event) + "\n"));
        try {
          send({
            sources: sources.map(({ title, url, section, kind }) => ({
              title,
              url,
              section,
              kind,
            })),
          });
          let size = 0;
          if (
            upstream.headers.get("content-type")?.includes("text/event-stream")
          ) {
            let done = false;
            let limited = false;
            for await (const line of events(upstream.body!)) {
              if (line === "[DONE]") {
                done = true;
                break;
              }
              const chunk = JSON.parse(line);
              const finish = chunk.choices?.[0]?.finish_reason;
              if (finish === "length") limited = true;
              if (finish === "stop") done = true;
              if (
                chunk.error ||
                chunk.choices?.[0]?.finish_reason === "error"
              ) {
                send({ error: providerFailure(chunk.error?.code).message });
                return;
              }
              const delta = chunk.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta) {
                const bounded = delta.slice(0, 6000 - size);
                size += bounded.length;
                send({ delta: bounded });
                if (size >= 6000) {
                  limited = true;
                  break;
                }
              }
            }
            if (limited) return send({ error: outputLimit });
            if (!done) throw Error("Incomplete provider response");
            if (!size) return send({ error: emptyAnswer });
          } else {
            const payload = await readCompletion(upstream.body!);
            if (payload.error) {
              send({ error: providerFailure(payload.error.code).message });
              return;
            }
            const delta = payload.choices?.[0]?.message?.content;
            if (typeof delta === "string" && delta.trim())
              send({ delta: delta.slice(0, 6000) });
            if (payload.choices?.[0]?.finish_reason === "length" || delta?.length > 6000)
              return send({ error: outputLimit });
            if (typeof delta !== "string" || !delta.trim())
              return send({ error: emptyAnswer });
          }
          send({ done: true });
        } catch {
          if (!request.signal.aborted)
            try {
              send({
                error: timedOut()
                  ? "The request timed out."
                  : "The AI response was interrupted.",
              });
            } catch {}
        } finally {
          release();
          try {
            controller.close();
          } catch {}
        }
      },
      cancel() {
        cancel();
        release();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    release();
    if (request.signal.aborted) return error(499, "Request cancelled.");
    return error(
      timedOut() ? 504 : 502,
      timedOut()
        ? "The request timed out."
        : "The AI service could not be reached.",
    );
  }
};
