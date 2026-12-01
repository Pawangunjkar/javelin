import { createHash } from 'node:crypto';
import {
  BankRowSchema,
  FrequencySchema,
  LevelSchema,
  TopicSchema,
  type BankRow,
  type Frequency,
  type Level,
  type Topic,
} from '@/lib/schema';

interface TopicMeta {
  description: string;
  icon: string;
}

const TOPIC_META: Record<string, TopicMeta> = {
  CJ: {
    description:
      'OOP pillars, String pool, immutability, reflection, serialization, and core language mechanics.',
    icon: 'coffee',
  },
  EXC: {
    description:
      'Throwable hierarchy, checked vs unchecked, try-with-resources, and exception best practices.',
    icon: 'shield-alert',
  },
  COL: {
    description:
      'List, Set, Map internals, HashMap treeification, ConcurrentHashMap, generics, and PECS.',
    icon: 'layers',
  },
  CON: {
    description:
      'Thread lifecycle, JMM happens-before, ThreadPoolExecutor, locks, CompletableFuture, and virtual threads.',
    icon: 'cpu',
  },
  J8: {
    description:
      'Lambdas via invokedynamic, lazy Streams, Optional, records, sealed classes, and pattern matching.',
    icon: 'sparkles',
  },
  JVM: {
    description:
      'Class loading, runtime data areas, stack vs heap, G1/ZGC garbage collectors, and JIT compilation.',
    icon: 'hard-drive',
  },
  SPR: {
    description:
      'IoC container, bean lifecycle, scopes, AOP proxies, @Transactional internals, and circular dependencies.',
    icon: 'leaf',
  },
  WEB: {
    description:
      'DispatcherServlet request flow, filters vs interceptors, ProblemDetail, and Bean Validation.',
    icon: 'globe',
  },
  API: {
    description:
      'REST vs SOAP vs gRPC, HTTP idempotency, status codes, RestClient, WebClient, and JAX-RS.',
    icon: 'webhook',
  },
  BOOT: {
    description:
      'Auto-configuration, externalized config precedence, fat jars, Actuator, and Spring Boot 3/4.',
    icon: 'rocket',
  },
  ORM: {
    description:
      'Entity lifecycle, Hibernate 6/7 APIs, caching, N+1 fixes, inheritance, and locking.',
    icon: 'database',
  },
  SEC: {
    description:
      'SecurityFilterChain, JWT stateless auth, OAuth2/OIDC with PKCE, CSRF, CORS, and hashing.',
    icon: 'lock',
  },
  MS: {
    description:
      'Service discovery, API Gateway, Resilience4j, Saga & outbox patterns, Kafka, and Kubernetes.',
    icon: 'network',
  },
  DP: {
    description:
      'SOLID principles, creational/structural/behavioral GoF patterns, and real JDK/Spring usages.',
    icon: 'shapes',
  },
  DB: {
    description:
      'B+ tree indexes, ACID, MVCC isolation levels, CAP/PACELC, SQL optimization, and caching.',
    icon: 'table-2',
  },
  TEST: {
    description:
      'JUnit 5 lifecycle, Mockito vs @MockitoBean, Spring Boot test slices, and Testcontainers.',
    icon: 'flask-conical',
  },
};

export interface ParsedBank {
  topics: Topic[];
  rows: BankRow[];
}

export function slugify(input: string, maxLength = 80): string {
  const base = input
    .toLowerCase()
    .replace(/[`'"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (base.length <= maxLength) return base || 'question';
  const trimmed = base.slice(0, maxLength);
  const lastDash = trimmed.lastIndexOf('-');
  return (lastDash > 20 ? trimmed.slice(0, lastDash) : trimmed).replace(/-+$/, '');
}

function mapFrequency(raw: string): Frequency {
  const normalized = raw.trim().toUpperCase();
  if (normalized === 'H' || normalized === 'HIGH') return FrequencySchema.parse('high');
  if (normalized === 'M' || normalized === 'MEDIUM') return FrequencySchema.parse('medium');
  if (normalized === 'L' || normalized === 'LOW') return FrequencySchema.parse('low');
  throw new Error(`Invalid frequency value "${raw}"`);
}

function mapLevel(raw: string): Level {
  return LevelSchema.parse(raw.trim().toUpperCase());
}

export function extractMustCover(notes: string): string | null {
  const match = notes.match(/\bMust:\s*([\s\S]+)$/i);
  if (!match) return null;
  const cleaned = match[1].trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function computeBankRowHash(fields: {
  id: string;
  topicId: string;
  originalText: string;
  diagramHints: string[];
  level: Level;
  frequency: Frequency;
  sourceTags: string[];
  notes: string;
}): string {
  const payload = JSON.stringify(fields);
  return createHash('sha256').update(payload).digest('hex');
}

export function parseQuestionBank(markdown: string): ParsedBank {
  const lines = markdown.split(/\r?\n/);
  const topics: Topic[] = [];
  const rows: BankRow[] = [];

  let currentTopic: Topic | null = null;
  let inTopicTable = false;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx].trim();

    // Stop or skip appendices
    if (/^##\s+Appendix\b/i.test(line)) {
      currentTopic = null;
      inTopicTable = false;
      continue;
    }

    // Topic heading: ## PREFIX · Topic name (allow middle dot · or - or :)
    const topicMatch = line.match(/^##\s+([A-Z0-9]+)\s+[·\-–:]\s+(.+)$/);
    if (topicMatch) {
      const id = topicMatch[1].trim();
      const name = topicMatch[2].trim();
      const meta = TOPIC_META[id];
      const topic = TopicSchema.parse({
        id,
        slug: slugify(`${id}-${name}`, 64),
        name,
        description:
          meta?.description ??
          `Curated ${name} interview questions with animated diagrams.`,
        icon: meta?.icon ?? 'code-2',
        sortOrder: topics.length,
      });
      topics.push(topic);
      currentTopic = topic;
      inTopicTable = false;
      continue;
    }

    if (!currentTopic) continue;

    // Detect table header
    if (/^\|\s*ID\s*\|\s*Question\s*\|/i.test(line)) {
      inTopicTable = true;
      continue;
    }

    // Skip markdown separator row |---|---|...
    if (inTopicTable && /^\|[\s\-:|]+\|$/.test(line)) {
      continue;
    }

    if (inTopicTable && line.startsWith('|')) {
      const rawCells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());

      if (rawCells.length < 7) {
        throw new Error(
          `Expected 7 columns at line ${lineIdx + 1} (${currentTopic.id}), found ${rawCells.length}: ${line}`
        );
      }

      const [id, originalText, diagramRaw, levelRaw, freqRaw, srcRaw, notes] =
        rawCells;

      const diagramHints = diagramRaw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      const sourceTags = srcRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const fromRealInterview = sourceTags.some((tag) => /^U\d+$/i.test(tag));
      const level = mapLevel(levelRaw);
      const frequency = mapFrequency(freqRaw);

      if (!id.startsWith(`${currentTopic.id}-`)) {
        throw new Error(
          `Question ID "${id}" at line ${lineIdx + 1} does not match topic prefix "${currentTopic.id}"`
        );
      }

      const contentHash = computeBankRowHash({
        id,
        topicId: currentTopic.id,
        originalText,
        diagramHints,
        level,
        frequency,
        sourceTags,
        notes,
      });

      const row = BankRowSchema.parse({
        id,
        topicId: currentTopic.id,
        slug: slugify(originalText),
        originalText,
        diagramHints,
        level,
        frequency,
        fromRealInterview,
        sourceTags,
        notes,
        mustCover: extractMustCover(notes),
        contentHash,
      });

      rows.push(row);
    } else if (inTopicTable && line.length === 0) {
      inTopicTable = false;
    }
  }

  return { topics, rows };
}
