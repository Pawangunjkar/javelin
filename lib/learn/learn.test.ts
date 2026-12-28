import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ANIMS } from './anims';
import { problems } from './check';
import { getLessons } from './lessons';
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

  it('every animation is used exactly once', () => {
    const anims = ANIMS[slug];
    expect(Object.keys(anims).sort()).toEqual(lessons.map((l) => l.slug).sort());
    for (const lesson of lessons) {
      const used = lesson.blocks.flatMap((b) => (b.type === 'anim' ? [b.index] : []));
      expect(used, lesson.slug).toEqual(anims[lesson.slug].map((_, i) => i));
    }
  });

  it('animations stay on stage, do not overlap and stay readable', () => {
    const report = Object.entries(ANIMS[slug]).flatMap(([lesson, anims]) =>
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
