'use client';

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { User } from 'lucide-react';
import type { ClassBody, NodeShape, Tone } from '@/lib/schema';
import { getToneStyle } from '@/lib/diagram/theme-tokens';
import { cn } from '@/lib/utils';

export interface JavelinNodeData extends Record<string, unknown> {
  label: string;
  sublabel?: string;
  shape?: NodeShape;
  tone?: Tone;
  classBody?: ClassBody;
  direction?: 'LR' | 'TB';
  isHighlighted: boolean;
  isDimmed: boolean;
}

export interface JavelinGroupData extends Record<string, unknown> {
  label: string;
  tone?: Tone;
  isHighlighted: boolean;
  isDimmed: boolean;
}

export type JavelinFlowNode = Node<JavelinNodeData, 'javelinNode'>;
export type JavelinGroupFlowNode = Node<JavelinGroupData, 'javelinGroup'>;

export function JavelinGroupNode({ data }: NodeProps<JavelinGroupFlowNode>) {
  const tone = getToneStyle(data.tone);

  return (
    <div
      className={cn(
        'h-full w-full rounded-xl border-[1.5px] transition-all duration-300',
        data.isHighlighted && 'ring-2 ring-[var(--accent)]/60',
        data.isDimmed && 'opacity-30'
      )}
      style={{
        backgroundColor: tone.cssBg,
        borderColor: tone.cssBorder,
      }}
    >
      <div
        className="flex items-center gap-2 rounded-t-[10px] border-b px-3 py-1.5 font-[family-name:var(--font-display)] text-xs font-semibold tracking-tight"
        style={{
          borderColor: tone.cssBorder,
          color: tone.cssFg,
        }}
      >
        <span>{data.label}</span>
      </div>
    </div>
  );
}

export function JavelinNode({ data }: NodeProps<JavelinFlowNode>) {
  const tone = getToneStyle(data.tone);
  const shape = data.shape ?? 'rounded';
  const isLR = data.direction !== 'TB';

  const sourcePos = isLR ? Position.Right : Position.Bottom;
  const targetPos = isLR ? Position.Left : Position.Top;

  const baseStateClass = cn(
    'relative select-none transition-all duration-300',
    data.isHighlighted && 'scale-[1.03] shadow-[0_0_24px_rgba(245,158,11,0.35)]',
    data.isDimmed && 'opacity-30'
  );

  const handleClass =
    '!h-2 !w-2 !border-0 !bg-transparent !opacity-0 pointer-events-none';

  if (shape === 'start' || shape === 'end') {
    return (
      <div
        className={cn(
          baseStateClass,
          'flex h-full w-full items-center justify-center rounded-full border-2'
        )}
        style={{
          backgroundColor: shape === 'start' ? tone.cssBorder : tone.cssBg,
          borderColor: tone.cssBorder,
        }}
        title={data.label}
      >
        <Handle type="target" position={targetPos} className={handleClass} />
        <Handle type="source" position={sourcePos} className={handleClass} />
        {shape === 'end' && (
          <span
            className="h-5 w-5 rounded-full"
            style={{ backgroundColor: tone.cssBorder }}
          />
        )}
      </div>
    );
  }

  if (shape === 'diamond') {
    return (
      <div className={cn(baseStateClass, 'flex h-full w-full items-center justify-center')}>
        <Handle type="target" position={targetPos} className={handleClass} />
        <Handle type="source" position={sourcePos} className={handleClass} />
        <svg
          viewBox="0 0 160 86"
          className="h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points="80,2 158,43 80,84 2,43"
            fill={tone.cssBg}
            stroke={data.isHighlighted ? 'var(--accent)' : tone.cssBorder}
            strokeWidth={data.isHighlighted ? 2.2 : 1.5}
          />
        </svg>
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center"
          style={{ color: tone.cssFg }}
        >
          <span className="text-[11px] font-semibold leading-tight">{data.label}</span>
          {data.sublabel && (
            <span className="mt-0.5 text-[9px] opacity-80">{data.sublabel}</span>
          )}
        </div>
      </div>
    );
  }

  if (shape === 'class' && data.classBody) {
    return (
      <div
        className={cn(
          baseStateClass,
          'flex h-full w-full flex-col overflow-hidden rounded-lg border-[1.5px] text-left'
        )}
        style={{
          backgroundColor: tone.cssBg,
          borderColor: data.isHighlighted ? 'var(--accent)' : tone.cssBorder,
          color: tone.cssFg,
        }}
      >
        <Handle type="target" position={targetPos} className={handleClass} />
        <Handle type="source" position={sourcePos} className={handleClass} />

        <div
          className="border-b px-2.5 py-1.5 text-center"
          style={{ borderColor: tone.cssBorder }}
        >
          {data.classBody.stereotype && (
            <div className="font-[family-name:var(--font-mono)] text-[10px] opacity-80">
              &laquo;{data.classBody.stereotype}&raquo;
            </div>
          )}
          <div className="font-[family-name:var(--font-mono)] text-xs font-bold">
            {data.label}
          </div>
        </div>

        {(data.classBody.fields?.length ?? 0) > 0 && (
          <div
            className="border-b px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px] leading-snug"
            style={{ borderColor: tone.cssBorder }}
          >
            {data.classBody.fields!.map((f, i) => (
              <div key={i} className="truncate">
                {f}
              </div>
            ))}
          </div>
        )}

        {(data.classBody.methods?.length ?? 0) > 0 && (
          <div className="px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px] leading-snug">
            {data.classBody.methods!.map((m, i) => (
              <div key={i} className="truncate">
                {m}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (shape === 'cylinder') {
    return (
      <div
        className={cn(
          baseStateClass,
          'flex h-full w-full flex-col items-center justify-center rounded-b-xl rounded-t-[18px] border-[1.5px] px-3 py-2 text-center'
        )}
        style={{
          backgroundColor: tone.cssBg,
          borderColor: data.isHighlighted ? 'var(--accent)' : tone.cssBorder,
          color: tone.cssFg,
        }}
      >
        <Handle type="target" position={targetPos} className={handleClass} />
        <Handle type="source" position={sourcePos} className={handleClass} />
        <div
          className="absolute inset-x-0 top-0 h-2.5 rounded-t-[18px] border-b"
          style={{ borderColor: tone.cssBorder }}
        />
        <span className="mt-1 font-[family-name:var(--font-display)] text-xs font-semibold leading-tight">
          {data.label}
        </span>
        {data.sublabel && (
          <span className="mt-0.5 font-[family-name:var(--font-mono)] text-[10px] opacity-80 leading-tight">
            {data.sublabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        baseStateClass,
        'flex h-full w-full flex-col items-center justify-center border-[1.5px] px-3 py-2 text-center',
        shape === 'rect' && 'rounded-none',
        shape === 'rounded' && 'rounded-xl',
        shape === 'circle' && 'rounded-full',
        shape === 'doc' && 'rounded-lg rounded-tr-none border-t-[3px]',
        shape === 'stack' && 'rounded-lg border-l-4',
        shape === 'note' && 'rounded-md border-dashed',
        shape === 'actor' && 'rounded-xl'
      )}
      style={{
        backgroundColor: tone.cssBg,
        borderColor: data.isHighlighted ? 'var(--accent)' : tone.cssBorder,
        color: tone.cssFg,
      }}
    >
      <Handle type="target" position={targetPos} className={handleClass} />
      <Handle type="source" position={sourcePos} className={handleClass} />
      {shape === 'actor' && <User className="mb-0.5 h-3.5 w-3.5 opacity-80" />}
      <span className="font-[family-name:var(--font-display)] text-xs font-semibold leading-tight">
        {data.label}
      </span>
      {data.sublabel && (
        <span className="mt-0.5 font-[family-name:var(--font-mono)] text-[10px] opacity-80 leading-tight">
          {data.sublabel}
        </span>
      )}
    </div>
  );
}
