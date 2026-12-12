import {
  angleAt,
  illumination,
  projection,
  surface,
  terrain,
} from "../lib/terrain";

const lightLevels = 64;

// Each entry combines the two theme inks with one pixel's stroke coverage.
// Use two views of the same RGBA bytes so packed writes work on either endianness.
function inkTable(muted: string, accent: string, day: boolean) {
  const rgb = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const base = rgb(muted),
    glint = rgb(accent);
  const colors = day ? terrain.day : terrain.night;
  const bytes = new Uint8ClampedArray((lightLevels + 1) * 256 * 4);
  for (let level = 0; level <= lightLevels; level++) {
    const light = level / lightLevels;
    for (let coverage = 0; coverage < 256; coverage++) {
      const cover = coverage / 255;
      const a = light * cover,
        b = colors.base * cover * (1 - a);
      const index = (level * 256 + coverage) * 4;
      for (let c = 0; c < 3; c++)
        bytes[index + c] = (glint[c] * a + base[c] * b) / (a + b || 1);
      bytes[index + 3] = (a + b) * 255;
    }
  }
  return new Uint32Array(bytes.buffer);
}

export function createField(
  width: number,
  height: number,
  bw: number,
  bh: number,
  coarse: boolean,
) {
  const { left, span, scale } = projection(width, height);
  const sx = (scale * bw) / width,
    sy = (scale * bh) / height;
  const first = Math.floor((left - terrain.inset) / terrain.cell);
  const cells = Math.ceil((left + span - terrain.inset) / terrain.cell) - first;
  const litSteps = coarse ? 3 : 5,
    darkSteps = coarse ? 1 : 2;
  const stride = litSteps + darkSteps,
    columns = cells * stride + 1;
  const xs = new Float32Array(columns);
  const base = new Float32Array(columns * terrain.rows);
  const sine = new Float32Array(base.length),
    cosine = new Float32Array(base.length);
  const image = new ImageData(bw, bh);
  const pixels = new Uint32Array(image.data.buffer);
  const highlightEdge = new Float32Array(bw);
  for (let px = 0; px < bw; px++) {
    const position = (px + 0.5) / sx + left - terrain.inset;
    const offset =
      position - Math.floor(position / terrain.cell) * terrain.cell;
    // Taper the light along the contour over three reference pixels at each end.
    const edge = Math.max(
      0,
      Math.min(1, offset / 3, (terrain.litLength - offset) / 3),
    );
    highlightEdge[px] = edge * edge * (3 - 2 * edge);
  }
  for (let col = 0; col < columns; col++) {
    const step = col % stride;
    const offset =
      step <= litSteps
        ? (step * terrain.litLength) / litSteps
        : terrain.litLength +
          ((step - litSteps) * (terrain.cell - terrain.litLength)) / darkSteps;
    const x =
      (first + Math.floor(col / stride)) * terrain.cell +
      terrain.inset +
      offset;
    xs[col] = (x - left) * sx;
    for (let row = 0; row < terrain.rows; row++) {
      const i = row * columns + col;
      const [a, b, c] = surface(x, row);
      base[i] = a * sy;
      sine[i] = b * sy;
      cosine[i] = c * sy;
    }
  }

  let inks: Uint32Array | undefined,
    lastMuted = "",
    lastAccent = "",
    lastDay = false;
  return function draw(
    ctx: CanvasRenderingContext2D,
    elapsed: number,
    muted: string,
    accent: string,
    day: boolean,
  ) {
    if (
      !inks ||
      lastMuted !== muted ||
      lastAccent !== accent ||
      lastDay !== day
    ) {
      inks = inkTable(muted, accent, day);
      lastMuted = muted;
      lastAccent = accent;
      lastDay = day;
    }
    const phase = angleAt(elapsed),
      c = Math.cos(phase),
      s = Math.sin(phase);
    const palette = day ? terrain.day : terrain.night;
    pixels.fill(0);
    // Scan only the thin ribbon intersected by each contour. One bitmap upload avoids
    // hundreds of individually composited strokes on software Canvas 2D backends.
    for (let row = 0; row < terrain.rows; row++) {
      const alpha = row % 5 === 0 ? palette.crest : palette.glint;
      let i = row * columns;
      let y = base[i] + sine[i] * c + cosine[i] * s;
      for (let cell = 0; cell < cells; cell++) {
        const level = Math.round(
          illumination(row, first + cell, phase) * alpha * lightLevels,
        );
        for (let step = 0; step < stride; step++) {
          const col = cell * stride + step,
            x = xs[col],
            nextX = xs[col + 1];
          i++;
          const nextY = base[i] + sine[i] * c + cosine[i] * s;
          const slope = (nextY - y) / (nextX - x);
          const half = terrain.stroke * sy * 0.5 * Math.sqrt(1 + slope * slope);
          const firstPixel = Math.max(0, Math.ceil(x - 0.5));
          const endPixel = Math.min(bw, Math.ceil(nextX - 0.5));
          let center = y + (firstPixel + 0.5 - x) * slope;
          for (let px = firstPixel; px < endPixel; px++, center += slope) {
            const ink =
              step < litSteps ? Math.round(level * highlightEdge[px]) * 256 : 0;
            const top = center - half,
              bottom = center + half;
            const endY = Math.min(bh, Math.ceil(bottom));
            for (let py = Math.max(0, Math.floor(top)); py < endY; py++) {
              const coverage = Math.min(py + 1, bottom) - Math.max(py, top);
              pixels[py * bw + px] = inks[ink + Math.round(coverage * 255)];
            }
          }
          y = nextY;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
  };
}
