'use client';

import Link from 'next/link';
import { Check, CheckCircle2, Circle } from 'lucide-react';
import { useLearnProgress } from '@/lib/learn/use-learn-progress';
import { cn } from '@/lib/utils';

export function TopicProgress({ topic, slugs, tone }: { topic: string; slugs: string[]; tone: string }) {
  const { done } = useLearnProgress();
  const count = slugs.filter((slug) => done.includes(`${topic}/${slug}`)).length;
  return (
    <div>
      <div className="flex justify-between text-xs text-[var(--fg-muted)]">
        <span>{slugs.length} lessons</span>
        <span>{count} learned</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        <div
          className="h-full rounded-full transition-[width]"
          style={{ width: `${(count / slugs.length) * 100}%`, background: `var(--tone-${tone}-border)` }}
        />
      </div>
    </div>
  );
}

export function DoneMark({ id }: { id: string }) {
  const { done } = useLearnProgress();
  return done.includes(id) ? (
    <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Learned" />
  ) : null;
}

export function LearnedButton({ id }: { id: string }) {
  const { done, toggle } = useLearnProgress();
  const on = done.includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggle(id)}
      className={cn(
        'inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors',
        on
          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
          : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--fg)] hover:bg-[var(--bg-subtle)]'
      )}
    >
      {on ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
      {on ? 'Learned' : 'Mark as learned'}
    </button>
  );
}

export function LessonNav({
  topic,
  lessons,
  current,
}: {
  topic: string;
  lessons: Array<{ slug: string; title: string }>;
  current: string;
}) {
  return (
    <ol className="space-y-0.5">
      {lessons.map((lesson, i) => (
        <li key={lesson.slug}>
          <Link
            href={`/learn/${topic}/${lesson.slug}`}
            aria-current={lesson.slug === current ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
              lesson.slug === current
                ? 'bg-[var(--accent-soft)] font-semibold text-[var(--fg)]'
                : 'text-[var(--fg-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]'
            )}
          >
            <span className="w-5 shrink-0 font-[family-name:var(--font-mono)] text-xs opacity-70">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="flex-1">{lesson.title}</span>
            <DoneMark id={`${topic}/${lesson.slug}`} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
