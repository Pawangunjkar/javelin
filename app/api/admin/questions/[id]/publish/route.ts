import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { getDb } from '@/lib/db';
import { answers, questions } from '@/lib/db/schema';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: 'DATABASE_URL not configured (read-only preview mode).' },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const db = getDb();

  await db
    .update(questions)
    .set({ status: 'published', updatedAt: new Date() })
    .where(eq(questions.id, id));

  await db
    .update(answers)
    .set({ humanReviewed: true, updatedAt: new Date() })
    .where(eq(answers.questionId, id));

  revalidateTag('topics', 'max');
  revalidateTag('questions', 'max');
  revalidateTag(`question:${id}`, 'max');

  return NextResponse.json({ ok: true, id, status: 'published' });
}
