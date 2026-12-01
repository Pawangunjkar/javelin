import { z } from 'zod';

export const LevelSchema = z.enum(['J', 'M', 'S']);
export type Level = z.infer<typeof LevelSchema>;

export const FrequencySchema = z.enum(['high', 'medium', 'low']);
export type Frequency = z.infer<typeof FrequencySchema>;

export const QuestionStatusSchema = z.enum([
  'pending',
  'generating',
  'needs_review',
  'published',
  'failed',
]);
export type QuestionStatus = z.infer<typeof QuestionStatusSchema>;

export const TopicSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  icon: z.string().default('code-2'),
  sortOrder: z.number().int().nonnegative(),
});
export type Topic = z.infer<typeof TopicSchema>;

export const BankRowSchema = z.object({
  id: z.string().regex(/^[A-Z0-9]+-\d{3,}$/),
  topicId: z.string().min(1),
  slug: z.string().min(1),
  originalText: z.string().min(1),
  diagramHints: z.array(z.string()),
  level: LevelSchema,
  frequency: FrequencySchema,
  fromRealInterview: z.boolean(),
  sourceTags: z.array(z.string()),
  notes: z.string(),
  mustCover: z.string().nullable(),
  contentHash: z.string().length(64),
});
export type BankRow = z.infer<typeof BankRowSchema>;

export const QuestionSchema = z.object({
  id: z.string().min(1),
  topicId: z.string().min(1),
  slug: z.string().min(1),
  originalText: z.string().min(1),
  question: z.string().min(1),
  correctionNote: z.string().nullable(),
  aliases: z.array(z.string()),
  level: LevelSchema,
  frequency: FrequencySchema,
  fromRealInterview: z.boolean(),
  sourceTags: z.array(z.string()),
  diagramHints: z.array(z.string()),
  mustCover: z.string().nullable(),
  status: QuestionStatusSchema,
  contentHash: z.string(),
});
export type Question = z.infer<typeof QuestionSchema>;
