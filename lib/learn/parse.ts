export type LessonBlock =
  | { type: 'md'; text: string }
  | { type: 'code'; lang: string; title: string; code: string }
  | { type: 'anim'; index: number }
  | { type: 'qa'; items: Array<{ q: string; a: string }> }
  | { type: 'remember'; text: string };

export interface Lesson {
  slug: string;
  title: string;
  /** The whole idea in one sentence. */
  idea: string;
  blocks: LessonBlock[];
}

/**
 * Lesson file format:
 *   # slug | Title
 *   > one-line idea
 *   free markdown, ```lang Title code blocks, `@anim 1` where an animation goes
 *   ## Interview questions   → lines "Q: …" / "A: …"
 *   ## Remember              → highlighted note
 */
export function parseLessons(source: string): Lesson[] {
  const lessons: Lesson[] = [];
  let lesson: Lesson | null = null;
  let buffer: string[] = [];
  let mode: 'md' | 'qa' | 'remember' = 'md';

  const flush = () => {
    const text = buffer.join('\n').trim();
    buffer = [];
    if (!lesson || !text) return;
    if (mode === 'md') lesson.blocks.push({ type: 'md', text });
    else if (mode === 'remember') lesson.blocks.push({ type: 'remember', text });
    else {
      const items = text.split(/^Q:\s*/m).filter(Boolean).map((part) => {
        const [q, a] = part.split(/^A:\s*/m);
        if (!a) throw new Error(`[${lesson!.slug}] question without answer: ${q}`);
        return { q: q.trim(), a: a.trim() };
      });
      lesson.blocks.push({ type: 'qa', items });
    }
  };

  const lines = source.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    const fence = /^```(\w+)\s*(.*)$/.exec(line);
    if (fence) {
      if (mode !== 'md') throw new Error(`[${lesson?.slug}] code block inside ${mode}`);
      flush();
      const code: string[] = [];
      for (i += 1; i < lines.length && lines[i] !== '```'; i += 1) code.push(lines[i]);
      if (i >= lines.length) throw new Error(`[${lesson?.slug}] code block is not closed`);
      lesson!.blocks.push({ type: 'code', lang: fence[1], title: fence[2].trim(), code: code.join('\n') });
      continue;
    }

    const head = /^# ([a-z0-9-]+) \| (.+)$/.exec(line);
    if (head) {
      flush();
      mode = 'md';
      lesson = { slug: head[1], title: head[2].trim(), idea: '', blocks: [] };
      lessons.push(lesson);
      continue;
    }
    if (!lesson) continue;

    if (line.startsWith('> ') && !lesson.idea) {
      lesson.idea = line.slice(2).trim();
      continue;
    }
    const anim = /^@anim (\d+)$/.exec(line);
    if (anim) {
      flush();
      lesson.blocks.push({ type: 'anim', index: Number(anim[1]) - 1 });
      continue;
    }
    if (line.startsWith('## ')) {
      flush();
      const name = line.slice(3).trim();
      mode = name === 'Interview questions' ? 'qa' : name === 'Remember' ? 'remember' : 'md';
      if (mode !== 'md') continue;
    }
    buffer.push(line);
  }
  flush();
  return lessons;
}
