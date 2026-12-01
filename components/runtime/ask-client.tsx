'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AlertCircle, ArrowRight, Send, Sparkles } from 'lucide-react';

interface AskResult {
  matchedId: string | null;
  matchedSlug: string | null;
  matchedTitle: string | null;
  groundedAnswer: string | null;
  generatedShort: {
    oneLiner: string;
    answer: string;
    keyPoints: string[];
  } | null;
  needsReviewDraft: boolean;
}

export function AskClient({ enabled }: { enabled: boolean }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!enabled) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-8 text-center">
        <Sparkles className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
          Ask Javelin is Currently Disabled
        </h2>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Set <code className="font-[family-name:var(--font-mono)]">FEATURE_ASK=true</code> and configure a runtime LLM key to enable semantic retrieval &amp; on-demand diagram drafting.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? 'Request failed');
      return;
    }
    setResult((await res.json()) as AskResult);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask any Java, Spring, Hibernate, or system design question…"
          className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {loading ? 'Thinking…' : 'Ask'}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
          {result.needsReviewDraft && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-500">
              <AlertCircle className="h-3.5 w-3.5" />
              AI-generated, not yet reviewed
            </div>
          )}

          {result.matchedId && result.matchedSlug && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cyan)]">
                Matched Verified Question
              </p>
              <Link
                href={`/q/${result.matchedId}/${result.matchedSlug}`}
                className="inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-bold text-[var(--fg)] hover:text-[var(--accent)]"
              >
                {result.matchedId}: {result.matchedTitle}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {result.groundedAnswer && (
                <p className="text-sm text-[var(--fg-muted)]">{result.groundedAnswer}</p>
              )}
            </div>
          )}

          {result.generatedShort && (
            <div className="space-y-3">
              <p className="font-semibold text-[var(--fg)]">
                {result.generatedShort.oneLiner}
              </p>
              <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                {result.generatedShort.answer}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
