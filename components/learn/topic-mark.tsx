import { Binary, Braces, Database, Network, Terminal, Waypoints, Workflow } from 'lucide-react';
import type { LearnTopic } from '@/lib/learn/topics';

const ICONS = {
  dsa: Binary,
  system: Workflow,
  sql: Database,
  api: Braces,
  micro: Waypoints,
  net: Network,
  linux: Terminal,
};

export function TopicMark({ topic, className = 'h-11 w-11' }: { topic: LearnTopic; className?: string }) {
  const Icon = ICONS[topic.icon];
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl border ${className}`}
      style={{
        background: `var(--tone-${topic.tone}-bg)`,
        borderColor: `var(--tone-${topic.tone}-border)`,
        color: `var(--tone-${topic.tone}-border)`,
      }}
    >
      <Icon className="h-1/2 w-1/2" />
    </span>
  );
}
