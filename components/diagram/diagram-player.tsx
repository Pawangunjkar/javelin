'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng, toSvg } from 'html-to-image';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Scan,
} from 'lucide-react';
import type { DiagramLayout, DiagramSpec } from '@/lib/schema';
import { exportToDrawioXml } from '@/lib/diagram/drawio-export';
import { cn } from '@/lib/utils';
import { FlowRenderer } from './flow-renderer';
import { SequenceRenderer } from './sequence-renderer';

type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

interface DiagramPlayerProps {
  spec: DiagramSpec;
  layout: DiagramLayout;
  activeStepId?: string | null;
  onStepChange?: (stepId: string | null) => void;
  showCopySpec?: boolean;
  editable?: boolean;
  onLayoutChange?: (next: DiagramLayout) => void;
}

export function DiagramPlayer({
  spec,
  layout,
  activeStepId,
  onStepChange,
  showCopySpec = false,
  editable = false,
  onLayoutChange,
}: DiagramPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const [internalIndex, setInternalIndex] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedSpec, setCopiedSpec] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Sync external step click (e.g. from howItWorks)
  const resolvedIndex = useMemo(() => {
    if (activeStepId) {
      const idx = spec.steps.findIndex((s) => s.id === activeStepId);
      if (idx >= 0) return idx;
    }
    return internalIndex;
  }, [activeStepId, internalIndex, spec.steps]);

  const setStepIndex = useCallback(
    (idx: number | null) => {
      setInternalIndex(idx);
      const nextStepId = idx !== null ? spec.steps[idx]?.id ?? null : null;
      onStepChange?.(nextStepId);
    },
    [onStepChange, spec.steps]
  );

  const currentStep =
    resolvedIndex !== null ? spec.steps[resolvedIndex] ?? null : null;

  const highlightedIds = useMemo(
    () => new Set(currentStep?.highlight ?? []),
    [currentStep]
  );

  // Auto-advance timer
  useEffect(() => {
    if (!isPlaying) return;
    const stepIdx = resolvedIndex ?? 0;
    const duration = Math.round(
      (spec.steps[stepIdx]?.durationMs ?? 2800) / speed
    );

    const timer = setTimeout(() => {
      if (resolvedIndex === null) {
        setStepIndex(0);
      } else if (resolvedIndex + 1 < spec.steps.length) {
        setStepIndex(resolvedIndex + 1);
      } else {
        setIsPlaying(false);
        setHasCompleted(true);
        setStepIndex(null);
      }
    }, duration);

    return () => clearTimeout(timer);
  }, [isPlaying, resolvedIndex, speed, spec.steps, setStepIndex]);

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    setHasCompleted(false);
    if (resolvedIndex === null) {
      setStepIndex(0);
    }
    setIsPlaying(true);
  }, [isPlaying, resolvedIndex, setStepIndex]);

  const handlePrev = useCallback(() => {
    setIsPlaying(false);
    setHasCompleted(false);
    if (resolvedIndex === null) {
      setStepIndex(spec.steps.length - 1);
    } else if (resolvedIndex > 0) {
      setStepIndex(resolvedIndex - 1);
    } else {
      setStepIndex(null);
    }
  }, [resolvedIndex, setStepIndex, spec.steps.length]);

  const handleNext = useCallback(() => {
    setIsPlaying(false);
    setHasCompleted(false);
    if (resolvedIndex === null) {
      setStepIndex(0);
    } else if (resolvedIndex + 1 < spec.steps.length) {
      setStepIndex(resolvedIndex + 1);
    } else {
      setHasCompleted(true);
      setStepIndex(null);
    }
  }, [resolvedIndex, setStepIndex, spec.steps.length]);

  const handleRestart = useCallback(() => {
    setHasCompleted(false);
    setStepIndex(0);
    setIsPlaying(true);
  }, [setStepIndex]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        handlePlayPause();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestart();
      }
    },
    [handleNext, handlePrev, handlePlayPause, handleRestart]
  );

  // Fullscreen sync
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const downloadDataUrl = (filename: string, url: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  };

  const handleExportPng = async () => {
    if (!canvasRef.current) return;
    const dataUrl = await toPng(canvasRef.current, { pixelRatio: 2 });
    downloadDataUrl(`${spec.id}.png`, dataUrl);
  };

  const handleExportSvg = async () => {
    if (!canvasRef.current) return;
    const dataUrl = await toSvg(canvasRef.current);
    downloadDataUrl(`${spec.id}.svg`, dataUrl);
  };

  const handleExportDrawio = () => {
    const xml = exportToDrawioXml(spec, layout);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    downloadDataUrl(`${spec.id}.drawio`, url);
    URL.revokeObjectURL(url);
  };

  const handleCopySpec = async () => {
    await navigator.clipboard.writeText(JSON.stringify(spec, null, 2));
    setCopiedSpec(true);
    setTimeout(() => setCopiedSpec(false), 1800);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Interactive diagram: ${spec.title}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
    >
      {/* Header & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg-subtle)]/50 px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase text-[var(--accent)]">
            {spec.kind}
          </span>
          <h3 className="truncate font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--fg)]">
            {spec.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {spec.kind !== 'sequence' && (
            <button
              type="button"
              onClick={() => setFitTrigger((c) => c + 1)}
              title="Fit view"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <Scan className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Fit</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            title="Export PNG"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <Download className="h-3 w-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            title="Export SVG"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            SVG
          </button>
          <button
            type="button"
            onClick={handleExportDrawio}
            title="Export draw.io (.drawio)"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 font-[family-name:var(--font-mono)] text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            .drawio
          </button>
          {showCopySpec && (
            <button
              type="button"
              onClick={handleCopySpec}
              title="Copy spec JSON"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              <Code2 className="h-3 w-3" />
              {copiedSpec ? 'Copied' : 'JSON'}
            </button>
          )}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div ref={canvasRef} className="relative bg-[var(--bg)]">
        {spec.kind === 'sequence' ? (
          <SequenceRenderer
            spec={spec}
            highlightedIds={highlightedIds}
            activeStepIndex={resolvedIndex}
            reducedMotion={reducedMotion}
          />
        ) : (
          <FlowRenderer
            spec={spec}
            layout={layout}
            highlightedIds={highlightedIds}
            hasActiveStep={resolvedIndex !== null}
            reducedMotion={reducedMotion}
            fitTrigger={fitTrigger}
            editable={editable}
            onLayoutChange={onLayoutChange}
          />
        )}
      </div>

      {/* Player Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--bg-subtle)]/40 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] transition-transform active:scale-95"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Play
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart"
            title="Restart (R)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Step Scrubber Dots */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Step scrubber">
          {spec.steps.map((s, idx) => {
            const active = resolvedIndex === idx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setHasCompleted(false);
                  setStepIndex(idx);
                }}
                title={`${idx + 1}. ${s.title}`}
                aria-label={`Jump to step ${idx + 1}: ${s.title}`}
                className={cn(
                  'h-2.5 rounded-full transition-all',
                  active
                    ? 'w-6 bg-[var(--accent)]'
                    : 'w-2.5 bg-[var(--border-strong)] hover:bg-[var(--fg-muted)]'
                )}
              />
            );
          })}
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
          {([0.5, 1, 1.5, 2] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className={cn(
                'rounded px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px] transition-colors',
                speed === sp
                  ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg)]'
              )}
            >
              {sp}×
            </button>
          ))}
        </div>
      </div>

      {/* Narration Caption or All-Steps Summary */}
      <div className="border-t border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        {currentStep ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--fg)]">
                <span className="mr-2 font-[family-name:var(--font-mono)] text-xs text-[var(--accent)]">
                  Step {(resolvedIndex ?? 0) + 1}/{spec.steps.length}
                </span>
                {currentStep.title}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIndex(null);
                }}
                className="text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Show full view
              </button>
            </div>
            <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
              {currentStep.narration}
            </p>
          </div>
        ) : hasCompleted ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-[family-name:var(--font-display)] text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                All steps summary
              </span>
              <button
                type="button"
                onClick={handleRestart}
                className="text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
              >
                Replay
              </button>
            </div>
            <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {spec.steps.map((s, idx) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setHasCompleted(false);
                      setStepIndex(idx);
                    }}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 px-2.5 py-1.5 text-left text-xs transition-colors hover:border-[var(--accent)]/60"
                  >
                    <span className="mr-1.5 font-[family-name:var(--font-mono)] font-semibold text-[var(--accent)]">
                      {idx + 1}.
                    </span>
                    <span className="font-semibold text-[var(--fg)]">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
            <span>
              Static overview ({spec.steps.length} animated steps). Press{' '}
              <kbd className="rounded border border-[var(--border)] px-1 font-[family-name:var(--font-mono)]">
                Space
              </kbd>{' '}
              or click <strong>Play</strong> to step through.
            </span>
            <span className="font-[family-name:var(--font-mono)] text-[11px]">
              ←/→ step · Space play · R restart
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
