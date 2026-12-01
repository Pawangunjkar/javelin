import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import type { CodeExample } from '@/lib/schema';

const execFileAsync = promisify(execFile);

export interface CompileResult {
  passed: boolean;
  checkedCount: number;
  skippedCount: number;
  errors: Array<{ exampleId: string; message: string }>;
}

function inferClassName(code: string, fallback = 'Main'): string {
  const publicMatch = code.match(/\bpublic\s+(?:class|interface|record|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/);
  if (publicMatch) return publicMatch[1];
  const anyMatch = code.match(/\b(?:class|interface|record|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/);
  return anyMatch ? anyMatch[1] : fallback;
}

function isSpringSnippet(code: string): boolean {
  return /\borg\.springframework\b|@SpringBootApplication|@RestController|@Service|@Repository|@Transactional|@Entity/.test(
    code
  );
}

export async function compileJavaSnippets(
  examples: CodeExample[]
): Promise<CompileResult> {
  const errors: Array<{ exampleId: string; message: string }> = [];
  let checkedCount = 0;
  let skippedCount = 0;
  const compileSpring = process.env.COMPILE_SPRING === '1';

  for (const ex of examples) {
    if (ex.language !== 'java' || !ex.runnableStandalone) {
      skippedCount++;
      continue;
    }
    if (!compileSpring && isSpringSnippet(ex.code)) {
      skippedCount++;
      continue;
    }

    const workDir = mkdtempSync(path.join(tmpdir(), 'javelin-javac-'));
    try {
      const className = inferClassName(ex.code);
      const filename =
        ex.filename && ex.filename.endsWith('.java')
          ? ex.filename
          : `${className}.java`;
      const filePath = path.join(workDir, filename);
      writeFileSync(filePath, ex.code, 'utf-8');

      await execFileAsync('javac', ['--release', '21', '-d', workDir, filePath], {
        timeout: 15_000,
      });
      checkedCount++;
    } catch (err) {
      checkedCount++;
      const stderr =
        err && typeof err === 'object' && 'stderr' in err
          ? String((err as { stderr: unknown }).stderr)
          : err instanceof Error
            ? err.message
            : String(err);
      errors.push({ exampleId: ex.id, message: stderr.trim() });
    } finally {
      rmSync(workDir, { recursive: true, force: true });
    }
  }

  return {
    passed: errors.length === 0,
    checkedCount,
    skippedCount,
    errors,
  };
}
