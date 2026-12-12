export function mountDock(
  dock: HTMLElement,
  button: HTMLButtonElement,
  open: () => void,
) {
  const key = "atlas-ask-position";
  let position = { x: 1, y: 1 };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y))
      position = saved;
  } catch {}
  const clamp = (n: number) => Math.max(0, Math.min(1, n));
  const bounds = () => ({
    x: Math.max(1, document.documentElement.clientWidth - 152),
    y: Math.max(1, window.innerHeight - 74),
  });
  const align = () => {
    const size = bounds();
    dock.style.setProperty("--ask-x", 16 + clamp(position.x) * size.x + "px");
    dock.style.setProperty("--ask-y", 16 + clamp(position.y) * size.y + "px");
    dock.dataset.side = position.x > 0.5 ? "right" : "left";
    dock.dataset.vertical = position.y > 0.5 ? "bottom" : "top";
  };
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(position));
    } catch {}
  };
  dock.addEventListener("ask-reset", () => {
    position = { x: 1, y: 1 };
    align();
    persist();
  });
  let drag:
    { id: number; x: number; y: number; left: number; top: number } | undefined;
  let moved = false;
  button.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    moved = false;
    const rect = button.getBoundingClientRect();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: rect.left,
      top: rect.top,
    };
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    dock.dataset.dragging = "";
    const size = bounds();
    position = {
      x: clamp((drag.left + dx - 16) / size.x),
      y: clamp((drag.top + dy - 16) / size.y),
    };
    align();
  });
  function release() {
    if (moved) persist();
    drag = undefined;
    delete dock.dataset.dragging;
  }
  button.addEventListener("pointerup", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("click", (e) => {
    if (!moved || e.detail === 0) open();
    moved = false;
  });
  button.addEventListener("keydown", (e) => {
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!delta && e.key !== "Home") return;
    e.preventDefault();
    if (delta) {
      const size = bounds();
      position = {
        x: clamp(position.x + (delta[0] * 24) / size.x),
        y: clamp(position.y + (delta[1] * 24) / size.y),
      };
      align();
      persist();
    } else dock.dispatchEvent(new Event("ask-reset"));
  });
  const sync = () => {
    const hidden = !!document.querySelector("dialog[open]");
    const restore = dock.hidden && !hidden && dock.dataset.open !== undefined;
    dock.hidden = hidden;
    if (restore) dock.querySelector("textarea")?.focus({ preventScroll: true });
  };
  const observer = new MutationObserver(sync);
  document
    .querySelectorAll("dialog")
    .forEach((dialog) =>
      observer.observe(dialog, { attributes: true, attributeFilter: ["open"] }),
    );
  window.addEventListener("resize", align);
  align();
  sync();
}
