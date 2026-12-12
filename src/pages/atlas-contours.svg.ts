import { illumination, surface, terrain } from "../lib/terrain";

// A prerendered, script-independent mask. The page supplies its color in both themes.
export function GET() {
  const start = -640;
  const end = 1920;
  const paths: string[] = [];
  for (let row = 0; row < terrain.rows; row++) {
    const point = (x: number) => {
      const [base, sine] = surface(x, row);
      return `${x},${(base + sine).toFixed(1)}`;
    };
    const line = [];
    for (let x = start; x <= end; x += 12) line.push(point(x));
    paths.push(`<path opacity=".35" d="M${line.join(" ")}"/>`);
    for (
      let cell = Math.floor(start / terrain.cell);
      cell * terrain.cell < end;
      cell++
    ) {
      const alpha = illumination(row, cell, 0) * (row % 5 === 0 ? 0.8 : 0.35);
      if (alpha < 0.01) continue;
      const points = [];
      for (let dx = 0; dx <= terrain.litLength; dx += 7)
        points.push(point(cell * terrain.cell + terrain.inset + dx));
      paths.push(
        `<path opacity="${alpha.toFixed(2)}" d="M${points.join(" ")}"/>`,
      );
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${start} 0 ${end - start} ${terrain.height}" fill="none" stroke="white" stroke-width="${terrain.stroke}">${paths.join("")}</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
}
