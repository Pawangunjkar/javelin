import { NextResponse } from 'next/server';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { z } from 'zod';
import { generateStructured } from '@/lib/ai/llm';
import { answerOfflineQuestion } from '@/lib/ai/offline-ask';
import {
  canSpendRuntimeUsd,
  checkRateLimit,
  hasRuntimeLlmKey,
  isFeatureAskEnabled,
  recordRuntimeSpend,
} from '@/lib/runtime/guards';
import { DiagramSpecSchema, ShortAnswerSchema } from '@/lib/schema';

export const maxDuration = 60;

const AskGeneratedSchema = z.object({
  shortAnswer: ShortAnswerSchema,
  diagram: DiagramSpecSchema.optional(),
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

  // Always try zero-API-key Offline Atlas first
  const offline = await answerOfflineQuestion(query);
  if (offline.mode === 'offline-atlas') {
    return NextResponse.json(offline);
  }

  // Only invoke an external runtime LLM when explicitly enabled AND an API key exists
  if (
    process.env.FEATURE_ASK === 'true' &&
    hasRuntimeLlmKey() &&
    offline.intent === 'java_interview'
  ) {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    if ((await checkRateLimit(ip)) && canSpendRuntimeUsd()) {
      const res = await generateStructured('runtime', AskGeneratedSchema, [
        new SystemMessage(
          'Answer the Java backend interview question concisely (60s spoken short answer + optional valid JDiagram v1 spec).'
        ),
        new HumanMessage(query),
      ]);
      recordRuntimeSpend(res.estCostUsd);
      if (res.ok && res.data) {
        return NextResponse.json({
          ...offline,
          mode: 'ai-draft',
          generatedShort: res.data.shortAnswer,
          generatedDiagram: res.data.diagram ?? null,
          needsReviewDraft: true,
        });
      }
    }
  }

  return NextResponse.json(offline);
}
