import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Frequency, Level, QuestionStatus } from '@/lib/schema';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const LEVEL_LABELS: Record<Level, { label: string; short: string; yrs: string }> = {
  J: { label: 'Junior', short: 'J', yrs: '0–2 yrs' },
  M: { label: 'Mid-level', short: 'M', yrs: '2–5 yrs' },
  S: { label: 'Senior', short: 'S', yrs: '5+ yrs' },
};

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  high: 'High freq',
  medium: 'Medium freq',
  low: 'Low freq',
};

export const STATUS_LABELS: Record<QuestionStatus, string> = {
  pending: 'Queued',
  generating: 'Generating',
  needs_review: 'Needs review',
  published: 'Published',
  failed: 'Failed',
};
