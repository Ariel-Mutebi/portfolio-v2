import { boundsOf, cornersOf, mapAxes, transformPoint } from './geometry.ts';
import type { Part } from './read-model.ts';

export interface CarPoint {
  x: number;
  height: number;
  z: number;
}

export interface CarMesh {
  points: CarPoint[];
  indices: number[];
}

/** Matches how Three.js's Box3 measures the model by default */
const measureModel = (parts: Part[]) =>
  boundsOf(
    parts.flatMap(({ localPoints, matrix }) =>
      cornersOf(boundsOf(localPoints)).map(transformPoint(matrix)),
    ),
  );

const isSolid = ({ materialName }: Part) => !materialName.startsWith('EXT_RIM_BLUR');

export function prepareCar(parts: Part[]) {
  const { min, max } = measureModel(parts);
  const size = mapAxes((axis) => max[axis] - min[axis]);
  const center = mapAxes((axis) => (max[axis] + min[axis]) / 2);
  /** Must match normaliseModel in model.ts */
  const scale = 4 / Math.max(...size);
  const floorY = (min[1] - center[1]) * scale;

  const meshes = parts.filter(isSolid).map(({ localPoints, matrix, indices }) => ({
    indices,
    points: localPoints.map(transformPoint(matrix)).map((point): CarPoint => {
      const [x, y, z] = mapAxes((axis) => (point[axis] - center[axis]) * scale);
      return { x, height: y - floorY, z };
    }),
  }));

  const points = meshes.flatMap((mesh) => mesh.points);

  return { meshes, points, floorY };
}
