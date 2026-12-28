'use client';

import { useEffect, useMemo, useReducer, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import {
  foldStates,
  frameAt,
  motionMs,
  stepMs,
  typedChars,
  type Anim,
  type Step,
} from '@/lib/learn/stage';
import { cn } from '@/lib/utils';
import { StageView } from './stage-view';

const SPEEDS = [0.5, 1, 1.5, 2];

interface PlayerState {
  step: number;
  clock: number;
  auto: boolean;
  speed: number;
}

type Action =
  | { type: 'tick'; dt: number }
  | { type: 'go'; step: number; auto?: boolean }
  | { type: 'toggle' }
  | { type: 'speed' };

function makeReducer(steps: Step[], still: boolean) {
  const motion = steps.map(motionMs);
  const total = steps.map(stepMs);
  const startClock = (step: number) => (still ? motion[step] : 0);

  return (state: PlayerState, action: Action): PlayerState => {
    switch (action.type) {
      case 'tick': {
        const clock = state.clock + action.dt * state.speed;
        if (!state.auto) return { ...state, clock: Math.min(clock, motion[state.step]) };
        if (clock < total[state.step]) return { ...state, clock };
        if (state.step === steps.length - 1) {
          return { ...state, clock: motion[state.step], auto: false };
        }
        return { ...state, step: state.step + 1, clock: startClock(state.step + 1) };
      }
      case 'go': {
        const step = Math.max(0, Math.min(steps.length - 1, action.step));
        return { ...state, step, clock: startClock(step), auto: action.auto ?? false };
      }
      case 'toggle': {
        const ended = state.step === steps.length - 1 && state.clock >= motion[state.step];
        if (!state.auto && ended) return { ...state, step: 0, clock: startClock(0), auto: true };
        return { ...state, auto: !state.auto };
      }
      case 'speed':
        return { ...state, speed: SPEEDS[(SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length] };
    }
  };
}

const MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const media = window.matchMedia(MOTION_QUERY);
      media.addEventListener('change', cb);
      return () => media.removeEventListener('change', cb);
    },
    () => window.matchMedia(MOTION_QUERY).matches,
    () => false
  );
}

function TermView({ steps, index, clock }: { steps: Step[]; index: number; clock: number }) {
  return (
    <div
      className="flex h-[300px] flex-col justify-end overflow-hidden rounded-lg bg-[#0b1020] p-4 font-[family-name:var(--font-mono)] text-[12.5px] leading-relaxed text-slate-200"
      role="img"
      aria-label="Terminal"
    >
      {steps.slice(0, index + 1).map((step, i) => {
        const current = i === index;
        const typed = current ? typedChars(step, clock) : step.cmd!.length;
        const done = !current || clock >= motionMs(step);
        return (
          <div key={i} className={cn('whitespace-pre-wrap break-words', !current && 'opacity-45')}>
            <span className="text-emerald-400">$ </span>
            <span className="text-white">{step.cmd!.slice(0, typed)}</span>
            {current && !done && <span className="ml-0.5 inline-block h-3.5 w-2 translate-y-0.5 bg-slate-200" />}
            {done && step.out && <div className="text-slate-300">{step.out}</div>}
          </div>
        );
      })}
    </div>
  );
}

function CodeLines({ lines, active }: { lines: string[]; active: number[] }) {
  return (
    <div className="shiki overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] py-3 font-[family-name:var(--font-mono)] text-[12px] leading-[1.7]">
      <div className="w-max min-w-full">
        {lines.map((html, i) => {
          const on = active.includes(i + 1);
          return (
            <div
              key={i}
              className={cn(
                'border-l-[3px] px-3 whitespace-pre transition-colors duration-200',
                on ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-transparent'
              )}
              dangerouslySetInnerHTML={{ __html: html || ' ' }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function AnimPlayer({ anim, codeLines }: { anim: Anim; codeLines?: string[] }) {
  const still = useReducedMotion();
  const reducer = useMemo(() => makeReducer(anim.steps, still), [anim, still]);
  const states = useMemo(() => foldStates(anim), [anim]);
  const [state, dispatch] = useReducer(reducer, { step: 0, clock: 0, auto: false, speed: 1 });

  const step = anim.steps[state.step];
  const last = anim.steps.length - 1;
  const moving = state.auto || state.clock < motionMs(step);
  const fresh = state.step === 0 && !state.auto;

  useEffect(() => {
    if (!moving) return;
    let raf = 0;
    let before = performance.now();
    const tick = (now: number) => {
      dispatch({ type: 'tick', dt: Math.min(64, now - before) });
      before = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') dispatch({ type: 'go', step: state.step + 1 });
    else if (e.key === 'ArrowLeft') dispatch({ type: 'go', step: state.step - 1 });
    else if (e.key === ' ' && e.target === e.currentTarget) dispatch({ type: 'toggle' });
    else return;
    e.preventDefault();
  };

  const button =
    'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm font-medium text-[var(--fg)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:opacity-35';

  return (
    <section
      aria-label={`Animation: ${anim.title}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] outline-none focus-visible:border-[var(--accent)]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-2.5">
        <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--fg)]">{anim.title}</h3>
        <span className="shrink-0 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]">
          {state.step + 1} / {anim.steps.length}
        </span>
      </header>

      <div className={cn('p-3 sm:p-4', codeLines && 'grid gap-3 lg:grid-cols-2 lg:items-center')}>
        <div className="mx-auto w-full max-w-[540px]">
          {anim.kind === 'term' ? (
            <TermView steps={anim.steps} index={state.step} clock={state.clock} />
          ) : (
            <StageView
              frame={frameAt(anim, states, state.step, state.clock)}
              height={anim.h}
              title={anim.title}
            />
          )}
          {step.v && (
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {step.v.map(([name, value]) => (
                <span
                  key={name}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-xs text-[var(--fg-muted)]"
                >
                  {name} = <b className="text-[var(--accent)]">{value}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        {codeLines && <CodeLines lines={codeLines} active={step.hl ?? []} />}
      </div>

      {/* Tallest caption reserves the height, so the page does not jump. */}
      <div className="grid border-t border-[var(--border)] bg-[var(--bg-subtle)]/50 px-4 py-3 text-[15px] leading-relaxed">
        {anim.steps.map((s, i) => (
          <p
            key={i}
            aria-hidden={i !== state.step}
            className={cn(
              '[grid-area:1/1] text-[var(--fg)] transition-opacity duration-200',
              i === state.step ? 'opacity-100' : 'invisible opacity-0'
            )}
          >
            {s.say}
          </p>
        ))}
      </div>

      <div className="space-y-3 border-t border-[var(--border)] px-4 py-3">
        <div className="flex gap-1">
          {anim.steps.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to step ${i + 1}`}
              aria-current={i === state.step ? 'step' : undefined}
              onClick={() => dispatch({ type: 'go', step: i })}
              className="group h-5 flex-1"
            >
              <span
                className={cn(
                  'block h-1.5 rounded-full transition-colors',
                  i <= state.step ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)] group-hover:bg-[var(--fg-muted)]'
                )}
              />
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)]',
              fresh && 'shadow-lg shadow-amber-500/30'
            )}
            onClick={() => dispatch({ type: 'toggle' })}
          >
            {state.auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {state.auto ? 'Pause' : 'Play'}
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className={cn(button, 'font-[family-name:var(--font-mono)] text-xs')}
              aria-label={`Speed ${state.speed}x`}
              onClick={() => dispatch({ type: 'speed' })}
            >
              {state.speed}x
            </button>
            <button
              type="button"
              className={button}
              aria-label="Play this step again"
              onClick={() => dispatch({ type: 'go', step: state.step })}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={button}
              aria-label="Previous step"
              disabled={state.step === 0}
              onClick={() => dispatch({ type: 'go', step: state.step - 1 })}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={button}
              aria-label="Next step"
              disabled={state.step === last}
              onClick={() => dispatch({ type: 'go', step: state.step + 1 })}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
