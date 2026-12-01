import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { QuestionWorkspace } from '@/components/answer/question-workspace';
import { getAllQuestionParams, getQuestionDetail } from '@/lib/db/queries';
import { highlightCode } from '@/lib/markdown/highlight';

export async function generateStaticParams() {
  try {
    return await getAllQuestionParams();
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: PageProps<'/q/[id]/[slug]'>): Promise<Metadata> {
  const { id } = await params;
  const detail = await getQuestionDetail(id);
  if (!detail) return { title: 'Question not found' };

  const description =
    detail.answer?.shortAnswer.oneLiner ??
    detail.question.mustCover ??
    detail.topic.description;

  return {
    title: `${detail.question.id}: ${detail.question.question}`,
    description,
    openGraph: {
      title: `${detail.question.id} · ${detail.question.question}`,
      description,
      images: [`/api/og/${detail.question.id}`],
    },
  };
}

async function QuestionContent({
  params,
}: {
  params: Promise<{ id: string; slug: string }>;
}) {
  const { id } = await params;
  const detail = await getQuestionDetail(id);
  if (!detail) notFound();

  const highlightedCodeHtml: Record<string, string> = {};
  if (detail.answer) {
    await Promise.all(
      detail.answer.codeExamples.map(async (ex) => {
        highlightedCodeHtml[ex.id] = await highlightCode(ex.code, ex.language);
      })
    );
  }

  return (
    <QuestionWorkspace
      detail={detail}
      highlightedCodeHtml={highlightedCodeHtml}
    />
  );
}

export default function QuestionPage({
  params,
}: PageProps<'/q/[id]/[slug]'>) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[var(--fg-muted)] sm:px-6 lg:px-8">
          Loading question &amp; diagrams…
        </div>
      }
    >
      <QuestionContent params={params} />
    </Suspense>
  );
}
