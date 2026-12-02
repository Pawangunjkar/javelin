'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  History,
  Info,
  Lightbulb,
  Microscope,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { OfflineAskResponse } from '@/lib/ai/offline-ask';
import type { HydratedDiagram } from '@/lib/data/local-store';
import type { QuestionDetail } from '@/lib/db/queries';
import { useQuestionProgress } from '@/lib/hooks/use-question-progress';
import { cn, FREQUENCY_LABELS, LEVEL_LABELS } from '@/lib/utils';
import { DiagramPlayer } from '@/components/diagram/diagram-player';
import { CodeBlock } from './code-block';

const DEPTH_STORAGE_KEY = 'javelin:answer-depth:v1';
const LAST_VISITED_KEY = 'javelin:last-visited:v1';

function subscribeDepth(cb: () => void) {
  window.addEventListener('javelin-depth-changed', cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener('javelin-depth-changed', cb);
    window.removeEventListener('storage', cb);
  };
}

function getDepthSnapshot(): 'short' | 'deep' {
  if (typeof window === 'undefined') return 'short';
  try {
    return window.localStorage.getItem(DEPTH_STORAGE_KEY) === 'deep'
      ? 'deep'
      : 'short';
  } catch {
    return 'short';
  }
}

function getDepthServerSnapshot(): 'short' | 'deep' {
  return 'short';
}

interface QuestionWorkspaceProps {
  detail: QuestionDetail;
  highlightedCodeHtml: Record<string, string>;
}

export function QuestionWorkspace({
  detail,
  highlightedCodeHtml,
}: QuestionWorkspaceProps) {
  const { question, topic, answer, diagrams, prevQuestion, nextQuestion } = detail;
  const { hydrated, getEntry, setStatus, toggleBookmark } = useQuestionProgress();

  const depth = useSyncExternalStore(
    subscribeDepth,
    getDepthSnapshot,
    getDepthServerSnapshot
  );
  const [activeDiagramIdx, setActiveDiagramIdx] = useState(0);
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [openFollowUps, setOpenFollowUps] = useState<Record<number, boolean>>({
    0: true,
  });
  const [showCorrectedInfo, setShowCorrectedInfo] = useState(false);
  const [generatedAnswer, setGeneratedAnswer] = useState<
    (Omit<OfflineAskResponse, 'mode'> & {
      mode: OfflineAskResponse['mode'] | 'ai-draft';
      model?: string;
    }) | null
  >(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const handleGenerateInline = async () => {
    setGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: question.question }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setGenerateError(data.error ?? 'Failed to generate answer');
        return;
      }
      setGeneratedAnswer(await res.json());
    } catch {
      setGenerateError('Network error while generating answer.');
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LAST_VISITED_KEY,
        JSON.stringify({
          id: question.id,
          slug: question.slug,
          question: question.question,
          topicName: topic.name,
          visitedAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore
    }
  }, [question.id, question.slug, question.question, topic.name]);

  const switchDepth = (next: 'short' | 'deep') => {
    try {
      window.localStorage.setItem(DEPTH_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('javelin-depth-changed'));
    } catch {
      // ignore
    }
  };

  const progressEntry = hydrated
    ? getEntry(question.id)
    : { status: 'unseen' as const, bookmarked: false };

  const activeDiagram: HydratedDiagram | undefined =
    diagrams[activeDiagramIdx] ?? diagrams[0];

  const handleHowItWorksStepClick = (stepId?: string) => {
    if (!stepId) return;
    // Switch to diagram 0 if current diagram doesn't contain that step
    const idxWithStep = diagrams.findIndex((d) =>
      d.spec.steps.some((s) => s.id === stepId)
    );
    if (idxWithStep >= 0 && idxWithStep !== activeDiagramIdx) {
      setActiveDiagramIdx(idxWithStep);
    }
    setActiveStepId(stepId);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb & Metadata */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]"
      >
        <Link href="/" className="hover:text-[var(--fg)]">
          Home
        </Link>
        <span>/</span>
        <Link href={`/topics/${topic.slug}`} className="hover:text-[var(--fg)]">
          {topic.name}
        </Link>
        <span>/</span>
        <span className="font-[family-name:var(--font-mono)] text-[var(--fg)]">
          {question.id}
        </span>
      </nav>

      {/* Header Chips + Title */}
      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--fg)]">
              {question.id}
            </span>
            <span className="rounded-md border border-[var(--border)] px-2.5 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
              {LEVEL_LABELS[question.level].label} ({LEVEL_LABELS[question.level].yrs})
            </span>
            <span className="rounded-md bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs text-[var(--fg-muted)]">
              {FREQUENCY_LABELS[question.frequency]}
            </span>
            {question.fromRealInterview && (
              <span
                title={`Asked in real interview (${question.sourceTags.join(', ')})`}
                className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-500"
              >
                <Flame className="h-3.5 w-3.5" />
                Real interview ({question.sourceTags.join(', ')})
              </span>
            )}
            {question.correctionNote && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCorrectedInfo((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--cyan)]/40 bg-[var(--cyan-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--cyan)]"
                >
                  <Info className="h-3.5 w-3.5" />
                  Corrected
                </button>
                {showCorrectedInfo && (
                  <div className="absolute left-0 top-8 z-30 w-80 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 text-xs shadow-2xl">
                    <p className="font-semibold text-[var(--fg)]">Correction Note</p>
                    <p className="mt-1 leading-relaxed text-[var(--fg-muted)]">
                      {question.correctionNote}
                    </p>
                    <p className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] text-[var(--fg-muted)]">
                      <strong>Original wording:</strong> {question.originalText}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <h1 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl lg:text-4xl">
            {question.question}
          </h1>
        </div>

        {/* Study status controls */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setStatus(
                question.id,
                progressEntry.status === 'known' ? 'unseen' : 'known'
              )
            }
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors',
              progressEntry.status === 'known'
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-500'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <CheckCircle2 className="h-4 w-4" />
            Known
          </button>
          <button
            type="button"
            onClick={() =>
              setStatus(
                question.id,
                progressEntry.status === 'revise' ? 'unseen' : 'revise'
              )
            }
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors',
              progressEntry.status === 'revise'
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-500'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <RotateCcw className="h-4 w-4" />
            Revise
          </button>
          <button
            type="button"
            onClick={() => toggleBookmark(question.id)}
            aria-label="Bookmark question"
            className={cn(
              'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors',
              progressEntry.bookmarked
                ? 'border-[var(--cyan)]/60 bg-[var(--cyan-soft)] text-[var(--cyan)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <Bookmark className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Depth Toggle */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Answer depth"
          className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={depth === 'short'}
            onClick={() => switchDepth('short')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              depth === 'short'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <Zap className="h-4 w-4" />
            Short answer (60s)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={depth === 'deep'}
            onClick={() => switchDepth('deep')}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              depth === 'deep'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <Microscope className="h-4 w-4" />
            Deep dive
          </button>
        </div>
      </div>

      {/* DiagramPlayer (on BOTH tabs right under toggle) */}
      {diagrams.length > 0 && activeDiagram && (
        <section className="mt-6 space-y-3" aria-label="Interactive diagrams">
          {diagrams.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {diagrams.map((d, idx) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveDiagramIdx(idx);
                    setActiveStepId(null);
                  }}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
                    idx === activeDiagramIdx
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                  )}
                >
                  <span className="font-[family-name:var(--font-mono)] uppercase opacity-80">
                    {d.kind}
                  </span>
                  <span>{d.title}</span>
                </button>
              ))}
            </div>
          )}

          <DiagramPlayer
            spec={activeDiagram.spec}
            layout={activeDiagram.layout}
            activeStepId={activeStepId}
            onStepChange={setActiveStepId}
          />
        </section>
      )}

      {/* Answer Body */}
      {!answer ? (
        <div className="mt-8 space-y-6">
          <div className="space-y-5 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
                Offline Study Guide · Full Deep Dive Queued
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleGenerateInline()}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? 'Generating…' : 'Generate Answer Here'}
                </button>
                <Link
                  href={`/ask?q=${encodeURIComponent(question.question)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  Open in Ask
                </Link>
              </div>
            </div>

            {generateError && (
              <p className="text-xs text-red-400">{generateError}</p>
            )}

            {question.mustCover && (
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  Key Facts &amp; Talking Points to Cover
                </div>
                <ul className="space-y-1.5 text-sm leading-relaxed text-[var(--fg)]">
                  {question.mustCover
                    .replace(/\b(Must|Fix):\s*/gi, '')
                    .split(/[.;]+/)
                    .map((s) => s.trim())
                    .filter((s) => s.length > 3)
                    .map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--cyan)]" />
                        <span>{point}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            {question.diagramHints.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                <span>Suggested visual models:</span>
                {question.diagramHints.map((hint) => (
                  <span
                    key={hint}
                    className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)]"
                  >
                    {hint}
                  </span>
                ))}
              </div>
            )}

            <p className="text-xs text-[var(--fg-muted)]">
              Topic:{' '}
              <Link href={`/topics/${topic.slug}`} className="text-[var(--cyan)] hover:underline">
                {topic.name}
              </Link>
              . Click <strong>Generate Answer Here</strong> to answer using Gemini (when configured) or offline heuristic synthesis.
            </p>
          </div>

          {generatedAnswer?.generatedShort && (
            <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-500">
                <Sparkles className="h-3.5 w-3.5" />
                {generatedAnswer.mode === 'ai-draft'
                  ? `AI Answer${generatedAnswer.model ? ` (${generatedAnswer.model})` : ''}`
                  : 'Offline Heuristic Synthesis'}
              </div>

              {depth === 'short' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      TL;DR One-Liner
                    </div>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--fg)]">
                      {generatedAnswer.generatedShort.oneLiner}
                    </p>
                  </div>
                  <p className="text-base leading-7 text-[var(--fg)]">
                    {generatedAnswer.generatedShort.answer}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {generatedAnswer.generatedShort.keyPoints.map((kp) => (
                      <span
                        key={kp}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)]"
                      >
                        {kp}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {generatedAnswer.deepDive?.why && (
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                        Why It Matters
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">
                        {generatedAnswer.deepDive.why}
                      </p>
                    </div>
                  )}
                  {generatedAnswer.deepDive?.howItWorks && generatedAnswer.deepDive.howItWorks.length > 0 && (
                    <ol className="space-y-2">
                      {generatedAnswer.deepDive.howItWorks.map((step) => (
                        <li
                          key={step.stepNumber}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                        >
                          <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
                            {step.stepNumber}. {step.title}:{' '}
                          </span>
                          <span className="text-[var(--fg-muted)]">{step.detail}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {generatedAnswer.deepDive?.codeExample && (
                    <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 font-[family-name:var(--font-mono)] text-xs leading-6 text-[var(--fg)]">
                      <code>{generatedAnswer.deepDive.codeExample.code}</code>
                    </pre>
                  )}
                  {generatedAnswer.deepDive?.realWorld && (
                    <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                      <strong className="text-[var(--fg)]">Real-World:</strong>{' '}
                      {generatedAnswer.deepDive.realWorld}
                    </p>
                  )}
                  {generatedAnswer.deepDive?.memoryHook && (
                    <div className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/30 p-3 text-xs text-[var(--fg)]">
                      {generatedAnswer.deepDive.memoryHook}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : depth === 'short' ? (
        /* SHORT ANSWER TAB */
        <section className="mt-8 space-y-5">
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              TL;DR One-Liner
            </div>
            <p className="mt-1.5 font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--fg)]">
              {answer.shortAnswer.oneLiner}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
            <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Say this in the interview (~60 seconds)
            </h2>
            <p className="mt-3 text-base leading-7 text-[var(--fg)]">
              {answer.shortAnswer.answer}
            </p>

            <div className="mt-6 border-t border-[var(--border)] pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Key points interviewers listen for
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {answer.shortAnswer.keyPoints.map((kp) => (
                  <span
                    key={kp}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs font-medium text-[var(--fg)]"
                  >
                    {kp}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* DEEP DIVE TAB with Sticky TOC */
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_240px]">
          <div className="min-w-0 space-y-8">
            {answer.deepAnswer.sections.map((section) => (
              <section
                key={section.key}
                id={`section-${section.key}`}
                className="scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6"
              >
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--fg)]">
                  {section.title}
                </h2>

                <div className="prose prose-sm dark:prose-invert mt-3 max-w-none text-sm leading-7 text-[var(--fg-muted)] [&_code]:rounded [&_code]:bg-[var(--bg-subtle)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-[family-name:var(--font-mono)] [&_code]:text-[var(--fg)] [&_strong]:text-[var(--fg)]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {section.markdown}
                  </ReactMarkdown>
                </div>

                {/* Two-way linked How It Works steps */}
                {section.key === 'howItWorks' && section.steps && (
                  <ol className="mt-4 space-y-2.5">
                    {section.steps.map((step) => {
                      const isLinkedActive =
                        Boolean(step.stepId) && activeStepId === step.stepId;
                      return (
                        <li key={step.stepNumber}>
                          <button
                            type="button"
                            onClick={() => handleHowItWorksStepClick(step.stepId)}
                            className={cn(
                              'w-full rounded-xl border p-3.5 text-left transition-all',
                              isLinkedActive
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/60 ring-1 ring-[var(--accent)]'
                                : 'border-[var(--border)] bg-[var(--bg-subtle)]/40 hover:border-[var(--border-strong)]'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--fg)]">
                                <span className="mr-2 font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                                  {String(step.stepNumber).padStart(2, '0')}
                                </span>
                                {step.title}
                              </span>
                              {step.stepId && (
                                <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)]">
                                  sync diagram →
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
                              {step.detail}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {/* Code Examples */}
                {section.key === 'code' && answer.codeExamples.length > 0 && (
                  <div className="mt-4 space-y-4">
                    {answer.codeExamples.map((ex) => (
                      <CodeBlock
                        key={ex.id}
                        example={ex}
                        highlightedHtml={highlightedCodeHtml[ex.id]}
                      />
                    ))}
                  </div>
                )}

                {/* Comparison Table */}
                {section.key === 'comparison' && answer.compareTable && (
                  <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border)]">
                    <table className="w-full border-collapse text-left text-xs sm:text-sm">
                      <thead className="bg-[var(--bg-subtle)] text-[var(--fg)]">
                        <tr>
                          {answer.compareTable.columns.map((col) => (
                            <th
                              key={col}
                              className="border-b border-[var(--border)] px-3.5 py-2.5 font-[family-name:var(--font-display)] font-semibold"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {answer.compareTable.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="border-b border-[var(--border)] last:border-0 hover:bg-[var(--bg-subtle)]/40"
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={cn(
                                  'px-3.5 py-2.5 align-top',
                                  cIdx === 0
                                    ? 'font-semibold text-[var(--fg)]'
                                    : 'text-[var(--fg-muted)]'
                                )}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pitfalls */}
                {section.key === 'pitfalls' && answer.pitfalls.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {answer.pitfalls.map((pitfall, pIdx) => (
                      <div
                        key={pIdx}
                        className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4"
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-500">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          {pitfall.title}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                          {pitfall.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Version Notes */}
                {section.key === 'versionNotes' && answer.versionNotes.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {answer.versionNotes.map((vn, vIdx) => (
                      <div
                        key={vIdx}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-3.5"
                      >
                        <div className="flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--cyan)]">
                          <History className="h-3.5 w-3.5" />
                          {vn.ecosystem}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">
                          {vn.note}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Follow-Ups Accordion */}
                {section.key === 'followUps' && answer.followUps.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {answer.followUps.map((fu, fIdx) => {
                      const open = Boolean(openFollowUps[fIdx]);
                      return (
                        <div
                          key={fIdx}
                          className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/40"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenFollowUps((prev) => ({
                                ...prev,
                                [fIdx]: !prev[fIdx],
                              }))
                            }
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--fg)]"
                          >
                            <span>{fu.question}</span>
                            <ChevronDown
                              className={cn(
                                'h-4 w-4 shrink-0 text-[var(--fg-muted)] transition-transform',
                                open && 'rotate-180'
                              )}
                            />
                          </button>
                          {open && (
                            <div className="border-t border-[var(--border)] px-4 py-3 text-xs leading-relaxed text-[var(--fg-muted)]">
                              {fu.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Memory Hook accent */}
                {section.key === 'memoryHook' && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-[var(--accent)]">
                    <Lightbulb className="h-4 w-4 shrink-0" />
                    <span>Mental anchor for fast recall under interview pressure</span>
                  </div>
                )}

                {/* Official References */}
                {section.key === 'references' && answer.references.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {answer.references.map((ref) => (
                      <li key={ref.url}>
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cyan)] hover:underline"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          {ref.title}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Sticky Table of Contents */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <div className="font-[family-name:var(--font-display)] text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                On this page
              </div>
              <nav aria-label="Section index" className="mt-3 space-y-1">
                {answer.deepAnswer.sections.map((section) => (
                  <a
                    key={section.key}
                    href={`#section-${section.key}`}
                    className="block rounded-lg px-2.5 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Prev / Next within topic */}
      <div className="mt-12 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-2">
        {prevQuestion ? (
          <Link
            href={`/q/${prevQuestion.id}/${prevQuestion.slug}`}
            className="group flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition-colors hover:border-[var(--accent)]/60"
          >
            <ChevronLeft className="h-5 w-5 shrink-0 text-[var(--fg-muted)] group-hover:text-[var(--accent)]" />
            <div className="min-w-0">
              <div className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                Previous · {prevQuestion.id}
              </div>
              <div className="truncate text-sm font-semibold text-[var(--fg)]">
                {prevQuestion.question}
              </div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextQuestion && (
          <Link
            href={`/q/${nextQuestion.id}/${nextQuestion.slug}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-right transition-colors hover:border-[var(--accent)]/60"
          >
            <div className="min-w-0 flex-1">
              <div className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                Next · {nextQuestion.id}
              </div>
              <div className="truncate text-sm font-semibold text-[var(--fg)]">
                {nextQuestion.question}
              </div>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-[var(--fg-muted)] group-hover:text-[var(--accent)]" />
          </Link>
        )}
      </div>
    </div>
  );
}
