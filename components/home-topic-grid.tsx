'use client';

import Link from 'next/link';
import { ArrowRight, Flame } from 'lucide-react';
import { useQuestionProgress } from '@/lib/hooks/use-question-progress';
import type { TopicWithCounts } from '@/lib/db/queries';
import { TopicIcon } from './topic-icon';

function ProgressRing({
  completed,
  total,
}: {
  completed: number;
  total: number;
}) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, completed / total) : 0;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="relative flex h-10 w-10 items-center justify-center">
      <svg className="h-10 w-10 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
        <circle
          cx="19"
          cy="19"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth="3"
        />
        <circle
          cx="19"
          cy="19"
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[var(--fg-muted)]">
        {completed}
      </span>
    </div>
  );
}

export function HomeTopicGrid({ topics }: { topics: TopicWithCounts[] }) {
  const { hydrated, getEntry } = useQuestionProgress();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {topics.map((topic) => {
        const knownCount = hydrated
          ? topic.questionIds.filter((id) => getEntry(id).status === 'known').length
          : 0;

        return (
          <Link
            key={topic.id}
            href={`/topics/${topic.slug}`}
            className="group relative flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-lg hover:shadow-black/10"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                    <TopicIcon name={topic.icon} className="h-4 w-4" />
                  </span>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--fg-muted)]">
                    {topic.id}
                  </span>
                </div>
                <ProgressRing completed={knownCount} total={topic.totalQuestions} />
              </div>

              <h3 className="mt-4 font-[family-name:var(--font-display)] text-base font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                {topic.name}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                {topic.description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
              <div className="flex items-center gap-2.5 text-[var(--fg-muted)]">
                <span className="font-[family-name:var(--font-mono)] font-medium text-[var(--fg)]">
                  {topic.totalQuestions} Qs
                </span>
                {topic.publishedQuestions > 0 && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold text-emerald-500">
                    {topic.publishedQuestions} visual
                  </span>
                )}
                {topic.realInterviewCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-500">
                    <Flame className="h-3.5 w-3.5" />
                    {topic.realInterviewCount}
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 font-medium text-[var(--fg-muted)] group-hover:text-[var(--accent)] transition-colors">
                Explore
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
