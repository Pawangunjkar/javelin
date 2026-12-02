import { NextResponse } from 'next/server';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { z } from 'zod';
import { generateStructured } from '@/lib/ai/llm';
import { evaluateOfflineMockAnswer } from '@/lib/ai/offline-mock';
import { getQuestionDetailUncached } from '@/lib/db/queries';
import {
  canSpendRuntimeUsd,
  checkRateLimit,
  hasRuntimeLlmKey,
  isFeatureMockEnabled,
  recordRuntimeSpend,
} from '@/lib/runtime/guards';

export const maxDuration = 60;

const MockEvalSchema = z.object({
  score: z.number().min(0).max(10),
  coveredKeyPoints: z.array(z.string()),
  missedKeyPoints: z.array(z.string()),
  feedback: z.string(),
  followUpQuestion: z.string(),
  followUpAnswer: z.string(),
});

export async function POST(request: Request) {
  if (!isFeatureMockEnabled()) {
    return NextResponse.json(
      { error: 'Mock Interview is disabled (FEATURE_MOCK=false).' },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    questionId?: string;
    userAnswer?: string;
  };
  if (!body.questionId || !body.userAnswer) {
    return NextResponse.json(
      { error: 'questionId and userAnswer are required' },
      { status: 400 }
    );
  }

  const detail = await getQuestionDetailUncached(body.questionId);
  if (!detail?.answer) {
    return NextResponse.json({ error: 'Question answer not found' }, { status: 404 });
  }

  // Use external runtime LLM (e.g. gemini-3.5-flash-lite) when a key is configured;
  // seamlessly fall back to the local offline rubric grader if no key, cap reached, or call fails.
  if (hasRuntimeLlmKey()) {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    if ((await checkRateLimit(ip)) && canSpendRuntimeUsd()) {
      const res = await generateStructured('runtime', MockEvalSchema, [
        new SystemMessage(
          'Evaluate the candidate Java/Spring interview answer against expectedKeyPoints and referenceAnswer. Score 0-10, list coveredKeyPoints and missedKeyPoints, give natural constructive feedback, and ask one realistic followUpQuestion along with a concise model followUpAnswer.'
        ),
        new HumanMessage(
          JSON.stringify({
            question: detail.question.question,
            expectedKeyPoints: detail.answer.shortAnswer.keyPoints,
            mustCover: detail.question.mustCover,
            referenceAnswer: detail.answer.shortAnswer.answer,
            candidateAnswer: body.userAnswer.slice(0, 2000),
          })
        ),
      ]);
      recordRuntimeSpend(res.estCostUsd);

      if (res.ok && res.data) {
        return NextResponse.json({
          mode: 'ai-rubric',
          model: res.model,
          ...res.data,
          referenceAnswer: detail.answer.shortAnswer.answer,
          oneLiner: detail.answer.shortAnswer.oneLiner,
        });
      }
    }
  }

  return NextResponse.json(evaluateOfflineMockAnswer(detail, body.userAnswer));
}
