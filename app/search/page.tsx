import { SearchView } from '@/components/search-view';

export const metadata = {
  title: 'Search Question Bank',
  description: 'Full-text search across Javelin Java interview questions, aliases, and key points.',
};

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[var(--fg)]">
          Search Question Bank
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">
          Searches question titles, aliases, short answers, and must-say key points.
        </p>
      </div>
      <SearchView />
    </div>
  );
}
