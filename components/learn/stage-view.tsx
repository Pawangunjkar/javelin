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

const SKIN = '#e8b48a';

/** Small coloured pictures, 32 units wide, middle at 0/0. The others are drawn from the icon set. */
function Picture({ icon, tone, time, down }: { icon: IconName; tone?: Tone; time: number; down?: boolean }) {
  const line = stroke(tone);
  const soft = { fill: line, fillOpacity: 0.28, stroke: line, strokeWidth: 1.5 };
  switch (icon) {
    case 'server':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(0 ${-10 + i * 10})`}>
              <rect x={-16} y={-4.3} width={32} height={8.6} rx={2.2} {...soft} />
              {[0, 1].map((k) => (
                <circle
                  key={k}
                  cx={-11.5 + k * 5}
                  r={1.6}
                  fill={down ? stroke('red') : Math.sin(time / 130 + i * 2.2 + k * 3.7) > -0.3 ? '#4ade80' : '#14532d'}
                />
              ))}
              <path d="M 1 0 H 12" stroke={line} strokeWidth={1.6} strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case 'db':
      return (
        <>
          <path d="M -13 -10 V 10 A 13 4.6 0 0 0 13 10 V -10 Z" {...soft} />
          <path d="M -13 -3.4 A 13 4.6 0 0 0 13 -3.4 M -13 3.4 A 13 4.6 0 0 0 13 3.4" fill="none" stroke={line} strokeWidth={1.5} />
          <ellipse cy={-10} rx={13} ry={4.6} fill={line} stroke={line} strokeWidth={1.5} />
        </>
      );
    case 'user':
    case 'users':
      return (
        <>
          {(icon === 'users' ? [-10, 10, 0] : [0]).map((x, i) => (
            <g key={x} transform={`translate(${x} ${icon === 'users' && i < 2 ? -2 : 0})`}>
              <path d="M -10 15 A 10 11 0 0 1 10 15 Z" fill={['#4fa9ff', '#5bd67a', '#ff8a3d'][icon === 'users' ? i : 0]} />
              <circle cy={-5} r={8} fill={SKIN} />
              <path d="M -8.4 -5 A 8.4 8.4 0 0 1 8.4 -5 Q 4 -9 -1 -8.6 Q -6 -8.4 -8.4 -5 Z" fill="#3a241a" />
              <circle cx={-2.9} cy={-4} r={1.1} fill="#1f2937" />
              <circle cx={2.9} cy={-4} r={1.1} fill="#1f2937" />
              <path d="M -2.6 -0.9 Q 0 1.2 2.6 -0.9" fill="none" stroke="#7a2030" strokeWidth={1.1} strokeLinecap="round" />
            </g>
          ))}
        </>
      );
    case 'laptop':
      return (
        <>
          <rect x={-13} y={-13} width={26} height={19} rx={2.5} {...soft} />
          <path d="M -8.5 -8 H 1 M -8.5 -3.8 H 6 M -8.5 0.4 H -1" stroke={line} strokeWidth={1.7} strokeLinecap="round" />
          <path d="M -18 9 H 18 L 15 13 H -15 Z" fill={line} />
        </>
      );
    case 'phone':
      return (
        <>
          <rect x={-9} y={-16} width={18} height={32} rx={3.6} {...soft} />
          <rect x={-6} y={-11.5} width={12} height={6} rx={1.4} fill={line} />
          <path d="M -5.5 -1.5 H 5.5 M -5.5 2.6 H 2" stroke={line} strokeWidth={1.6} strokeLinecap="round" />
          <circle cy={11.4} r={1.7} fill={line} />
        </>
      );
    case 'cloud':
      return <path d="M -11 11 A 7 7 0 0 1 -12 -2.6 A 9.4 9.4 0 0 1 5.6 -7.4 A 8 8 0 0 1 12 11 Z" {...soft} />;
    case 'router':
      return (
        <>
          <path d="M -8 0 L -11 -13 M 8 0 L 11 -13" stroke={line} strokeWidth={2} strokeLinecap="round" />
          <rect x={-16} y={0} width={32} height={12} rx={3} {...soft} />
          {[-9, -3, 3].map((x, i) => (
            <circle key={x} cx={x} cy={6} r={1.7} fill={Math.sin(time / 120 + i * 2.4) > -0.2 ? '#4ade80' : '#14532d'} />
          ))}
        </>
      );
    default: {
      const Icon = ICONS[icon];
      return (
        <g transform={icon === 'gear' ? `rotate(${time / 14})` : undefined}>
          <Icon x={-15} y={-15} width={30} height={30} color={line} fill={line} fillOpacity={0.26} strokeWidth={1.7} />
        </g>
      );
    }
  }
}

function Shape({ item, time }: { item: Item; time: number }) {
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
      const hasSub = Boolean(s);
      // Picture on top, then the name, then the small text; bigger boxes get bigger pictures.
      const grow = Math.max(1, h / 64);
      const size = (hasSub ? 0.8 : 1) * grow;
      const labelY = item.icon ? (hasSub ? 7 * grow : 21 * grow) : hasSub ? -7 : 0;
      const pictureY = item.icon ? (hasSub ? -15.5 : -9) * grow : 0;
      return (
        <>
          <rect x={left} y={top + 4} width={w} height={h} rx={11} fill={stroke(tone)} opacity={0.5} />
          <rect x={left} y={top} width={w} height={h} rx={11} fill="var(--bg-elevated)" />
          <rect
            x={left}
            y={top}
            width={w}
            height={h}
            rx={11}
            fill={fill(tone)}
            stroke={stroke(tone)}
            strokeWidth={1.6}
          />
          {item.icon && (
            <g transform={`translate(0 ${pictureY}) scale(${size})`}>
              <Picture icon={item.icon} tone={tone} time={time} down={item.down} />
            </g>
          )}
          <Label x={0} y={labelY} text={t} size={fitFont(t, w - 10, 13)} color={ink(tone)} bold />
          {hasSub && (
            <Label x={0} y={labelY + 14} text={s!} size={fitFont(s!, w - 8, 10.5)} color={ink(tone)} />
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
      <defs>
        <pattern id="learn-dots" width={21} height={21} patternUnits="userSpaceOnUse">
          <circle cx={10.5} cy={10.5} r={0.8} fill="var(--border-strong)" opacity={0.6} />
        </pattern>
      </defs>
      <rect width={STAGE_W} height={height} rx={12} fill="url(#learn-dots)" />
      {frame.items
        .filter((i) => i.k === 'zone')
        .map((item) => (
          <g key={item.id} transform={`translate(${item.x} ${item.y})`} opacity={item.o ?? 1}>
            <Shape item={item} time={frame.time} />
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
          <g
            key={item.id}
            transform={`translate(${item.x + (item.dx ?? 0)} ${item.y}) scale(${item.z ?? 1})`}
            opacity={item.o ?? 1}
          >
            <Shape item={item} time={frame.time} />
          </g>
        ))}

      {frame.packets.map((packet) => {
        const width = packet.t.length * 6.8 + 14;
        const x = Math.max(width / 2 + 2, Math.min(STAGE_W - width / 2 - 2, packet.x));
        return (
          <g key={packet.key} transform={`translate(${packet.t ? x : packet.x} ${packet.y})`} opacity={packet.o}>
            {[1, 2, 3].map((i) => (
              <circle
                key={i}
                cx={-packet.dx * (packet.t ? 16 + i * 9 : i * 8)}
                cy={-packet.dy * (packet.t ? 6 + i * 9 : i * 8)}
                r={(packet.t ? 6 : 5) - i * 1.1}
                fill={stroke(packet.tone)}
                opacity={0.5 - i * 0.12}
              />
            ))}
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
