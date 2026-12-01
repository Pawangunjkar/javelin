import { NextResponse } from 'next/server';
import { searchQuestions } from '@/lib/db/queries';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';
  const hits = await searchQuestions(q);
  return NextResponse.json({ query: q, hits });
}
