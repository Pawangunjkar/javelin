import type { Metadata } from 'next';
import Link from 'next/link';
import { TopicProgress } from '@/components/learn/progress';
import { TopicMark } from '@/components/learn/topic-mark';
import { getLessons } from '@/lib/learn/lessons';
import { LEARN_TOPICS } from '@/lib/learn/topics';

export const metadata: Metadata = {
  title: 'Learn',
  description:
    'DSA, System Design, SQL, APIs, Microservices, Networks and Linux in simple words, with animations you can step through.',
};

export default function LearnPage() {
  const topics = LEARN_TOPICS.map((topic) => ({ topic, lessons: getLessons(topic.slug) }));
  const total = topics.reduce((sum, t) => sum + t.lessons.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-4xl">
        Learn by watching it work
      </h1>
      <p className="mt-3 max-w-2xl text-[var(--fg-muted)]">
        {total} short lessons in simple words. Each one has an animation you can play, pause and step through, a real
        example, and the interview questions people ask about it.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {topics.map(({ topic, lessons }) => (
          <Link
            key={topic.slug}
            href={`/learn/${topic.slug}`}
            className="group flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 transition-colors hover:border-[var(--border-strong)]"
          >
            <div className="flex gap-4">
              <TopicMark topic={topic} />
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold text-[var(--fg)] group-hover:text-[var(--accent)]">
                  {topic.name}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--fg-muted)]">{topic.about}</p>
              </div>
            </div>
            <div className="mt-auto">
              <TopicProgress topic={topic.slug} slugs={lessons.map((l) => l.slug)} tone={topic.tone} />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
