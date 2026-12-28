import type { Anim } from '../stage';
import { apis } from './apis';
import { dsa } from './dsa';
import { linux } from './linux';
import { microservices } from './microservices';
import { networks } from './networks';
import { sql } from './sql';
import { systemDesign } from './system-design';

/** topic → lesson slug → animations, in the order `@anim 1`, `@anim 2`, … */
export const ANIMS: Record<string, Record<string, Anim[]>> = {
  dsa,
  'system-design': systemDesign,
  sql,
  apis,
  microservices,
  networks,
  linux,
};
