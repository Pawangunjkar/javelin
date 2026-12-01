import { Suspense } from 'react';
import { ReviseDeck } from '@/components/revise-deck';
import { getFlashcardQuestions } from '@/lib/db/queries';

export const metadata = {
  title: 'Revise Flashcards',
  description: 'Leitner-box spaced repetition flashcards for Java backend interview answers.',
};

async function ReviseDeckLoader() {
  const items = await getFlashcardQuestions();
  return <ReviseDeck items={items} />;
}

export default function RevisePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)]">
          60-Second Recall Deck
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Leitner-box spaced repetition stored locally in your browser. Practice explaining each concept out loud before revealing key points.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="text-sm text-[var(--fg-muted)]">Loading flashcards…</div>
        }
      >
        <ReviseDeckLoader />
      </Suspense>
    </div>
  );
}
