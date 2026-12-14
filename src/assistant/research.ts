// Server-only. Call after explicit opt-in, using a public catalog ID.
const repositories = new Map([
  ["express", "expressjs/express"],
  ["fastify", "fastify/fastify"],
  ["flask", "pallets/flask"],
]);

export type ResearchResult =
  | { status: "found"; evidence: ReleaseEvidence }
  | { status: "unsupported" | "not-found" | "rate-limited" | "unavailable" | "cancelled" };

type ReleaseEvidence = {
  kind: "live-release";
  source: "github";
  technology: string;
  url: string;
  version: string;
  publishedAt: string;
  retrievedAt: string;
};

// Leave capacity below GitHub's shared unauthenticated limit of 60 requests
// per hour per IP. Each lookup has one request and never follows redirects.
const attempts: number[] = [];
let active = false;

export async function researchLatestRelease(technology: string, signal?: AbortSignal): Promise<ResearchResult> {
  if (signal?.aborted) return { status: "cancelled" };
  const repo = repositories.get(technology);
  if (!repo) return { status: "unsupported" };
  const now = Date.now();
  while (attempts.length && now - attempts[0] >= 3_600_000) attempts.shift();
  if (active || attempts.length >= 30) return { status: "rate-limited" };
  attempts.push(now);
  active = true;
  const deadline = AbortSignal.timeout(4000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      redirect: "error",
      signal: combined,
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "BackendAtlas-release-research",
      },
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 404) return { status: "not-found" };
      if (response.status === 429 || response.status === 403 &&
          (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")))
        return { status: "rate-limited" };
      return { status: "unavailable" };
    }
    if (!response.body) return { status: "unavailable" };
    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0;
    let json = "";
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 256 * 1024) return { status: "unavailable" };
        json += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel();
      reader.releaseLock();
    }
    const release = JSON.parse(json + decoder.decode());
    combined.throwIfAborted();
    // Only typed metadata leaves this adapter. Release notes, asset URLs and
    // other repository-controlled text are discarded before reaching a caller.
    const tag = release?.tag_name;
    if (typeof tag !== "string" || !/^v?[0-9]+(?:\.[0-9]+){1,3}$/.test(tag) || tag.length > 32 ||
        release.draft !== false || release.prerelease !== false ||
        typeof release.published_at !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(release.published_at) ||
        !Number.isFinite(Date.parse(release.published_at))) return { status: "unavailable" };
    const url = `https://github.com/${repo}/releases/tag/${tag}`;
    if (release.html_url !== url) return { status: "unavailable" };
    return { status: "found", evidence: {
      kind: "live-release", source: "github", technology, url, version: tag,
      publishedAt: release.published_at, retrievedAt: new Date().toISOString(),
    } };
  } catch {
    return { status: signal?.aborted ? "cancelled" : "unavailable" };
  } finally {
    active = false;
  }
}
