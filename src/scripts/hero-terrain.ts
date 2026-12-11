const canvas = document.querySelector<HTMLCanvasElement>(".hero-terrain");
const context = canvas?.getContext("2d");

if (canvas && context) mountTerrain(canvas, context);

function mountTerrain(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const theme = document.documentElement;
  const cycle = 6000;
  let width = 0;
  let height = 0;
  let visible = false;
  let frame = 0;
  let previousTime: number | undefined;
  let elapsed = 1600;
  let accent = "";
  let muted = "";
  let light = false;

  function draw(time: number, moving: boolean) {
    context.clearRect(0, 0, width, height);
    context.globalAlpha = light ? 0.34 : 0.5;
    const phase = (time / cycle) * Math.PI * 2;
    const spacing = width < 600 ? 10 : 12;
    const columns = Math.max(44, Math.ceil(width / 18));
    const rows = Math.ceil(height / spacing);
    const amplitude = Math.min(54, width * 0.072);
    const contours = new Path2D();

    // Warp horizontally flowing rows in two dimensions. The secondary
    // waves squeeze adjacent rows together into moving ridges.
    for (let row = -9; row <= rows + 9; row++) {
      const baseline = row * spacing;
      const latitude = baseline / height;
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        const x = u * width;
        const main = Math.sin(u * 15.3 + latitude * 2.3 - phase);
        const fold = Math.sin(u * 20.2 - latitude * 6.8 + phase);
        const drift = Math.sin(u * 8.8 + latitude * 5 + phase);
        const y = baseline + amplitude * (main + 0.48 * fold + 0.32 * drift);
        if (col === 0) contours.moveTo(x, y);
        else contours.lineTo(x, y);
      }
    }
    context.lineWidth = 0.95;
    context.strokeStyle = moving ? travelingLight(time) : muted;
    context.stroke(contours);
  }

  function travelingLight(time: number) {
    // The gradient coordinate is x/width + .49 * y/height. Extend
    // it past both ends so each band enters and exits without a jump.
    const directionY = (width * 0.49) / height;
    const scale = width / (1 + directionY ** 2);
    const start = -0.4 * scale;
    const end = 1.89 * scale;
    const gradient = context.createLinearGradient(
      start,
      start * directionY,
      end,
      end * directionY,
    );
    gradient.addColorStop(0, muted);
    gradient.addColorStop(1, muted);
    for (const offset of [0, 0.5]) {
      const center = (((time / cycle + offset) % 1) * 1.97 + 0.16) / 2.29;
      gradient.addColorStop(center - 0.06, muted);
      gradient.addColorStop(center - 0.018, muted);
      gradient.addColorStop(center, accent);
      gradient.addColorStop(center + 0.022, muted);
      gradient.addColorStop(center + 0.06, muted);
    }
    return gradient;
  }

  function tick(now: number) {
    if (previousTime !== undefined)
      elapsed = (elapsed + now - previousTime) % cycle;
    previousTime = now;
    draw(elapsed, true);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    if (!visible || document.hidden || !width || !height) return;
    if (motion.matches) draw(1600, false);
    else frame = requestAnimationFrame(tick);
  }

  function readPalette() {
    const styles = getComputedStyle(canvas);
    accent = styles.getPropertyValue("--accent").trim();
    light = theme.dataset.theme === "light";
    const contour = styles.getPropertyValue("--muted").trim();
    muted = light ? contour : `color-mix(in srgb, ${contour} 65%, transparent)`;
  }

  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    if (!width || !height) return;
    const scale = Math.min(
      devicePixelRatio || 1,
      1,
      Math.sqrt(300_000 / (width * height)),
    );
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(
      canvas.width / width,
      0,
      0,
      canvas.height / height,
      0,
      0,
    );
    update();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  new MutationObserver(() => {
    readPalette();
    update();
  }).observe(theme, { attributes: true, attributeFilter: ["data-theme"] });
  motion.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  readPalette();
}
