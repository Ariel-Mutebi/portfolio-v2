import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MathUtils,
  Mesh,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import airflowVertexShader from './shaders/airflow.vert?raw';
import airflowFragmentShader from './shaders/airflow.frag?raw';
import { threeColor } from '../../../lib/colors.ts';

/** Change the airflow's look here. Times are in seconds */
const getAirflowAppearance = () => ({
  color: threeColor('--color-steel-800'),
  width: 2,
  opacity: 0.75,
  speed: 3,
  sweepDelay: 0.4,
  sweepDuration: 1.5,
});

/** Downloads the baked paths and turns them into points */
export async function loadAirflowPaths(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Airflow request failed: ${response.status}`);

  const data: number[][] = await response.json();

  return data.map((values) =>
    Array.from({ length: values.length / 3 }, (_, i) => new Vector3().fromArray(values, i * 3)),
  );
}

/** Combines all paths into one geometry made of thin ribbons */
function createRibbons(paths: Vector3[][]) {
  const positions: number[] = [];
  const tangents: number[] = [];
  const sides: number[] = [];
  const distances: number[] = [];
  const progress: number[] = [];
  const seeds: number[] = [];
  const indices: number[] = [];

  paths.forEach((points, line) => {
    let distance = 0;
    /** Staggers the pulses so the lines don't move in step */
    const seed = (line * 0.618) % 1;

    points.forEach((point, i) => {
      if (i > 0) distance += point.distanceTo(points[i - 1]);

      const next = points[Math.min(i + 1, points.length - 1)];
      const previous = points[Math.max(i - 1, 0)];
      const tangent = next.clone().sub(previous).normalize();
      const start = positions.length / 3;

      for (const side of [-1, 1]) {
        positions.push(point.x, point.y, point.z);
        tangents.push(tangent.x, tangent.y, tangent.z);
        sides.push(side);
        distances.push(distance);
        progress.push(i / (points.length - 1));
        seeds.push(seed);
      }

      if (i < points.length - 1) {
        indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
      }
    });
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aTangent', new Float32BufferAttribute(tangents, 3));
  geometry.setAttribute('aSide', new Float32BufferAttribute(sides, 1));
  geometry.setAttribute('aDistance', new Float32BufferAttribute(distances, 1));
  geometry.setAttribute('aProgress', new Float32BufferAttribute(progress, 1));
  geometry.setAttribute('aSeed', new Float32BufferAttribute(seeds, 1));
  geometry.setIndex(indices);

  return geometry;
}

/** Creates the animated airflow lines */
export function createAirflow(paths: Vector3[][]) {
  const appearance = getAirflowAppearance();
  const geometry = createRibbons(paths);
  const material = new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(appearance.color) },
      uWidth: { value: appearance.width },
      uOpacity: { value: appearance.opacity },
      uSpeed: { value: appearance.speed },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uResolution: { value: new Vector2(1, 1) },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: airflowVertexShader,
    fragmentShader: airflowFragmentShader,
  });

  const mesh = new Mesh(geometry, material);

  /** Starts below zero, so the still car is seen first */
  let sweepTime = -appearance.sweepDelay;

  return {
    mesh,
    update(delta: number) {
      /** Wraps after a long run to keep the number small */
      material.uniforms.uTime.value = MathUtils.euclideanModulo(
        material.uniforms.uTime.value + delta,
        1000,
      );

      sweepTime += delta;
      /** Eases in and out, staying between 0 and 1 */
      material.uniforms.uReveal.value = MathUtils.smoothstep(
        sweepTime,
        0,
        appearance.sweepDuration,
      );
    },
    /** Shows the complete lines straight away */
    completeSweep() {
      sweepTime = appearance.sweepDuration;
      material.uniforms.uReveal.value = 1;
    },
    resize(width: number, height: number) {
      material.uniforms.uResolution.value.set(width, height);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
