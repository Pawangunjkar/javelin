import { readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { eq, sql } from 'drizzle-orm';
import { getDb, getPool } from '@/lib/db';
import { answers, diagrams, questions } from '@/lib/db/schema';
import { layoutDiagram } from '@/lib/diagram/layout';
import { lintDiagram } from '@/lib/diagram/lint';
import type { GoldenOrSnapshotEntry } from '@/lib/data/local-store';
import { DiagramSpecSchema } from '@/lib/schema';

config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

async function seedEntry(filePath: string) {
  const entry = JSON.parse(readFileSync(filePath, 'utf-8')) as GoldenOrSnapshotEntry;
  const db = getDb();

  await db
    .update(questions)
    .set({
      slug: entry.slug,
      question: entry.question,
      correctionNote: entry.correctionNote,
      aliases: entry.aliases,
      status: 'published',
      updatedAt: new Date(),
    })
    .where(eq(questions.id, entry.id));

  await db
    .insert(answers)
    .values({
      questionId: entry.id,
      shortAnswer: entry.shortAnswer,
      deepAnswer: entry.deepAnswer,
      codeExamples: entry.codeExamples,
      compareTable: entry.compareTable,
      followUps: entry.followUps,
      pitfalls: entry.pitfalls,
      versionNotes: entry.versionNotes,
      references: entry.references,
      review: entry.review ?? {
        scores: {
          technicalAccuracy: 10,
          interviewUsefulness: 10,
          completeness: 10,
          diagramFidelity: 10,
          codeQuality: 10,
          correctionQuality: 10,
        },
        passed: true,
        fixes: [],
        summary: 'Hand-verified golden example.',
      },
      generatedBy: entry.generatedBy ?? {
        writer: 'human',
        reviewer: 'human',
        writerModel: 'golden-verified',
        reviewerModel: 'golden-verified',
      },
      humanReviewed: true,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: answers.questionId,
      set: {
        shortAnswer: entry.shortAnswer,
        deepAnswer: entry.deepAnswer,
        codeExamples: entry.codeExamples,
        compareTable: entry.compareTable,
        followUps: entry.followUps,
        pitfalls: entry.pitfalls,
        versionNotes: entry.versionNotes,
        references: entry.references,
        humanReviewed: true,
        updatedAt: new Date(),
      },
    });

  await db.delete(diagrams).where(eq(diagrams.questionId, entry.id));

  for (let i = 0; i < entry.diagrams.length; i++) {
    const spec = DiagramSpecSchema.parse(entry.diagrams[i]);
    const lint = lintDiagram(spec);
    if (!lint.valid) {
      throw new Error(
        `Golden diagram ${spec.id} failed lint: ${lint.errors.map((e) => e.message).join('; ')}`
      );
    }
    const layout = await layoutDiagram(spec);
    await db.insert(diagrams).values({
      id: `${entry.id}:${spec.id}`,
      questionId: entry.id,
      sortOrder: i,
      kind: spec.kind,
      title: spec.title,
      spec,
      layout,
      updatedAt: new Date(),
    });
  }

  await db.execute(sql`
    UPDATE questions q
    SET search_tsv =
      setweight(to_tsvector('english', coalesce(q.question, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(array_to_string(q.aliases, ' '), '')), 'B') ||
      setweight(to_tsvector('english', coalesce(${entry.shortAnswer.answer}, '') || ' ' || coalesce(${entry.shortAnswer.keyPoints.join(' ')}, '')), 'C')
    WHERE q.id = ${entry.id}
  `);

  console.log(`Seeded golden question ${entry.id} (${entry.diagrams.length} diagrams)`);
}

async function main() {
  await seedEntry(path.resolve(process.cwd(), 'content/golden/JVM-001.json'));
  await seedEntry(path.resolve(process.cwd(), 'content/golden/WEB-001.json'));
  await getPool().end();
}

main().catch(async (err) => {
  console.error('seed:golden failed:', err);
  await getPool().end();
  process.exit(1);
});
