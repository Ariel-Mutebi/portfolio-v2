import { resolve } from 'node:path';

export const INPUT = resolve('src/assets/porsche.glb');
export const OUTPUT = resolve('src/data/airflow-paths.json');

/** Use 1 if the nose faces +Z, or -1 if it faces -Z */
export const NOSE_DIRECTION: 1 | -1 = 1;

export const HALF_LENGTH = 3;
export const STEP = 0.05;
export const SAMPLES = Math.round((HALF_LENGTH * 2) / STEP) + 1;

/** The gap between the body and the closest lines */
export const CLEARANCE = 0.06;

export const TOP_LANES = [-0.6, -0.3, 0, 0.3, 0.6];
export const TOP_HEIGHTS = [0.15, 0.4, 0.65, 0.9];
export const SIDE_HEIGHTS = [0.25, 0.5];
export const SIDE_OFFSETS = [0.15, 0.4, 0.65];
export const SAMPLE_RADIUS = 0.15;

/** The texture size in pixels, and the floor area it covers in scene units */
export const SHADOW_SIZE = {
  columns: 128,
  rows: 256,
  width: 3.6,
  length: 6,
};
export const SHADOW_OUTPUT = resolve('src/assets/car-shadow.bin');
