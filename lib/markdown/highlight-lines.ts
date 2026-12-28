import { highlightCode } from './highlight';

/** Highlighted code split into one HTML string per line. */
export async function highlightLines(code: string, language: string): Promise<string[]> {
  const html = await highlightCode(code, language);
  const inner = /<code>([\s\S]*)<\/code>/.exec(html)?.[1] ?? '';
  return inner.split('\n');
}
