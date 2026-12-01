import { END, START, StateGraph } from '@langchain/langgraph';
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import {
  assembleNode,
  designDiagramsNode,
  humanGateNode,
  layoutDiagramsNode,
  markNeedsReviewNode,
  normalizeQuestionNode,
  persistNode,
  planAnswerNode,
  reviewNode,
  reviseNode,
  validateNode,
  writeCodeNode,
  writeDeepNode,
  writeShortNode,
} from './nodes/factory-nodes';
import { FactoryStateAnnotation, type FactoryState } from './state';

function routeAfterReview(state: FactoryState): string {
  const scores = state.review?.scores;
  const minScore = scores
    ? Math.min(
        scores.technicalAccuracy,
        scores.interviewUsefulness,
        scores.completeness,
        scores.diagramFidelity,
        scores.codeQuality,
        scores.correctionQuality
      )
    : 0;

  const hasErrors = state.lintErrors.length > 0 || state.errors.length > 0;
  const passed = Boolean(state.review?.passed) && !hasErrors && minScore >= 8;

  if (passed) {
    return 'layoutDiagrams';
  }
  if (state.attempts < 3) {
    return 'revise';
  }
  return 'markNeedsReview';
}

export async function buildFactoryGraph(checkpointer?: PostgresSaver) {
  const builder = new StateGraph(FactoryStateAnnotation)
    .addNode('normalizeQuestion', normalizeQuestionNode)
    .addNode('planAnswer', planAnswerNode)
    .addNode('writeShort', writeShortNode)
    .addNode('writeDeep', writeDeepNode)
    .addNode('writeCode', writeCodeNode)
    .addNode('designDiagrams', designDiagramsNode)
    .addNode('assemble', assembleNode)
    .addNode('validate', validateNode)
    .addNode('review', reviewNode)
    .addNode('revise', reviseNode)
    .addNode('markNeedsReview', markNeedsReviewNode)
    .addNode('layoutDiagrams', layoutDiagramsNode)
    .addNode('humanGate', humanGateNode)
    .addNode('persist', persistNode)

    .addEdge(START, 'normalizeQuestion')
    .addEdge('normalizeQuestion', 'planAnswer')
    // Parallel fan-out after planAnswer
    .addEdge('planAnswer', 'writeShort')
    .addEdge('planAnswer', 'writeDeep')
    .addEdge('planAnswer', 'writeCode')
    .addEdge('planAnswer', 'designDiagrams')
    // Barrier join into assemble
    .addEdge(
      ['writeShort', 'writeDeep', 'writeCode', 'designDiagrams'],
      'assemble'
    )
    .addEdge('assemble', 'validate')
    .addEdge('validate', 'review')
    .addConditionalEdges('review', routeAfterReview, {
      revise: 'revise',
      markNeedsReview: 'markNeedsReview',
      layoutDiagrams: 'layoutDiagrams',
    })
    .addEdge('revise', 'validate')
    .addEdge('markNeedsReview', 'persist')
    .addEdge('layoutDiagrams', 'humanGate')
    .addEdge('humanGate', 'persist')
    .addEdge('persist', END);

  return builder.compile({ checkpointer });
}

export async function createPostgresCheckpointer(): Promise<PostgresSaver> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required for PostgresSaver checkpointer');
  }
  const saver = PostgresSaver.fromConnString(url);
  await saver.setup();
  return saver;
}
