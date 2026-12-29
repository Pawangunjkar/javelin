'use client';

import { useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The simple version of a lesson. Closed, it is not on the page at all, so nothing in it moves or talks. */
export function BasicsBox({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="mb-8 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left hover:bg-[var(--bg-subtle)]"
      >
        <ChevronRight
          className={cn('h-4 w-4 shrink-0 text-[var(--accent)] transition-transform', open && 'rotate-90')}
        />
        <span className="text-sm font-semibold text-[var(--fg)]">Basics refresher</span>
        <span className="hidden text-sm text-[var(--fg-muted)] sm:inline">everyday story, simple picture, first questions</span>
      </button>
      {open && <div className="border-t border-[var(--border)] p-4 sm:p-5">{children}</div>}
    </section>
  );
}
