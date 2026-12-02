import { Suspense } from 'react';
import { MockClient } from '@/components/runtime/mock-client';
import { getFlashcardQuestions } from '@/lib/db/queries';
import { hasRuntimeLlmKey, isFeatureMockEnabled } from '@/lib/runtime/guards';

export const metadata = {
  title: 'Mock Interview',
};

async function MockContent() {
  const items = await getFlashcardQuestions();
  return (
    <MockClient
      enabled={isFeatureMockEnabled()}
      items={items}
      hasLlmKey={hasRuntimeLlmKey()}
    />
  );
}

export default function MockPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
          Mock Interview
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Practice answering questions and receive rubric-based key-point feedback with follow-ups.
        </p>
      </div>
      <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading…</div>}>
        <MockContent />
      </Suspense>
    </div>
  );
}
