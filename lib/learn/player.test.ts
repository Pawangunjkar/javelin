import { describe, expect, it } from 'vitest';
import { ANIMS } from './anims';
import { isMoving, makeReducer, startState, type PlayerState } from './player';
import { SENIOR } from './senior';
import { STORIES, storyAnim } from './stories';

const story = storyAnim('dsa', 'arrays', 'Arrays')!;
const every = [
  ...[...Object.values(ANIMS), ...Object.values(SENIOR)].flatMap((topic) => Object.values(topic).flat()),
  ...Object.entries(STORIES).flatMap(([topic, all]) => Object.keys(all).map((lesson) => storyAnim(topic, lesson, lesson)!)),
];

/** Plays from the start until it stops; the voice says one step in `voiceMs`. */
function playAll(anim: (typeof every)[number], voiceMs: number | null, still = false) {
  const reduce = makeReducer(anim, still);
  let s: PlayerState = reduce(startState, { type: 'toggle' });
  const seen = new Set<number>();
  let ms = 0;
  let since = 0;
  let run = s.run;
  while (s.auto && ms < 600_000) {
    s = reduce(s, { type: 'tick', dt: 50, voice: voiceMs !== null });
    ms += 50;
    seen.add(s.step);
    if (s.run !== run) [run, since] = [s.run, 0];
    since += 50;
    if (voiceMs !== null && s.heard === 'no') {
      s = reduce(s, { type: 'spoken', run, part: Math.min(1, since / voiceMs) });
      if (since >= voiceMs) s = reduce(s, { type: 'heard', run, ok: true });
    }
  }
  return { s, ms, seen };
}

describe('player', () => {
  it('plays every animation to its end, with and without a voice', () => {
    for (const anim of every) {
      for (const voice of [null, 6000]) {
        const { s, ms, seen } = playAll(anim, voice);
        expect(seen.size, anim.title).toBe(anim.steps.length);
        expect(s.auto, anim.title).toBe(false);
        expect(ms / anim.steps.length, anim.title).toBeLessThan(25_000);
        expect(s.hits, anim.title).not.toContain(null);
      }
    }
  });

  it('waits for the voice before the next step', () => {
    const { ms } = playAll(story, 20_000);
    expect(ms).toBeGreaterThanOrEqual(20_000 * story.steps.length);
  });

  it('shows a mark only when the voice has reached it', () => {
    const reduce = makeReducer(story, false);
    let s = reduce(startState, { type: 'toggle' });
    for (let i = 0; i < 40; i += 1) s = reduce(s, { type: 'tick', dt: 50, voice: true });
    expect(s.hits[0]).toBeNull();
    s = reduce(s, { type: 'spoken', run: s.run, part: 0.99 });
    s = reduce(s, { type: 'tick', dt: 50, voice: true });
    expect(s.hits[0]).toBeGreaterThan(0);
  });

  it('stands still after Pause and goes on after Play', () => {
    const reduce = makeReducer(story, false);
    let s = reduce(startState, { type: 'toggle' });
    s = reduce(s, { type: 'tick', dt: 50, voice: false });
    s = reduce(s, { type: 'toggle' });
    expect(isMoving(story, s, false)).toBe(false);
    const clock = s.clock;
    s = reduce(s, { type: 'toggle' });
    expect(s.auto).toBe(true);
    expect(s.clock).toBe(clock);
  });

  it('shows the finished picture at once when movement is not wanted', () => {
    const s = makeReducer(story, true)(startState, { type: 'go', step: 1 });
    expect(s.hits.every((hit) => hit !== null && hit < 0)).toBe(true);
  });
});
