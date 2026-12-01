import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { interrupt } from '@langchain/langgraph';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { answers, diagrams, generationRuns, questions } from '@/lib/db/schema';
import { layoutDiagram } from '@/lib/diagram/layout';
import { lintDiagram } from '@/lib/diagram/lint';
import {
  CodeExampleSchema,
  CompareTableSchema,
  DeepAnswerSchema,
  DiagramSpecSchema,
  FollowUpSchema,
  LevelSchema,
  PitfallSchema,
  ReferenceSchema,
  ReviewResultSchema,
  ShortAnswerSchema,
  VersionNoteSchema,
  type DiagramLayout,
} from '@/lib/schema';
import { generateStructured, resolveModelConfig } from '@/pipeline/llm';
import {
  loadBaselinePrompt,
  loadGoldenFewShot,
  loadPrompt,
} from '@/pipeline/prompts/loader';
import type { FactoryState } from '@/pipeline/state';
import { compileJavaSnippets } from '@/pipeline/validators/javac-validator';

const NormalizeOutputSchema = z.object({
  question: z.string().min(5),
  correctionNote: z.string().nullable(),
  aliases: z.array(z.string()).min(1).max(6),
  level: LevelSchema,
  tags: z.array(z.string()).min(1).max(6),
});

const PlanOutputSchema = z.object({
  outline: z.array(z.string()).min(3),
  diagramPlan: z
    .array(
      z.object({
        kind: z.enum([
          'architecture',
          'flow',
          'sequence',
          'state',
          'memory',
          'class',
          'compare',
        ]),
        id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        purpose: z.string().min(5),
      })
    )
    .min(1)
    .max(3),
  needsComparison: z.boolean(),
});

const DeepBundleSchema = z.object({
  deepAnswer: DeepAnswerSchema,
  compareTable: CompareTableSchema.nullable(),
  pitfalls: z.array(PitfallSchema).min(1),
  versionNotes: z.array(VersionNoteSchema).min(1),
  followUps: z.array(FollowUpSchema).min(3).max(5),
  references: z.array(ReferenceSchema).min(1),
});

const CodeOutputSchema = z.object({
  codeExamples: z.array(CodeExampleSchema).min(1).max(3),
});

const DiagramsOutputSchema = z.object({
  diagrams: z.array(DiagramSpecSchema).min(1).max(3),
});

const ReviseOutputSchema = z.object({
  short: ShortAnswerSchema.optional(),
  deepBundle: DeepBundleSchema.optional(),
  codeExamples: z.array(CodeExampleSchema).optional(),
  diagrams: z.array(DiagramSpecSchema).optional(),
});

function buildContextBlock(state: FactoryState): string {
  return JSON.stringify(
    {
      id: state.questionId,
      topicId: state.bankRow.topicId,
      originalQuestion: state.original,
      normalized: state.normalized,
      suggestedDiagrams: state.bankRow.diagramHints,
      level: state.bankRow.level,
      notes: state.bankRow.notes,
      mustCover: state.bankRow.mustCover,
      plan: state.plan,
    },
    null,
    2
  );
}

export async function normalizeQuestionNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('normalize')}`;
  const res = await generateStructured('writer', NormalizeOutputSchema, [
    new SystemMessage(sys),
    new HumanMessage(
      JSON.stringify({
        id: state.questionId,
        original: state.original,
        level: state.bankRow.level,
        notes: state.bankRow.notes,
      })
    ),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`normalizeQuestion failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    normalized: res.data,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function planAnswerNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('plan')}`;
  const res = await generateStructured('writer', PlanOutputSchema, [
    new SystemMessage(sys),
    new HumanMessage(buildContextBlock(state)),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`planAnswer failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    plan: res.data,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function writeShortNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('short')}\n\nFew-shot examples:\n${loadGoldenFewShot()}`;
  const res = await generateStructured('writer', ShortAnswerSchema, [
    new SystemMessage(sys),
    new HumanMessage(buildContextBlock(state)),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`writeShort failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    short: res.data,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function writeDeepNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('deep')}`;
  const res = await generateStructured('writer', DeepBundleSchema, [
    new SystemMessage(sys),
    new HumanMessage(buildContextBlock(state)),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`writeDeep failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    deepBundle: res.data,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function writeCodeNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('code')}`;
  const res = await generateStructured('writer', CodeOutputSchema, [
    new SystemMessage(sys),
    new HumanMessage(buildContextBlock(state)),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`writeCode failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    code: res.data.codeExamples,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function designDiagramsNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('diagrams')}\n\nFew-shot examples:\n${loadGoldenFewShot()}`;
  const res = await generateStructured('writer', DiagramsOutputSchema, [
    new SystemMessage(sys),
    new HumanMessage(buildContextBlock(state)),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`designDiagrams failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    diagrams: res.data.diagrams,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function assembleNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const missing: string[] = [];
  if (!state.short) missing.push('shortAnswer missing');
  if (!state.deepBundle) missing.push('deepAnswer missing');
  if (!state.code || state.code.length === 0) missing.push('codeExamples missing');
  if (!state.diagrams || state.diagrams.length === 0) missing.push('diagrams missing');

  return missing.length > 0 ? { errors: missing } : {};
}

export async function validateNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const lintErrors: string[] = [];

  if (!state.short) lintErrors.push('Short answer missing');
  else {
    const wordCount = state.short.answer.trim().split(/\s+/).length;
    if (wordCount < 40 || wordCount > 170) {
      lintErrors.push(`Short answer word count ${wordCount} outside target 60-130`);
    }
  }

  if (!state.deepBundle) {
    lintErrors.push('Deep answer missing');
  } else if (
    state.plan?.needsComparison &&
    (!state.deepBundle.compareTable || state.deepBundle.compareTable.rows.length < 6)
  ) {
    lintErrors.push('Comparison question requires compareTable with >= 6 rows');
  }

  for (const spec of state.diagrams ?? []) {
    const res = lintDiagram(spec);
    if (!res.valid) {
      for (const e of res.errors) {
        lintErrors.push(`Diagram ${spec.id} [${e.code}]: ${e.message}`);
      }
    }
  }

  const compile = await compileJavaSnippets(state.code ?? []);
  if (!compile.passed) {
    for (const e of compile.errors) {
      lintErrors.push(`javac failed (${e.exampleId}): ${e.message}`);
    }
  }

  return { lintErrors, compile };
}

export async function reviewNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('review')}`;
  const payload = {
    questionId: state.questionId,
    bankRow: state.bankRow,
    normalized: state.normalized,
    short: state.short,
    deepBundle: state.deepBundle,
    code: state.code,
    diagrams: state.diagrams,
    lintErrors: state.lintErrors,
    compile: state.compile,
  };

  const res = await generateStructured('reviewer', ReviewResultSchema, [
    new SystemMessage(sys),
    new HumanMessage(JSON.stringify(payload)),
  ]);

  if (!res.ok || !res.data) {
    return {
      attempts: state.attempts + 1,
      errors: [`review failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: '',
        reviewerModel: res.model,
      },
    };
  }

  return {
    review: res.data,
    attempts: state.attempts + 1,
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: '',
      reviewerModel: res.model,
    },
  };
}

export async function reviseNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const sys = `${loadBaselinePrompt()}\n\n${loadPrompt('revise')}`;
  const res = await generateStructured('writer', ReviseOutputSchema, [
    new SystemMessage(sys),
    new HumanMessage(
      JSON.stringify({
        questionId: state.questionId,
        normalized: state.normalized,
        lintErrors: state.lintErrors,
        reviewFixes: state.review?.fixes ?? [],
        current: {
          short: state.short,
          deepBundle: state.deepBundle,
          codeExamples: state.code,
          diagrams: state.diagrams,
        },
      })
    ),
  ]);

  if (!res.ok || !res.data) {
    return {
      errors: [`revise failed: ${res.error ?? 'unknown'}`],
      usage: {
        inputTokens: res.inputTokens,
        outputTokens: res.outputTokens,
        estCostUsd: res.estCostUsd,
        writerModel: res.model,
        reviewerModel: '',
      },
    };
  }

  return {
    ...(res.data.short ? { short: res.data.short } : {}),
    ...(res.data.deepBundle ? { deepBundle: res.data.deepBundle } : {}),
    ...(res.data.codeExamples ? { code: res.data.codeExamples } : {}),
    ...(res.data.diagrams ? { diagrams: res.data.diagrams } : {}),
    usage: {
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estCostUsd: res.estCostUsd,
      writerModel: res.model,
      reviewerModel: '',
    },
  };
}

export async function markNeedsReviewNode(): Promise<Partial<FactoryState>> {
  return { status: 'needs_review' };
}

export async function layoutDiagramsNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const layouts: Record<string, DiagramLayout> = {};
  for (const spec of state.diagrams ?? []) {
    layouts[spec.id] = await layoutDiagram(spec);
  }
  return { layouts, status: 'published' };
}

export async function humanGateNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  if (process.env.REVIEW_MODE === 'human') {
    const decision = interrupt({
      questionId: state.questionId,
      question: state.normalized?.question ?? state.original,
      review: state.review,
    }) as { approved?: boolean } | undefined;

    if (decision && decision.approved === false) {
      return { status: 'needs_review' };
    }
  }
  return {};
}

export async function persistNode(
  state: FactoryState
): Promise<Partial<FactoryState>> {
  const db = getDb();
  const writerCfg = resolveModelConfig('writer');
  const reviewerCfg = resolveModelConfig('reviewer');
  const finalStatus = state.status === 'published' ? 'published' : 'needs_review';

  if (state.normalized) {
    await db
      .update(questions)
      .set({
        question: state.normalized.question,
        correctionNote: state.normalized.correctionNote,
        aliases: state.normalized.aliases,
        level: state.normalized.level,
        status: finalStatus,
        updatedAt: new Date(),
      })
      .where(eq(questions.id, state.questionId));
  } else {
    await db
      .update(questions)
      .set({ status: finalStatus, updatedAt: new Date() })
      .where(eq(questions.id, state.questionId));
  }

  if (state.short && state.deepBundle && state.code) {
    await db
      .insert(answers)
      .values({
        questionId: state.questionId,
        shortAnswer: state.short,
        deepAnswer: state.deepBundle.deepAnswer,
        codeExamples: state.code,
        compareTable: state.deepBundle.compareTable,
        followUps: state.deepBundle.followUps,
        pitfalls: state.deepBundle.pitfalls,
        versionNotes: state.deepBundle.versionNotes,
        references: state.deepBundle.references,
        review: state.review ?? {
          scores: {
            technicalAccuracy: 0,
            interviewUsefulness: 0,
            completeness: 0,
            diagramFidelity: 0,
            codeQuality: 0,
            correctionQuality: 0,
          },
          passed: false,
          fixes: [],
          summary: 'Review missing',
        },
        generatedBy: {
          writer: writerCfg.provider,
          reviewer: reviewerCfg.provider,
          writerModel: state.usage.writerModel || writerCfg.model,
          reviewerModel: state.usage.reviewerModel || reviewerCfg.model,
        },
        humanReviewed: false,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: answers.questionId,
        set: {
          shortAnswer: state.short,
          deepAnswer: state.deepBundle.deepAnswer,
          codeExamples: state.code,
          compareTable: state.deepBundle.compareTable,
          followUps: state.deepBundle.followUps,
          pitfalls: state.deepBundle.pitfalls,
          versionNotes: state.deepBundle.versionNotes,
          references: state.deepBundle.references,
          review: state.review,
          updatedAt: new Date(),
        },
      });
  }

  if (state.diagrams && state.diagrams.length > 0) {
    await db.delete(diagrams).where(eq(diagrams.questionId, state.questionId));
    for (let i = 0; i < state.diagrams.length; i++) {
      const spec = state.diagrams[i];
      const layout = state.layouts?.[spec.id] ?? (await layoutDiagram(spec));
      await db.insert(diagrams).values({
        id: `${state.questionId}:${spec.id}`,
        questionId: state.questionId,
        sortOrder: i,
        kind: spec.kind,
        title: spec.title,
        spec,
        layout,
        updatedAt: new Date(),
      });
    }
  }

  if (state.short) {
    await db.execute(sql`
      UPDATE questions q
      SET search_tsv =
        setweight(to_tsvector('english', coalesce(q.question, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(array_to_string(q.aliases, ' '), '')), 'B') ||
        setweight(to_tsvector('english', coalesce(${state.short.answer}, '') || ' ' || coalesce(${state.short.keyPoints.join(' ')}, '')), 'C')
      WHERE q.id = ${state.questionId}
    `);
  }

  await db.insert(generationRuns).values({
    questionId: state.questionId,
    threadId: `${state.questionId}:${state.bankRow.contentHash}`,
    status: finalStatus,
    attempts: state.attempts,
    scores: state.review?.scores ?? null,
    errors: [...state.errors, ...state.lintErrors],
    inputTokens: state.usage.inputTokens,
    outputTokens: state.usage.outputTokens,
    estCostUsd: state.usage.estCostUsd.toFixed(6),
    finishedAt: new Date(),
  });

  return { status: finalStatus };
}
