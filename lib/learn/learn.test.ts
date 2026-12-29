import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANIMS } from './anims';
import { problems } from './check';
import { getLessons, getSeniorLessons } from './lessons';
import { SENIOR } from './senior';
import { LEARN_TOPICS } from './topics';

describe.each(LEARN_TOPICS)('Learn: $slug', ({ slug }) => {
  const lessons = getLessons(slug);

  it('has 20 lessons with unique slugs', () => {
    expect(lessons).toHaveLength(20);
    expect(new Set(lessons.map((l) => l.slug)).size).toBe(20);
  });

  it('every lesson has an idea, an animation, questions and a reminder', () => {
    for (const lesson of lessons) {
      const kinds = lesson.blocks.map((b) => b.type);
      expect(lesson.idea, lesson.slug).not.toBe('');
      expect(kinds, lesson.slug).toEqual(expect.arrayContaining(['md', 'anim', 'qa', 'remember']));
    }
  });

  it('has the senior level for every lesson', () => {
    const senior = getSeniorLessons(slug);
    expect(senior.map((l) => l.slug)).toEqual(lessons.map((l) => l.slug));
    for (const lesson of senior) {
      const kinds = lesson.blocks.map((b) => b.type);
      expect(lesson.idea, lesson.slug).not.toBe('');
      expect(kinds, lesson.slug).toEqual(expect.arrayContaining(['md', 'anim', 'qa', 'remember']));
    }
  });

  it.each([
    ['basic', getLessons(slug), ANIMS[slug]],
    ['senior', getSeniorLessons(slug), SENIOR[slug]],
  ])('every %s animation is used exactly once', (_, lessons, anims) => {
    expect(Object.keys(anims).sort()).toEqual(lessons.map((l) => l.slug).sort());
    for (const lesson of lessons) {
      const used = lesson.blocks.flatMap((b) => (b.type === 'anim' ? [b.index] : []));
      expect(used, lesson.slug).toEqual(anims[lesson.slug].map((_, i) => i));
    }
  });

  it.each([ANIMS[slug], SENIOR[slug]])('animations stay on stage, do not overlap and stay readable', (all) => {
    const report = Object.entries(all).flatMap(([lesson, anims]) =>
      anims.flatMap((anim) => problems(anim).map((p) => `${lesson} · ${anim.title} · ${p}`))
    );
    expect(report).toEqual([]);
  });
});

it('every lesson file belongs to a topic', () => {
  const slugs = LEARN_TOPICS.map((t) => t.slug);
  for (const file of readdirSync(path.join(process.cwd(), 'content', 'learn'))) {
    expect(slugs).toContain(file.replace(/-\d+\.md$/, ''));
    expect(readFileSync(path.join(process.cwd(), 'content', 'learn', file), 'utf8')).toMatch(/^# /);
  }
});
