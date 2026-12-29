import { describe, expect, it } from 'vitest';
import { getLessons } from '../lessons';
import { speakable, speechChunks } from '../speak';
import { LEARN_TOPICS } from '../topics';
import { storyAnim, STORIES } from '.';
import { paint } from './kit';

/** A canvas that draws nothing, but notices numbers that a real one would swallow. */
function blankCanvas(bad: string[]) {
  const target: Record<string, unknown> = {
    measureText: (s: string) => ({ width: s.length * 20 }),
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
  };
  return new Proxy(target, {
    get: (t, key: string) =>
      t[key] ??
      ((...args: unknown[]) => {
        if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) bad.push(`${key}(${args.join(', ')})`);
      }),
    set: (t, key: string, value) => {
      if (typeof value === 'number' && !Number.isFinite(value)) bad.push(`${key} = ${value}`);
      t[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

describe.each(LEARN_TOPICS)('Stories: $slug', ({ slug }) => {
  const stories = Object.entries(STORIES[slug]);

  it('every lesson has one, right after its everyday text', () => {
    const lessons = getLessons(slug);
    expect(stories.map(([lesson]) => lesson).sort()).toEqual(lessons.map((l) => l.slug).sort());
    for (const lesson of lessons) {
      const texts = lesson.blocks.filter((b) => b.type === 'md' && b.text.startsWith('## Think of it like this'));
      expect(texts, lesson.slug).toHaveLength(1);
    }
  });

  it('can be read aloud, with the marks in order', () => {
    for (const [lesson, { steps }] of stories) {
      expect(steps.length, lesson).toBeGreaterThan(1);
      for (const { say, marks } of steps) {
        expect(say).not.toContain('|');
        expect(speakable(say), lesson).not.toMatch(/[^\p{L}\d .,'’?!:;()–-]/u);
        expect(Math.max(...speechChunks(say).map((c) => c.length)), say).toBeLessThan(170);
        expect(marks, say).toEqual([...marks].sort((a, b) => a - b));
      }
    }
  });

  it('draws every picture at every moment without broken numbers', () => {
    const bad: string[] = [];
    const canvas = blankCanvas(bad);
    for (const [lesson, story] of stories) {
      story.steps.forEach(({ marks }, step) => {
        for (let shown = 0; shown <= marks.length; shown += 1) {
          for (const time of [0, 0.4, 7]) {
            const hits = marks.map((_, i) => (i < shown ? time : -1));
            expect(() => paint(canvas, 600, 'sans-serif', story, step, time, hits), `${lesson} ${step + 1}`).not.toThrow();
          }
        }
      });
    }
    expect(bad).toEqual([]);
  });

  it('gives the page only plain data', () => {
    for (const [lesson] of stories) {
      const anim = storyAnim(slug, lesson, 'Title');
      expect(JSON.parse(JSON.stringify(anim))).toEqual(anim);
    }
  });
});
