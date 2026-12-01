'use client';

import type { DiagramSpec } from '@/lib/schema';
import { getToneStyle } from '@/lib/diagram/theme-tokens';

interface SequenceRendererProps {
  spec: DiagramSpec;
  highlightedIds: Set<string>;
  activeStepIndex: number | null;
  reducedMotion: boolean;
}

export function SequenceRenderer({
  spec,
  highlightedIds,
  activeStepIndex,
  reducedMotion,
}: SequenceRendererProps) {
  const participants = spec.participants ?? [];
  const messages = spec.messages ?? [];
  const hasActiveStep = activeStepIndex !== null;

  const colSpacing = 165;
  const marginX = 36;
  const boxW = 132;
  const boxH = 44;
  const topY = 22;
  const msgStartY = 104;
  const msgGap = 48;

  const width = Math.max(640, marginX * 2 + Math.max(1, participants.length - 1) * colSpacing + boxW);
  const height = Math.max(300, msgStartY + messages.length * msgGap + 48);

  const centerXMap = new Map<string, number>();
  participants.forEach((p, idx) => {
    centerXMap.set(p.id, marginX + idx * colSpacing + boxW / 2);
  });

  // Determine cumulative message visibility when animating steps
  const activeStep =
    activeStepIndex !== null ? spec.steps[activeStepIndex] : null;
  const activeStepMsgIds = new Set(
    activeStep?.highlight.filter((id) => messages.some((m) => m.id === id)) ?? []
  );

  // Highest message index reached so far during playback
  let maxMessageReached = messages.length - 1;
  if (hasActiveStep && activeStepIndex !== null) {
    let highest = -1;
    for (let sIdx = 0; sIdx <= activeStepIndex; sIdx++) {
      for (const h of spec.steps[sIdx]?.highlight ?? []) {
        const mIdx = messages.findIndex((m) => m.id === h);
        if (mIdx > highest) highest = mIdx;
      }
    }
    maxMessageReached = highest >= 0 ? highest : messages.length - 1;
  }

  return (
    <div className="w-full overflow-x-auto px-2 py-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mx-auto h-auto min-w-[600px] w-full max-w-full select-none"
        role="img"
        aria-label={spec.title}
      >
        <defs>
          <marker
            id={`seq-arrow-${spec.id}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" />
          </marker>
          <marker
            id={`seq-arrow-accent-${spec.id}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
          </marker>
        </defs>

        {/* Participants & Lifelines */}
        {participants.map((p) => {
          const cx = centerXMap.get(p.id)!;
          const tone = getToneStyle(p.tone);
          const isHl = hasActiveStep && highlightedIds.has(p.id);
          const isDim = hasActiveStep && !isHl;

          return (
            <g
              key={p.id}
              style={{
                opacity: isDim ? 0.3 : 1,
                transition: reducedMotion ? 'none' : 'opacity 250ms ease',
              }}
            >
              {/* Lifeline */}
              <line
                x1={cx}
                y1={topY + boxH}
                x2={cx}
                y2={height - 20}
                stroke={isHl ? 'var(--accent)' : 'var(--border-strong)'}
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />

              {/* Activation bar when participant sends/receives active message */}
              {hasActiveStep &&
                messages.some(
                  (m) =>
                    activeStepMsgIds.has(m.id) &&
                    (m.from === p.id || m.to === p.id)
                ) && (
                  <rect
                    x={cx - 5}
                    y={
                      msgStartY +
                      Math.max(
                        0,
                        messages.findIndex(
                          (m) =>
                            activeStepMsgIds.has(m.id) &&
                            (m.from === p.id || m.to === p.id)
                        )
                      ) *
                        msgGap -
                      10
                    }
                    width={10}
                    height={36}
                    rx={3}
                    fill="var(--accent-soft)"
                    stroke="var(--accent)"
                    strokeWidth={1.5}
                  />
                )}

              {/* Header box */}
              <rect
                x={cx - boxW / 2}
                y={topY}
                width={boxW}
                height={boxH}
                rx={p.shape === 'actor' ? 20 : 8}
                fill={tone.cssBg}
                stroke={isHl ? 'var(--accent)' : tone.cssBorder}
                strokeWidth={isHl ? 2.2 : 1.5}
              />
              <text
                x={cx}
                y={topY + boxH / 2 + 4}
                textAnchor="middle"
                fill={tone.cssFg}
                fontSize={11.5}
                fontWeight={600}
                className="font-[family-name:var(--font-display)]"
              >
                {p.label}
              </text>
            </g>
          );
        })}

        {/* Messages */}
        {messages.map((m, idx) => {
          const x1 = centerXMap.get(m.from) ?? marginX;
          const x2 = centerXMap.get(m.to) ?? marginX + colSpacing;
          const y = msgStartY + idx * msgGap;
          const isHl = hasActiveStep && highlightedIds.has(m.id);
          const isPast = hasActiveStep && idx <= maxMessageReached && !isHl;
          const isFuture = hasActiveStep && idx > maxMessageReached;

          const opacity = isFuture ? 0.18 : isPast ? 0.45 : 1;
          const stroke = isHl ? 'var(--accent)' : 'var(--fg-muted)';
          const midX = (x1 + x2) / 2;

          return (
            <g
              key={m.id}
              style={{
                opacity,
                transition: reducedMotion ? 'none' : 'opacity 250ms ease',
              }}
            >
              <line
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke={stroke}
                strokeWidth={isHl ? 2.4 : 1.5}
                strokeDasharray={m.reply ? '5 4' : undefined}
                markerEnd={
                  isHl
                    ? `url(#seq-arrow-accent-${spec.id})`
                    : `url(#seq-arrow-${spec.id})`
                }
              />

              {/* Message Label Pill */}
              <rect
                x={midX - Math.min(130, m.label.length * 3.6 + 10)}
                y={y - 21}
                width={Math.min(260, m.label.length * 7.2 + 20)}
                height={18}
                rx={4}
                fill="var(--bg-elevated)"
                stroke={isHl ? 'var(--accent)' : 'var(--border)'}
                strokeWidth={1}
              />
              <text
                x={midX}
                y={y - 9}
                textAnchor="middle"
                fill={isHl ? 'var(--fg)' : 'var(--fg-muted)'}
                fontSize={10.5}
                fontWeight={isHl ? 600 : 500}
                className="font-[family-name:var(--font-mono)]"
              >
                {m.label}
              </text>

              {m.note && (
                <text
                  x={midX}
                  y={y + 14}
                  textAnchor="middle"
                  fill="var(--fg-muted)"
                  fontSize={9.5}
                  className="font-[family-name:var(--font-sans)]"
                >
                  {m.note}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
