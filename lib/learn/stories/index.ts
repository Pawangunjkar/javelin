import type { Anim } from '../stage';
import { apis } from './apis';
import { dsa } from './dsa';
import type { Stories } from './kit';
import { linux } from './linux';
import { microservices } from './microservices';
import { networks } from './networks';
import { sql } from './sql';
import { systemDesign } from './system-design';

export const STORIES: Record<string, Stories> = {
  dsa,
  'system-design': systemDesign,
  sql,
  apis,
  microservices,
  networks,
  linux,
};

/** The everyday story of a lesson for the player. The drawings stay out: the browser loads them itself. */
export function storyAnim(topic: string, lesson: string, title: string): Anim | undefined {
  const story = STORIES[topic]?.[lesson];
  return (
    story && {
      kind: 'story',
      story: [topic, lesson],
      title: `Everyday story: ${title}`,
      h: 0,
      items: [],
      edges: [],
      steps: story.steps.map(({ say, marks }) => ({ say, marks, beats: [] })),
    }
  );
}
