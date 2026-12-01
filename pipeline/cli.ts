import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { and, asc, eq, sql } from 'drizzle-orm';
import { parseQuestionBank } from '@/lib/bank/parser';
import { getDb, getPool } from '@/lib/db';
import { answers, diagrams, generationRuns, questions } from '@/lib/db/schema';
import { layoutDiagram } from '@/lib/diagram/layout';
import type { GoldenOrSnapshotEntry } from '@/lib/data/local-store';
import { buildFactoryGraph, createPostgresCheckpointer } from './graph';

config({ path: path.resolve(process.cwd(), '.env.local') });
config({ path: path.resolve(process.cwd(), '.env') });

function getFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 ? args[idx + 1] : undefined;
}

function hasFlag(args: string[], name: string): boolean {
  return args.includes(`--${name}`);
}

async function cmdRun(args: string[]) {
  const topicFilter = getFlag(args, 'topic');
  const idFilter = getFlag(args, 'id');
  const statusFilter = getFlag(args, 'status');
  const limit = Number(getFlag(args, 'limit') ?? '0') || undefined;
  const concurrency = Math.max(1, Number(getFlag(args, 'concurrency') ?? '3'));
  const force = hasFlag(args, 'force');
  const maxUsd = Number(process.env.FACTORY_MAX_USD ?? '25');

  const db = getDb();
  const bankMarkdown = readFileSync(
    path.resolve(process.cwd(), 'content/question-bank.md'),
    'utf-8'
  );
  const { rows: bankRows } = parseQuestionBank(bankMarkdown);
  const bankMap = new Map(bankRows.map((r) => [r.id, r]));

  const conditions = [];
  if (topicFilter) conditions.push(eq(questions.topicId, topicFilter));
  if (idFilter) conditions.push(eq(questions.id, idFilter));
  if (statusFilter) conditions.push(eq(questions.status, statusFilter));

  const dbRows = await db
    .select()
    .from(questions)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(questions.id));

  const queue = dbRows.filter((row) => {
    if (force) return true;
    const bank = bankMap.get(row.id);
    if (row.status === 'published' && bank && bank.contentHash === row.contentHash) {
      return false;
    }
    return true;
  });

  const selected = limit ? queue.slice(0, limit) : queue;
  if (selected.length === 0) {
    console.log('No eligible questions to generate.');
    return;
  }

  const checkpointer = await createPostgresCheckpointer();
  const graph = await buildFactoryGraph(checkpointer);

  let totalCostUsd = 0;
  let completed = 0;
  let published = 0;
  let cursor = 0;
  let budgetExceeded = false;

  async function worker() {
    while (!budgetExceeded) {
      const idx = cursor++;
      if (idx >= selected.length) return;
      const row = selected[idx];
      const bankRow = bankMap.get(row.id);
      if (!bankRow) continue;

      if (totalCostUsd >= maxUsd) {
        budgetExceeded = true;
        console.warn(`FACTORY_MAX_USD ($${maxUsd}) reached; stopping.`);
        return;
      }

      const threadId = `${row.id}:${bankRow.contentHash}`;
      console.log(`[${idx + 1}/${selected.length}] Starting ${row.id} (${threadId})…`);

      const result = await graph.invoke(
        {
          questionId: row.id,
          original: row.originalText,
          bankRow,
        },
        { configurable: { thread_id: threadId } }
      );

      totalCostUsd += result.usage.estCostUsd;
      completed++;
      if (result.status === 'published') published++;

      console.log(
        `[${completed}/${selected.length}] ${row.id} -> ${result.status} (attempts=${result.attempts}, cost=$${result.usage.estCostUsd.toFixed(4)}, running=$${totalCostUsd.toFixed(4)})`
      );
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(
    `Done. Processed ${completed}, published ${published}, total cost $${totalCostUsd.toFixed(4)}`
  );
}

async function cmdStatus() {
  const db = getDb();
  const statusRows = await db
    .select({
      status: questions.status,
      count: sql<number>`count(*)::int`,
    })
    .from(questions)
    .groupBy(questions.status);

  const [costRow] = await db
    .select({
      runs: sql<number>`count(*)::int`,
      inputTokens: sql<number>`coalesce(sum(input_tokens), 0)::bigint`,
      outputTokens: sql<number>`coalesce(sum(output_tokens), 0)::bigint`,
      totalUsd: sql<string>`coalesce(sum(est_cost_usd), 0)::text`,
    })
    .from(generationRuns);

  console.table(statusRows);
  console.log('Cumulative runs & cost:', costRow);
}

async function cmdExport() {
  const db = getDb();
  const snapshotDir = path.resolve(process.cwd(), 'content/snapshot');
  mkdirSync(snapshotDir, { recursive: true });

  const qRows = await db
    .select()
    .from(questions)
    .where(eq(questions.status, 'published'))
    .orderBy(asc(questions.id));

  const aRows = await db.select().from(answers);
  const dRows = await db.select().from(diagrams).orderBy(asc(diagrams.sortOrder));

  const aMap = new Map(aRows.map((a) => [a.questionId, a]));
  const dMap = new Map<string, typeof dRows>();
  for (const d of dRows) {
    const arr = dMap.get(d.questionId) ?? [];
    arr.push(d);
    dMap.set(d.questionId, arr);
  }

  const byTopic = new Map<string, GoldenOrSnapshotEntry[]>();
  for (const q of qRows) {
    const a = aMap.get(q.id);
    if (!a) continue;
    const entry: GoldenOrSnapshotEntry = {
      id: q.id,
      topicId: q.topicId,
      slug: q.slug,
      originalText: q.originalText,
      question: q.question,
      correctionNote: q.correctionNote,
      aliases: q.aliases,
      level: q.level as GoldenOrSnapshotEntry['level'],
      frequency: q.frequency as GoldenOrSnapshotEntry['frequency'],
      fromRealInterview: q.fromRealInterview,
      sourceTags: q.sourceTags,
      shortAnswer: a.shortAnswer,
      deepAnswer: a.deepAnswer,
      codeExamples: a.codeExamples,
      compareTable: a.compareTable,
      followUps: a.followUps,
      pitfalls: a.pitfalls,
      versionNotes: a.versionNotes,
      references: a.references,
      diagrams: (dMap.get(q.id) ?? []).map((d) => d.spec),
      review: a.review,
      generatedBy: a.generatedBy,
      humanReviewed: a.humanReviewed,
    };
    const list = byTopic.get(q.topicId) ?? [];
    list.push(entry);
    byTopic.set(q.topicId, list);
  }

  for (const [topicId, entries] of byTopic.entries()) {
    writeFileSync(
      path.join(snapshotDir, `topic-${topicId}.json`),
      JSON.stringify(entries, null, 2)
    );
  }

  console.log(`Exported ${qRows.length} published questions across ${byTopic.size} topic files to content/snapshot/`);
}

async function cmdImport() {
  const db = getDb();
  const snapshotDir = path.resolve(process.cwd(), 'content/snapshot');
  if (!existsSync(snapshotDir)) {
    console.log('No content/snapshot directory found.');
    return;
  }

  let count = 0;
  for (const file of readdirSync(snapshotDir)) {
    if (!file.endsWith('.json')) continue;
    const entries = JSON.parse(
      readFileSync(path.join(snapshotDir, file), 'utf-8')
    ) as GoldenOrSnapshotEntry[];

    for (const entry of entries) {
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
              technicalAccuracy: 9,
              interviewUsefulness: 9,
              completeness: 9,
              diagramFidelity: 9,
              codeQuality: 9,
              correctionQuality: 9,
            },
            passed: true,
            fixes: [],
            summary: 'Imported from snapshot',
          },
          generatedBy: entry.generatedBy ?? {
            writer: 'snapshot',
            reviewer: 'snapshot',
            writerModel: 'snapshot',
            reviewerModel: 'snapshot',
          },
          humanReviewed: entry.humanReviewed ?? false,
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
            updatedAt: new Date(),
          },
        });

      await db.delete(diagrams).where(eq(diagrams.questionId, entry.id));
      for (let i = 0; i < entry.diagrams.length; i++) {
        const spec = entry.diagrams[i];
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
      count++;
    }
  }
  console.log(`Imported ${count} questions from content/snapshot/`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'run') await cmdRun(rest);
  else if (cmd === 'status') await cmdStatus();
  else if (cmd === 'export') await cmdExport();
  else if (cmd === 'import') await cmdImport();
  else {
    console.error('Usage: tsx pipeline/cli.ts <run|status|export|import> [flags]');
    process.exit(1);
  }
  await getPool().end();
}

main().catch(async (err) => {
  console.error(err);
  try {
    await getPool().end();
  } catch {
    // ignore
  }
  process.exit(1);
});
