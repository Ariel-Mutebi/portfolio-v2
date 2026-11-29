import {
  CLEARANCE,
  HALF_LENGTH,
  NOSE_DIRECTION,
  SAMPLE_RADIUS,
  SIDE_HEIGHTS,
  SIDE_OFFSETS,
  STEP,
  TOP_HEIGHTS,
  TOP_LANES,
} from './config.ts';
import type { CarPoint } from './car.ts';
import { createProfile, smoothProfile } from './profiles.ts';

type Place = (surface: number, z: number) => number[];

const isNear = (value: number, target: number) => Math.abs(value - target) <= SAMPLE_RADIUS;

/** Pushes a line away from the body. Lines farther out bend less */
const deflect = (offset: number, surface: number) =>
  Math.hypot(offset, surface + CLEARANCE * Math.min(1, surface / 0.2));

const round = (value: number) => Number(value.toFixed(3));

/** Creates one line as a flat list: x, y, z, x, y, z... */
const createPath = (profile: number[], place: Place) =>
  profile
    .flatMap((surface, i) => {
      /** Saving every second point keeps the file small */
      if (i % 2 !== 0) return [];
      return place(surface, NOSE_DIRECTION * (HALF_LENGTH - i * STEP));
    })
    .map(round);

const createTopPaths = (points: CarPoint[], floorY: number) =>
  TOP_LANES.flatMap((x) => {
    const profile = smoothProfile(
      createProfile(points, (point) => (isNear(point.x, x) ? point.height : undefined)),
    );

    return TOP_HEIGHTS.map((offset) =>
      createPath(profile, (surface, z) => [x, floorY + deflect(offset, surface), z]),
    );
  });

const createSidePaths = (points: CarPoint[], floorY: number) =>
  [-1, 1].flatMap((side) =>
    SIDE_HEIGHTS.flatMap((height) => {
      const profile = smoothProfile(
        createProfile(points, (point) =>
          isNear(point.height, height) ? side * point.x : undefined,
        ),
      );

      return SIDE_OFFSETS.map((offset) =>
        createPath(profile, (surface, z) => [
          side * deflect(offset, surface),
          floorY + height,
          z,
        ]),
      );
    }),
  );

export const createPaths = (points: CarPoint[], floorY: number) => [
  ...createTopPaths(points, floorY),
  ...createSidePaths(points, floorY),
];
