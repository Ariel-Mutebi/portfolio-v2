import { SHADOW_SIZE } from './config.ts';
import type { CarMesh, CarPoint } from './car.ts';

const { columns, rows, width, length } = SHADOW_SIZE;

const toPixel = ({ x, z, height }: CarPoint) => ({
  u: (x / width + 0.5) * columns - 0.5,
  v: (z / length + 0.5) * rows - 0.5,
  height,
});

/** Looks down on the car, keeping the lowest height at each pixel */
function createHeightMap(meshes: CarMesh[]) {
  const heights = new Float32Array(columns * rows).fill(Infinity);

  function lower(column: number, row: number, height: number) {
    if (column < 0 || column >= columns || row < 0 || row >= rows) return;
    const index = row * columns + column;
    heights[index] = Math.min(heights[index], height);
  }

  for (const { points, indices } of meshes) {
    const pixels = points.map(toPixel);

    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [pixels[indices[i]], pixels[indices[i + 1]], pixels[indices[i + 2]]];

      /** Catches triangles too small to cover a pixel's centre */
      for (const { u, v, height } of [a, b, c]) lower(Math.round(u), Math.round(v), height);

      const area = (b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v);
      if (Math.abs(area) < 1e-9) continue;

      for (let row = Math.ceil(Math.min(a.v, b.v, c.v)); row <= Math.max(a.v, b.v, c.v); row++) {
        for (
          let column = Math.ceil(Math.min(a.u, b.u, c.u));
          column <= Math.max(a.u, b.u, c.u);
          column++
        ) {
          const wa = ((b.u - column) * (c.v - row) - (c.u - column) * (b.v - row)) / area;
          const wb = ((c.u - column) * (a.v - row) - (a.u - column) * (c.v - row)) / area;
          const wc = 1 - wa - wb;
          if (Math.min(wa, wb, wc) < -1e-6) continue;

          lower(column, row, wa * a.height + wb * b.height + wc * c.height);
        }
      }
    }
  }

  return heights;
}

/** The lower the surface, the darker the floor beneath it */
const occlude = (heights: Float32Array, falloff: number) =>
  heights.map((height) =>
    Number.isFinite(height) ? Math.exp(-Math.max(height, 0) / falloff) : 0,
  );

/** Averages along one direction. Pixels outside the map count as empty */
const blurAxis = (values: Float32Array, radius: number, horizontal: boolean) =>
  values.map((_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    let sum = 0;

    for (let offset = -radius; offset <= radius; offset++) {
      const x = column + (horizontal ? offset : 0);
      const y = row + (horizontal ? 0 : offset);
      if (x >= 0 && x < columns && y >= 0 && y < rows) sum += values[y * columns + x];
    }

    return sum / (radius * 2 + 1);
  });

const blur = (values: Float32Array, radius: number, passes: number) =>
  Array.from({ length: passes }).reduce<Float32Array>(
    (result) => blurAxis(blurAxis(result, radius, true), radius, false),
    values,
  );

/** Returns two bytes per pixel: contact shadow, then ambient shadow */
export function createShadow(meshes: CarMesh[]) {
  const heights = createHeightMap(meshes);
  const contact = blur(occlude(heights, 0.1), 1, 2);
  const ambient = blur(occlude(heights, 0.7), 8, 3);

  return Uint8Array.from({ length: columns * rows * 2 }, (_, i) => {
    const layer = i % 2 === 0 ? contact : ambient;
    return Math.round(layer[Math.floor(i / 2)] * 255);
  });
}
