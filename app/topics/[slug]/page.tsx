import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ChevronLeft, Flame } from 'lucide-react';
import { TopicIcon } from '@/components/topic-icon';
import { TopicQuestionList } from '@/components/topic-question-list';
import { getTopicsWithCounts, getTopicWithQuestions } from '@/lib/db/queries';

export async function generateStaticParams() {
  try {
    const topics = await getTopicsWithCounts();
    return topics.map((t) => ({ slug: t.slug }));
  } catch {
    return [];
  }
}

async function TopicContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getTopicWithQuestions(slug);
  if (!data) notFound();

  const { topic, questions } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/#topics"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        All Topics
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-6 border-b border-[var(--border)] pb-8 sm:flex-row sm:items-end">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--accent)]">
              <TopicIcon name={topic.icon} className="h-5 w-5" />
            </span>
            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--fg-muted)]">
              {topic.id}
            </span>
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)]">
            {topic.name}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--fg-muted)]">
            {topic.description}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-center">
            <div className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--fg)]">
              {topic.totalQuestions}
            </div>
            <div className="text-[var(--fg-muted)]">Questions</div>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-center">
            <div className="flex items-center justify-center gap-1 font-[family-name:var(--font-display)] text-xl font-bold text-amber-500">
              <Flame className="h-4 w-4" />
              {topic.realInterviewCount}
            </div>
            <div className="text-[var(--fg-muted)]">Real Interviews</div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <TopicQuestionList questions={questions} />
      </div>
    </div>
  );
}

export default function TopicPage({ params }: PageProps<'/topics/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--fg-muted)] sm:px-6 lg:px-8">
          Loading topic questions…
        </div>
      }
    >
      <TopicContent params={params} />
    </Suspense>
  );
}
