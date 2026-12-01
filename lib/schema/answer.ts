import { z } from 'zod';

export const ShortAnswerSchema = z.object({
  answer: z.string().min(40),
  keyPoints: z.array(z.string().min(1)).min(3).max(6),
  oneLiner: z.string().min(10).max(200),
});
export type ShortAnswer = z.infer<typeof ShortAnswerSchema>;

export const DeepSectionKeySchema = z.enum([
  'why',
  'howItWorks',
  'diagramWalkthrough',
  'code',
  'comparison',
  'realWorld',
  'pitfalls',
  'versionNotes',
  'followUps',
  'memoryHook',
  'references',
]);
export type DeepSectionKey = z.infer<typeof DeepSectionKeySchema>;

export const HowItWorksStepSchema = z.object({
  stepNumber: z.number().int().positive(),
  stepId: z.string().optional(),
  title: z.string().min(1),
  detail: z.string().min(1),
});
export type HowItWorksStep = z.infer<typeof HowItWorksStepSchema>;

export const DeepSectionSchema = z.object({
  key: DeepSectionKeySchema,
  title: z.string().min(1),
  markdown: z.string().min(1),
  steps: z.array(HowItWorksStepSchema).optional(),
  diagramIds: z.array(z.string()).optional(),
});
export type DeepSection = z.infer<typeof DeepSectionSchema>;

export const DeepAnswerSchema = z.object({
  sections: z.array(DeepSectionSchema).min(1),
});
export type DeepAnswer = z.infer<typeof DeepAnswerSchema>;

export const CodeExampleSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  language: z.enum(['java', 'sql', 'yaml', 'xml', 'properties', 'bash']).default('java'),
  filename: z.string().optional(),
  code: z.string().min(1),
  expectedOutput: z.string().optional(),
  runnableStandalone: z.boolean().default(true),
});
export type CodeExample = z.infer<typeof CodeExampleSchema>;

export const CompareTableSchema = z.object({
  title: z.string().min(1),
  columns: z.array(z.string().min(1)).min(2),
  rows: z.array(z.array(z.string())).min(1),
});
export type CompareTable = z.infer<typeof CompareTableSchema>;

export const FollowUpSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});
export type FollowUp = z.infer<typeof FollowUpSchema>;

export const PitfallSchema = z.object({
  title: z.string().min(1),
  explanation: z.string().min(1),
});
export type Pitfall = z.infer<typeof PitfallSchema>;

export const VersionNoteSchema = z.object({
  ecosystem: z.string().min(1),
  note: z.string().min(1),
});
export type VersionNote = z.infer<typeof VersionNoteSchema>;

export const ReferenceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
});
export type Reference = z.infer<typeof ReferenceSchema>;

export const ReviewScoresSchema = z.object({
  technicalAccuracy: z.number().min(0).max(10),
  interviewUsefulness: z.number().min(0).max(10),
  completeness: z.number().min(0).max(10),
  diagramFidelity: z.number().min(0).max(10),
  codeQuality: z.number().min(0).max(10),
  correctionQuality: z.number().min(0).max(10),
});
export type ReviewScores = z.infer<typeof ReviewScoresSchema>;

export const ReviewResultSchema = z.object({
  scores: ReviewScoresSchema,
  passed: z.boolean(),
  fixes: z.array(
    z.object({
      target: z.string(),
      issue: z.string(),
      suggestion: z.string(),
    })
  ),
  summary: z.string(),
});
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

export const GeneratedBySchema = z.object({
  writer: z.string(),
  reviewer: z.string(),
  writerModel: z.string(),
  reviewerModel: z.string(),
});
export type GeneratedBy = z.infer<typeof GeneratedBySchema>;
