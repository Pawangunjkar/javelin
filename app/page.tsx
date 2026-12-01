import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, Flame, Layers, Sparkles, Terminal } from 'lucide-react';
import { ContinueReadingBanner } from '@/components/continue-reading-banner';
import { HomeTopicGrid } from '@/components/home-topic-grid';
import { getRealInterviewQuestions, getTopicsWithCounts } from '@/lib/db/queries';
import { LEVEL_LABELS } from '@/lib/utils';

async function TopicsAndShelf() {
  const [topics, realQuestions] = await Promise.all([
    getTopicsWithCounts(),
    getRealInterviewQuestions(8),
  ]);

  const totalQuestions = topics.reduce((sum, t) => sum + t.totalQuestions, 0);
  const totalReal = topics.reduce((sum, t) => sum + t.realInterviewCount, 0);
  const totalPublished = topics.reduce((sum, t) => sum + t.publishedQuestions, 0);

  return (
    <>
      {/* Stats Strip */}
      <section className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-xl shadow-black/10 sm:grid-cols-4 sm:p-5">
          <div className="space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Topics</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--fg)]">
              {topics.length}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Curated Questions</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--fg)]">
              {totalQuestions}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Asked in Real Interviews</p>
            <p className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-2xl font-bold text-amber-500">
              <Flame className="h-5 w-5" />
              {totalReal}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-[var(--fg-muted)]">Published Deep Dives</p>
            <p className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--cyan)]">
              {totalPublished}
            </p>
          </div>
        </div>
      </section>

      {/* Topic Grid */}
      <section id="topics" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Layers className="h-3.5 w-3.5" />
              Atlas Topics
            </div>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl">
              Master the Java Backend Stack
            </h2>
          </div>
          <p className="max-w-md text-sm text-[var(--fg-muted)]">
            Every topic tracks your local study progress and links straight to animated architecture, flow, and sequence diagrams.
          </p>
        </div>

        <HomeTopicGrid topics={topics} />
      </section>

      {/* Asked in real interviews shelf */}
      <section
        id="real-interviews"
        className="border-t border-[var(--border)] bg-[var(--bg-subtle)]/40 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <Flame className="h-3.5 w-3.5" />
                Battle-tested
              </div>
              <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-[var(--fg)]">
                Asked in Real Interviews
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {realQuestions.map((q) => (
              <Link
                key={q.id}
                href={`/q/${q.id}/${q.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition-all hover:border-amber-500/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[var(--fg)]">
                      {q.id}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                      <Flame className="h-3 w-3" />
                      {q.sourceTags[0] ?? 'Real'}
                    </span>
                  </div>
                  <h3 className="mt-3 line-clamp-3 font-[family-name:var(--font-display)] text-sm font-semibold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)]">
                    {q.question}
                  </h3>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-muted)]">
                  <span>{LEVEL_LABELS[q.level].label}</span>
                  <span className="inline-flex items-center gap-1 group-hover:text-[var(--fg)]">
                    Open
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-blueprint-grid relative overflow-hidden border-b border-[var(--border)] pb-16 pt-14 sm:pb-20 sm:pt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              Java 21 LTS · Spring Boot 3.x · Hibernate 6.x
            </div>
            <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl lg:text-6xl">
              See how Java works.{' '}
              <span className="text-[var(--accent)]">Then say it in 60 seconds.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
              Javelin is a visual Java backend interview atlas. Every question pairs a
              60-second spoken answer with a senior-level deep dive and interactive,
              step-by-step animated diagrams.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/#topics"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--accent-fg)] shadow-lg shadow-amber-500/20 transition-transform hover:scale-[1.02]"
              >
                <Terminal className="h-4 w-4" />
                Browse 16 Topics
              </Link>
              <Link
                href="/#real-interviews"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--fg)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <Flame className="h-4 w-4 text-amber-500" />
                Real Interview Questions
              </Link>
            </div>
          </div>
        </div>
      </section>

      <ContinueReadingBanner />

      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[var(--fg-muted)] sm:px-6 lg:px-8">
            Loading question bank…
          </div>
        }
      >
        <TopicsAndShelf />
      </Suspense>
    </div>
  );
}
