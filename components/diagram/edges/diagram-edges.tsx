'use client';

import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import type { EdgeKind, EdgeStyle } from '@/lib/schema';

export interface JavelinEdgeData extends Record<string, unknown> {
  label?: string;
  edgeStyle?: EdgeStyle;
  kind?: EdgeKind;
  isHighlighted: boolean;
  isDimmed: boolean;
  reducedMotion: boolean;
}

export type JavelinFlowEdge = Edge<JavelinEdgeData, 'javelinEdge'>;

export function JavelinEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  markerStart,
  data,
}: EdgeProps<JavelinFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 10,
  });

  const isHighlighted = data?.isHighlighted ?? false;
  const isDimmed = data?.isDimmed ?? false;
  const reducedMotion = data?.reducedMotion ?? false;
  const styleKind = data?.edgeStyle ?? 'solid';

  const dashArray =
    styleKind === 'dotted'
      ? '3 4'
      : styleKind === 'dashed' || data?.kind === 'implements'
        ? '7 5'
        : isHighlighted && !reducedMotion
          ? '6 4'
          : undefined;

  const strokeColor = isHighlighted ? 'var(--accent)' : 'var(--fg-muted)';
  const opacity = isDimmed ? 0.25 : 1;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{
          stroke: strokeColor,
          strokeWidth: isHighlighted ? 2.4 : 1.5,
          strokeDasharray: dashArray,
          opacity,
          transition: 'opacity 250ms ease, stroke 250ms ease',
        }}
      />

      {isHighlighted && !reducedMotion && (
        <circle r={4.5} fill="var(--accent)" className="pointer-events-none">
          <animateMotion dur="1.35s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}

      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              opacity,
            }}
            className="nodrag nopan pointer-events-none absolute rounded-md border border-[var(--border)] bg-[var(--bg-elevated)]/95 px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-[var(--fg)] shadow-sm transition-opacity duration-200"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
