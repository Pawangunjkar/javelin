import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parseQuestionBank } from '@/lib/bank/parser';
import { layoutDiagram } from '@/lib/diagram/layout';
import type {
  CodeExample,
  CompareTable,
  DeepAnswer,
  DiagramLayout,
  DiagramSpec,
  FollowUp,
  GeneratedBy,
  Pitfall,
  Reference,
  ReviewResult,
  ShortAnswer,
  Topic,
  VersionNote,
} from '@/lib/schema';
import type { Frequency, Level, QuestionStatus } from '@/lib/schema';

export interface GoldenOrSnapshotEntry {
  id: string;
  topicId: string;
  slug: string;
  originalText: string;
  question: string;
  correctionNote: string | null;
  aliases: string[];
  level: Level;
  frequency: Frequency;
  fromRealInterview: boolean;
  sourceTags: string[];
  shortAnswer: ShortAnswer;
  deepAnswer: DeepAnswer;
  codeExamples: CodeExample[];
  compareTable: CompareTable | null;
  followUps: FollowUp[];
  pitfalls: Pitfall[];
  versionNotes: VersionNote[];
  references: Reference[];
  diagrams: DiagramSpec[];
  review?: ReviewResult;
  generatedBy?: GeneratedBy;
  humanReviewed?: boolean;
}

export interface HydratedDiagram {
  id: string;
  questionId: string;
  sortOrder: number;
  kind: string;
  title: string;
  spec: DiagramSpec;
  layout: DiagramLayout;
}

export interface LocalDataset {
  topics: Topic[];
  questions: Array<{
    id: string;
    topicId: string;
    slug: string;
    originalText: string;
    question: string;
    correctionNote: string | null;
    aliases: string[];
    level: Level;
    frequency: Frequency;
    fromRealInterview: boolean;
    sourceTags: string[];
    diagramHints: string[];
    mustCover: string | null;
    status: QuestionStatus;
    contentHash: string;
  }>;
  answers: Map<string, GoldenOrSnapshotEntry>;
  diagrams: Map<string, HydratedDiagram[]>;
}

let cachedLocalData: Promise<LocalDataset> | null = null;

function loadJsonDir(dirPath: string): GoldenOrSnapshotEntry[] {
  if (!existsSync(dirPath)) return [];
  const entries: GoldenOrSnapshotEntry[] = [];
  for (const file of readdirSync(dirPath)) {
    if (!file.endsWith('.json')) continue;
    try {
      const raw = readFileSync(path.join(dirPath, file), 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        entries.push(...parsed);
      } else if (parsed && typeof parsed === 'object' && parsed.id) {
        entries.push(parsed);
      }
    } catch {
      // ignore malformed file
    }
  }
  return entries;
}

export async function getLocalDataset(): Promise<LocalDataset> {
  if (cachedLocalData) return cachedLocalData;

  cachedLocalData = (async () => {
    const bankPath = path.resolve(process.cwd(), 'content/question-bank.md');
    const markdown = readFileSync(bankPath, 'utf-8');
    const { topics, rows } = parseQuestionBank(markdown);

    const snapshotItems = loadJsonDir(
      path.resolve(process.cwd(), 'content/snapshot')
    );
    const goldenItems = loadJsonDir(
      path.resolve(process.cwd(), 'content/golden')
    );

    const answerMap = new Map<string, GoldenOrSnapshotEntry>();
    for (const item of [...snapshotItems, ...goldenItems]) {
      answerMap.set(item.id, item);
    }

    const diagramsMap = new Map<string, HydratedDiagram[]>();
    for (const [qId, entry] of answerMap.entries()) {
      const hydrated: HydratedDiagram[] = [];
      for (let idx = 0; idx < (entry.diagrams ?? []).length; idx++) {
        const spec = entry.diagrams[idx];
        const layout = await layoutDiagram(spec);
        hydrated.push({
          id: `${qId}:${spec.id}`,
          questionId: qId,
          sortOrder: idx,
          kind: spec.kind,
          title: spec.title,
          spec,
          layout,
        });
      }
      diagramsMap.set(qId, hydrated);
    }

    const questions = rows.map((row) => {
      const ans = answerMap.get(row.id);
      return {
        id: row.id,
        topicId: row.topicId,
        slug: ans?.slug ?? row.slug,
        originalText: row.originalText,
        question: ans?.question ?? row.originalText,
        correctionNote: ans?.correctionNote ?? null,
        aliases: ans?.aliases ?? [],
        level: row.level,
        frequency: row.frequency,
        fromRealInterview: row.fromRealInterview,
        sourceTags: row.sourceTags,
        diagramHints: row.diagramHints,
        mustCover: row.mustCover,
        status: (ans ? 'published' : 'pending') as QuestionStatus,
        contentHash: row.contentHash,
      };
    });

    return {
      topics,
      questions,
      answers: answerMap,
      diagrams: diagramsMap,
    };
  })();

  return cachedLocalData;
}
