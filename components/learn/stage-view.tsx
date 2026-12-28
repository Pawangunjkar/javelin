import {
  Bell,
  BookOpen,
  Box,
  ChartLine,
  Clock,
  Cloud,
  Cpu,
  CreditCard,
  Database,
  DoorOpen,
  Eye,
  FileText,
  Folder,
  Globe,
  HardDrive,
  KeyRound,
  Laptop,
  Layers,
  Lock,
  Mail,
  Network,
  Router,
  Scale,
  Search,
  Server,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Terminal,
  Truck,
  User,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { STAGE_W, type IconName, type Item, type StageFrame, type Tone } from '@/lib/learn/stage';

const ICONS: Record<IconName, LucideIcon> = {
  user: User,
  users: Users,
  phone: Smartphone,
  laptop: Laptop,
  server: Server,
  db: Database,
  cache: Zap,
  scale: Scale,
  shield: ShieldCheck,
  door: DoorOpen,
  queue: Layers,
  globe: Globe,
  lock: Lock,
  key: KeyRound,
  box: Box,
  cloud: Cloud,
  mail: Mail,
  file: FileText,
  cpu: Cpu,
  disk: HardDrive,
  router: Router,
  network: Network,
  clock: Clock,
  eye: Eye,
  bell: Bell,
  card: CreditCard,
  cart: ShoppingCart,
  truck: Truck,
  search: Search,
  folder: Folder,
  terminal: Terminal,
  book: BookOpen,
  gear: Settings,
  chart: ChartLine,
};

const TONE_VAR: Record<Tone, string> = {
  plain: 'neutral',
  gray: 'external',
  blue: 'compute',
  violet: 'memory',
  cyan: 'storage',
  amber: 'network',
  green: 'success',
  red: 'danger',
  orange: 'warning',
};

const fill = (tone: Tone = 'plain') => `var(--tone-${TONE_VAR[tone]}-bg)`;
const stroke = (tone: Tone = 'plain') => `var(--tone-${TONE_VAR[tone]}-border)`;
const ink = (tone: Tone = 'plain') => `var(--tone-${TONE_VAR[tone]}-fg)`;

const SANS = 'var(--font-plus-jakarta), system-ui, sans-serif';
const MONO = 'var(--font-jetbrains-mono), ui-monospace, monospace';

/** Shrink text only when it would not fit its box. */
export function fitFont(text: string, width: number, max: number, ratio = 0.57): number {
  if (!text) return max;
  return Math.min(max, width / (text.length * ratio));
}

function Label({
  x,
  y,
  text,
  size,
  color,
  bold,
  mono,
  halo,
}: {
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  bold?: boolean;
  mono?: boolean;
  /** Background-coloured outline, for text that sits on top of a line. */
  halo?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={size}
      fontWeight={bold ? 700 : 500}
      fontFamily={mono ? MONO : SANS}
      textAnchor="middle"
      dominantBaseline="central"
      stroke={halo ? 'var(--bg-elevated)' : undefined}
      strokeWidth={halo ? 5 : undefined}
      paintOrder="stroke"
    >
      {text}
    </text>
  );
}

function Shape({ item }: { item: Item }) {
  const { w, h, t = '', s, tone } = item;
  const left = -w / 2;
  const top = -h / 2;

  switch (item.k) {
    case 'zone':
      return (
        <>
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={12}
            fill={tone ? fill(tone) : 'transparent'}
            fillOpacity={0.45}
            stroke={stroke(tone ?? 'gray')}
            strokeOpacity={0.6}
            strokeDasharray="5 4"
          />
          <text
            x={left + 10}
            y={top + 13}
            fontSize={11}
            fontWeight={700}
            fontFamily={SANS}
            fill={stroke(tone ?? 'gray')}
            dominantBaseline="central"
          >
            {t}
          </text>
        </>
      );

    case 'node': {
      const Icon = item.icon ? ICONS[item.icon] : null;
      const hasSub = Boolean(s);
      const labelY = Icon ? (hasSub ? 3 : 11) : hasSub ? -7 : 0;
      return (
        <>
          <rect x={left} y={top} width={w} height={h} rx={10} fill="var(--bg-elevated)" />
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={10}
            fill={fill(tone)}
            stroke={stroke(tone)}
            strokeWidth={1.6}
          />
          {Icon && (
            <Icon x={-8} y={labelY - 28} width={16} height={16} color={stroke(tone)} strokeWidth={2} />
          )}
          <Label x={0} y={labelY} text={t} size={fitFont(t, w - 10, 13)} color={ink(tone)} bold />
          {hasSub && (
            <Label x={0} y={labelY + 15} text={s!} size={fitFont(s!, w - 8, 10.5)} color={ink(tone)} />
          )}
          {item.load !== undefined && (
            <>
              <rect x={left + 7} y={h / 2 - 5} width={w - 14} height={3} rx={1.5} fill="var(--border-strong)" />
              <rect
                x={left + 7}
                y={h / 2 - 5}
                width={((w - 14) * Math.max(0, Math.min(100, item.load))) / 100}
                height={3}
                rx={1.5}
                fill={stroke(item.load > 85 ? 'red' : item.load > 60 ? 'amber' : 'green')}
              />
            </>
          )}
          {item.down && (
            <g transform={`translate(${-left - 4} ${top + 4})`} stroke="var(--bg)" strokeWidth={2.6} strokeLinecap="round">
              <circle r={10} fill={stroke('red')} stroke="none" />
              <line x1={-4} y1={-4} x2={4} y2={4} />
              <line x1={4} y1={-4} x2={-4} y2={4} />
            </g>
          )}
        </>
      );
    }

    case 'cell':
      return (
        <>
          <rect x={left} y={top} width={w} height={h} rx={6} fill="var(--bg-elevated)" />
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={6}
            fill={fill(tone)}
            stroke={stroke(tone)}
            strokeWidth={1.6}
          />
          <Label x={0} y={s ? -6 : 0} text={t} size={fitFont(t, w - 6, 15, 0.62)} color={ink(tone)} bold mono />
          {s && <Label x={0} y={10} text={s} size={fitFont(s, w - 4, 10)} color={ink(tone)} />}
          {item.down && (
            <line x1={left + 5} y1={-top - 5} x2={-left - 5} y2={top + 5} stroke={stroke('red')} strokeWidth={2.5} />
          )}
        </>
      );

    case 'dot':
      return (
        <>
          <circle r={w / 2} fill="var(--bg-elevated)" />
          <circle r={w / 2} fill={fill(tone)} stroke={stroke(tone)} strokeWidth={1.8} />
          <Label x={0} y={0} text={t} size={fitFont(t, w - 8, 14, 0.62)} color={ink(tone)} bold mono />
          {s && <Label x={0} y={w / 2 + 9} text={s} size={10.5} color={stroke(tone)} bold mono halo />}
        </>
      );

    case 'tag': {
      const up = item.dir === 'up';
      const tip = up ? top - 6 : -top + 6;
      const base = up ? top : -top;
      return (
        <>
          <path d={`M -5 ${base} L 5 ${base} L 0 ${tip} Z`} fill={stroke(tone ?? 'amber')} />
          <rect x={left} y={top} width={w} height={h} rx={6} fill={stroke(tone ?? 'amber')} />
          <Label x={0} y={0} text={t} size={fitFont(t, w - 6, 11.5, 0.62)} color="var(--bg)" bold mono />
        </>
      );
    }

    case 'row': {
      const widths = item.cw ?? [];
      return (
        <>
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={4}
            fill={item.head ? 'var(--bg-subtle)' : 'var(--bg-elevated)'}
          />
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={4}
            fill={item.head ? 'transparent' : fill(tone)}
            stroke={item.head ? 'var(--border-strong)' : stroke(tone)}
            strokeOpacity={item.head || (tone && tone !== 'plain') ? 1 : 0.5}
          />
          {(item.c ?? []).map((value, i) => {
            const start = widths.slice(0, i).reduce((a, b) => a + b, 0);
            return (
              <Label
                key={i}
                x={left + start + widths[i] / 2}
                y={0}
                text={value}
                size={fitFont(value, widths[i] - 6, 11.5, 0.62)}
                color={item.head ? 'var(--cyan)' : ink(tone)}
                bold={item.head}
                mono
              />
            );
          })}
        </>
      );
    }

    default:
      return (
        <text
          fontSize={item.fs ?? 12}
          fontWeight={600}
          fontFamily={SANS}
          fill={tone ? stroke(tone) : 'var(--fg-muted)'}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {t}
        </text>
      );
  }
}

/** Draws one moment of a stage animation. Pure: same frame in, same picture out. */
export function StageView({ frame, height, title }: { frame: StageFrame; height: number; title: string }) {
  return (
    <svg viewBox={`0 0 ${STAGE_W} ${height}`} className="block h-auto w-full" role="img" aria-label={title}>
      {frame.items
        .filter((i) => i.k === 'zone')
        .map((item) => (
          <g key={item.id} transform={`translate(${item.x} ${item.y})`} opacity={item.o ?? 1}>
            <Shape item={item} />
          </g>
        ))}

      {frame.edges.map((edge) => {
        const angle = Math.atan2(edge.y2 - edge.y1, edge.x2 - edge.x1);
        const color = edge.tone ? stroke(edge.tone) : 'var(--border-strong)';
        const mx = (edge.x1 + edge.x2) / 2;
        const my = (edge.y1 + edge.y2) / 2;
        const labelW = (edge.t?.length ?? 0) * 6 + 8;
        return (
          <g key={edge.id} opacity={edge.o ?? 1}>
            <line
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              stroke={color}
              strokeWidth={edge.tone ? 2.4 : 1.6}
              strokeDasharray={edge.dash ? '4 4' : undefined}
            />
            {edge.arrow && (
              <path
                d="M 0 0 L -8 -4.5 L -8 4.5 Z"
                fill={color}
                transform={`translate(${edge.x2} ${edge.y2}) rotate(${(angle * 180) / Math.PI})`}
              />
            )}
            {edge.t && (
              <>
                <rect x={mx - labelW / 2} y={my - 8} width={labelW} height={16} rx={4} fill="var(--bg)" />
                <Label x={mx} y={my} text={edge.t} size={10.5} color="var(--fg-muted)" bold />
              </>
            )}
          </g>
        );
      })}

      {frame.items
        .filter((i) => i.k !== 'zone')
        .map((item) => (
          <g key={item.id} transform={`translate(${item.x} ${item.y})`} opacity={item.o ?? 1}>
            <Shape item={item} />
          </g>
        ))}

      {frame.packets.map((packet) => {
        const width = packet.t.length * 6.8 + 14;
        const x = Math.max(width / 2 + 2, Math.min(STAGE_W - width / 2 - 2, packet.x));
        return (
          <g key={packet.key} transform={`translate(${packet.t ? x : packet.x} ${packet.y})`} opacity={packet.o}>
            {packet.t ? (
              <>
                <rect x={-width / 2} y={-10} width={width} height={20} rx={10} fill={stroke(packet.tone)} />
                <Label x={0} y={0} text={packet.t} size={11} color="var(--bg)" bold mono />
              </>
            ) : (
              <>
                <circle r={9} fill={stroke(packet.tone)} opacity={0.25} />
                <circle r={5} fill={stroke(packet.tone)} />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
