import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CodeExampleSchema,
  CompareTableSchema,
  DeepAnswerSchema,
  DiagramSpecSchema,
  FollowUpSchema,
  PitfallSchema,
  ReferenceSchema,
  ShortAnswerSchema,
  VersionNoteSchema,
} from '@/lib/schema';
import type { GoldenOrSnapshotEntry } from '@/lib/data/local-store';
import { compileJavaSnippets } from '@/pipeline/validators/javac-validator';
import { exportToDrawioXml } from './drawio-export';
import { layoutDiagram } from './layout';
import { lintDiagram } from './lint';

describe('Snapshot content validation across all topics', () => {
  const snapshotDir = path.resolve(process.cwd(), 'content/snapshot');
  const files = readdirSync(snapshotDir).filter((f) => f.endsWith('.json'));

  it('has snapshot entries for all remaining 14 topics', () => {
    expect(files.length).toBeGreaterThanOrEqual(14);
  });

  for (const file of files) {
    it(`${file} passes Zod schemas, diagram lint, elk layout, .drawio export, and javac --release 21`, async () => {
      const entries = JSON.parse(
        readFileSync(path.join(snapshotDir, file), 'utf-8')
      ) as GoldenOrSnapshotEntry[];

      expect(entries.length).toBeGreaterThan(0);

      for (const entry of entries) {
        expect(ShortAnswerSchema.parse(entry.shortAnswer)).toBeTruthy();
        expect(DeepAnswerSchema.parse(entry.deepAnswer)).toBeTruthy();
        expect(
          entry.codeExamples.map((c) => CodeExampleSchema.parse(c)).length
        ).toBeGreaterThan(0);
        if (entry.compareTable) {
          expect(
            CompareTableSchema.parse(entry.compareTable).rows.length
          ).toBeGreaterThanOrEqual(6);
        }
        expect(
          entry.followUps.map((f) => FollowUpSchema.parse(f)).length
        ).toBeGreaterThanOrEqual(3);
        expect(
          entry.pitfalls.map((p) => PitfallSchema.parse(p)).length
        ).toBeGreaterThan(0);
        expect(
          entry.versionNotes.map((v) => VersionNoteSchema.parse(v)).length
        ).toBeGreaterThan(0);
        expect(
          entry.references.map((r) => ReferenceSchema.parse(r)).length
        ).toBeGreaterThan(0);

        for (const rawSpec of entry.diagrams) {
          const spec = DiagramSpecSchema.parse(rawSpec);
          const lint = lintDiagram(spec);
          expect(lint.errors, `${entry.id} / ${spec.id}`).toEqual([]);
          expect(lint.valid).toBe(true);

          const layout = await layoutDiagram(spec);
          expect(layout.width).toBeGreaterThan(0);

          const xml = exportToDrawioXml(spec, layout);
          expect(xml).toContain('<mxfile');
        }

        const compileRes = await compileJavaSnippets(entry.codeExamples);
        expect(compileRes.errors, `${entry.id} javac errors`).toEqual([]);
        expect(compileRes.passed).toBe(true);
      }
    });
  }
});
