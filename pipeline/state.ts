import { Annotation } from '@langchain/langgraph';
import type {
  BankRow,
  CodeExample,
  CompareTable,
  DeepAnswer,
  DiagramLayout,
  DiagramSpec,
  FollowUp,
  Level,
  Pitfall,
  QuestionStatus,
  Reference,
  ReviewResult,
  ShortAnswer,
  VersionNote,
} from '@/lib/schema';
import type { CompileResult } from '@/pipeline/validators/javac-validator';

export interface NormalizedQuestion {
  question: string;
  correctionNote: string | null;
  aliases: string[];
  level: Level;
  tags: string[];
}

export interface AnswerPlan {
  outline: string[];
  diagramPlan: Array<{ kind: string; id: string; purpose: string }>;
  needsComparison: boolean;
}

export interface DeepBundle {
  deepAnswer: DeepAnswer;
  compareTable: CompareTable | null;
  pitfalls: Pitfall[];
  versionNotes: VersionNote[];
  followUps: FollowUp[];
  references: Reference[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
  writerModel: string;
  reviewerModel: string;
}

export const FactoryStateAnnotation = Annotation.Root({
  questionId: Annotation<string>(),
  original: Annotation<string>(),
  bankRow: Annotation<BankRow>(),

  normalized: Annotation<NormalizedQuestion | undefined>(),
  plan: Annotation<AnswerPlan | undefined>(),

  short: Annotation<ShortAnswer | undefined>(),
  deepBundle: Annotation<DeepBundle | undefined>(),
  code: Annotation<CodeExample[] | undefined>(),
  diagrams: Annotation<DiagramSpec[] | undefined>(),
  layouts: Annotation<Record<string, DiagramLayout> | undefined>(),

  lintErrors: Annotation<string[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  compile: Annotation<CompileResult | undefined>(),
  review: Annotation<ReviewResult | undefined>(),

  attempts: Annotation<number>({
    reducer: (_prev, next) => next,
    default: () => 0,
  }),
  status: Annotation<QuestionStatus>({
    reducer: (_prev, next) => next,
    default: () => 'generating',
  }),
  errors: Annotation<string[]>({
    reducer: (prev, next) => [...prev, ...next],
    default: () => [],
  }),
  usage: Annotation<TokenUsage>({
    reducer: (prev, next) => ({
      inputTokens: prev.inputTokens + next.inputTokens,
      outputTokens: prev.outputTokens + next.outputTokens,
      estCostUsd: prev.estCostUsd + next.estCostUsd,
      writerModel: next.writerModel || prev.writerModel,
      reviewerModel: next.reviewerModel || prev.reviewerModel,
    }),
    default: () => ({
      inputTokens: 0,
      outputTokens: 0,
      estCostUsd: 0,
      writerModel: '',
      reviewerModel: '',
    }),
  }),
});

export type FactoryState = typeof FactoryStateAnnotation.State;
