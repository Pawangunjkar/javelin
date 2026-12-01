import { readFileSync } from 'node:fs';
import path from 'node:path';

const promptDir = path.resolve(process.cwd(), 'pipeline/prompts');
const goldenDir = path.resolve(process.cwd(), 'content/golden');

let cachedBaseline: string | null = null;
let cachedGoldenFewShot: string | null = null;

export function loadBaselinePrompt(): string {
  if (!cachedBaseline) {
    cachedBaseline = readFileSync(path.join(promptDir, 'baseline.md'), 'utf-8');
  }
  return cachedBaseline;
}

export function loadPrompt(name: string): string {
  return readFileSync(path.join(promptDir, `${name}.md`), 'utf-8');
}

export function loadGoldenFewShot(): string {
  if (!cachedGoldenFewShot) {
    const jvm = JSON.parse(
      readFileSync(path.join(goldenDir, 'JVM-001.json'), 'utf-8')
    );
    const web = JSON.parse(
      readFileSync(path.join(goldenDir, 'WEB-001.json'), 'utf-8')
    );
    cachedGoldenFewShot = JSON.stringify(
      [
        {
          id: jvm.id,
          shortAnswer: jvm.shortAnswer,
          diagrams: jvm.diagrams.slice(0, 1),
        },
        {
          id: web.id,
          shortAnswer: web.shortAnswer,
          diagrams: web.diagrams.slice(0, 1),
        },
      ],
      null,
      2
    );
  }
  return cachedGoldenFewShot;
}
