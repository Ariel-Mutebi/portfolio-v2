import { HALF_LENGTH, NOSE_DIRECTION, SAMPLES, STEP } from './config.ts';
import type { CarPoint } from './car.ts';

type Transform = (values: number[]) => number[];

/** Records the farthest reach at each step from nose to tail */
export function createProfile(
  points: CarPoint[],
  measure: (point: CarPoint) => number | undefined,
) {
  const profile = Array<number>(SAMPLES).fill(0);

  for (const point of points) {
    const index = Math.round((HALF_LENGTH - NOSE_DIRECTION * point.z) / STEP);
    if (index < 0 || index >= SAMPLES) continue;

    const reach = measure(point);
    if (reach !== undefined) profile[index] = Math.max(profile[index], reach);
  }

  return profile;
}

const pipe =
  (...steps: Transform[]): Transform =>
    (input) =>
      steps.reduce((values, step) => step(values), input);

/** Limits how quickly a profile can fall */
const limitFall =
  (drop: number): Transform =>
    (values) =>
      values.reduce<number[]>((result, value, i) => {
        result.push(i === 0 ? value : Math.max(value, result[i - 1] - drop));
        return result;
      }, []);

const reverse: Transform = (values) => [...values].reverse();

const windowed =
  (radius: number, combine: (neighbours: number[]) => number): Transform =>
    (values) =>
      values.map((_, i) => combine(values.slice(Math.max(0, i - radius), i + radius + 1)));

const dilate = (radius: number) => windowed(radius, (values) => Math.max(...values));

const blur = (radius: number) =>
  windowed(radius, (values) => values.reduce((sum, value) => sum + value, 0) / values.length);

export const smoothProfile = pipe(
  /** Falls gently behind obstacles */
  limitFall(0.35 * STEP),
  /** Starts rising before reaching obstacles */
  reverse,
  limitFall(0.9 * STEP),
  reverse,
  /** Widening the peaks first stops the blur cutting into them */
  dilate(6),
  blur(3),
  blur(3),
);
