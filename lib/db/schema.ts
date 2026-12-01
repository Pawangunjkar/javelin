import { sql } from 'drizzle-orm';
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  CodeExample,
  CompareTable,
  DeepAnswer,
  DiagramLayout,
  DiagramSpec,
  FollowUp,
  GeneratedBy,
  Pitfall,
  Reference,
  ReviewResult,
  ShortAnswer,
  VersionNote,
} from '@/lib/schema';

const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector';
  },
});

export const topics = pgTable('topics', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  icon: text('icon').notNull().default('code-2'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const questions = pgTable(
  'questions',
  {
    id: text('id').primaryKey(),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    originalText: text('original_text').notNull(),
    question: text('question').notNull(),
    correctionNote: text('correction_note'),
    aliases: text('aliases')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    level: text('level').notNull(), // 'J' | 'M' | 'S'
    frequency: text('frequency').notNull(), // 'high' | 'medium' | 'low'
    fromRealInterview: boolean('from_real_interview').notNull().default(false),
    sourceTags: text('source_tags')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    diagramHints: text('diagram_hints')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    mustCover: text('must_cover'),
    status: text('status').notNull().default('pending'), // 'pending' | 'generating' | 'needs_review' | 'published' | 'failed'
    contentHash: text('content_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    searchTsv: tsvector('search_tsv'),
  },
  (table) => [
    index('questions_topic_idx').on(table.topicId),
    index('questions_status_idx').on(table.status),
    index('questions_real_interview_idx').on(table.fromRealInterview),
    index('questions_search_tsv_idx').using('gin', table.searchTsv),
  ]
);

export const answers = pgTable('answers', {
  questionId: text('question_id')
    .primaryKey()
    .references(() => questions.id, { onDelete: 'cascade' }),
  shortAnswer: jsonb('short_answer').$type<ShortAnswer>().notNull(),
  deepAnswer: jsonb('deep_answer').$type<DeepAnswer>().notNull(),
  codeExamples: jsonb('code_examples').$type<CodeExample[]>().notNull(),
  compareTable: jsonb('compare_table').$type<CompareTable | null>(),
  followUps: jsonb('follow_ups').$type<FollowUp[]>().notNull(),
  pitfalls: jsonb('pitfalls').$type<Pitfall[]>().notNull(),
  versionNotes: jsonb('version_notes').$type<VersionNote[]>().notNull(),
  references: jsonb('references').$type<Reference[]>().notNull(),
  review: jsonb('review').$type<ReviewResult>().notNull(),
  generatedBy: jsonb('generated_by').$type<GeneratedBy>().notNull(),
  humanReviewed: boolean('human_reviewed').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const diagrams = pgTable(
  'diagrams',
  {
    id: text('id').primaryKey(),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    sortOrder: integer('sort_order').notNull().default(0),
    kind: text('kind').notNull(),
    title: text('title').notNull(),
    spec: jsonb('spec').$type<DiagramSpec>().notNull(),
    layout: jsonb('layout').$type<DiagramLayout>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('diagrams_question_idx').on(table.questionId)]
);

export const generationRuns = pgTable(
  'generation_runs',
  {
    id: serial('id').primaryKey(),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    threadId: text('thread_id').notNull(),
    status: text('status').notNull(),
    attempts: integer('attempts').notNull().default(0),
    scores: jsonb('scores').$type<Record<string, number> | null>(),
    errors: jsonb('errors').$type<string[] | null>(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    estCostUsd: numeric('est_cost_usd', { precision: 10, scale: 6 })
      .notNull()
      .default('0'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [index('generation_runs_question_idx').on(table.questionId)]
);
