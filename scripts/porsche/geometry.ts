import type { mat4, vec3 } from '@gltf-transform/core';

export interface Box {
  min: vec3;
  max: vec3;
}

export const mapAxes = (map: (axis: 0 | 1 | 2) => number): vec3 => [map(0), map(1), map(2)];

/** Applies a column-major 4x4 matrix to a point */
export const transformPoint =
  (matrix: mat4) =>
    ([x, y, z]: vec3): vec3 =>
      mapAxes(
        (row) => matrix[row] * x + matrix[row + 4] * y + matrix[row + 8] * z + matrix[row + 12],
      );

const emptyBox: Box = {
  min: [Infinity, Infinity, Infinity],
  max: [-Infinity, -Infinity, -Infinity],
};

export const boundsOf = (points: vec3[]) =>
  points.reduce<Box>(
    (box, point) => ({
      min: mapAxes((axis) => Math.min(box.min[axis], point[axis])),
      max: mapAxes((axis) => Math.max(box.max[axis], point[axis])),
    }),
    emptyBox,
  );

export const cornersOf = ({ min, max }: Box) =>
  Array.from({ length: 8 }, (_, corner) =>
    mapAxes((axis) => (corner & (1 << axis) ? max[axis] : min[axis])),
  );
