export interface LearnTopic {
  slug: string;
  name: string;
  short: string;
  about: string;
  icon: 'dsa' | 'system' | 'sql' | 'api' | 'micro' | 'net' | 'linux';
  /** Tone name from the shared diagram palette (globals.css). */
  tone: 'warning' | 'compute' | 'success' | 'memory' | 'danger' | 'storage' | 'network';
}

export const LEARN_TOPICS: LearnTopic[] = [
  {
    slug: 'dsa',
    name: 'Data Structures & Algorithms',
    short: 'DSA',
    about: 'The 20 patterns behind most coding rounds. Watch the pointers, stacks and trees move while the Java code runs.',
    icon: 'dsa',
    tone: 'warning',
  },
  {
    slug: 'system-design',
    name: 'System Design',
    short: 'System Design',
    about: 'How big systems survive traffic, crashes and slow networks. See requests travel, servers fail and caches fill.',
    icon: 'system',
    tone: 'compute',
  },
  {
    slug: 'sql',
    name: 'SQL',
    short: 'SQL',
    about: 'The 20 commands you use every day. See the rows get filtered, sorted, grouped and joined.',
    icon: 'sql',
    tone: 'success',
  },
  {
    slug: 'apis',
    name: 'APIs',
    short: 'APIs',
    about: 'How programs talk to each other: REST, tokens, paging, versions, GraphQL, gRPC and webhooks.',
    icon: 'api',
    tone: 'memory',
  },
  {
    slug: 'microservices',
    name: 'Microservices',
    short: 'Microservices',
    about: 'Many small services working as one product: gateways, events, sagas, circuit breakers and Kubernetes.',
    icon: 'micro',
    tone: 'danger',
  },
  {
    slug: 'networks',
    name: 'Computer Networks',
    short: 'Networks',
    about: 'What really happens between your browser and the server, from IP addresses to TLS.',
    icon: 'net',
    tone: 'storage',
  },
  {
    slug: 'linux',
    name: 'Linux',
    short: 'Linux',
    about: 'The commands a backend developer needs on a real server, shown in a live terminal.',
    icon: 'linux',
    tone: 'network',
  },
];

export const getLearnTopic = (slug: string) => LEARN_TOPICS.find((t) => t.slug === slug);
