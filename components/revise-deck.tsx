'use client';

import Link from 'next/link';
import { useMemo, useState, useSyncExternalStore } from 'react';
import {
  CheckCircle2,
  Eye,
  Flame,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { FlashcardItem } from '@/lib/db/queries';
import { useQuestionProgress } from '@/lib/hooks/use-question-progress';
import { cn, LEVEL_LABELS } from '@/lib/utils';

interface LeitnerCardState {
  box: 1 | 2 | 3 | 4 | 5;
  nextReviewAt: string;
}

type LeitnerMap = Record<string, LeitnerCardState>;

const LEITNER_KEY = 'javelin:leitner:v1';
const EMPTY_LEITNER: LeitnerMap = {};
const BOX_DAYS: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: 0,
  2: 1,
  3: 3,
  4: 7,
  5: 14,
};

let cachedLeitnerRaw: string | null = null;
let cachedLeitnerParsed: LeitnerMap = EMPTY_LEITNER;

function subscribeLeitner(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener('javelin-leitner-changed', cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener('javelin-leitner-changed', cb);
  };
}

function getLeitnerSnapshot(): LeitnerMap {
  if (typeof window === 'undefined') return EMPTY_LEITNER;
  try {
    const raw = window.localStorage.getItem(LEITNER_KEY);
    if (raw === cachedLeitnerRaw) return cachedLeitnerParsed;
    cachedLeitnerRaw = raw;
    cachedLeitnerParsed = raw ? (JSON.parse(raw) as LeitnerMap) : EMPTY_LEITNER;
    return cachedLeitnerParsed;
  } catch {
    return EMPTY_LEITNER;
  }
}

function getLeitnerServerSnapshot(): LeitnerMap {
  return EMPTY_LEITNER;
}

function saveLeitner(map: LeitnerMap) {
  try {
    const raw = JSON.stringify(map);
    cachedLeitnerRaw = raw;
    cachedLeitnerParsed = map;
    window.localStorage.setItem(LEITNER_KEY, raw);
    window.dispatchEvent(new CustomEvent('javelin-leitner-changed'));
  } catch {
    // ignore
  }
}

export function ReviseDeck({ items }: { items: FlashcardItem[] }) {
  const { setStatus } = useQuestionProgress();
  const leitnerMap = useSyncExternalStore(
    subscribeLeitner,
    getLeitnerSnapshot,
    getLeitnerServerSnapshot
  );

  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [revealed, setRevealed] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const topics = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items) {
      if (!seen.has(item.topicId)) seen.set(item.topicId, item.topicName);
    }
    return Array.from(seen.entries());
  }, [items]);

  const deck = useMemo(() => {
    const filtered = items.filter((item) =>
      topicFilter === 'ALL' ? true : item.topicId === topicFilter
    );
    return [...filtered].sort((a, b) => {
      const la = leitnerMap[a.id];
      const lb = leitnerMap[b.id];
      const dueA = la ? new Date(la.nextReviewAt).getTime() <= nowMs : true;
      const dueB = lb ? new Date(lb.nextReviewAt).getTime() <= nowMs : true;
      if (dueA !== dueB) return dueA ? -1 : 1;
      return (la?.box ?? 1) - (lb?.box ?? 1);
    });
  }, [items, topicFilter, leitnerMap, nowMs]);

  const current = deck[cursor % Math.max(1, deck.length)];

  const gradeCard = (outcome: 'know' | 'revise') => {
    if (!current) return;
    const prevBox = leitnerMap[current.id]?.box ?? 1;
    const nextBox =
      outcome === 'know'
        ? (Math.min(5, prevBox + 1) as 1 | 2 | 3 | 4 | 5)
        : 1;
    const now = Date.now();
    const nextDate = new Date(
      now + BOX_DAYS[nextBox] * 24 * 60 * 60 * 1000
    ).toISOString();

    saveLeitner({
      ...leitnerMap,
      [current.id]: { box: nextBox, nextReviewAt: nextDate },
    });
    setNowMs(now);
    setStatus(current.id, outcome === 'know' ? 'known' : 'revise');
    setRevealed(false);
    setCursor((c) => (c + 1) % Math.max(1, deck.length));
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-10 text-center text-sm text-[var(--fg-muted)]">
        No published flashcards yet. Seed golden examples or run the Content Factory.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Topic filter & Box indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTopicFilter('ALL');
              setCursor(0);
              setRevealed(false);
            }}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium',
              topicFilter === 'ALL'
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
            )}
          >
            All ({items.length})
          </button>
          {topics.map(([id, name]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTopicFilter(id);
                setCursor(0);
                setRevealed(false);
              }}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium',
                topicFilter === id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)]'
              )}
            >
              {id} · {name}
            </button>
          ))}
        </div>

        <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
          Card {(cursor % deck.length) + 1} / {deck.length}
        </span>
      </div>

      {current && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-xl shadow-black/10 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold">
                {current.id}
              </span>
              <span className="text-xs text-[var(--fg-muted)]">
                {current.topicName} · {LEVEL_LABELS[current.level].label}
              </span>
              {current.fromRealInterview && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                  <Flame className="h-3 w-3" />
                  Asked
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)]">
              <Sparkles className="h-3 w-3 text-[var(--accent)]" />
              Leitner Box {leitnerMap[current.id]?.box ?? 1}
            </span>
          </div>

          <h2 className="mt-5 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--fg)] sm:text-2xl">
            {current.question}
          </h2>

          {!revealed ? (
            <div className="mt-8 flex items-center justify-between border-t border-[var(--border)] pt-6">
              <p className="text-xs text-[var(--fg-muted)]">
                Speak your 60-second answer aloud, then reveal to check key points.
              </p>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <Eye className="h-4 w-4" />
                Reveal Answer
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-5 border-t border-[var(--border)] pt-6">
              <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/40 p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  One-liner
                </div>
                <p className="mt-1 text-sm font-semibold text-[var(--fg)]">
                  {current.shortAnswer.oneLiner}
                </p>
              </div>

              <p className="text-sm leading-7 text-[var(--fg)]">
                {current.shortAnswer.answer}
              </p>

              <div className="flex flex-wrap gap-2">
                {current.shortAnswer.keyPoints.map((kp) => (
                  <span
                    key={kp}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)]"
                  >
                    {kp}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
                <Link
                  href={`/q/${current.id}/${current.slug}`}
                  className="text-xs font-medium text-[var(--cyan)] hover:underline"
                >
                  Open full diagrams &amp; deep dive →
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => gradeCard('revise')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Revise (Box 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => gradeCard('know')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Know (Next Box)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
