'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { ArrowRight, History } from 'lucide-react';

interface LastVisited {
  id: string;
  slug: string;
  question: string;
  topicName: string;
}

const KEY = 'javelin:last-visited:v1';
let cachedRaw: string | null = null;
let cachedValue: LastVisited | null = null;

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
}

function getSnapshot(): LastVisited | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    cachedValue = raw ? (JSON.parse(raw) as LastVisited) : null;
    return cachedValue;
  } catch {
    return null;
  }
}

function getServerSnapshot(): LastVisited | null {
  return null;
}

export function ContinueReadingBanner() {
  const last = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!last) return null;

  return (
    <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
      <Link
        href={`/q/${last.id}/${last.slug}`}
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 px-4 py-3 transition-colors hover:border-[var(--accent)]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <History className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div className="min-w-0">
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--accent)]">
              Continue · {last.id} ({last.topicName})
            </span>
            <p className="truncate text-sm font-medium text-[var(--fg)]">
              {last.question}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
          Resume
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </div>
  );
}
