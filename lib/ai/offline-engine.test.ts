import { describe, expect, it } from 'vitest';
import { estimateCostUsd, resolveModelConfig } from './llm';
import { answerOfflineQuestion } from './offline-ask';
import { evaluateOfflineMockAnswer } from './offline-mock';
import { expandQueryTerms, textCoversConcept } from './offline-search';
import { getQuestionDetailUncached, searchQuestions } from '@/lib/db/queries';
import { hasRuntimeLlmKey } from '@/lib/runtime/guards';

describe('Offline Search, Ask & Mock Engine (zero API key)', () => {
  it('expands Java/Spring domain synonyms in search queries', async () => {
    const { primary, expanded } = expandQueryTerms('How does gc work in jvm');
    expect(primary).toContain('gc');
    expect(expanded).toContain('garbage');

    const hits = await searchQuestions('hashmap collision treeification');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].id).toBe('COL-006');
  });

  it('answers published questions deeply offline without any LLM key', async () => {
    const res = await answerOfflineQuestion('Why is String immutable in Java?');
    expect(res.mode).toBe('offline-atlas');
    expect(res.matchedId).toBe('CJ-011');
    expect(res.needsReviewDraft).toBe(false);
    expect(res.generatedShort?.oneLiner).toMatch(/^String is immutable/);
    expect(res.generatedShort?.keyPoints.length).toBeGreaterThanOrEqual(3);
    expect(res.deepDive?.howItWorks.length).toBeGreaterThan(0);
    expect(res.deepDive?.codeExample?.code).toContain('String');
    expect(res.deepDive?.diagrams.length).toBeGreaterThan(0);

    const customRes = await answerOfflineQuestion(
      'Explain Resilience4j circuit breaker vs bulkhead'
    );
    expect(customRes.intent).toBe('java_interview');
  });

  it('answers pending bank questions via offline synthesis without failing', async () => {
    const res = await answerOfflineQuestion('Explain ThreadLocal memory leaks in thread pools');
    expect(res.matchedId).toBe('CON-015');
    expect(res.generatedShort?.answer.length).toBeGreaterThan(40);
    expect(res.generatedShort?.keyPoints.length).toBeGreaterThanOrEqual(3);
  });

  it('evaluates candidate mock answers with concept matching and feedback', async () => {
    const detail = await getQuestionDetailUncached('EXC-001');
    expect(detail?.answer).toBeTruthy();

    const strong = evaluateOfflineMockAnswer(
      detail!,
      'Everything extends Throwable which splits into Error for fatal JVM failures like OutOfMemoryError and Exception. Checked exceptions must be caught or declared with throws at compile time, while unchecked RuntimeException is not enforced by the compiler, though all exceptions occur at runtime.'
    );
    expect(strong.score).toBeGreaterThanOrEqual(7);
    expect(strong.coveredKeyPoints.length).toBeGreaterThanOrEqual(3);
    expect(strong.followUpQuestion.length).toBeGreaterThan(10);

    const weak = evaluateOfflineMockAnswer(detail!, 'Exceptions are errors.');
    expect(weak.score).toBeLessThan(strong.score);
    expect(weak.missedKeyPoints.length).toBeGreaterThan(0);
    expect(weak.feedback.length).toBeGreaterThan(20);
  });

  it('matches concept phrases via synonym and stem awareness', () => {
    expect(
      textCoversConcept(
        'HashMap converts linked buckets into a red black tree when threshold 8 is hit',
        'Treeification threshold 8'
      )
    ).toBe(true);
  });

  it('auto-selects cost-friendly gemini-3.5-flash-lite when GOOGLE_API_KEY is present and degrades cleanly without keys', () => {
    const prevGoogle = process.env.GOOGLE_API_KEY;
    const prevAnth = process.env.ANTHROPIC_API_KEY;
    const prevProv = process.env.RUNTIME_PROVIDER;
    const prevModel = process.env.RUNTIME_MODEL;

    try {
      delete process.env.GOOGLE_API_KEY;
      delete process.env.ANTHROPIC_API_KEY;
      delete process.env.RUNTIME_PROVIDER;
      delete process.env.RUNTIME_MODEL;
      expect(hasRuntimeLlmKey()).toBe(false);

      process.env.GOOGLE_API_KEY = 'dummy-test-key';
      expect(hasRuntimeLlmKey()).toBe(true);
      expect(resolveModelConfig('runtime')).toEqual({
        provider: 'google',
        model: 'gemini-3.5-flash-lite',
      });
      expect(estimateCostUsd('gemini-3.5-flash-lite', 1_000_000, 1_000_000)).toBeCloseTo(
        0.5,
        5
      );
    } finally {
      if (prevGoogle === undefined) delete process.env.GOOGLE_API_KEY;
      else process.env.GOOGLE_API_KEY = prevGoogle;
      if (prevAnth === undefined) delete process.env.ANTHROPIC_API_KEY;
      else process.env.ANTHROPIC_API_KEY = prevAnth;
      if (prevProv === undefined) delete process.env.RUNTIME_PROVIDER;
      else process.env.RUNTIME_PROVIDER = prevProv;
      if (prevModel === undefined) delete process.env.RUNTIME_MODEL;
      else process.env.RUNTIME_MODEL = prevModel;
    }
  });
});
