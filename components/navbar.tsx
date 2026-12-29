import Link from 'next/link';
import { Flame, GraduationCap, Layers, Search, Terminal } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] transition-transform group-hover:scale-105">
              <Terminal className="h-4 w-4" />
            </span>
            <div className="flex flex-col">
              <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[var(--fg)] leading-none">
                Javelin
              </span>
              <span className="hidden text-[11px] font-medium text-[var(--fg-muted)] sm:block md:hidden xl:block">
                Visual Java Interview Atlas
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden items-center whitespace-nowrap md:flex xl:gap-1">
            <Link
              href="/#topics"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              <Layers className="h-3.5 w-3.5" />
              Topics
            </Link>
            <Link
              href="/learn"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              <GraduationCap className="h-4 w-4 text-[var(--cyan)]" />
              Learn
            </Link>
            <Link
              href="/#real-interviews"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Real Interviews
            </Link>
            <Link
              href="/revise"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              Revise
            </Link>
            <Link
              href="/ask"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              Ask
            </Link>
            <Link
              href="/mock"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              Mock
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[var(--fg-muted)] lg:px-3 transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--fg)]"
            >
              Admin
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {/* The menu above is hidden on phones, so Learn gets its own button there. */}
          <Link
            href="/learn"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm font-medium text-[var(--fg)] md:hidden"
          >
            <GraduationCap className="h-4 w-4 text-[var(--cyan)]" />
            Learn
          </Link>
          <Link
            href="/search"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--fg-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden whitespace-nowrap sm:inline md:hidden xl:inline">Search bank…</span>
            <kbd className="hidden rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] sm:inline md:hidden lg:inline">
              /
            </kbd>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
