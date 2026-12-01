import { NextResponse } from 'next/server';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { z } from 'zod';
import { searchQuestions } from '@/lib/db/queries';
import {
  canSpendRuntimeUsd,
  checkRateLimit,
  isFeatureAskEnabled,
  recordRuntimeSpend,
} from '@/lib/runtime/guards';
import { DiagramSpecSchema, ShortAnswerSchema } from '@/lib/schema';
import { generateStructured } from '@/lib/ai/llm';

export const maxDuration = 60;

const AskStateAnnotation = Annotation.Root({
  query: Annotation<string>(),
  intent: Annotation<'java_interview' | 'off_topic'>({
    reducer: (_p, n) => n,
    default: () => 'java_interview',
  }),
  matchedId: Annotation<string | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  matchedSlug: Annotation<string | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  matchedTitle: Annotation<string | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  groundedAnswer: Annotation<string | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  generatedShort: Annotation<z.infer<typeof ShortAnswerSchema> | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  generatedDiagram: Annotation<z.infer<typeof DiagramSpecSchema> | null>({
    reducer: (_p, n) => n,
    default: () => null,
  }),
  needsReviewDraft: Annotation<boolean>({
    reducer: (_p, n) => n,
    default: () => false,
  }),
});

const AskGeneratedSchema = z.object({
  shortAnswer: ShortAnswerSchema,
  diagram: DiagramSpecSchema.optional(),
});

async function runAskGraph(query: string) {
  const graph = new StateGraph(AskStateAnnotation)
    .addNode('classifyIntent', async (s) => {
      const isJava = /java|spring|hibernate|jpa|jvm|gc|thread|sql|kafka|rest|oop|hash|stream|lock|bean|docker|micro/i.test(
        s.query
      );
      return { intent: isJava ? 'java_interview' : 'off_topic' };
    })
    .addNode('retrieve', async (s) => {
      const hits = await searchQuestions(s.query);
      const top = hits[0];
      if (top && top.rank >= 4 && top.status === 'published') {
        return {
          matchedId: top.id,
          matchedSlug: top.slug,
          matchedTitle: top.question,
          groundedAnswer: top.oneLiner ?? top.question,
        };
      }
      return { matchedId: null };
    })
    .addNode('generateDraft', async (s) => {
      if (s.matchedId) return {};
      const res = await generateStructured('runtime', AskGeneratedSchema, [
        new SystemMessage(
          'Answer the Java backend interview question concisely (60s spoken short answer + optional valid JDiagram v1 spec).'
        ),
        new HumanMessage(s.query),
      ]);
      recordRuntimeSpend(res.estCostUsd);
      if (!res.ok || !res.data) {
        return {
          groundedAnswer:
            res.error ?? 'Runtime AI model is not configured in this environment.',
          needsReviewDraft: true,
        };
      }
      return {
        generatedShort: res.data.shortAnswer,
        generatedDiagram: res.data.diagram ?? null,
        needsReviewDraft: true,
      };
    })
    .addEdge(START, 'classifyIntent')
    .addEdge('classifyIntent', 'retrieve')
    .addEdge('retrieve', 'generateDraft')
    .addEdge('generateDraft', END)
    .compile();

  return graph.invoke({ query });
}

export async function POST(request: Request) {
  if (!isFeatureAskEnabled()) {
    return NextResponse.json(
      { error: 'Ask Javelin is disabled (FEATURE_ASK != true).' },
      { status: 403 }
    );
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  if (!(await checkRateLimit(ip))) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }
  if (!canSpendRuntimeUsd()) {
    return NextResponse.json(
      { error: 'Daily runtime AI budget cap reached' },
      { status: 429 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as { query?: string };
  const query = (body.query ?? '').trim().slice(0, 500);
  if (!query) {
    return NextResponse.json({ error: 'Query is required' }, { status: 400 });
  }

  const result = await runAskGraph(query);
  return NextResponse.json(result);
}
