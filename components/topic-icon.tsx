import {
  Code2,
  Coffee,
  Cpu,
  Database,
  FlaskConical,
  Globe,
  HardDrive,
  Layers,
  Leaf,
  Lock,
  Network,
  Rocket,
  Shapes,
  ShieldAlert,
  Sparkles,
  Table2,
  Webhook,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';

const ICON_MAP: Record<string, ComponentType<LucideProps>> = {
  coffee: Coffee,
  'shield-alert': ShieldAlert,
  layers: Layers,
  cpu: Cpu,
  sparkles: Sparkles,
  'hard-drive': HardDrive,
  leaf: Leaf,
  globe: Globe,
  webhook: Webhook,
  rocket: Rocket,
  database: Database,
  lock: Lock,
  network: Network,
  shapes: Shapes,
  'table-2': Table2,
  'flask-conical': FlaskConical,
  'code-2': Code2,
};

export function TopicIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_MAP[name] ?? Code2;
  return <Icon className={className} />;
}
