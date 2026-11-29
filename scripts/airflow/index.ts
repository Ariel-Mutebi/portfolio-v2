import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { INPUT, OUTPUT } from './config.ts';
import { createPaths } from './paths.ts';
import { prepareCar } from './car.ts';
import { readModel } from './read-model.ts';

const { points, floorY } = prepareCar(await readModel(INPUT));
const paths = createPaths(points, floorY);

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, JSON.stringify(paths));
console.log(`Saved ${paths.length} paths to ${OUTPUT}`);
