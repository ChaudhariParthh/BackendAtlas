import type { APIRoute } from "astro";
import { knowledgeIndex } from "../../assistant/knowledge-index";
import { providerFailure, readCompletion, requestCompletion, settings } from "../../assistant/provider";
import { roadmapTask, validateAdvice } from "../../assistant/roadmap";
import { validatedSelections } from "../../lib/roadmap-request";

export const prerender = false;
const recent = new Map<string, number[]>();
const active = new Set<string>();
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const POST: APIRoute = async ({ request, url, clientAddress }) => {
  const { connection, perMinute, concurrent } = settings();
  if (!connection) return reply({ error: "offline" }, 503);
  if (request.headers.get("origin") !== url.origin) return reply({ error: "origin" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "type" }, 415);
  let input;
  try {
    const reader = request.body!.getReader();
    const decoder = new TextDecoder();
    let body = "";
    let bytes = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 4096) {
        await reader.cancel();
        return reply({ error: "size" }, 413);
      }
      body += decoder.decode(part.value, { stream: true });
    }
    input = validatedSelections(JSON.parse(body + decoder.decode()));
  } catch {
    return reply({ error: "input" }, 400);
  }
  const now = Date.now();
  for (const [key, times] of recent) if (now - times.at(-1)! >= 60000) recent.delete(key);
  const times = (recent.get(clientAddress) ?? []).filter(t => now - t < 60000);
  if (times.length >= Math.min(3, perMinute) || active.has(clientAddress) || active.size >= concurrent)
    return reply({ error: "limit" }, 429);
  recent.set(clientAddress, [...times, now]);
  active.add(clientAddress);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(90000)]);
  try {
    const task = roadmapTask(input, await knowledgeIndex());
    signal.throwIfAborted();
    const result = await requestCompletion(connection, task.messages, signal, false, task);
    if (!result.ok || !result.body) {
      await result.body?.cancel();
      return reply({ error: "provider" }, providerFailure(result.status).status);
    }
    const payload = await readCompletion(result.body);
    if (payload.error) return reply({ error: "provider" }, providerFailure(payload.error.code).status);
    const choice = payload.choices?.[0];
    const usage = {
      input: Number(payload.usage?.prompt_tokens) || null,
      output: Number(payload.usage?.completion_tokens) || null,
    };
    if (choice?.finish_reason === "length") return reply({ error: "length", usage }, 502);
    try {
      const content = choice?.message?.content;
      if (choice?.finish_reason !== "stop" || typeof content !== "string" || content.includes(connection.key))
        throw Error("Invalid output");
      const advice = validateAdvice(JSON.parse(content), task);
      if (JSON.stringify(advice).includes(connection.key)) throw Error("Invalid output");
      return reply({ advice, usage });
    } catch {
      return reply({ error: "invalid", usage }, 502);
    }
  } catch {
    if (request.signal.aborted) return reply({ error: "cancelled" }, 499);
    return signal.aborted ? reply({ error: "timeout" }, 504) : reply({ error: "provider" }, 502);
  } finally {
    active.delete(clientAddress);
  }
};
