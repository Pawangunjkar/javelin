'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Award, Send, Sparkles } from 'lucide-react';
import type { FlashcardItem } from '@/lib/db/queries';

interface EvalResult {
  score: number;
  coveredKeyPoints: string[];
  missedKeyPoints: string[];
  feedback: string;
  followUpQuestion: string;
}

export function MockClient({
  enabled,
  items,
}: {
  enabled: boolean;
  items: FlashcardItem[];
}) {
  const [idx, setIdx] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState(false);
  const [evalRes, setEvalRes] = useState<EvalResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!enabled) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-8 text-center">
        <Award className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
          Mock Interview Mode is Disabled
        </h2>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Set <code className="font-[family-name:var(--font-mono)]">FEATURE_MOCK=true</code> and configure a runtime LLM key to score mock answers against keyPoints.
        </p>
      </div>
    );
  }

  const current = items[idx % Math.max(1, items.length)];
  if (!current) {
    return (
      <div className="text-sm text-[var(--fg-muted)]">
        No published questions available for mock interview.
      </div>
    );
  }

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerText.trim()) return;
    setLoading(true);
    setError(null);
    const res = await fetch('/api/mock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: current.id,
        userAnswer: answerText,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? 'Evaluation failed');
      return;
    }
    setEvalRes((await res.json()) as EvalResult);
  };

  return (
    <div className="space-y-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
      <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
        <span className="font-[family-name:var(--font-mono)] font-semibold text-[var(--accent)]">
          {current.id} · {current.topicName}
        </span>
        <span>
          Question {(idx % items.length) + 1} / {items.length}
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
          placeholder="Type your 60-second interview explanation…"
          className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-3.5 text-sm focus:border-[var(--accent)] focus:outline-none"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setIdx((i) => i + 1);
              setAnswerText('');
              setEvalRes(null);
            }}
            className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium"
          >
            Next Question
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? 'Grading…' : 'Score Answer'}
          </button>
        </div>
      </form>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {evalRes && (
        <div className="space-y-3 border-t border-[var(--border)] pt-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent)]">
              <Sparkles className="h-4 w-4" />
              Score: {evalRes.score}/10
            </span>
            <Link href="/revise" className="text-xs text-[var(--cyan)] hover:underline">
              Practice weak topics in /revise →
            </Link>
          </div>
          <p className="text-sm text-[var(--fg-muted)]">{evalRes.feedback}</p>
          <p className="text-xs text-[var(--fg)]">
            <strong>Follow-up:</strong> {evalRes.followUpQuestion}
          </p>
        </div>
      )}
    </div>
  );
}
