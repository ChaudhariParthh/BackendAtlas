import { terrain } from "../lib/terrain";
import { createField } from "./terrain-field";

function mount(host: HTMLElement) {
  const canvas = host.querySelector<HTMLCanvasElement>("canvas")!;
  const button = host.querySelector<HTMLButtonElement>(
    "[data-terrain-control]",
  )!;
  const events = new AbortController();
  const { signal } = events;
  let userPaused = false;
  let paused = false;
  let elapsed = 0,
    paintedElapsed = 0,
    started: number | undefined,
    frame = 0;
  let width = 0,
    height = 0,
    slowFrames = 0,
    lastFrame = 0;
  let visible = false,
    coarse = false,
    ready = false;
  let draw: ReturnType<typeof createField> | undefined;
  let ctx: CanvasRenderingContext2D | null = null;
  let muted = "",
    accent = "",
    day = false;
  let resizeObserver: ResizeObserver | undefined;
  let intersection: IntersectionObserver | undefined;
  let theme: MutationObserver | undefined;
  let resolution: MediaQueryList | undefined;

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (started !== undefined) elapsed = paintedElapsed;
    started = undefined;
    lastFrame = 0;
  }

  function dispose() {
    stop();
    events.abort();
    resizeObserver?.disconnect();
    intersection?.disconnect();
    theme?.disconnect();
    resolution?.removeEventListener("change", watchDpr);
    button.hidden = true;
    delete host.dataset.terrainReady;
  }

  function fail() {
    if (signal.aborted) return;
    dispose();
    if (import.meta.env.DEV)
      console.warn("Atlas terrain is using its static contour frame.");
  }

  function paint(now: number) {
    if (!draw || !ctx || signal.aborted) return;
    try {
      paintedElapsed =
        (elapsed + (started === undefined ? 0 : Math.max(0, now - started))) %
        terrain.period;
      draw(ctx, paintedElapsed, muted, accent, day);
      if (!ready) {
        ready = true;
        host.dataset.terrainReady = "";
        button.hidden = false;
      }
    } catch {
      fail();
    }
  }

  function tick(now: number) {
    frame = 0;
    if (signal.aborted || started === undefined) return;
    if (!coarse && lastFrame) {
      slowFrames =
        now - lastFrame > 23 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 18) {
        coarse = true;
        resize(true);
      }
    }
    lastFrame = now;
    paint(now);
    if (!signal.aborted) frame = requestAnimationFrame(tick);
  }

  function schedule() {
    if (signal.aborted) return;
    if (!draw || !visible || document.hidden || paused) {
      stop();
      if (visible && !document.hidden) paint(performance.now());
    } else if (started === undefined) {
      started = performance.now();
      paint(started);
      if (!signal.aborted) frame = requestAnimationFrame(tick);
    }
  }

  function palette() {
    const styles = getComputedStyle(canvas);
    muted = styles.getPropertyValue("--muted").trim();
    accent = styles.getPropertyValue("--accent").trim();
    day = document.documentElement.dataset.theme === "light";
    if (visible && !document.hidden) paint(performance.now());
  }

  function resize(force = false) {
    if (!ctx || signal.aborted) return;
    try {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        draw = undefined;
        schedule();
        return;
      }
      const nativeDpr = Math.min(window.devicePixelRatio || 1, terrain.maxDpr);
      const dpr = Math.min(
        coarse ? Math.max(Math.min(1, nativeDpr), nativeDpr * 0.8) : nativeDpr,
        Math.sqrt(terrain.maxPixels / (rect.width * rect.height)),
      );
      const bw = Math.max(1, Math.round(rect.width * dpr));
      const bh = Math.max(1, Math.round(rect.height * dpr));
      if (
        !force &&
        draw &&
        width === rect.width &&
        height === rect.height &&
        canvas.width === bw &&
        canvas.height === bh
      )
        return;
      width = rect.width;
      height = rect.height;
      draw = createField(width, height, bw, bh, coarse);
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      if (visible && !document.hidden) paint(performance.now());
      schedule();
    } catch {
      fail();
    }
  }

  function watchDpr() {
    resolution?.removeEventListener("change", watchDpr);
    resolution = matchMedia(
      `(resolution: ${window.devicePixelRatio || 1}dppx)`,
    );
    resolution.addEventListener("change", watchDpr, { once: true });
    resize();
  }

  function viewport() {
    const rect = host.getBoundingClientRect();
    visible = rect.bottom > 0 && rect.top < innerHeight;
    schedule();
  }

  function syncPlayback() {
    paused = userPaused;
    const label = paused
      ? "Resume terrain animation"
      : "Pause terrain animation";
    button.setAttribute("aria-label", label);
    button.title = label;
    button.dataset.paused = String(paused);
    schedule();
  }

  try {
    ctx = canvas.getContext("2d");
    if (!ctx || typeof requestAnimationFrame !== "function") {
      fail();
      return dispose;
    }
    palette();
    syncPlayback();
    viewport();
    watchDpr();
    if (signal.aborted) return dispose;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(canvas);
    }
    window.addEventListener(
      "resize",
      () => {
        resize();
        viewport();
      },
      { signal },
    );
    if (typeof IntersectionObserver !== "undefined") {
      intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      });
      intersection.observe(host);
    } else
      window.addEventListener("scroll", viewport, { passive: true, signal });
    theme = new MutationObserver(palette);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    button.addEventListener(
      "click",
      () => {
        userPaused = !userPaused;
        syncPlayback();
      },
      { signal },
    );
    canvas.addEventListener("contextlost", fail, { signal });
    document.addEventListener("visibilitychange", schedule, { signal });
    window.addEventListener("pagehide", stop, { signal });
    window.addEventListener(
      "pageshow",
      (event) => {
        if (event.persisted) {
          // Back/Forward can restore this controller without running mount again.
          userPaused = false;
          syncPlayback();
        }
        resize();
        viewport();
      },
      { signal },
    );
  } catch {
    fail();
  }
  return dispose;
}

let host: HTMLElement | null = null;
let unmount: (() => void) | undefined;
const lifecycle = new AbortController();
function release() {
  unmount?.();
  unmount = undefined;
  host = null;
}
function initialize() {
  const next = document.querySelector<HTMLElement>(".hero-backdrop");
  if (next === host) return;
  release();
  host = next;
  if (host) unmount = mount(host);
}
const options = { signal: lifecycle.signal };
window.addEventListener("pageshow", initialize, options);
window.addEventListener(
  "pagehide",
  (event) => {
    if (!event.persisted) release();
  },
  options,
);
document.addEventListener("astro:page-load", initialize, options);
document.addEventListener("astro:before-swap", release, options);
initialize();
import.meta.hot?.dispose(() => {
  lifecycle.abort();
  release();
});
