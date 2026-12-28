import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ChevronLeft } from 'lucide-react';
import { DoneMark, TopicProgress } from '@/components/learn/progress';
import { TopicMark } from '@/components/learn/topic-mark';
import { getLessons } from '@/lib/learn/lessons';
import { getLearnTopic, LEARN_TOPICS } from '@/lib/learn/topics';

export function generateStaticParams() {
  return LEARN_TOPICS.map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: PageProps<'/learn/[topic]'>): Promise<Metadata> {
  const topic = getLearnTopic((await params).topic);
  return topic ? { title: `Learn ${topic.name}`, description: topic.about } : { title: 'Topic not found' };
}

async function TopicContent({ params }: { params: Promise<{ topic: string }> }) {
  const topic = getLearnTopic((await params).topic);
  if (!topic) notFound();
  const lessons = getLessons(topic.slug);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ChevronLeft className="h-4 w-4" />
        All topics
      </Link>
      <div className="mt-5 flex items-start gap-4">
        <TopicMark topic={topic} className="h-14 w-14" />
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)]">
            {topic.name}
          </h1>
          <p className="mt-2 max-w-2xl text-[var(--fg-muted)]">{topic.about}</p>
        </div>
      </div>
      <div className="mt-6 max-w-md">
        <TopicProgress topic={topic.slug} slugs={lessons.map((l) => l.slug)} tone={topic.tone} />
      </div>

      <ol className="mt-8 grid gap-3 sm:grid-cols-2">
        {lessons.map((lesson, i) => (
          <li key={lesson.slug}>
            <Link
              href={`/learn/${topic.slug}/${lesson.slug}`}
              className="group flex h-full gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <span
                className="font-[family-name:var(--font-mono)] text-sm font-bold"
                style={{ color: `var(--tone-${topic.tone}-border)` }}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-[var(--fg)] group-hover:text-[var(--accent)]">
                  {lesson.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-[var(--fg-muted)]">{lesson.idea}</span>
              </span>
              <DoneMark id={`${topic.slug}/${lesson.slug}`} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function LearnTopicPage({ params }: PageProps<'/learn/[topic]'>) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-5xl px-4 py-12 text-sm text-[var(--fg-muted)]">Loading lessons…</p>}>
      <TopicContent params={params} />
    </Suspense>
  );
}
