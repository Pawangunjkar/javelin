import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { isAdminAuthenticated } from '@/lib/admin/auth';
import { getDb } from '@/lib/db';
import { diagrams } from '@/lib/db/schema';
import { DiagramLayoutSchema } from '@/lib/schema';

export async function POST(
  request: Request,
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
  const body = await request.json().catch(() => null);
  const parsed = z.object({ layout: DiagramLayoutSchema }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid layout payload', details: parsed.error.issues },
      { status: 400 }
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(diagrams)
    .set({ layout: parsed.data.layout, updatedAt: new Date() })
    .where(eq(diagrams.id, id))
    .returning({ questionId: diagrams.questionId });

  if (!updated) {
    return NextResponse.json({ error: 'Diagram not found' }, { status: 404 });
  }

  revalidateTag(`question:${updated.questionId}`, 'max');
  return NextResponse.json({ ok: true, id });
}
