import { cacheLife } from 'next/cache';
import { codeToHtml } from 'shiki';

export async function highlightCode(
  code: string,
  language: string
): Promise<string> {
  'use cache';
  cacheLife('max');

  try {
    return await codeToHtml(code, {
      lang: language || 'java',
      themes: {
        dark: 'github-dark',
        light: 'github-light',
      },
      defaultColor: false,
    });
  } catch {
    return `<pre><code>${code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')}</code></pre>`;
  }
}
