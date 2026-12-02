import { NextResponse } from 'next/server';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { z } from 'zod';
import { generateStructured } from '@/lib/ai/llm';
import {
  answerOfflineQuestion,
  type OfflineDeepDivePayload,
} from '@/lib/ai/offline-ask';
import {
  canSpendRuntimeUsd,
  checkRateLimit,
  hasRuntimeLlmKey,
  isFeatureAskEnabled,
  recordRuntimeSpend,
} from '@/lib/runtime/guards';

export const maxDuration = 60;

// Gemini response_schema rejects JSON Schema `exclusiveMinimum` (e.g. z.number().positive())
const AskGeneratedSchema = z.object({
  shortAnswer: z.object({
    oneLiner: z.string(),
    answer: z.string(),
    keyPoints: z.array(z.string()),
  }),
  why: z.string(),
  howItWorks: z.array(
    z.object({
      stepNumber: z.number().int(),
      title: z.string(),
      detail: z.string(),
    })
  ),
  realWorld: z.string(),
  codeSnippet: z
    .object({
      title: z.string(),
      language: z.string(),
      code: z.string(),
    })
    .optional(),
  pitfall: z.object({
    title: z.string(),
    explanation: z.string(),
  }),
  followUp: z.object({
    question: z.string(),
    answer: z.string(),
  }),
  memoryHook: z.string(),
});

export async function POST(request: Request) {
  if (!isFeatureAskEnabled()) {
    return NextResponse.json(
      { error: 'Ask Javelin is disabled (FEATURE_ASK=false).' },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { query?: string };
  const query = (body.query ?? '').trim().slice(0, 500);
  if (!query) {
    return NextResponse.json({ error: 'Query is required' }, { status: 400 });
  }

  // Always check Offline Atlas first — exact curated matches are instant & zero-cost
  const offline = await answerOfflineQuestion(query);
  if (offline.mode === 'offline-atlas') {
    return NextResponse.json(offline);
  }

  // For custom/pending questions, enhance with runtime LLM (e.g. gemini-3.5-flash-lite) when configured;
  // seamlessly fall back to offline synthesis if no key, budget cap reached, or call fails.
  if (hasRuntimeLlmKey() && offline.intent === 'java_interview') {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    if ((await checkRateLimit(ip)) && canSpendRuntimeUsd()) {
      const contextLines = [
        `User Question: ${query}`,
        offline.matchedTitle ? `Closest Bank Topic: ${offline.matchedId} — ${offline.matchedTitle}` : null,
        offline.groundedAnswer ? `Bank Context: ${offline.groundedAnswer}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const res = await generateStructured('runtime', AskGeneratedSchema, [
        new SystemMessage(
          'You are Javelin, a senior Java & Spring backend interview coach. Give a natural, spoken-ready 60-second answer plus a concise deep-dive (why, 2-5 internal steps, real-world JDK/Spring usage, short Java 21 code example, pitfall, follow-up, and memory hook). Be accurate for Java 21 and Spring Boot 3+.'
        ),
        new HumanMessage(contextLines),
      ]);
      recordRuntimeSpend(res.estCostUsd);

      if (res.ok && res.data) {
        const normalizedShort = {
          oneLiner: res.data.shortAnswer.oneLiner.slice(0, 195),
          answer: res.data.shortAnswer.answer,
          keyPoints: res.data.shortAnswer.keyPoints.slice(0, 6),
        };
        const deepDive: OfflineDeepDivePayload = {
          why: res.data.why,
          howItWorks: res.data.howItWorks.slice(0, 6).map((s, i) => ({
            stepNumber: i + 1,
            title: s.title,
            detail: s.detail,
          })),
          realWorld: res.data.realWorld,
          memoryHook: res.data.memoryHook,
          pitfalls: [res.data.pitfall],
          followUps: [res.data.followUp],
          compareTable: offline.deepDive?.compareTable ?? null,
          codeExample: res.data.codeSnippet
            ? {
                title: res.data.codeSnippet.title,
                language: res.data.codeSnippet.language || 'java',
                code: res.data.codeSnippet.code,
              }
            : null,
          diagrams: offline.deepDive?.diagrams ?? [],
        };

        return NextResponse.json({
          ...offline,
          mode: 'ai-draft',
          model: res.model,
          groundedAnswer: normalizedShort.answer,
          generatedShort: normalizedShort,
          deepDive,
          needsReviewDraft: true,
        });
      }
    }
  }

  return NextResponse.json(offline);
}
