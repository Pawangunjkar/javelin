'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  GitBranch,
  Lightbulb,
  Send,
  Sparkles,
} from 'lucide-react';
import type { OfflineAskResponse } from '@/lib/ai/offline-ask';

type AskResult = OfflineAskResponse & {
  mode: OfflineAskResponse['mode'] | 'ai-draft';
  model?: string;
};

const STARTER_PROMPTS = [
  'How does HashMap handle collisions and treeification?',
  'Explain @Transactional self-invocation and rollback rules',
  'Virtual threads vs platform threads in Java 21',
  'How does Spring Security SecurityFilterChain work?',
  'Checked vs unchecked exceptions in Java',
  'How does G1GC vs ZGC work in the JVM?',
];

export function AskClient({
  enabled,
  hasLlmKey = false,
}: {
  enabled: boolean;
  hasLlmKey?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDeepDive, setShowDeepDive] = useState(true);

  const runAsk = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? 'Request failed');
        return;
      }
      setResult((await res.json()) as AskResult);
    } catch {
      setError('Network error while querying Ask Javelin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get('q')?.trim();
    if (!initialQ) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      setQuery(initialQ);
      void runAsk(initialQ);
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [runAsk]);

  if (!enabled) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-8 text-center">
        <Sparkles className="mx-auto h-7 w-7 text-[var(--fg-muted)]" />
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">
          Ask Javelin is Currently Disabled
        </h2>
        <p className="mt-2 text-sm text-[var(--fg-muted)]">
          Remove <code className="font-[family-name:var(--font-mono)]">FEATURE_ASK=false</code> to enable Offline Atlas Q&amp;A.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAsk(query);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--fg-muted)]">
        <span className="inline-flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          {hasLlmKey
            ? 'Hybrid Mode: Instant Offline Atlas retrieval + Runtime LLM fallback'
            : 'Offline Atlas Mode active — answers directly from the curated Java/Spring knowledge base with no API key'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask any Java, Spring, Hibernate, concurrency, or system design question…"
          className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {loading ? 'Searching…' : 'Ask'}
        </button>
      </form>

      {!result && !loading && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--fg-muted)]">
            Try asking:
          </p>
          <div className="flex flex-wrap gap-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt);
                  void runAsk(prompt);
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--fg)]"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-400">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {result.mode === 'offline-atlas' ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Atlas Answer · No API Key Needed
                </div>
              ) : result.mode === 'offline-synthesized' ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-500">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Offline Bank Synthesis · From Must-Cover &amp; Related Entries
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-500">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Enhanced Draft{result.model ? ` (${result.model})` : ''} · Not Yet Human-Reviewed
                </div>
              )}

              {result.matchedId && result.matchedSlug && (
                <Link
                  href={`/q/${result.matchedId}/${result.matchedSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-90"
                >
                  Open full page &amp; diagrams
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {result.matchedId && result.matchedSlug && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--cyan)]">
                  {result.topicName ?? 'Matched Question'} · {result.matchedId}
                </p>
                <Link
                  href={`/q/${result.matchedId}/${result.matchedSlug}`}
                  className="mt-1 inline-flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--fg)] hover:text-[var(--accent)]"
                >
                  {result.matchedTitle}
                </Link>
              </div>
            )}

            {result.generatedShort ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    TL;DR One-Liner
                  </div>
                  <p className="mt-1 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--fg)]">
                    {result.generatedShort.oneLiner}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    60-Second Spoken Answer
                  </div>
                  <p className="mt-2 text-sm leading-7 text-[var(--fg)]">
                    {result.generatedShort.answer}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                    Key Points Interviewers Listen For
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {result.generatedShort.keyPoints.map((kp) => (
                      <span
                        key={kp}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1.5 font-[family-name:var(--font-mono)] text-xs text-[var(--fg)]"
                      >
                        {kp}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              result.groundedAnswer && (
                <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                  {result.groundedAnswer}
                </p>
              )
            )}

            {result.deepDive && (
              <div className="border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowDeepDive((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold text-[var(--fg)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                    Deep Dive Breakdown (Mechanics, Code, Pitfalls &amp; Follow-Ups)
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${showDeepDive ? 'rotate-180' : ''}`}
                  />
                </button>

                {showDeepDive && (
                  <div className="mt-4 space-y-5">
                    {result.deepDive.why && (
                      <div className="space-y-1">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          Why It Matters
                        </h3>
                        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                          {result.deepDive.why}
                        </p>
                      </div>
                    )}

                    {result.deepDive.howItWorks.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          How It Works Under the Hood
                        </h3>
                        <ol className="space-y-2">
                          {result.deepDive.howItWorks.map((step) => (
                            <li
                              key={step.stepNumber}
                              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm"
                            >
                              <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-[var(--accent)]">
                                {step.stepNumber}. {step.title}:{' '}
                              </span>
                              <span className="text-[var(--fg-muted)]">
                                {step.detail}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {result.deepDive.diagrams.length > 0 && result.matchedId && result.matchedSlug && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)]">
                          <GitBranch className="h-3.5 w-3.5 text-[var(--cyan)]" />
                          Interactive Diagrams:
                        </span>
                        {result.deepDive.diagrams.map((d) => (
                          <Link
                            key={d.id}
                            href={`/q/${result.matchedId}/${result.matchedSlug}`}
                            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)] hover:border-[var(--accent)]"
                          >
                            <span className="font-[family-name:var(--font-mono)] uppercase text-[var(--cyan)]">
                              {d.kind}
                            </span>{' '}
                            · {d.title}
                          </Link>
                        ))}
                      </div>
                    )}

                    {result.deepDive.codeExample && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          <Code2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                          {result.deepDive.codeExample.title}
                        </div>
                        <pre className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 font-[family-name:var(--font-mono)] text-xs leading-6 text-[var(--fg)]">
                          <code>{result.deepDive.codeExample.code}</code>
                        </pre>
                        {result.deepDive.codeExample.expectedOutput && (
                          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-2 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
                            Output: {result.deepDive.codeExample.expectedOutput}
                          </div>
                        )}
                      </div>
                    )}

                    {result.deepDive.compareTable && (
                      <div className="space-y-2 overflow-x-auto">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          {result.deepDive.compareTable.title}
                        </h3>
                        <table className="w-full border-collapse rounded-xl border border-[var(--border)] text-left text-xs">
                          <thead>
                            <tr className="bg-[var(--bg-subtle)]">
                              {result.deepDive.compareTable.columns.map((col) => (
                                <th
                                  key={col}
                                  className="border-b border-[var(--border)] px-3 py-2 font-semibold text-[var(--fg)]"
                                >
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {result.deepDive.compareTable.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="border-b border-[var(--border)] last:border-0">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3 py-2 text-[var(--fg-muted)]"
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

                    {result.deepDive.realWorld && (
                      <div className="space-y-1">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          Real-World JDK &amp; Spring Usage
                        </h3>
                        <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                          {result.deepDive.realWorld}
                        </p>
                      </div>
                    )}

                    {result.deepDive.pitfalls.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Common Pitfalls
                        </h3>
                        <div className="space-y-2">
                          {result.deepDive.pitfalls.map((p) => (
                            <div
                              key={p.title}
                              className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs"
                            >
                              <div className="font-semibold text-[var(--fg)]">
                                {p.title}
                              </div>
                              <p className="mt-1 text-[var(--fg-muted)]">
                                {p.explanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {result.deepDive.memoryHook && (
                      <div className="flex items-start gap-2 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/30 p-3 text-xs text-[var(--fg)]">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <span>{result.deepDive.memoryHook}</span>
                      </div>
                    )}

                    {result.deepDive.followUps.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                          Likely Follow-Up Questions
                        </h3>
                        <div className="space-y-2">
                          {result.deepDive.followUps.map((f) => (
                            <div
                              key={f.question}
                              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs"
                            >
                              <div className="font-semibold text-[var(--fg)]">
                                {f.question}
                              </div>
                              <p className="mt-1 leading-relaxed text-[var(--fg-muted)]">
                                {f.answer}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {result.relatedQuestions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Related Questions in the Atlas
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {result.relatedQuestions.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/q/${rel.id}/${rel.slug}`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 transition-colors hover:border-[var(--accent)]/60"
                  >
                    <div className="font-[family-name:var(--font-mono)] text-[11px] text-[var(--cyan)]">
                      {rel.id} · {rel.topicName}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[var(--fg)]">
                      {rel.question}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
