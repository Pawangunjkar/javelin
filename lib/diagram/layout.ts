import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js';
import type {
  DiagramGroup,
  DiagramLayout,
  DiagramNode,
  DiagramSpec,
  NodePosition,
} from '@/lib/schema';

const elk = new ELK();

function estimateNodeSize(node: DiagramNode): { width: number; height: number } {
  if (node.shape === 'start' || node.shape === 'end') {
    return { width: 44, height: 44 };
  }
  if (node.shape === 'circle') {
    return { width: 88, height: 88 };
  }
  if (node.shape === 'diamond') {
    const w = Math.max(132, Math.min(200, node.label.length * 8 + 48));
    return { width: w, height: 86 };
  }
  if (node.shape === 'class' && node.classBody) {
    const lines = [
      node.label,
      node.classBody.stereotype ? `<<${node.classBody.stereotype}>>` : '',
      ...(node.classBody.fields ?? []),
      ...(node.classBody.methods ?? []),
    ].filter(Boolean);
    const maxLen = Math.max(...lines.map((l) => l.length), 14);
    const width = Math.max(185, Math.min(290, maxLen * 7.4 + 32));
    const fieldCount = node.classBody.fields?.length ?? 0;
    const methodCount = node.classBody.methods?.length ?? 0;
    const height =
      46 +
      (node.classBody.stereotype ? 16 : 0) +
      Math.max(1, fieldCount) * 18 +
      Math.max(1, methodCount) * 18 +
      24;
    return { width, height };
  }

  const labelLen = node.label.length;
  const subLen = node.sublabel?.length ?? 0;
  const width = Math.max(148, Math.min(235, Math.max(labelLen * 8.2, subLen * 6.3) + 36));
  const height = node.sublabel ? 66 : 48;
  return { width: Math.round(width), height };
}

export async function layoutDiagram(spec: DiagramSpec): Promise<DiagramLayout> {
  if (spec.kind === 'sequence') {
    const participants = spec.participants ?? [];
    const messages = spec.messages ?? [];
    const colGap = 180;
    const marginX = 40;
    const nodes: Record<string, NodePosition> = {};
    participants.forEach((p, idx) => {
      nodes[p.id] = {
        x: marginX + idx * colGap,
        y: 28,
        width: 140,
        height: 48,
      };
    });
    const width = Math.max(640, marginX * 2 + Math.max(1, participants.length) * colGap - 40);
    const height = Math.max(320, 140 + messages.length * 56);
    return { nodes, width, height };
  }

  const groups = spec.groups ?? [];
  const nodes = spec.nodes ?? [];
  const edges = spec.edges ?? [];
  const direction = spec.direction === 'TB' ? 'DOWN' : 'RIGHT';

  const groupMap = new Map<string, DiagramGroup>(groups.map((g) => [g.id, g]));
  const childGroupsByParent = new Map<string, DiagramGroup[]>();
  const topGroups: DiagramGroup[] = [];

  for (const g of groups) {
    if (g.parent && groupMap.has(g.parent)) {
      const arr = childGroupsByParent.get(g.parent) ?? [];
      arr.push(g);
      childGroupsByParent.set(g.parent, arr);
    } else {
      topGroups.push(g);
    }
  }

  const nodesByGroup = new Map<string, DiagramNode[]>();
  const ungroupedNodes: DiagramNode[] = [];

  for (const n of nodes) {
    if (n.group && groupMap.has(n.group)) {
      const arr = nodesByGroup.get(n.group) ?? [];
      arr.push(n);
      nodesByGroup.set(n.group, arr);
    } else {
      ungroupedNodes.push(n);
    }
  }

  const buildGroupElkNode = (group: DiagramGroup): ElkNode => {
    const nestedGroups = (childGroupsByParent.get(group.id) ?? []).map(buildGroupElkNode);
    const childNodes: ElkNode[] = (nodesByGroup.get(group.id) ?? []).map((n) => {
      const { width, height } = estimateNodeSize(n);
      return {
        id: n.id,
        width,
        height,
      };
    });

    return {
      id: group.id,
      layoutOptions: {
        'elk.padding': '[top=46,left=22,bottom=22,right=22]',
        'elk.spacing.nodeNode': '26',
        'elk.layered.spacing.nodeNodeBetweenLayers': '42',
        'elk.direction': direction,
      },
      children: [...nestedGroups, ...childNodes],
    };
  };

  const rootChildren: ElkNode[] = [
    ...topGroups.map(buildGroupElkNode),
    ...ungroupedNodes.map((n) => {
      const { width, height } = estimateNodeSize(n);
      return { id: n.id, width, height };
    }),
  ];

  const elkEdges: ElkExtendedEdge[] = edges.map((e) => ({
    id: e.id,
    sources: [e.from],
    targets: [e.to],
  }));

  const rootGraph: ElkNode = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': direction,
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.spacing.nodeNode': '32',
      'elk.layered.spacing.nodeNodeBetweenLayers': '56',
      'elk.spacing.edgeNode': '24',
      'elk.padding': '[top=24,left=24,bottom=24,right=24]',
    },
    children: rootChildren,
    edges: elkEdges,
  };

  const laidOut = await elk.layout(rootGraph);

  const nodePositions: Record<string, NodePosition> = {};
  const groupPositions: Record<string, NodePosition> = {};
  const groupIdSet = new Set(groups.map((g) => g.id));

  const collect = (elkNode: ElkNode, parentId?: string) => {
    if (elkNode.id !== 'root') {
      const pos: NodePosition = {
        x: Math.round(elkNode.x ?? 0),
        y: Math.round(elkNode.y ?? 0),
        width: Math.round(elkNode.width ?? 160),
        height: Math.round(elkNode.height ?? 60),
        ...(parentId ? { parentId } : {}),
      };
      if (groupIdSet.has(elkNode.id)) {
        groupPositions[elkNode.id] = pos;
      } else {
        nodePositions[elkNode.id] = pos;
      }
    }

    for (const child of elkNode.children ?? []) {
      collect(child, elkNode.id === 'root' ? undefined : elkNode.id);
    }
  };

  collect(laidOut);

  return {
    nodes: nodePositions,
    groups: Object.keys(groupPositions).length > 0 ? groupPositions : undefined,
    width: Math.round(laidOut.width ?? 900),
    height: Math.round(laidOut.height ?? 520),
  };
}
