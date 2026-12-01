import { describe, expect, it } from 'vitest';
import type { DiagramSpec } from '@/lib/schema';
import { lintDiagram } from './lint';

const baseFlow: DiagramSpec = {
  version: 1,
  id: 'valid-flow',
  kind: 'flow',
  title: 'Sample Valid Flow',
  direction: 'LR',
  groups: [{ id: 'g1', label: 'Core', tone: 'compute' }],
  nodes: [
    { id: 'n1', label: 'Input', group: 'g1' },
    { id: 'n2', label: 'Process', group: 'g1' },
    { id: 'n3', label: 'Output', group: 'g1' },
  ],
  edges: [
    { id: 'e1', from: 'n1', to: 'n2', label: 'read' },
    { id: 'e2', from: 'n2', to: 'n3', label: 'emit' },
  ],
  steps: [
    { id: 's1', title: 'Step 1', narration: 'Read input', highlight: ['n1'] },
    { id: 's2', title: 'Step 2', narration: 'Process', highlight: ['n2', 'e1'] },
    { id: 's3', title: 'Step 3', narration: 'Emit output', highlight: ['n3', 'e2'] },
  ],
};

describe('lintDiagram', () => {
  it('accepts a valid flow diagram', () => {
    const res = lintDiagram(baseFlow);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('rejects duplicate ids', () => {
    const spec: DiagramSpec = {
      ...baseFlow,
      nodes: [...baseFlow.nodes!, { id: 'n1', label: 'Dup' }],
    };
    const res = lintDiagram(spec);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'DUPLICATE_ID')).toBe(true);
  });

  it('rejects unresolved from/to/group/highlight references', () => {
    const spec: DiagramSpec = {
      ...baseFlow,
      nodes: [
        { id: 'n1', label: 'A', group: 'missing-group' },
        { id: 'n2', label: 'B' },
        { id: 'n3', label: 'C' },
      ],
      edges: [
        { id: 'e1', from: 'n1', to: 'missing-node' },
        { id: 'e2', from: 'n2', to: 'n3' },
      ],
      steps: [
        { id: 's1', title: 'S1', narration: 'N1', highlight: ['n1', 'missing-hl'] },
        { id: 's2', title: 'S2', narration: 'N2', highlight: ['n2', 'e1'] },
        { id: 's3', title: 'S3', narration: 'N3', highlight: ['n3', 'e2'] },
      ],
    };
    const res = lintDiagram(spec);
    expect(res.valid).toBe(false);
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain('UNRESOLVED_NODE_GROUP');
    expect(codes).toContain('UNRESOLVED_EDGE_TO');
    expect(codes).toContain('UNRESOLVED_HIGHLIGHT');
  });

  it('rejects orphan non-note nodes but allows orphan note nodes', () => {
    const withOrphan: DiagramSpec = {
      ...baseFlow,
      nodes: [...baseFlow.nodes!, { id: 'n4', label: 'Orphan' }],
      steps: [
        ...baseFlow.steps.slice(0, 2),
        { id: 's3', title: 'Step 3', narration: 'Emit', highlight: ['n3', 'n4', 'e2'] },
      ],
    };
    expect(lintDiagram(withOrphan).errors.some((e) => e.code === 'ORPHAN_NODE')).toBe(
      true
    );

    const withNote: DiagramSpec = {
      ...baseFlow,
      nodes: [...baseFlow.nodes!, { id: 'n4', label: 'Note', shape: 'note' }],
      steps: [
        ...baseFlow.steps.slice(0, 2),
        { id: 's3', title: 'Step 3', narration: 'Emit', highlight: ['n3', 'n4', 'e2'] },
      ],
    };
    expect(lintDiagram(withNote).valid).toBe(true);
  });

  it('requires every node and edge to appear in at least one step', () => {
    const spec: DiagramSpec = {
      ...baseFlow,
      steps: [
        { id: 's1', title: 'S1', narration: 'N1', highlight: ['n1'] },
        { id: 's2', title: 'S2', narration: 'N2', highlight: ['n2', 'e1'] },
        { id: 's3', title: 'S3', narration: 'N3', highlight: ['n3'] }, // e2 missing
      ],
    };
    const res = lintDiagram(spec);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'UNCOVERED_EDGE')).toBe(true);
  });

  it('restricts UML edge kinds to class diagrams', () => {
    const spec: DiagramSpec = {
      ...baseFlow,
      edges: [
        { id: 'e1', from: 'n1', to: 'n2', kind: 'inherits' },
        { id: 'e2', from: 'n2', to: 'n3' },
      ],
    };
    const res = lintDiagram(spec);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'UML_EDGE_WRONG_KIND')).toBe(true);

    const classSpec: DiagramSpec = {
      ...spec,
      kind: 'class',
    };
    expect(lintDiagram(classSpec).valid).toBe(true);
  });

  it('enforces compare lanes and per-step coverage across every lane', () => {
    const compareSpec: DiagramSpec = {
      version: 1,
      id: 'cmp-test',
      kind: 'compare',
      title: 'A vs B',
      groups: [
        { id: 'lane-a', label: 'Option A', tone: 'compute' },
        { id: 'lane-b', label: 'Option B', tone: 'success' },
      ],
      nodes: [
        { id: 'a1', label: 'A1', group: 'lane-a' },
        { id: 'a2', label: 'A2', group: 'lane-a' },
        { id: 'b1', label: 'B1', group: 'lane-b' },
        { id: 'b2', label: 'B2', group: 'lane-b' },
      ],
      edges: [
        { id: 'ea', from: 'a1', to: 'a2' },
        { id: 'eb', from: 'b1', to: 'b2' },
      ],
      steps: [
        { id: 's1', title: 'Start', narration: 'Both start', highlight: ['a1', 'b1'] },
        { id: 's2', title: 'Call', narration: 'Only A', highlight: ['ea'] }, // missing lane-b
        { id: 's3', title: 'End', narration: 'Both end', highlight: ['a2', 'b2', 'eb'] },
      ],
    };
    const res = lintDiagram(compareSpec);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'COMPARE_STEP_COVERAGE')).toBe(true);
  });

  it('validates sequence diagrams', () => {
    const seq: DiagramSpec = {
      version: 1,
      id: 'seq-test',
      kind: 'sequence',
      title: 'Sequence Test',
      participants: [
        { id: 'c', label: 'Client', shape: 'actor' },
        { id: 's', label: 'Server', shape: 'rect' },
      ],
      messages: [
        { id: 'm1', from: 'c', to: 's', label: 'GET /ping' },
        { id: 'm2', from: 's', to: 'c', label: '200 OK', reply: true },
      ],
      steps: [
        { id: 's1', title: 'Send', narration: 'Client sends request', highlight: ['c', 'm1'] },
        { id: 's2', title: 'Handle', narration: 'Server handles', highlight: ['s'] },
        { id: 's3', title: 'Reply', narration: 'Server replies', highlight: ['s', 'c', 'm2'] },
      ],
    };
    expect(lintDiagram(seq).valid).toBe(true);
  });
});
