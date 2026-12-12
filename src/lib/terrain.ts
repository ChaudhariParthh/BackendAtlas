// Measurements in reference pixels, relative to the bottom of the 68 px header.
export const terrain = {
  width: 1280,
  height: 526,
  rows: 48,
  period: 6000,
  spacing: 11,
  firstRow: 2,
  amplitude: 40,
  fold: 20,
  waveX: 0.009,
  waveRow: 0.17,
  foldX: 0.016,
  foldRow: -0.09,
  cell: 60,
  litLength: 42,
  inset: 2,
  lightRow: 0.12,
  lightCell: 0.38,
  stroke: 1.52,
  maxPixels: 2_500_000,
  maxDpr: 2,
  night: { base: 0.225, glint: 0.17, crest: 0.49 },
  day: { base: 0.25, glint: 0.18, crest: 0.44 },
} as const;

export const angleAt = (elapsed: number) =>
  ((elapsed % terrain.period) / terrain.period) * 2 * Math.PI;

// Store the static fold and the two coefficients of sin(wave + phase).
// The live renderer only needs two trigonometric evaluations per frame for geometry.
export function surface(x: number, row: number) {
  const wave = x * terrain.waveX + row * terrain.waveRow;
  return [
    terrain.firstRow +
      row * terrain.spacing +
      terrain.fold * Math.cos(x * terrain.foldX + row * terrain.foldRow),
    terrain.amplitude * Math.sin(wave),
    terrain.amplitude * Math.cos(wave),
  ] as const;
}

export function illumination(row: number, cell: number, phase: number) {
  const wave = Math.sin(
    row * terrain.lightRow + cell * terrain.lightCell - phase,
  );
  // Feather the passage of the leading/trailing edge across individual strokes.
  const t = Math.max(0, Math.min(1, (wave - 0.11) / 0.22));
  return t * t * (3 - 2 * t);
}

export function projection(width: number, height: number) {
  const scale = height / terrain.height;
  const span = width / scale;
  // On small screens, crop toward the illuminated ridges; keep both axes at the same scale.
  const left = (terrain.width - span) * (span < terrain.width ? 0.72 : 0.5);
  return { scale, left, span };
}
