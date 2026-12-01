'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Flame, Search as SearchIcon } from 'lucide-react';
import type { SearchHit } from '@/lib/db/queries';
import { LEVEL_LABELS, STATUS_LABELS } from '@/lib/utils';

export function SearchView({ initialQuery = '' }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { hits: SearchHit[] };
          setHits(data.hits);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (!val.trim()) setHits([]);
          }}
          placeholder="Search questions, aliases, key points (e.g. HashMap, DispatcherServlet, bytecode, U49)…"
          className="h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] pl-11 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {!query.trim() ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--fg-muted)]">
          Try searching for <code className="font-[family-name:var(--font-mono)]">bytecode</code>,{' '}
          <code className="font-[family-name:var(--font-mono)]">DispatcherServlet</code>,{' '}
          <code className="font-[family-name:var(--font-mono)]">HashMap</code>, or{' '}
          <code className="font-[family-name:var(--font-mono)]">@Transactional</code>.
        </div>
      ) : loading && hits.length === 0 ? (
        <div className="text-sm text-[var(--fg-muted)]">Searching…</div>
      ) : hits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--fg-muted)]">
          No matching questions found for &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
            {hits.length} result{hits.length === 1 ? '' : 's'}
          </div>
          {hits.map((hit) => (
            <Link
              key={hit.id}
              href={`/q/${hit.id}/${hit.slug}`}
              className="group block rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition-colors hover:border-[var(--accent)]/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold">
                    {hit.id}
                  </span>
                  <span className="text-xs text-[var(--fg-muted)]">
                    {hit.topicName} · {LEVEL_LABELS[hit.level].label}
                  </span>
                  {hit.fromRealInterview && (
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                      <Flame className="h-3 w-3" />
                      Real interview
                    </span>
                  )}
                  <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--fg-muted)]">
                    {STATUS_LABELS[hit.status]}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--fg-muted)] group-hover:text-[var(--accent)]" />
              </div>

              <h2 className="mt-2 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--fg)] group-hover:text-[var(--accent)]">
                {hit.question}
              </h2>

              {hit.oneLiner && (
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  {hit.oneLiner}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
