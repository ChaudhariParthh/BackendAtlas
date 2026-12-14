const BASE_URL = "https://openrouter.ai/api/v1";
const FREE_MODEL = "openrouter/free";

async function* responseText(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 512_000) throw Error("Provider response limit");
      yield decoder.decode(value, { stream: true });
    }
    yield decoder.decode();
  } finally {
    try {
      await reader.cancel();
    } catch {}
    reader.releaseLock();
  }
}

export async function* events(stream: ReadableStream<Uint8Array>) {
  let buffer = "";
  for await (const text of responseText(stream)) {
    buffer += text;
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trimEnd();
      buffer = buffer.slice(newline + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
      newline = buffer.indexOf("\n");
    }
  }
  if (buffer.startsWith("data:")) yield buffer.slice(5).trim();
}

export async function readCompletion(stream: ReadableStream<Uint8Array>) {
  let body = "";
  for await (const text of responseText(stream)) body += text;
  return JSON.parse(body);
}

export function settings() {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  const base =
    process.env.OPENROUTER_BASE_URL?.trim().replace(/\/$/, "") || BASE_URL;
  const model = process.env.OPENROUTER_MODEL?.trim() || FREE_MODEL;
  return {
    connection:
      process.env.AI_ASSISTANT_ENABLED === "true" &&
      key &&
      base === BASE_URL &&
      model === FREE_MODEL
        ? { key, endpoint: new URL(base + "/chat/completions"), model }
        : null,
    perMinute: limit(process.env.AI_REQUESTS_PER_MINUTE, 6, 60),
    concurrent: limit(process.env.AI_MAX_CONCURRENT, 2, 10),
  };
}

export function requestCompletion(
  connection: NonNullable<ReturnType<typeof settings>["connection"]>,
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  signal: AbortSignal,
  atlas = false,
  roadmap?: { maxTokens: number; schema: object },
) {
  return fetch(connection.endpoint, {
    method: "POST",
    redirect: "error",
    signal,
    headers: {
      Authorization: "Bearer " + connection.key,
      "Content-Type": "application/json",
      Accept: roadmap ? "application/json" : "text/event-stream",
    },
    body: JSON.stringify({
      model: connection.model,
      stream: !roadmap,
      max_tokens: roadmap?.maxTokens ?? (atlas ? 1400 : 800),
      ...(atlas && { reasoning: { effort: "low" } }),
      ...(roadmap && {
        reasoning: { enabled: false },
        response_format: { type: "json_schema", json_schema: {
          name: "roadmap_advice", strict: true, schema: roadmap.schema,
        } },
      }),
      messages,
    }),
  });
}

export function providerFailure(status: unknown) {
  switch (status) {
    case 401:
      return { status: 503, message: "Ask AI provider authentication failed." };
    case 402:
      return {
        status: 503,
        message: "OpenRouter declined the request due to an account limit.",
      };
    case 429:
      return {
        status: 429,
        message: "OpenRouter is at its usage limit. Try again later.",
      };
    case 408:
    case 504:
      return { status: 504, message: "The request timed out." };
    default:
      return {
        status: 502,
        message: "The configured AI provider or model is unavailable.",
      };
  }
}

export function retryAfter(value: string | null) {
  if (!value) return undefined;
  if (/^\d+$/.test(value)) return value;
  const date = Date.parse(value);
  return Number.isFinite(date)
    ? String(Math.max(0, Math.ceil((date - Date.now()) / 1000)))
    : undefined;
}

function limit(value: string | undefined, fallback: number, max: number) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : fallback;
}
