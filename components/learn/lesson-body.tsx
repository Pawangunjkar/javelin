import { Fragment } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChevronRight, Lightbulb, MessageCircleQuestion } from 'lucide-react';
import type { Lesson } from '@/lib/learn/parse';
import type { Anim } from '@/lib/learn/stage';
import { highlightCode } from '@/lib/markdown/highlight';
import { highlightLines } from '@/lib/markdown/highlight-lines';
import { AnimPlayer } from './anim-player';

function Markdown({ text }: { text: string }) {
  return (
    <div className="learn-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ children }) => (
            <div className="learn-table">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

async function Code({ lang, title, code }: { lang: string; title: string; code: string }) {
  const html = await highlightCode(code, lang);
  return (
    <figure className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
      <figcaption className="flex justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-subtle)]/60 px-4 py-2 text-xs font-semibold text-[var(--fg)]">
        <span>{title || 'Example'}</span>
        <span className="font-[family-name:var(--font-mono)] font-normal text-[var(--fg-muted)]">{lang}</span>
      </figcaption>
      <div
        className="overflow-x-auto p-4 font-[family-name:var(--font-mono)] text-[13px] leading-relaxed"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}

async function Animation({ anim }: { anim: Anim }) {
  const codeLines = anim.code ? await highlightLines(anim.code, anim.lang ?? 'java') : undefined;
  return <AnimPlayer anim={anim} codeLines={codeLines} />;
}

export function LessonBody({ lesson, anims, story }: { lesson: Lesson; anims: Anim[]; story?: Anim }) {
  return (
    <div className="space-y-6">
      {lesson.blocks.map((block, i) => {
        switch (block.type) {
          case 'md':
            // First the story from everyday life, then the same thing as a technical picture.
            return story && block.text.startsWith('## Think of it like this') ? (
              <Fragment key={i}>
                <Markdown text={block.text} />
                <AnimPlayer anim={story} />
                <Markdown text="## The technical picture" />
              </Fragment>
            ) : (
              <Markdown key={i} text={block.text} />
            );
          case 'code':
            return <Code key={i} lang={block.lang} title={block.title} code={block.code} />;
          case 'anim':
            return <Animation key={i} anim={anims[block.index]} />;
          case 'remember':
            return (
              <aside
                key={i}
                className="flex gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4"
              >
                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--fg)]">
                    Remember this
                  </h2>
                  <Markdown text={block.text} />
                </div>
              </aside>
            );
          case 'qa':
            return (
              <section key={i} className="pt-2">
                <h2 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-bold text-[var(--fg)]">
                  <MessageCircleQuestion className="h-5 w-5 text-[var(--accent)]" />
                  Interview questions
                </h2>
                <p className="mt-1 text-sm text-[var(--fg-muted)]">Answer aloud first, then open it to check.</p>
                <div className="mt-3 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]">
                  {block.items.map((item) => (
                    <details key={item.q} className="group">
                      <summary className="flex cursor-pointer list-none items-start gap-2 px-4 py-3 text-[15px] font-semibold text-[var(--fg)] hover:bg-[var(--bg-subtle)] [&::-webkit-details-marker]:hidden">
                        <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)] transition-transform group-open:rotate-90" />
                        {item.q}
                      </summary>
                      <div className="px-4 pb-4 pl-10">
                        <Markdown text={item.a} />
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            );
        }
      })}
    </div>
  );
}
