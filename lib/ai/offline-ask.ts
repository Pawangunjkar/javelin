import type { QuestionDetail, SearchHit } from '@/lib/db/queries';
import { getQuestionDetailUncached, searchQuestions } from '@/lib/db/queries';
import type { CompareTable, FollowUp, Pitfall, ShortAnswer } from '@/lib/schema';
import {
  extractMeaningfulTokens,
  hasDomainKeyword,
  normalizeForSearch,
} from './offline-search';

export interface OfflineDeepDivePayload {
  why: string | null;
  howItWorks: Array<{ stepNumber: number; title: string; detail: string }>;
  realWorld: string | null;
  memoryHook: string | null;
  pitfalls: Pitfall[];
  followUps: FollowUp[];
  compareTable: CompareTable | null;
  codeExample: {
    title: string;
    language: string;
    code: string;
    expectedOutput?: string;
  } | null;
  diagrams: Array<{ id: string; kind: string; title: string }>;
}

export interface OfflineAskResponse {
  mode: 'offline-atlas' | 'offline-synthesized';
  intent: 'java_interview' | 'off_topic';
  matchedId: string | null;
  matchedSlug: string | null;
  matchedTitle: string | null;
  topicName: string | null;
  groundedAnswer: string | null;
  generatedShort: ShortAnswer | null;
  deepDive: OfflineDeepDivePayload | null;
  relatedQuestions: Array<{
    id: string;
    slug: string;
    question: string;
    topicName: string;
    status: string;
    oneLiner: string | null;
  }>;
  needsReviewDraft: boolean;
}

const JAVA_DOMAIN_REGEX =
  /java|spring|hibernate|jpa|jvm|gc|g1|zgc|thread|executor|completable|volatile|synchronized|lock|deadlock|sql|index|mvcc|acid|kafka|rest|grpc|http|oop|hashmap|map|list|set|stream|lambda|record|sealed|bean|ioc|aop|transactional|security|jwt|oauth|pkce|cors|csrf|docker|kubernetes|micro|saga|outbox|junit|mockito|solid|pattern|exception|throwable|string|optional|generics|pec|comparable|comparator|clone|serial|circuit|bulkhead|resilience|redis|cache|lru|proxy|cglib|reflection|classloader|heap|stack|metaspace|jit|webflux|reactive|tomcat|servlet|filter|interceptor|sharding|replication|cap|pacelc|btree|actuator|maven|gradle/i;

function buildDeepDive(detail: QuestionDetail): OfflineDeepDivePayload | null {
  const ans = detail.answer;
  if (!ans) return null;

  const findSection = (key: string) =>
    ans.deepAnswer.sections.find((s) => s.key === key);

  const whySec = findSection('why');
  const howSec = findSection('howItWorks');
  const realSec = findSection('realWorld');
  const hookSec = findSection('memoryHook');
  const firstCode = ans.codeExamples[0] ?? null;

  return {
    why: whySec?.markdown ?? null,
    howItWorks: (howSec?.steps ?? []).map((s) => ({
      stepNumber: s.stepNumber,
      title: s.title,
      detail: s.detail,
    })),
    realWorld: realSec?.markdown ?? null,
    memoryHook: hookSec?.markdown ?? null,
    pitfalls: ans.pitfalls ?? [],
    followUps: ans.followUps ?? [],
    compareTable: ans.compareTable ?? null,
    codeExample: firstCode
      ? {
          title: firstCode.title,
          language: firstCode.language,
          code: firstCode.code,
          expectedOutput: firstCode.expectedOutput,
        }
      : null,
    diagrams: detail.diagrams.map((d) => ({
      id: d.id,
      kind: d.kind,
      title: d.title,
    })),
  };
}

function findBestFollowUpMatch(
  query: string,
  detail: QuestionDetail
): FollowUp | null {
  const followUps = detail.answer?.followUps ?? [];
  if (followUps.length === 0) return null;

  // Exclude tokens already in the main question title so asking the main question never triggers a follow-up
  const mainTitleTokens = new Set(extractMeaningfulTokens(detail.question.question));
  const specificQueryTokens = extractMeaningfulTokens(query).filter(
    (t) => !mainTitleTokens.has(t)
  );
  if (specificQueryTokens.length < 2) return null;

  let best: { item: FollowUp; score: number } | null = null;
  for (const f of followUps) {
    const fQuestionNorm = normalizeForSearch(f.question);
    let score = 0;
    for (const t of specificQueryTokens) {
      if (fQuestionNorm.includes(t)) score += 1;
    }
    if (score >= 2 && (!best || score > best.score)) {
      best = { item: f, score };
    }
  }
  return best?.item ?? null;
}

function synthesizeFromBankMatches(
  query: string,
  details: QuestionDetail[],
  hits: SearchHit[]
): OfflineAskResponse {
  const primary = details[0];
  const primaryHit = hits[0];
  const isJava =
    JAVA_DOMAIN_REGEX.test(query) || hasDomainKeyword(query) || hits.length > 0;

  if (!primary) {
    return {
      mode: 'offline-synthesized',
      intent: isJava ? 'java_interview' : 'off_topic',
      matchedId: null,
      matchedSlug: null,
      matchedTitle: null,
      topicName: null,
      groundedAnswer: isJava
        ? 'No exact match was found in the offline question bank. Try phrasing with specific Java or Spring terms such as HashMap, @Transactional, JVM, GC, DispatcherServlet, ConcurrentHashMap, or Virtual Threads.'
        : 'This question appears outside Java/Spring backend interview topics. Javelin answers Java, JVM, Spring, Hibernate/JPA, concurrency, SQL, microservices, and testing questions offline.',
      generatedShort: null,
      deepDive: null,
      relatedQuestions: [],
      needsReviewDraft: true,
    };
  }

  const mustCoverRaw = primary.question.mustCover ?? '';
  const cleanMust = mustCoverRaw
    .replace(/\bMust:\s*/gi, '')
    .replace(/\bFix:\s*[^.]*\.\s*/gi, '')
    .trim();

  const clauses = cleanMust
    .split(/[.;]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 4);

  const keyPoints = (
    clauses.length >= 3
      ? clauses.slice(0, 5)
      : [
          primary.question.question,
          ...details
            .slice(1, 4)
            .flatMap((d) => d.answer?.shortAnswer.keyPoints.slice(0, 1) ?? [d.question.question]),
        ]
  ).slice(0, 5);

  while (keyPoints.length < 3) {
    keyPoints.push(`Topic area: ${primary.topic.name}`);
  }

  const relatedPublished = details.find((d) => d.answer);
  const synthesizedParagraphParts = [
    `In ${primary.topic.name}, this question targets: ${primary.question.question}`,
    cleanMust
      ? `In an interview, be sure to explain these core mechanics: ${cleanMust}.`
      : `Focus on the core runtime behavior, trade-offs, and practical usage in ${primary.topic.name}.`,
    relatedPublished?.answer
      ? `Closely related concept (${relatedPublished.question.id}): ${relatedPublished.answer.shortAnswer.answer}`
      : null,
  ].filter(Boolean);

  const oneLiner =
    clauses[0] && clauses[0].length >= 12
      ? clauses[0].slice(0, 190)
      : `${primary.question.question} (${primary.topic.name})`.slice(0, 190);

  return {
    mode: 'offline-synthesized',
    intent: isJava ? 'java_interview' : 'off_topic',
    matchedId: primary.question.id,
    matchedSlug: primary.question.slug,
    matchedTitle: primary.question.question,
    topicName: primary.topic.name,
    groundedAnswer: synthesizedParagraphParts.join(' '),
    generatedShort: {
      oneLiner,
      answer: synthesizedParagraphParts.join(' '),
      keyPoints,
    },
    deepDive: relatedPublished ? buildDeepDive(relatedPublished) : null,
    relatedQuestions: hits.slice(0, 5).map((h) => ({
      id: h.id,
      slug: h.slug,
      question: h.question,
      topicName: h.topicName,
      status: h.status,
      oneLiner: h.oneLiner ?? (h.id === primaryHit?.id ? oneLiner : null),
    })),
    needsReviewDraft: true,
  };
}

/**
 * Answer a user's Java/Spring interview question completely offline using the
 * curated question bank, deep-dive answers, follow-ups, code examples, and diagrams.
 */
export async function answerOfflineQuestion(
  query: string
): Promise<OfflineAskResponse> {
  const hits = await searchQuestions(query);
  const topPublished = hits.find((h) => h.status === 'published');
  const topAny = hits[0];

  // Hydrate top candidates in relevance order, plus topPublished if outside top 4
  const candidateIds = [
    ...hits.slice(0, 4).map((h) => h.id),
    ...(topPublished ? [topPublished.id] : []),
  ];
  const uniqueIds = [...new Set(candidateIds)].slice(0, 5);

  const hydrated = (
    await Promise.all(uniqueIds.map((id) => getQuestionDetailUncached(id)))
  ).filter((d): d is QuestionDetail => Boolean(d));

  // Prefer a published match only if it's the top hit or very close in relevance
  const publishedBeatsPending =
    topPublished &&
    (!topAny ||
      topAny.status === 'published' ||
      topPublished.rank >= topAny.rank - 1.5);

  const bestPublished = publishedBeatsPending
    ? hydrated.find((d) => d.answer && d.question.id === topPublished.id)
    : undefined;

  if (bestPublished?.answer) {
    const followUpHit = findBestFollowUpMatch(query, bestPublished);
    const spokenAnswer = followUpHit
      ? `${followUpHit.answer} (From ${bestPublished.question.id}: ${bestPublished.answer.shortAnswer.answer})`
      : bestPublished.answer.shortAnswer.answer;

    return {
      mode: 'offline-atlas',
      intent: 'java_interview',
      matchedId: bestPublished.question.id,
      matchedSlug: bestPublished.question.slug,
      matchedTitle: bestPublished.question.question,
      topicName: bestPublished.topic.name,
      groundedAnswer: spokenAnswer,
      generatedShort: {
        oneLiner: followUpHit
          ? `${followUpHit.question} — ${bestPublished.answer.shortAnswer.oneLiner}`.slice(0, 195)
          : bestPublished.answer.shortAnswer.oneLiner,
        answer: spokenAnswer,
        keyPoints: bestPublished.answer.shortAnswer.keyPoints,
      },
      deepDive: buildDeepDive(bestPublished),
      relatedQuestions: hits
        .filter((h) => h.id !== bestPublished.question.id)
        .slice(0, 4)
        .map((h) => ({
          id: h.id,
          slug: h.slug,
          question: h.question,
          topicName: h.topicName,
          status: h.status,
          oneLiner: h.oneLiner,
        })),
      needsReviewDraft: false,
    };
  }

  return synthesizeFromBankMatches(query, hydrated, hits);
}
