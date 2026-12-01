import { readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { eq, sql } from 'drizzle-orm';
import { parseQuestionBank } from '@/lib/bank/parser';
import { getDb, getPool } from '@/lib/db';
import { questions, topics } from '@/lib/db/schema';

config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  const bankPath = path.resolve(process.cwd(), 'content/question-bank.md');
  const markdown = readFileSync(bankPath, 'utf-8');
  const { topics: parsedTopics, rows } = parseQuestionBank(markdown);

  const db = getDb();

  for (const topic of parsedTopics) {
    await db
      .insert(topics)
      .values({
        id: topic.id,
        slug: topic.slug,
        name: topic.name,
        description: topic.description,
        icon: topic.icon,
        sortOrder: topic.sortOrder,
      })
      .onConflictDoUpdate({
        target: topics.id,
        set: {
          slug: topic.slug,
          name: topic.name,
          description: topic.description,
          icon: topic.icon,
          sortOrder: topic.sortOrder,
        },
      });
  }

  let inserted = 0;
  let updated = 0;
  let unchanged = 0;

  const existingRows = await db
    .select({
      id: questions.id,
      contentHash: questions.contentHash,
      status: questions.status,
    })
    .from(questions);
  const existingMap = new Map(existingRows.map((r) => [r.id, r]));

  for (const row of rows) {
    const existing = existingMap.get(row.id);

    if (!existing) {
      await db.insert(questions).values({
        id: row.id,
        topicId: row.topicId,
        slug: row.slug,
        originalText: row.originalText,
        question: row.originalText,
        correctionNote: null,
        aliases: [],
        level: row.level,
        frequency: row.frequency,
        fromRealInterview: row.fromRealInterview,
        sourceTags: row.sourceTags,
        diagramHints: row.diagramHints,
        mustCover: row.mustCover,
        status: 'pending',
        contentHash: row.contentHash,
      });
      inserted++;
    } else if (existing.contentHash !== row.contentHash) {
      await db
        .update(questions)
        .set({
          topicId: row.topicId,
          slug: row.slug,
          originalText: row.originalText,
          level: row.level,
          frequency: row.frequency,
          fromRealInterview: row.fromRealInterview,
          sourceTags: row.sourceTags,
          diagramHints: row.diagramHints,
          mustCover: row.mustCover,
          contentHash: row.contentHash,
          status: existing.status === 'published' ? 'needs_review' : 'pending',
          updatedAt: new Date(),
        })
        .where(eq(questions.id, row.id));
      updated++;
    } else {
      unchanged++;
    }
  }

  // Refresh full-text search vector on questions
  await db.execute(sql`
    UPDATE questions q
    SET search_tsv =
      setweight(to_tsvector('english', coalesce(q.question, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(array_to_string(q.aliases, ' '), '')), 'B') ||
      setweight(to_tsvector('english', coalesce(q.must_cover, '')), 'C')
  `);

  console.log(
    `bank:import complete — topics: ${parsedTopics.length}, questions: ${rows.length} (inserted: ${inserted}, updated: ${updated}, unchanged: ${unchanged})`
  );
  await getPool().end();
}

main().catch(async (err) => {
  console.error('bank:import failed:', err);
  try {
    await getPool().end();
  } catch {
    // ignore
  }
  process.exit(1);
});
