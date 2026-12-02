import { cacheLife, cacheTag } from 'next/cache';
import { asc, desc, eq, sql } from 'drizzle-orm';
import {
  expandQueryTerms,
  extractQueryConcepts,
  normalizeForSearch,
} from '@/lib/ai/offline-search';
import { getLocalDataset, type HydratedDiagram } from '@/lib/data/local-store';
import { getDb } from './index';
import { answers, diagrams, generationRuns, questions, topics } from './schema';
import type {
  CodeExample,
  CompareTable,
  DeepAnswer,
  FollowUp,
  Frequency,
  GeneratedBy,
  Level,
  Pitfall,
  QuestionStatus,
  Reference,
  ReviewResult,
  ShortAnswer,
  VersionNote,
} from '@/lib/schema';

export interface TopicWithCounts {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  totalQuestions: number;
  publishedQuestions: number;
  realInterviewCount: number;
  questionIds: string[];
}

export interface TopicQuestionItem {
  id: string;
  topicId: string;
  slug: string;
  question: string;
  originalText: string;
  correctionNote: string | null;
  level: Level;
  frequency: Frequency;
  fromRealInterview: boolean;
  sourceTags: string[];
  diagramHints: string[];
  status: QuestionStatus;
}

export interface QuestionAnswerPayload {
  shortAnswer: ShortAnswer;
  deepAnswer: DeepAnswer;
  codeExamples: CodeExample[];
  compareTable: CompareTable | null;
  followUps: FollowUp[];
  pitfalls: Pitfall[];
  versionNotes: VersionNote[];
  references: Reference[];
  review: ReviewResult | null;
  generatedBy: GeneratedBy | null;
  humanReviewed: boolean;
}

export interface QuestionDetail {
  question: TopicQuestionItem & {
    aliases: string[];
    mustCover: string | null;
  };
  topic: TopicWithCounts;
  answer: QuestionAnswerPayload | null;
  diagrams: HydratedDiagram[];
  prevQuestion: { id: string; slug: string; question: string } | null;
  nextQuestion: { id: string; slug: string; question: string } | null;
}

export interface SearchHit {
  id: string;
  slug: string;
  question: string;
  topicId: string;
  topicName: string;
  topicSlug: string;
  level: Level;
  frequency: Frequency;
  fromRealInterview: boolean;
  status: QuestionStatus;
  oneLiner: string | null;
  rank: number;
}

export interface FlashcardItem {
  id: string;
  slug: string;
  question: string;
  topicId: string;
  topicName: string;
  level: Level;
  fromRealInterview: boolean;
  shortAnswer: ShortAnswer;
}

function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export async function getTopicsWithCounts(): Promise<TopicWithCounts[]> {
  'use cache';
  cacheTag('topics');
  cacheLife('minutes');

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    return local.topics.map((t) => {
      const list = local.questions.filter((q) => q.topicId === t.id);
      return {
        ...t,
        totalQuestions: list.length,
        publishedQuestions: list.filter((q) => q.status === 'published').length,
        realInterviewCount: list.filter((q) => q.fromRealInterview).length,
        questionIds: list.map((q) => q.id),
      };
    });
  }

  const db = getDb();
  const topicRows = await db.select().from(topics).orderBy(asc(topics.sortOrder));
  const questionRows = await db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      status: questions.status,
      fromRealInterview: questions.fromRealInterview,
    })
    .from(questions)
    .orderBy(asc(questions.id));

  const byTopic = new Map<string, typeof questionRows>();
  for (const q of questionRows) {
    const list = byTopic.get(q.topicId) ?? [];
    list.push(q);
    byTopic.set(q.topicId, list);
  }

  return topicRows.map((t) => {
    const list = byTopic.get(t.id) ?? [];
    return {
      ...t,
      totalQuestions: list.length,
      publishedQuestions: list.filter((q) => q.status === 'published').length,
      realInterviewCount: list.filter((q) => q.fromRealInterview).length,
      questionIds: list.map((q) => q.id),
    };
  });
}

export async function getTopicWithQuestions(slug: string): Promise<{
  topic: TopicWithCounts;
  questions: TopicQuestionItem[];
} | null> {
  'use cache';
  cacheTag('topics', `topic:${slug}`);
  cacheLife('minutes');

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    const topic = local.topics.find((t) => t.slug === slug);
    if (!topic) return null;
    const rows = local.questions
      .filter((q) => q.topicId === topic.id)
      .sort((a, b) => a.id.localeCompare(b.id));

    return {
      topic: {
        ...topic,
        totalQuestions: rows.length,
        publishedQuestions: rows.filter((q) => q.status === 'published').length,
        realInterviewCount: rows.filter((q) => q.fromRealInterview).length,
        questionIds: rows.map((q) => q.id),
      },
      questions: rows,
    };
  }

  const db = getDb();
  const [topic] = await db
    .select()
    .from(topics)
    .where(eq(topics.slug, slug))
    .limit(1);

  if (!topic) return null;

  const rows = await db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      slug: questions.slug,
      question: questions.question,
      originalText: questions.originalText,
      correctionNote: questions.correctionNote,
      level: questions.level,
      frequency: questions.frequency,
      fromRealInterview: questions.fromRealInterview,
      sourceTags: questions.sourceTags,
      diagramHints: questions.diagramHints,
      status: questions.status,
    })
    .from(questions)
    .where(eq(questions.topicId, topic.id))
    .orderBy(asc(questions.id));

  const typedRows: TopicQuestionItem[] = rows.map((r) => ({
    ...r,
    level: r.level as Level,
    frequency: r.frequency as Frequency,
    status: r.status as QuestionStatus,
  }));

  return {
    topic: {
      ...topic,
      totalQuestions: typedRows.length,
      publishedQuestions: typedRows.filter((q) => q.status === 'published').length,
      realInterviewCount: typedRows.filter((q) => q.fromRealInterview).length,
      questionIds: typedRows.map((q) => q.id),
    },
    questions: typedRows,
  };
}

export async function getRealInterviewQuestions(
  limit = 12
): Promise<(TopicQuestionItem & { topicName: string; topicSlug: string })[]> {
  'use cache';
  cacheTag('topics');
  cacheLife('minutes');

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    const topicMap = new Map(local.topics.map((t) => [t.id, t]));
    return local.questions
      .filter((q) => q.fromRealInterview)
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === 'published' ? -1 : b.status === 'published' ? 1 : 0;
        }
        const fw = { high: 0, medium: 1, low: 2 };
        if (fw[a.frequency] !== fw[b.frequency]) {
          return fw[a.frequency] - fw[b.frequency];
        }
        return a.id.localeCompare(b.id);
      })
      .slice(0, limit)
      .map((q) => {
        const t = topicMap.get(q.topicId)!;
        return {
          ...q,
          topicName: t.name,
          topicSlug: t.slug,
        };
      });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      slug: questions.slug,
      question: questions.question,
      originalText: questions.originalText,
      correctionNote: questions.correctionNote,
      level: questions.level,
      frequency: questions.frequency,
      fromRealInterview: questions.fromRealInterview,
      sourceTags: questions.sourceTags,
      diagramHints: questions.diagramHints,
      status: questions.status,
      topicName: topics.name,
      topicSlug: topics.slug,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .where(eq(questions.fromRealInterview, true))
    .orderBy(
      sql`CASE WHEN ${questions.status} = 'published' THEN 0 ELSE 1 END`,
      sql`CASE ${questions.frequency} WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END`,
      desc(questions.fromRealInterview),
      asc(questions.id)
    )
    .limit(limit);

  return rows.map((r) => ({
    ...r,
    level: r.level as Level,
    frequency: r.frequency as Frequency,
    status: r.status as QuestionStatus,
  }));
}

export async function getQuestionDetail(
  id: string
): Promise<QuestionDetail | null> {
  'use cache';
  cacheTag('questions', `question:${id}`);
  cacheLife('minutes');
  return getQuestionDetailUncached(id);
}

export async function getQuestionDetailUncached(
  id: string
): Promise<QuestionDetail | null> {

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    const q = local.questions.find((item) => item.id === id);
    if (!q) return null;
    const topic = local.topics.find((t) => t.id === q.topicId);
    if (!topic) return null;

    const siblings = local.questions
      .filter((item) => item.topicId === topic.id)
      .sort((a, b) => a.id.localeCompare(b.id));
    const idx = siblings.findIndex((s) => s.id === q.id);

    const ansEntry = local.answers.get(q.id);
    const diagList = local.diagrams.get(q.id) ?? [];

    return {
      question: q,
      topic: {
        ...topic,
        totalQuestions: siblings.length,
        publishedQuestions: siblings.filter((s) => s.status === 'published').length,
        realInterviewCount: siblings.filter((s) => s.fromRealInterview).length,
        questionIds: siblings.map((s) => s.id),
      },
      answer: ansEntry
        ? {
            shortAnswer: ansEntry.shortAnswer,
            deepAnswer: ansEntry.deepAnswer,
            codeExamples: ansEntry.codeExamples,
            compareTable: ansEntry.compareTable,
            followUps: ansEntry.followUps,
            pitfalls: ansEntry.pitfalls,
            versionNotes: ansEntry.versionNotes,
            references: ansEntry.references,
            review: ansEntry.review ?? null,
            generatedBy: ansEntry.generatedBy ?? null,
            humanReviewed: ansEntry.humanReviewed ?? true,
          }
        : null,
      diagrams: diagList,
      prevQuestion:
        idx > 0
          ? {
              id: siblings[idx - 1].id,
              slug: siblings[idx - 1].slug,
              question: siblings[idx - 1].question,
            }
          : null,
      nextQuestion:
        idx >= 0 && idx + 1 < siblings.length
          ? {
              id: siblings[idx + 1].id,
              slug: siblings[idx + 1].slug,
              question: siblings[idx + 1].question,
            }
          : null,
    };
  }

  const db = getDb();
  const [row] = await db
    .select({ question: questions, topic: topics })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .where(eq(questions.id, id))
    .limit(1);

  if (!row) return null;

  const [answerRow] = await db
    .select()
    .from(answers)
    .where(eq(answers.questionId, id))
    .limit(1);

  const diagramRows = await db
    .select()
    .from(diagrams)
    .where(eq(diagrams.questionId, id))
    .orderBy(asc(diagrams.sortOrder));

  const siblings = await db
    .select({
      id: questions.id,
      slug: questions.slug,
      question: questions.question,
      status: questions.status,
      fromRealInterview: questions.fromRealInterview,
    })
    .from(questions)
    .where(eq(questions.topicId, row.topic.id))
    .orderBy(asc(questions.id));

  const idx = siblings.findIndex((s) => s.id === id);

  return {
    question: {
      id: row.question.id,
      topicId: row.question.topicId,
      slug: row.question.slug,
      question: row.question.question,
      originalText: row.question.originalText,
      correctionNote: row.question.correctionNote,
      aliases: row.question.aliases,
      mustCover: row.question.mustCover,
      level: row.question.level as Level,
      frequency: row.question.frequency as Frequency,
      fromRealInterview: row.question.fromRealInterview,
      sourceTags: row.question.sourceTags,
      diagramHints: row.question.diagramHints,
      status: row.question.status as QuestionStatus,
    },
    topic: {
      ...row.topic,
      totalQuestions: siblings.length,
      publishedQuestions: siblings.filter((s) => s.status === 'published').length,
      realInterviewCount: siblings.filter((s) => s.fromRealInterview).length,
      questionIds: siblings.map((s) => s.id),
    },
    answer: answerRow
      ? {
          shortAnswer: answerRow.shortAnswer,
          deepAnswer: answerRow.deepAnswer,
          codeExamples: answerRow.codeExamples,
          compareTable: answerRow.compareTable ?? null,
          followUps: answerRow.followUps,
          pitfalls: answerRow.pitfalls,
          versionNotes: answerRow.versionNotes,
          references: answerRow.references,
          review: answerRow.review,
          generatedBy: answerRow.generatedBy,
          humanReviewed: answerRow.humanReviewed,
        }
      : null,
    diagrams: diagramRows.map((d) => ({
      id: d.id,
      questionId: d.questionId,
      sortOrder: d.sortOrder,
      kind: d.kind,
      title: d.title,
      spec: d.spec,
      layout: d.layout,
    })),
    prevQuestion: idx > 0 ? siblings[idx - 1] : null,
    nextQuestion: idx >= 0 && idx + 1 < siblings.length ? siblings[idx + 1] : null,
  };
}

export async function searchQuestions(query: string): Promise<SearchHit[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    const topicMap = new Map(local.topics.map((t) => [t.id, t]));
    const concepts = extractQueryConcepts(trimmed);
    const { expanded } = expandQueryTerms(trimmed);
    const fallbackTerms =
      concepts.length > 0
        ? concepts
        : normalizeForSearch(trimmed)
            .split(/\s+/)
            .filter(Boolean)
            .map((t) => ({ raw: t, stem: t }));

    const hits: SearchHit[] = [];
    for (const q of local.questions) {
      const ans = local.answers.get(q.id);
      const t = topicMap.get(q.topicId)!;
      const qLower = normalizeForSearch(q.question);
      const origLower = normalizeForSearch(q.originalText);
      const aliasText = q.aliases.map(normalizeForSearch).join(' ');
      const keyPointsText = (ans?.shortAnswer.keyPoints ?? [])
        .map(normalizeForSearch)
        .join(' ');
      const deepText = (ans?.deepAnswer.sections ?? [])
        .map((s) =>
          [
            s.title,
            s.markdown,
            ...(s.steps ?? []).map((st) => `${st.title} ${st.detail}`),
          ].join(' ')
        )
        .join(' ');
      const extraText = [
        q.mustCover ?? '',
        t.name,
        t.description,
        ans?.shortAnswer.oneLiner ?? '',
        ans?.shortAnswer.answer ?? '',
        deepText,
        ...(ans?.pitfalls ?? []).map((p) => `${p.title} ${p.explanation}`),
        ...(ans?.followUps ?? []).map((f) => `${f.question} ${f.answer}`),
        ...(ans?.codeExamples ?? []).map((c) => `${c.title} ${c.code}`),
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      let matchedConcepts = 0;
      const fullQuery = normalizeForSearch(trimmed);
      if (fullQuery.length >= 4 && qLower.includes(fullQuery)) score += 10;
      if (fullQuery.length >= 4 && aliasText.includes(fullQuery)) score += 8;

      for (const { raw, stem } of fallbackTerms) {
        const matches = (hay: string) =>
          hay.includes(raw) || (stem !== raw && hay.includes(stem));

        let bestTermScore = 0;
        if (q.id.toLowerCase() === raw) bestTermScore = Math.max(bestTermScore, 14);
        if (q.sourceTags.some((tag) => tag.toLowerCase() === raw))
          bestTermScore = Math.max(bestTermScore, 10);
        if (matches(qLower) || matches(origLower))
          bestTermScore = Math.max(bestTermScore, 6);
        if (matches(aliasText)) bestTermScore = Math.max(bestTermScore, 5);
        if (matches(keyPointsText)) bestTermScore = Math.max(bestTermScore, 3.5);
        if (matches(extraText)) bestTermScore = Math.max(bestTermScore, 1.5);

        if (bestTermScore > 0) {
          matchedConcepts++;
          score += bestTermScore;
        }
      }

      // Reward entries that cover a high fraction of distinct query concepts
      if (fallbackTerms.length > 0 && matchedConcepts > 0) {
        const coverage = matchedConcepts / fallbackTerms.length;
        score += coverage * 8;
      }

      for (const syn of expanded) {
        if (qLower.includes(syn) || aliasText.includes(syn)) score += 1.5;
        else if (keyPointsText.includes(syn) || extraText.includes(syn)) score += 0.4;
      }

      if (score > 0) {
        if (ans) score += 0.5;
        hits.push({
          id: q.id,
          slug: q.slug,
          question: q.question,
          topicId: q.topicId,
          topicName: t.name,
          topicSlug: t.slug,
          level: q.level,
          frequency: q.frequency,
          fromRealInterview: q.fromRealInterview,
          status: q.status,
          oneLiner: ans?.shortAnswer.oneLiner ?? null,
          rank: Math.round(score * 10) / 10,
        });
      }
    }

    return hits.sort((a, b) => b.rank - a.rank).slice(0, 40);
  }

  const db = getDb();
  const rows = await db
    .select({
      id: questions.id,
      slug: questions.slug,
      question: questions.question,
      topicId: questions.topicId,
      topicName: topics.name,
      topicSlug: topics.slug,
      level: questions.level,
      frequency: questions.frequency,
      fromRealInterview: questions.fromRealInterview,
      status: questions.status,
      shortAnswer: answers.shortAnswer,
      rank: sql<number>`ts_rank(${questions.searchTsv}, websearch_to_tsquery('english', ${trimmed}))`,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .leftJoin(answers, eq(questions.id, answers.questionId))
    .where(
      sql`${questions.searchTsv} @@ websearch_to_tsquery('english', ${trimmed}) OR ${questions.id} ILIKE ${'%' + trimmed + '%'} OR ${questions.question} ILIKE ${'%' + trimmed + '%'}`
    )
    .orderBy(
      sql`ts_rank(${questions.searchTsv}, websearch_to_tsquery('english', ${trimmed})) DESC`,
      asc(questions.id)
    )
    .limit(40);

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    question: r.question,
    topicId: r.topicId,
    topicName: r.topicName,
    topicSlug: r.topicSlug,
    level: r.level as Level,
    frequency: r.frequency as Frequency,
    fromRealInterview: r.fromRealInterview,
    status: r.status as QuestionStatus,
    oneLiner: r.shortAnswer?.oneLiner ?? null,
    rank: Number(r.rank ?? 0),
  }));
}

export async function getFlashcardQuestions(): Promise<FlashcardItem[]> {
  'use cache';
  cacheTag('topics', 'questions');
  cacheLife('minutes');

  if (!hasDatabase()) {
    const local = await getLocalDataset();
    const topicMap = new Map(local.topics.map((t) => [t.id, t]));
    const items: FlashcardItem[] = [];
    for (const q of local.questions) {
      const ans = local.answers.get(q.id);
      if (!ans) continue;
      const t = topicMap.get(q.topicId)!;
      items.push({
        id: q.id,
        slug: q.slug,
        question: q.question,
        topicId: q.topicId,
        topicName: t.name,
        level: q.level,
        fromRealInterview: q.fromRealInterview,
        shortAnswer: ans.shortAnswer,
      });
    }
    return items;
  }

  const db = getDb();
  const rows = await db
    .select({
      id: questions.id,
      slug: questions.slug,
      question: questions.question,
      topicId: questions.topicId,
      topicName: topics.name,
      level: questions.level,
      fromRealInterview: questions.fromRealInterview,
      shortAnswer: answers.shortAnswer,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(answers, eq(questions.id, answers.questionId))
    .where(eq(questions.status, 'published'))
    .orderBy(asc(questions.id));

  return rows.map((r) => ({
    ...r,
    level: r.level as Level,
  }));
}

export async function getAllQuestionParams(): Promise<
  Array<{ id: string; slug: string }>
> {
  if (!hasDatabase()) {
    const local = await getLocalDataset();
    return local.questions.map((q) => ({ id: q.id, slug: q.slug }));
  }
  const db = getDb();
  return db.select({ id: questions.id, slug: questions.slug }).from(questions);
}

export async function getAdminQueueData() {
  if (!hasDatabase()) {
    const local = await getLocalDataset();
    return {
      mode: 'local-preview' as const,
      questions: local.questions.map((q) => ({
        ...q,
        hasAnswer: local.answers.has(q.id),
        diagramCount: local.diagrams.get(q.id)?.length ?? 0,
      })),
      runs: [],
    };
  }

  const db = getDb();
  const qRows = await db
    .select({
      id: questions.id,
      topicId: questions.topicId,
      slug: questions.slug,
      question: questions.question,
      status: questions.status,
      level: questions.level,
      frequency: questions.frequency,
      fromRealInterview: questions.fromRealInterview,
    })
    .from(questions)
    .orderBy(asc(questions.id));

  const runRows = await db
    .select()
    .from(generationRuns)
    .orderBy(desc(generationRuns.startedAt))
    .limit(50);

  return {
    mode: 'postgres' as const,
    questions: qRows.map((q) => ({
      ...q,
      level: q.level as Level,
      frequency: q.frequency as Frequency,
      status: q.status as QuestionStatus,
      hasAnswer: q.status === 'published' || q.status === 'needs_review',
      diagramCount: 0,
    })),
    runs: runRows,
  };
}
