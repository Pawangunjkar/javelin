import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft } from 'lucide-react';
import { BasicsBox } from '@/components/learn/basics-box';
import { LessonBody } from '@/components/learn/lesson-body';
import { LearnedButton, LessonNav } from '@/components/learn/progress';
import { ANIMS } from '@/lib/learn/anims';
import { getLessons, getSeniorLessons } from '@/lib/learn/lessons';
import { SENIOR } from '@/lib/learn/senior';
import { storyAnim } from '@/lib/learn/stories';
import { getLearnTopic, LEARN_TOPICS } from '@/lib/learn/topics';

type Params = Promise<{ topic: string; lesson: string }>;

export function generateStaticParams() {
  return LEARN_TOPICS.flatMap((t) => getLessons(t.slug).map((l) => ({ topic: t.slug, lesson: l.slug })));
}

async function find(params: Params) {
  const { topic: topicSlug, lesson: lessonSlug } = await params;
  const topic = getLearnTopic(topicSlug);
  if (!topic) return null;
  const lessons = getLessons(topic.slug);
  const index = lessons.findIndex((l) => l.slug === lessonSlug);
  const senior = getSeniorLessons(topic.slug).find((l) => l.slug === lessonSlug);
  return index < 0 || !senior ? null : { topic, lessons, index, lesson: lessons[index], senior };
}

export async function generateMetadata({ params }: PageProps<'/learn/[topic]/[lesson]'>): Promise<Metadata> {
  const found = await find(params);
  if (!found) return { title: 'Lesson not found' };
  return { title: `${found.lesson.title} · ${found.topic.short}`, description: found.lesson.idea };
}

async function LessonContent({ params }: { params: Params }) {
  const found = await find(params);
  if (!found) notFound();
  const { topic, lessons, index, lesson, senior } = found;
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const nav = lessons.map(({ slug, title }) => ({ slug, title }));

  return (
    <div className="mx-auto max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[270px_minmax(0,1fr)] lg:px-8">
      <aside className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2 [scrollbar-color:var(--border-strong)_transparent] [scrollbar-width:thin]">
          <Link
            href={`/learn/${topic.slug}`}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
          >
            <ChevronLeft className="h-4 w-4" />
            {topic.short}
          </Link>
          <LessonNav topic={topic.slug} lessons={nav} current={lesson.slug} />
        </div>
      </aside>

      <article className="mx-auto w-full max-w-3xl">
        <details className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] lg:hidden">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-[var(--fg)]">
            {topic.short}: lesson {index + 1} of {lessons.length}
          </summary>
          <div className="border-t border-[var(--border)] p-2">
            <LessonNav topic={topic.slug} lessons={nav} current={lesson.slug} />
          </div>
        </details>

        <header className="mb-6">
          <p
            className="font-[family-name:var(--font-mono)] text-sm font-bold"
            style={{ color: `var(--tone-${topic.tone}-border)` }}
          >
            {topic.short} {String(index + 1).padStart(2, '0')}
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-4xl">
            {lesson.title}
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-[var(--fg-muted)]">{senior.idea}</p>
        </header>

        <BasicsBox>
          <p className="mb-6 text-lg leading-relaxed text-[var(--fg-muted)]">{lesson.idea}</p>
          <LessonBody
            lesson={lesson}
            anims={ANIMS[topic.slug]?.[lesson.slug] ?? []}
            story={storyAnim(topic.slug, lesson.slug, lesson.title)}
          />
        </BasicsBox>

        <LessonBody lesson={senior} anims={SENIOR[topic.slug]?.[lesson.slug] ?? []} />

        <footer className="mt-10 space-y-5 border-t border-[var(--border)] pt-6">
          <LearnedButton id={`${topic.slug}/${lesson.slug}`} />
          <nav aria-label="Lessons" className="grid gap-3 sm:grid-cols-2">
            {previous ? (
              <Link
                href={`/learn/${topic.slug}/${previous.slug}`}
                className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
                {previous.title}
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next && (
              <Link
                href={`/learn/${topic.slug}/${next.slug}`}
                className="flex items-center justify-end gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 text-right text-sm font-semibold text-[var(--fg)] hover:border-[var(--border-strong)]"
              >
                {next.title}
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--fg-muted)]" />
              </Link>
            )}
          </nav>
        </footer>
      </article>
    </div>
  );
}

export default function LessonPage({ params }: PageProps<'/learn/[topic]/[lesson]'>) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-4 py-12 text-sm text-[var(--fg-muted)]">Loading lesson…</p>}>
      <LessonContent params={params} />
    </Suspense>
  );
}
