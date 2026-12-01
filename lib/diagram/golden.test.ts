import { readFileSync } from 'node:fs';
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
import { lintDiagram } from './lint';
import { layoutDiagram } from './layout';
import { exportToDrawioXml } from './drawio-export';

describe('Golden examples validation & diagram engine', () => {
  for (const id of ['JVM-001', 'WEB-001']) {
    it(`${id}.json passes all Zod schemas, diagram lint, elk layout, and .drawio export`, async () => {
      const file = path.resolve(process.cwd(), `content/golden/${id}.json`);
      const data = JSON.parse(readFileSync(file, 'utf-8'));

      expect(ShortAnswerSchema.parse(data.shortAnswer)).toBeTruthy();
      expect(DeepAnswerSchema.parse(data.deepAnswer)).toBeTruthy();
      expect(data.codeExamples.map((c: unknown) => CodeExampleSchema.parse(c)).length).toBeGreaterThan(0);
      expect(CompareTableSchema.parse(data.compareTable).rows.length).toBeGreaterThanOrEqual(6);
      expect(data.followUps.map((f: unknown) => FollowUpSchema.parse(f)).length).toBeGreaterThanOrEqual(3);
      expect(data.pitfalls.map((p: unknown) => PitfallSchema.parse(p)).length).toBeGreaterThan(0);
      expect(data.versionNotes.map((v: unknown) => VersionNoteSchema.parse(v)).length).toBeGreaterThan(0);
      expect(data.references.map((r: unknown) => ReferenceSchema.parse(r)).length).toBeGreaterThan(0);

      for (const rawSpec of data.diagrams) {
        const spec = DiagramSpecSchema.parse(rawSpec);
        const lint = lintDiagram(spec);
        expect(lint.errors).toEqual([]);
        expect(lint.valid).toBe(true);

        const layout = await layoutDiagram(spec);
        expect(layout.width).toBeGreaterThan(0);
        expect(layout.height).toBeGreaterThan(0);

        const xml = exportToDrawioXml(spec, layout);
        expect(xml).toContain('<mxfile');
        expect(xml).toContain(spec.id);
      }
    });
  }
});
