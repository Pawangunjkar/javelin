import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { z } from 'zod';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { getDb } from '@/lib/db';
import { answers, diagrams, questions } from '@/lib/db/schema';
import { layoutDiagram } from '@/lib/diagram/layout';
import { lintDiagram } from '@/lib/diagram/lint';
import {
  CodeExampleSchema,
  DiagramSpecSchema,
  ShortAnswerSchema,
} from '@/lib/schema';
import { generateStructured } from '@/lib/ai/llm';

const BodySchema = z.object({
  section: z.enum(['short', 'code', 'diagrams']),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'DATABASE_URL not configured.' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsedBody = BodySchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  }

  const db = getDb();
  const [q] = await db
    .select()
    .from(questions)
    .where(eq(questions.id, id))
    .limit(1);
  if (!q) {
    return NextResponse.json({ error: 'Question not found' }, { status: 404 });
  }

  const ctx = JSON.stringify({
    id: q.id,
    question: q.question,
    mustCover: q.mustCover,
    diagramHints: q.diagramHints,
    level: q.level,
  });

  if (parsedBody.data.section === 'short') {
    const res = await generateStructured('writer', ShortAnswerSchema, [
      new SystemMessage(
        'Regenerate the Javelin Short Answer (Java 21 / Spring Boot 3.x / Hibernate 6.x baseline): 1-line TL;DR (<=20 words), 60s spoken answer (60-130 words), 3-5 keyPoints.'
      ),
      new HumanMessage(ctx),
    ]);
    if (!res.ok || !res.data) {
      return NextResponse.json({ error: res.error }, { status: 500 });
    }
    await db
      .update(answers)
      .set({ shortAnswer: res.data, updatedAt: new Date() })
      .where(eq(answers.questionId, id));
  } else if (parsedBody.data.section === 'code') {
    const schema = z.object({ codeExamples: z.array(CodeExampleSchema).min(1) });
    const res = await generateStructured('writer', schema, [
      new SystemMessage(
        'Regenerate idiomatic compiling Java 21 / Spring Boot 3.x code examples with expectedOutput.'
      ),
      new HumanMessage(ctx),
    ]);
    if (!res.ok || !res.data) {
      return NextResponse.json({ error: res.error }, { status: 500 });
    }
    await db
      .update(answers)
      .set({ codeExamples: res.data.codeExamples, updatedAt: new Date() })
      .where(eq(answers.questionId, id));
  } else {
    const schema = z.object({ diagrams: z.array(DiagramSpecSchema).min(1).max(3) });
    const res = await generateStructured('writer', schema, [
      new SystemMessage(
        'Regenerate 1-3 JDiagram v1 specs (version: 1, 3-16 nodes, 3-10 steps, every node/edge covered in steps, no hex colors).'
      ),
      new HumanMessage(ctx),
    ]);
    if (!res.ok || !res.data) {
      return NextResponse.json({ error: res.error }, { status: 500 });
    }
    for (const spec of res.data.diagrams) {
      const lint = lintDiagram(spec);
      if (!lint.valid) {
        return NextResponse.json(
          { error: `Lint failed: ${lint.errors.map((e) => e.message).join('; ')}` },
          { status: 422 }
        );
      }
    }
    await db.delete(diagrams).where(eq(diagrams.questionId, id));
    for (let i = 0; i < res.data.diagrams.length; i++) {
      const spec = res.data.diagrams[i];
      const layout = await layoutDiagram(spec);
      await db.insert(diagrams).values({
        id: `${id}:${spec.id}`,
        questionId: id,
        sortOrder: i,
        kind: spec.kind,
        title: spec.title,
        spec,
        layout,
        updatedAt: new Date(),
      });
    }
  }

  revalidateTag(`question:${id}`, 'max');
  return NextResponse.json({ ok: true, section: parsedBody.data.section });
}
