'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { FlashcardItem } from '@/lib/db/queries';

interface EvalResult {
  mode?: 'offline-rubric' | 'ai-rubric';
  model?: string;
  score: number;
  coveredKeyPoints: string[];
  missedKeyPoints: string[];
  feedback: string;
  followUpQuestion: string;
  followUpAnswer?: string | null;
  referenceAnswer?: string;
  oneLiner?: string;
}

export function MockClient({
  enabled,
  items,
  hasLlmKey = false,
}: {
  enabled: boolean;
  items: FlashcardItem[];
  hasLlmKey?: boolean;
}) {
  const [topicFilter, setTopicFilter] = useState<string>('ALL');
  const [idx, setIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState(false);
  const [evalRes, setEvalRes] = useState<EvalResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRef, setShowRef] = useState(false);
  const [showFollowUpAnswer, setShowFollowUpAnswer] = useState(false);

  const topics = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (!map.has(item.topicId)) map.set(item.topicId, item.topicName);
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [items]);

  const filteredItems = useMemo(
    () =>
      topicFilter === 'ALL'
        ? items
        : items.filter((i) => i.topicId === topicFilter),
    [items, topicFilter]
  );

  if (!enabled) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-8 text-center">
        <Award className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
          Mock Interview Mode is Disabled
        </h2>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Remove <code className="font-[family-name:var(--font-mono)]">FEATURE_MOCK=false</code> to enable Offline Rubric Mock Interviewing.
        </p>
      </div>
    );
  }

  const current = filteredItems[idx % Math.max(1, filteredItems.length)];
  if (!current) {
    return (
      <div className="text-sm text-[var(--fg-muted)]">
        No published questions available for mock interview.
      </div>
    );
  }

  const resetQuestionState = () => {
    setAnswerText('');
    setEvalRes(null);
    setError(null);
    setShowRef(false);
    setShowFollowUpAnswer(false);
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/mock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: current.id,
          userAnswer: answerText,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'Evaluation failed');
        return;
      }
      setEvalRes((await res.json()) as EvalResult);
    } catch {
      setError('Network error while scoring answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--fg-muted)]">
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          {hasLlmKey
            ? 'AI Rubric Mode active (with offline fallback)'
            : 'Offline Rubric Grader active — scores key concepts, depth & follow-ups without an API key'}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="mock-topic-filter">
            Filter by topic
          </label>
          <select
            id="mock-topic-filter"
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setIdx(0);
              resetQuestionState();
            }}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)]"
          >
            <option value="ALL">All Topics ({items.length})</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} · {t.name}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="mock-question-select">
            Select question
          </label>
          <select
            id="mock-question-select"
            value={idx % filteredItems.length}
            onChange={(e) => {
              setIdx(Number(e.target.value));
              resetQuestionState();
            }}
            className="max-w-[240px] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)]"
          >
            {filteredItems.map((item, i) => (
              <option key={item.id} value={i}>
                {item.id}: {item.question.slice(0, 48)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
        <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
          <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--accent)]">
            {current.id} · {current.topicName}
          </span>
          <span>
            Question {(idx % filteredItems.length) + 1} / {filteredItems.length}
          </span>
        </div>

        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">
          {current.question}
        </h2>

        <form onSubmit={handleEvaluate} className="space-y-3">
          <textarea
            rows={5}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Type your 60-second interview explanation (cover how it works internally, trade-offs, and an example)…"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="flex flex-wrap justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowRef((v) => !v)}
              className="rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {showRef ? 'Hide Reference Answer' : 'Peek Reference Answer'}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setIdx((i) => (i + 1) % filteredItems.length);
                  resetQuestionState();
                }}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium"
              >
                Next Question
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? 'Grading…' : 'Score Answer'}
              </button>
            </div>
          </div>
        </form>

        {showRef && (
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs">
            <div className="font-semibold text-[var(--accent)]">
              60-Second Reference Answer
            </div>
            <p className="leading-relaxed text-[var(--fg)]">
              {current.shortAnswer.answer}
            </p>
            <Link
              href={`/q/${current.id}/${current.slug}`}
              className="inline-block text-[var(--cyan)] hover:underline"
            >
              Open full deep dive &amp; diagrams →
            </Link>
          </div>
        )}

        {error && <p className="text-xs text-red-400">{error}</p>}

        {evalRes && (
          <div className="space-y-4 border-t border-[var(--border)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" />
                  Score: {evalRes.score}/10
                </span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-[11px] text-[var(--fg-muted)]">
                  {evalRes.mode === 'ai-rubric'
                    ? `AI Rubric${evalRes.model ? ` (${evalRes.model})` : ''}`
                    : 'Offline Rubric'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <Link
                  href={`/q/${current.id}/${current.slug}`}
                  className="text-[var(--cyan)] hover:underline"
                >
                  Open full deep dive →
                </Link>
                <Link href="/revise" className="text-[var(--fg-muted)] hover:underline">
                  Practice in /revise →
                </Link>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--fg)]">
              {evalRes.feedback}
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Covered Key Points ({evalRes.coveredKeyPoints.length})
                </div>
                {evalRes.coveredKeyPoints.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-[var(--fg-muted)]">
                    {evalRes.coveredKeyPoints.map((kp) => (
                      <li key={kp}>• {kp}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-[var(--fg-muted)]">
                    None detected explicitly yet.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-500">
                  <XCircle className="h-3.5 w-3.5" />
                  Missed Key Points ({evalRes.missedKeyPoints.length})
                </div>
                {evalRes.missedKeyPoints.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-[var(--fg-muted)]">
                    {evalRes.missedKeyPoints.map((kp) => (
                      <li key={kp}>• {kp}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-[var(--fg-muted)]">
                    You covered every expected key point!
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 text-xs">
              <div className="font-semibold text-[var(--fg)]">
                Interviewer Follow-Up: {evalRes.followUpQuestion}
              </div>
              {evalRes.followUpAnswer && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => setShowFollowUpAnswer((v) => !v)}
                    className="inline-flex items-center gap-1 text-[var(--cyan)] hover:underline"
                  >
                    {showFollowUpAnswer
                      ? 'Hide model follow-up answer'
                      : 'Reveal model follow-up answer'}
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${showFollowUpAnswer ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {showFollowUpAnswer && (
                    <p className="mt-2 leading-relaxed text-[var(--fg-muted)]">
                      {evalRes.followUpAnswer}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
