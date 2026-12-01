'use client';

import { useState } from 'react';
import { Check, Copy, FileCode2, Terminal } from 'lucide-react';
import type { CodeExample } from '@/lib/schema';

export function CodeBlock({
  example,
  highlightedHtml,
}: {
  example: CodeExample;
  highlightedHtml?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(example.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-subtle)]/60 px-4 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span className="truncate font-[family-name:var(--font-display)] text-xs font-semibold text-[var(--fg)]">
            {example.title}
          </span>
          {example.filename && (
            <span className="hidden rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] text-[var(--fg-muted)] sm:inline">
              {example.filename}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>

      {highlightedHtml ? (
        <div
          className="shiki-container overflow-x-auto p-4 font-[family-name:var(--font-mono)] text-[13px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      ) : (
        <pre className="overflow-x-auto p-4 font-[family-name:var(--font-mono)] text-[13px] leading-relaxed text-[var(--fg)]">
          <code>{example.code}</code>
        </pre>
      )}

      {example.expectedOutput && (
        <div className="border-t border-[var(--border)] bg-[var(--bg)]/70 px-4 py-3">
          <div className="mb-1 flex items-center gap-1.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-wider text-[var(--cyan)]">
            <Terminal className="h-3 w-3" />
            Expected output
          </div>
          <pre className="overflow-x-auto font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[var(--fg-muted)]">
            {example.expectedOutput}
          </pre>
        </div>
      )}
    </div>
  );
}
