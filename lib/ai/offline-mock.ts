import type { QuestionDetail } from '@/lib/db/queries';
import { extractMeaningfulTokens, textCoversConcept } from './offline-search';

export interface OfflineMockEvaluation {
  mode: 'offline-rubric' | 'ai-rubric';
  score: number;
  coveredKeyPoints: string[];
  missedKeyPoints: string[];
  feedback: string;
  followUpQuestion: string;
  followUpAnswer: string | null;
  referenceAnswer: string;
  oneLiner: string;
}

const DEPTH_SIGNAL_REGEX =
  /\b(o\(1\)|o\(log n\)|o\(n\)|because|whereas|however|instead|internally|under the hood|trade-off|tradeoff|since java|java \d+|example|for instance|throws|rollback|memory|thread|lock|proxy|index|heap|stack|volatile|cas|bytecode)\b/i;

/**
 * Evaluate a candidate's interview answer locally without any LLM or API key.
 * Checks keyPoint & mustCover coverage, depth signals, potential misconceptions,
 * and selects a realistic follow-up question with a model answer.
 */
export function evaluateOfflineMockAnswer(
  detail: QuestionDetail,
  userAnswer: string
): OfflineMockEvaluation {
  const answer = detail.answer;
  if (!answer) {
    throw new Error('Question answer is required for mock evaluation');
  }

  const trimmed = userAnswer.trim();
  const keyPoints = answer.shortAnswer.keyPoints;
  const coveredKeyPoints: string[] = [];
  const missedKeyPoints: string[] = [];

  for (const kp of keyPoints) {
    if (textCoversConcept(trimmed, kp)) {
      coveredKeyPoints.push(kp);
    } else {
      missedKeyPoints.push(kp);
    }
  }

  // Also check mustCover clauses if available
  const mustClauses = (detail.question.mustCover ?? '')
    .replace(/\b(Must|Fix):\s*/gi, '')
    .split(/[.;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 6);

  let mustMatched = 0;
  for (const clause of mustClauses) {
    if (textCoversConcept(trimmed, clause)) {
      mustMatched++;
    }
  }

  const keyPointRatio =
    keyPoints.length > 0 ? coveredKeyPoints.length / keyPoints.length : 0;
  const mustRatio =
    mustClauses.length > 0 ? mustMatched / mustClauses.length : keyPointRatio;
  const combinedCoverage =
    mustClauses.length > 0 ? keyPointRatio * 0.7 + mustRatio * 0.3 : keyPointRatio;

  const words = extractMeaningfulTokens(trimmed);
  const depthMatches = trimmed.match(new RegExp(DEPTH_SIGNAL_REGEX.source, 'gi')) ?? [];
  const depthBonus =
    Math.min(1.5, depthMatches.length * 0.4) +
    (words.length >= 18 ? 0.8 : words.length >= 10 ? 0.4 : 0);

  // Check if answer is super short or empty of concepts
  let rawScore = combinedCoverage * 7.7 + depthBonus;
  if (words.length < 5 && coveredKeyPoints.length === 0) {
    rawScore = Math.min(rawScore, 1);
  }
  const score = Math.max(0, Math.min(10, Math.round(rawScore * 10) / 10));

  // Build natural, conversational interviewer feedback
  const feedbackParts: string[] = [];
  if (score >= 8) {
    feedbackParts.push(
      `Strong, interview-ready answer. You clearly hit ${coveredKeyPoints.length} of ${keyPoints.length} core points (${coveredKeyPoints.slice(0, 3).join('; ')}).`
    );
  } else if (score >= 5) {
    feedbackParts.push(
      `Solid foundation — you covered ${coveredKeyPoints.length} of ${keyPoints.length} expected points${coveredKeyPoints.length ? ` (${coveredKeyPoints.join('; ')})` : ''}.`
    );
  } else if (coveredKeyPoints.length > 0) {
    feedbackParts.push(
      `You touched on ${coveredKeyPoints.join('; ')}, which is a good start, but an interviewer will expect a deeper walkthrough of the underlying mechanism.`
    );
  } else {
    feedbackParts.push(
      `Your answer didn't explicitly hit the core mechanisms interviewers listen for on this question.`
    );
  }

  if (missedKeyPoints.length > 0) {
    feedbackParts.push(
      `To elevate this to a senior-level 60-second response, explicitly mention: ${missedKeyPoints.join('; ')}.`
    );
  }

  if (words.length < 15) {
    feedbackParts.push(
      `Try expanding with a concrete Java/Spring example or trade-off (aim for 4–6 crisp sentences, ~45–60 seconds spoken).`
    );
  } else if (depthMatches.length === 0) {
    feedbackParts.push(
      `Add why it behaves this way under the hood or a real production pitfall to make the answer stand out.`
    );
  }

  const firstPitfall = answer.pitfalls[0];
  if (firstPitfall && missedKeyPoints.length > 0) {
    feedbackParts.push(`Watch out for a common trap: ${firstPitfall.title}.`);
  }

  // Pick a follow-up related to missed points if possible
  const followUps = answer.followUps ?? [];
  let chosenFollowUp = followUps[0] ?? null;
  if (followUps.length > 1 && missedKeyPoints.length > 0) {
    const missedText = missedKeyPoints.join(' ');
    const matchedFollowUp = followUps.find((f) =>
      textCoversConcept(f.question + ' ' + f.answer, missedText)
    );
    if (matchedFollowUp) chosenFollowUp = matchedFollowUp;
  }

  return {
    mode: 'offline-rubric',
    score,
    coveredKeyPoints,
    missedKeyPoints,
    feedback: feedbackParts.join(' '),
    followUpQuestion:
      chosenFollowUp?.question ??
      `Can you give a concrete production example or edge case for ${detail.question.question}?`,
    followUpAnswer: chosenFollowUp?.answer ?? null,
    referenceAnswer: answer.shortAnswer.answer,
    oneLiner: answer.shortAnswer.oneLiner,
  };
}
