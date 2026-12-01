import type { Tone } from '@/lib/schema';

export interface ToneStyle {
  cssBg: string;
  cssBorder: string;
  cssFg: string;
  lightFill: string;
  lightStroke: string;
  lightFont: string;
  darkFill: string;
  darkStroke: string;
  darkFont: string;
}

export const TONE_STYLES: Record<Tone, ToneStyle> = {
  compute: {
    cssBg: 'var(--tone-compute-bg)',
    cssBorder: 'var(--tone-compute-border)',
    cssFg: 'var(--tone-compute-fg)',
    lightFill: '#eff6ff',
    lightStroke: '#2563eb',
    lightFont: '#1e3a8a',
    darkFill: '#172554',
    darkStroke: '#60a5fa',
    darkFont: '#dbeafe',
  },
  memory: {
    cssBg: 'var(--tone-memory-bg)',
    cssBorder: 'var(--tone-memory-border)',
    cssFg: 'var(--tone-memory-fg)',
    lightFill: '#f5f3ff',
    lightStroke: '#7c3aed',
    lightFont: '#4c1d95',
    darkFill: '#2e1065',
    darkStroke: '#a78bfa',
    darkFont: '#ede9fe',
  },
  storage: {
    cssBg: 'var(--tone-storage-bg)',
    cssBorder: 'var(--tone-storage-border)',
    cssFg: 'var(--tone-storage-fg)',
    lightFill: '#ecfeff',
    lightStroke: '#0891b2',
    lightFont: '#164e63',
    darkFill: '#083344',
    darkStroke: '#22d3ee',
    darkFont: '#cffafe',
  },
  network: {
    cssBg: 'var(--tone-network-bg)',
    cssBorder: 'var(--tone-network-border)',
    cssFg: 'var(--tone-network-fg)',
    lightFill: '#fffbeb',
    lightStroke: '#d97706',
    lightFont: '#78350f',
    darkFill: '#451a03',
    darkStroke: '#fbbf24',
    darkFont: '#fef3c7',
  },
  external: {
    cssBg: 'var(--tone-external-bg)',
    cssBorder: 'var(--tone-external-border)',
    cssFg: 'var(--tone-external-fg)',
    lightFill: '#f1f5f9',
    lightStroke: '#475569',
    lightFont: '#1e293b',
    darkFill: '#1e293b',
    darkStroke: '#94a3b8',
    darkFont: '#e2e8f0',
  },
  success: {
    cssBg: 'var(--tone-success-bg)',
    cssBorder: 'var(--tone-success-border)',
    cssFg: 'var(--tone-success-fg)',
    lightFill: '#ecfdf5',
    lightStroke: '#059669',
    lightFont: '#064e3b',
    darkFill: '#022c22',
    darkStroke: '#34d399',
    darkFont: '#d1fae5',
  },
  danger: {
    cssBg: 'var(--tone-danger-bg)',
    cssBorder: 'var(--tone-danger-border)',
    cssFg: 'var(--tone-danger-fg)',
    lightFill: '#fef2f2',
    lightStroke: '#dc2626',
    lightFont: '#7f1d1d',
    darkFill: '#450a0a',
    darkStroke: '#f87171',
    darkFont: '#fee2e2',
  },
  warning: {
    cssBg: 'var(--tone-warning-bg)',
    cssBorder: 'var(--tone-warning-border)',
    cssFg: 'var(--tone-warning-fg)',
    lightFill: '#fff7ed',
    lightStroke: '#ea580c',
    lightFont: '#7c2d12',
    darkFill: '#431407',
    darkStroke: '#fb923c',
    darkFont: '#ffedd5',
  },
  neutral: {
    cssBg: 'var(--tone-neutral-bg)',
    cssBorder: 'var(--tone-neutral-border)',
    cssFg: 'var(--tone-neutral-fg)',
    lightFill: '#f8fafc',
    lightStroke: '#64748b',
    lightFont: '#0f172a',
    darkFill: '#0f172a',
    darkStroke: '#64748b',
    darkFont: '#f1f5f9',
  },
};

export function getToneStyle(tone?: Tone): ToneStyle {
  return TONE_STYLES[tone ?? 'neutral'];
}
