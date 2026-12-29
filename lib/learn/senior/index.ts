import type { Anim } from '../stage';
import { apis } from './apis';
import { dsa } from './dsa';
import { linux } from './linux';
import { microservices } from './microservices';
import { networks } from './networks';
import { sql } from './sql';
import { systemDesign } from './system-design';

/** Senior level: topic → lesson slug → animations. The text is in content/learn-senior/<topic>.md. */
export const SENIOR: Record<string, Record<string, Anim[]>> = {
  dsa,
  'system-design': systemDesign,
  sql,
  apis,
  microservices,
  networks,
  linux,
};
