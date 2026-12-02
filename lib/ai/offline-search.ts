/**
 * Domain-aware tokenization, stemming, and Java/Spring synonym expansion
 * shared by offline search, offline Q&A, and offline mock grading.
 */

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'between', 'but', 'by',
  'can', 'could', 'do', 'does', 'explain', 'for', 'from', 'how', 'i',
  'if', 'in', 'into', 'is', 'it', 'its', 'many', 'me', 'of', 'on', 'or',
  'should', 'so', 'that', 'the', 'their', 'them', 'there', 'they', 'this',
  'to', 'use', 'used', 'using', 'vs', 'was', 'we', 'what', 'when', 'where',
  'which', 'why', 'will', 'with', 'would', 'you', 'your',
]);

/**
 * Bidirectional / concept synonym groups for Java & Spring backend interviews.
 * Each inner array represents closely related terms or abbreviations.
 */
const SYNONYM_GROUPS: string[][] = [
  ['gc', 'garbage', 'collector', 'collection', 'g1', 'zgc', 'shenandoah', 'stw', 'safepoint'],
  ['jvm', 'bytecode', 'jit', 'classloader', 'metaspace', 'jre', 'jdk'],
  ['di', 'ioc', 'dependency', 'injection', 'autowired', 'bean', 'applicationcontext'],
  ['aop', 'proxy', 'cglib', 'jdk', 'dynamic', 'aspect', 'self-invocation', 'transactional'],
  ['tx', 'transactional', 'transaction', 'acid', 'rollback', 'isolation', 'propagation', 'mvcc'],
  ['n+1', 'n1', 'fetch', 'join', 'entitygraph', 'lazy', 'eager', 'hibernate', 'jpa', 'orm'],
  ['hashmap', 'map', 'bucket', 'collision', 'treeify', 'red-black', 'load', 'factor', 'hashcode', 'equals'],
  ['concurrenthashmap', 'cas', 'segment', 'bin', 'volatile', 'forwardingnode'],
  ['loom', 'virtual', 'thread', 'carrier', 'pinning', 'platform', 'continuation'],
  ['jmm', 'memory', 'model', 'happens-before', 'volatile', 'visibility', 'reordering', 'barrier'],
  ['threadpool', 'threadpoolexecutor', 'executor', 'executorservice', 'corepoolsize', 'workqueue', 'rejection'],
  ['lock', 'synchronized', 'monitor', 'reentrantlock', 'readwritelock', 'stampedlock', 'deadlock', 'coffman'],
  ['stream', 'lambda', 'invokedynamic', 'functional', 'optional', 'collector', 'lazy', 'pipeline'],
  ['sealed', 'record', 'pattern', 'matching', 'switch', 'java17', 'java21'],
  ['exception', 'throwable', 'checked', 'unchecked', 'runtimeexception', 'error', 'try-with-resources', 'autocloseable', 'suppressed'],
  ['string', 'stringbuilder', 'stringbuffer', 'pool', 'intern', 'immutable', 'compact'],
  ['rest', 'http', 'idempotent', 'idempotency', 'put', 'patch', 'post', 'grpc', 'soap', 'webclient', 'restclient'],
  ['mvc', 'dispatcherservlet', 'handlermapping', 'filter', 'interceptor', 'controlleradvice', 'problemdetail'],
  ['boot', 'autoconfiguration', 'starter', 'actuator', 'fatjar', 'conditional'],
  ['security', 'securityfilterchain', 'jwt', 'oauth', 'oauth2', 'oidc', 'pkce', 'csrf', 'cors', 'bcrypt'],
  ['microservice', 'microservices', 'saga', 'outbox', 'resilience4j', 'circuit', 'breaker', 'kafka', 'discovery', 'gateway'],
  ['solid', 'pattern', 'singleton', 'factory', 'strategy', 'observer', 'decorator', 'builder', 'proxy'],
  ['sql', 'index', 'btree', 'b+tree', 'acid', 'mvcc', 'cap', 'pacelc', 'sharding', 'replication'],
  ['test', 'junit', 'mockito', 'mockitobean', 'mockbean', 'testcontainers', 'slice', 'webmvctest', 'datajpatest'],
  ['abstraction', 'interface', 'abstract', 'encapsulation', 'polymorphism', 'inheritance', 'composition'],
];

const SYNONYM_LOOKUP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const existing = SYNONYM_LOOKUP.get(term) ?? [];
    for (const peer of group) {
      if (peer !== term && !existing.includes(peer)) {
        existing.push(peer);
      }
    }
    SYNONYM_LOOKUP.set(term, existing);
  }
}

/** Normalize raw text into lowercase searchable form, preserving Java symbols like `@` and `+`. */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`'"()[\]{},;!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lightweight English + Java suffix stemmer for concept matching. */
export function stemToken(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith('ies') && token.length > 4) return token.slice(0, -3) + 'y';
  if (token.endsWith('ing') && token.length > 5) return token.slice(0, -3);
  if (token.endsWith('tion') && token.length > 6) return token.slice(0, -4);
  if (token.endsWith('ed') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) {
    return token.slice(0, -1);
  }
  return token;
}

/** Extract meaningful tokens from a query or sentence. */
export function extractMeaningfulTokens(text: string): string[] {
  const cleaned = normalizeForSearch(text);
  const raw = cleaned.split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  const seen = new Set<string>();

  for (const word of raw) {
    const bare = word.replace(/^[@.]+|[.:]+$/g, '');
    if (!bare || STOP_WORDS.has(bare)) continue;
    if (!seen.has(bare)) {
      seen.add(bare);
      tokens.push(bare);
    }
    const stemmed = stemToken(bare);
    if (stemmed && stemmed !== bare && !STOP_WORDS.has(stemmed) && !seen.has(stemmed)) {
      seen.add(stemmed);
      tokens.push(stemmed);
    }
  }
  return tokens;
}

export interface QueryConcept {
  raw: string;
  stem: string;
}

/** Extract distinct query concepts (deduplicated by stem) so plurals/inflections aren't double-counted. */
export function extractQueryConcepts(text: string): QueryConcept[] {
  const cleaned = normalizeForSearch(text);
  const rawWords = cleaned.split(/\s+/).filter(Boolean);
  const concepts: QueryConcept[] = [];
  const seenStems = new Set<string>();

  for (const word of rawWords) {
    const bare = word.replace(/^[@.]+|[.:]+$/g, '');
    if (!bare || STOP_WORDS.has(bare)) continue;
    const stem = stemToken(bare);
    if (seenStems.has(stem)) continue;
    seenStems.add(stem);
    concepts.push({ raw: bare, stem });
  }
  return concepts;
}

/** Expand a list of query tokens with Java/Spring synonyms (capped per term to avoid noise). */
export function expandQueryTerms(query: string): {
  primary: string[];
  expanded: string[];
} {
  const primary = extractMeaningfulTokens(query);
  const expandedSet = new Set<string>();

  for (const token of primary) {
    const peers = SYNONYM_LOOKUP.get(token);
    if (!peers) continue;
    for (const peer of peers.slice(0, 5)) {
      if (!primary.includes(peer)) {
        expandedSet.add(peer);
      }
    }
  }

  return {
    primary,
    expanded: [...expandedSet],
  };
}

/** Return true if any meaningful token or synonym belongs to Java/Spring/backend engineering. */
export function hasDomainKeyword(text: string): boolean {
  const tokens = extractMeaningfulTokens(text);
  return tokens.some((t) => SYNONYM_LOOKUP.has(t));
}

/** Check whether candidate text covers a given target phrase/concept using token + synonym matching. */
export function textCoversConcept(candidateText: string, concept: string): boolean {
  const normCandidate = normalizeForSearch(candidateText);
  const normConcept = normalizeForSearch(concept);
  if (!normConcept) return false;
  if (normCandidate.includes(normConcept)) return true;

  const candidateTokens = new Set(extractMeaningfulTokens(candidateText));
  for (const tok of [...candidateTokens]) {
    for (const peer of SYNONYM_LOOKUP.get(tok) ?? []) {
      candidateTokens.add(peer);
    }
  }

  const conceptTokens = extractMeaningfulTokens(concept);
  if (conceptTokens.length === 0) return false;

  let matched = 0;
  for (const ct of conceptTokens) {
    if (candidateTokens.has(ct)) {
      matched++;
      continue;
    }
    const peers = SYNONYM_LOOKUP.get(ct) ?? [];
    if (peers.some((p) => candidateTokens.has(p))) {
      matched++;
    }
  }

  // Require at least half of concept's meaningful tokens (or 1 if 1-2 tokens)
  const threshold = conceptTokens.length <= 2 ? 1 : Math.ceil(conceptTokens.length * 0.5);
  return matched >= threshold;
}
