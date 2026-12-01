import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseQuestionBank } from './parser';

describe('parseQuestionBank', () => {
  const bankPath = path.resolve(process.cwd(), 'content/question-bank.md');
  const markdown = readFileSync(bankPath, 'utf-8');

  it('parses all 16 topics and 198 questions from content/question-bank.md', () => {
    const parsed = parseQuestionBank(markdown);
    expect(parsed.topics).toHaveLength(16);
    expect(parsed.rows).toHaveLength(198);

    const ids = new Set(parsed.rows.map((r) => r.id));
    expect(ids.size).toBe(198);

    const jvm001 = parsed.rows.find((r) => r.id === 'JVM-001');
    expect(jvm001).toBeDefined();
    expect(jvm001?.fromRealInterview).toBe(true);
    expect(jvm001?.sourceTags).toEqual(['U49']);
    expect(jvm001?.diagramHints).toEqual(['architecture', 'compare']);
    expect(jvm001?.level).toBe('J');
    expect(jvm001?.frequency).toBe('high');

    const realInterviewCount = parsed.rows.filter((r) => r.fromRealInterview).length;
    expect(realInterviewCount).toBeGreaterThan(40);
  });

  it('supports appending a new topic and question without code changes', () => {
    const sample = `
## K8S · Kubernetes for Java

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| K8S-001 | How do liveness and readiness probes work with Spring Boot Actuator? | sequence, flow | M | H | U69 | Must: /actuator/health/liveness and readiness. |
`;
    const parsed = parseQuestionBank(sample);
    expect(parsed.topics).toHaveLength(1);
    expect(parsed.topics[0].id).toBe('K8S');
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0].fromRealInterview).toBe(true);
    expect(parsed.rows[0].mustCover).toContain('/actuator/health/liveness');
  });

  it('produces deterministic hashes for identical rows', () => {
    const first = parseQuestionBank(markdown);
    const second = parseQuestionBank(markdown);
    expect(first.rows[0].contentHash).toBe(second.rows[0].contentHash);
  });
});
