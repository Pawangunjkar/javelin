import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CodeExample } from '@/lib/schema';
import { compileJavaSnippets } from './javac-validator';

describe('compileJavaSnippets (javac --release 21)', () => {
  it('compiles the JVM-001 golden Java 21 snippet cleanly', async () => {
    const golden = JSON.parse(
      readFileSync(path.resolve(process.cwd(), 'content/golden/JVM-001.json'), 'utf-8')
    ) as { codeExamples: CodeExample[] };

    const res = await compileJavaSnippets(golden.codeExamples);
    expect(res.errors).toEqual([]);
    expect(res.passed).toBe(true);
    expect(res.checkedCount).toBe(1);
  });

  it('catches invalid Java syntax and reports diagnostics', async () => {
    const broken: CodeExample[] = [
      {
        id: 'bad-java',
        title: 'Broken',
        language: 'java',
        filename: 'Broken.java',
        runnableStandalone: true,
        code: 'public class Broken { public static void main(String[] args) { int x = "wrong"; } }',
      },
    ];
    const res = await compileJavaSnippets(broken);
    expect(res.passed).toBe(false);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].exampleId).toBe('bad-java');
  });
});
