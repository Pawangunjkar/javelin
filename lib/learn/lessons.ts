import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import { parseLessons, type Lesson } from './parse';

const DIR = path.join(process.cwd(), 'content', 'learn');

const SENIOR_DIR = path.join(process.cwd(), 'content', 'learn-senior');

/** The senior level of a topic: the same lessons, for people who know the basics. */
export const getSeniorLessons = cache((topic: string): Lesson[] =>
  parseLessons(readFileSync(path.join(SENIOR_DIR, `${topic}.md`), 'utf8'))
);

/** Lessons of a topic, in order. Files: content/learn/<topic>-1.md, <topic>-2.md, … */
export const getLessons = cache((topic: string): Lesson[] =>
  readdirSync(DIR)
    .filter((file) => file.startsWith(`${topic}-`) && /-\d+\.md$/.test(file))
    .filter((file) => file.replace(/-\d+\.md$/, '') === topic)
    .sort()
    .flatMap((file) => parseLessons(readFileSync(path.join(DIR, file), 'utf8')))
);
