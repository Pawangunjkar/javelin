import { Suspense } from 'react';
import { AskClient } from '@/components/runtime/ask-client';
import { hasRuntimeLlmKey, isFeatureAskEnabled } from '@/lib/runtime/guards';

export const metadata = {
  title: 'Ask Javelin',
};

function AskContent() {
  return (
    <AskClient
      enabled={isFeatureAskEnabled()}
      hasLlmKey={hasRuntimeLlmKey()}
    />
  );
}

export default function AskPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight">
          Ask Javelin
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Retrieves verified answers from the atlas or drafts a new short answer and diagram for admin review.
        </p>
      </div>
      <Suspense fallback={<div className="text-sm text-[var(--fg-muted)]">Loading…</div>}>
        <AskContent />
      </Suspense>
    </div>
  );
}
