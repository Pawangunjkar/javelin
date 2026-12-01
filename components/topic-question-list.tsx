'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Bookmark,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { TopicQuestionItem } from '@/lib/db/queries';
import {
  useQuestionProgress,
  type ProgressStatus,
} from '@/lib/hooks/use-question-progress';
import type { Frequency, Level } from '@/lib/schema';
import { cn, FREQUENCY_LABELS, LEVEL_LABELS, STATUS_LABELS } from '@/lib/utils';

type LevelFilter = 'ALL' | Level;
type ProgressFilter = 'ALL' | ProgressStatus;
type SortMode = 'frequency' | 'id';

const FREQ_WEIGHT: Record<Frequency, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function TopicQuestionList({
  questions,
}: {
  questions: TopicQuestionItem[];
}) {
  const { hydrated, getEntry, setStatus, toggleBookmark } = useQuestionProgress();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [realOnly, setRealOnly] = useState(false);
  const [visualOnly, setVisualOnly] = useState(false);
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('frequency');

  const filtered = useMemo(() => {
    return questions
      .filter((q) => {
        if (levelFilter !== 'ALL' && q.level !== levelFilter) return false;
        if (realOnly && !q.fromRealInterview) return false;
        if (visualOnly && q.status !== 'published') return false;
        if (progressFilter !== 'ALL') {
          const entry = hydrated ? getEntry(q.id) : { status: 'unseen' as const };
          if (entry.status !== progressFilter) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) {
          if (a.status === 'published') return -1;
          if (b.status === 'published') return 1;
        }
        if (sortMode === 'frequency') {
          const freqDiff = FREQ_WEIGHT[a.frequency] - FREQ_WEIGHT[b.frequency];
          if (freqDiff !== 0) return freqDiff;
        }
        return a.id.localeCompare(b.id);
      });
  }, [questions, levelFilter, realOnly, visualOnly, progressFilter, sortMode, hydrated, getEntry]);

  return (
    <div className="space-y-5">
      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Level pills */}
          <div
            role="group"
            aria-label="Filter by level"
            className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5"
          >
            {(['ALL', 'J', 'M', 'S'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  levelFilter === lvl
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                )}
              >
                {lvl === 'ALL' ? 'All levels' : `${lvl} · ${LEVEL_LABELS[lvl].label}`}
              </button>
            ))}
          </div>

          {/* Real interview toggle */}
          <button
            type="button"
            onClick={() => setRealOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              realOnly
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-500'
                : 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <Flame className="h-3.5 w-3.5" />
            Real interviews only
          </button>

          {/* Visual answer ready toggle */}
          <button
            type="button"
            onClick={() => setVisualOnly((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              visualOnly
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-500'
                : 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Visual answer ready
          </button>

          {/* Progress filter */}
          <div
            role="group"
            aria-label="Filter by study status"
            className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-0.5"
          >
            {(
              [
                ['ALL', 'All'],
                ['unseen', 'Unseen'],
                ['known', 'Known'],
                ['revise', 'Revise'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProgressFilter(key)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  progressFilter === key
                    ? 'bg-[var(--bg-elevated)] text-[var(--fg)] shadow-sm'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
            {filtered.length} / {questions.length}
          </span>
          <button
            type="button"
            onClick={() =>
              setSortMode((m) => (m === 'frequency' ? 'id' : 'frequency'))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Sort: {sortMode === 'frequency' ? 'Frequency' : 'ID'}
          </button>
        </div>
      </div>

      {/* Question Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-10 text-center text-sm text-[var(--fg-muted)]">
          No questions match the current filters.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((q) => {
            const entry = hydrated
              ? getEntry(q.id)
              : { status: 'unseen' as const, bookmarked: false };
            const isPublished = q.status === 'published';

            return (
              <div
                key={q.id}
                className="group flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition-colors hover:border-[var(--border-strong)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--fg)]">
                      {q.id}
                    </span>
                    <span className="rounded border border-[var(--border)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
                      {LEVEL_LABELS[q.level].label}
                    </span>
                    <span
                      className={cn(
                        'rounded px-2 py-0.5 text-[11px] font-medium',
                        q.frequency === 'high'
                          ? 'bg-emerald-500/12 text-emerald-500'
                          : q.frequency === 'medium'
                            ? 'bg-sky-500/12 text-sky-500'
                            : 'bg-[var(--bg-subtle)] text-[var(--fg-muted)]'
                      )}
                    >
                      {FREQUENCY_LABELS[q.frequency]}
                    </span>
                    {q.fromRealInterview && (
                      <span
                        title={`Real interview tag: ${q.sourceTags.join(', ')}`}
                        className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500"
                      >
                        <Flame className="h-3 w-3" />
                        Asked
                      </span>
                    )}
                    {isPublished ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-500">
                        <Sparkles className="h-3 w-3" />
                        Answer + Diagram
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]">
                        <Sparkles className="h-3 w-3" />
                        {STATUS_LABELS[q.status]}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/q/${q.id}/${q.slug}`}
                    className="block font-[family-name:var(--font-display)] text-base font-medium text-[var(--fg)] transition-colors group-hover:text-[var(--accent)]"
                  >
                    {q.question}
                  </Link>

                  {q.diagramHints.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {q.diagramHints.map((hint) => (
                        <span
                          key={hint}
                          className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]"
                        >
                          {hint}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick study controls */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(q.id, entry.status === 'known' ? 'unseen' : 'known')
                    }
                    title="Mark Known"
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                      entry.status === 'known'
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-500'
                        : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Known</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(q.id, entry.status === 'revise' ? 'unseen' : 'revise')
                    }
                    title="Mark for Revise"
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                      entry.status === 'revise'
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-500'
                        : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    )}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Revise</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(q.id)}
                    aria-label="Bookmark question"
                    className={cn(
                      'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                      entry.bookmarked
                        ? 'border-[var(--cyan)]/60 bg-[var(--cyan-soft)] text-[var(--cyan)]'
                        : 'border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--fg)]'
                    )}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
