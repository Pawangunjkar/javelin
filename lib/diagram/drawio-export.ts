import type {
  DiagramEdge,
  DiagramGroup,
  DiagramLayout,
  DiagramNode,
  DiagramSpec,
} from '@/lib/schema';
import { getToneStyle } from './theme-tokens';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function nodeShapeStyle(node: DiagramNode): string {
  const tone = getToneStyle(node.tone);
  const baseColors = `fillColor=${tone.lightFill};strokeColor=${tone.lightStroke};fontColor=${tone.lightFont};strokeWidth=1.5;`;
  switch (node.shape) {
    case 'cylinder':
      return `shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;size=12;${baseColors}`;
    case 'diamond':
      return `rhombus;whiteSpace=wrap;html=1;${baseColors}`;
    case 'circle':
      return `ellipse;whiteSpace=wrap;html=1;aspect=fixed;${baseColors}`;
    case 'start':
      return `ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=${tone.lightStroke};strokeColor=${tone.lightStroke};fontColor=#ffffff;`;
    case 'end':
      return `ellipse;shape=doubleEllipse;whiteSpace=wrap;html=1;aspect=fixed;${baseColors}`;
    case 'doc':
      return `shape=document;whiteSpace=wrap;html=1;boundedLbl=1;${baseColors}`;
    case 'actor':
      return `shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;${baseColors}`;
    case 'note':
      return `shape=note;whiteSpace=wrap;html=1;backgroundOutline=1;size=14;${baseColors}`;
    case 'stack':
      return `shape=process;whiteSpace=wrap;html=1;backgroundOutline=1;rounded=1;${baseColors}`;
    case 'class':
      return `swimlane;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize=28;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;whiteSpace=wrap;html=1;${baseColors}`;
    case 'rect':
      return `rounded=0;whiteSpace=wrap;html=1;${baseColors}`;
    case 'rounded':
    default:
      return `rounded=1;arcSize=12;whiteSpace=wrap;html=1;${baseColors}`;
  }
}

function edgeStyle(edge: DiagramEdge): string {
  const parts = [
    'edgeStyle=orthogonalEdgeStyle',
    'rounded=1',
    'orthogonalLoop=1',
    'jettySize=auto',
    'html=1',
    'strokeWidth=1.5',
    'strokeColor=#475569',
    'fontColor=#1e293b',
  ];

  if (edge.style === 'dashed') parts.push('dashed=1');
  if (edge.style === 'dotted') parts.push('dashed=1;dashPattern=2 3');

  if (edge.kind === 'inherits') {
    parts.push('endArrow=block;endFill=0');
  } else if (edge.kind === 'implements') {
    parts.push('dashed=1;endArrow=block;endFill=0');
  } else if (edge.kind === 'composition') {
    parts.push('startArrow=diamondThin;startFill=1;endArrow=classic;endFill=1');
  } else if (edge.kind === 'aggregation') {
    parts.push('startArrow=diamondThin;startFill=0;endArrow=classic;endFill=1');
  } else if (edge.arrow === 'both') {
    parts.push('startArrow=classic;startFill=1;endArrow=classic;endFill=1');
  } else if (edge.arrow === 'none') {
    parts.push('endArrow=none');
  } else {
    parts.push('endArrow=classic;endFill=1');
  }

  return `${parts.join(';')};`;
}

function groupStyle(group: DiagramGroup): string {
  const tone = getToneStyle(group.tone);
  return `swimlane;startSize=28;rounded=1;arcSize=8;fillColor=${tone.lightFill};strokeColor=${tone.lightStroke};fontColor=${tone.lightFont};fontStyle=1;strokeWidth=1.5;dashed=0;html=1;`;
}

function buildNodeLabel(node: DiagramNode): string {
  if (node.shape === 'class' && node.classBody) {
    const stereo = node.classBody.stereotype ? `&lt;&lt;${escapeXml(node.classBody.stereotype)}&gt;&gt;&lt;br/&gt;` : '';
    const fields = (node.classBody.fields ?? []).map(escapeXml).join('&lt;br/&gt;');
    const methods = (node.classBody.methods ?? []).map(escapeXml).join('&lt;br/&gt;');
    const sections = [
      `${stereo}<b>${escapeXml(node.label)}</b>`,
      fields ? `---<br/>${fields}` : '',
      methods ? `---<br/>${methods}` : '',
    ].filter(Boolean);
    return sections.join('&lt;br/&gt;');
  }
  if (node.sublabel) {
    return `<b>${escapeXml(node.label)}</b>&lt;br/&gt;&lt;font style=&quot;font-size:10px;color:#475569&quot;&gt;${escapeXml(node.sublabel)}&lt;/font&gt;`;
  }
  return `<b>${escapeXml(node.label)}</b>`;
}

export function exportToDrawioXml(
  spec: DiagramSpec,
  layout?: DiagramLayout
): string {
  const cells: string[] = [];

  if (spec.kind === 'sequence') {
    const participants = spec.participants ?? [];
    const messages = spec.messages ?? [];
    const colWidth = 170;
    const startX = 40;
    const headerY = 30;
    const headerH = 44;
    const msgGap = 54;
    const lifelineEndY = headerY + headerH + messages.length * msgGap + 40;

    const participantX = new Map<string, number>();

    participants.forEach((p, idx) => {
      const x = startX + idx * colWidth;
      const centerX = x + 65;
      participantX.set(p.id, centerX);
      const tone = getToneStyle(p.tone);
      const shape = p.shape === 'actor' ? 'shape=umlActor;' : 'rounded=1;';
      cells.push(
        `<mxCell id="p-${escapeXml(p.id)}" value="${escapeXml(p.label)}" style="${shape}whiteSpace=wrap;html=1;fillColor=${tone.lightFill};strokeColor=${tone.lightStroke};fontColor=${tone.lightFont};fontStyle=1;strokeWidth=1.5;" vertex="1" parent="1"><mxGeometry x="${x}" y="${headerY}" width="130" height="${headerH}" as="geometry"/></mxCell>`
      );
      cells.push(
        `<mxCell id="ll-${escapeXml(p.id)}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=#94a3b8;strokeWidth=1.2;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${centerX}" y="${headerY + headerH}" as="sourcePoint"/><mxPoint x="${centerX}" y="${lifelineEndY}" as="targetPoint"/></mxGeometry></mxCell>`
      );
    });

    messages.forEach((m, idx) => {
      const y = headerY + headerH + 36 + idx * msgGap;
      const fromX = participantX.get(m.from) ?? 100;
      const toX = participantX.get(m.to) ?? 260;
      const dashed = m.reply ? 'dashed=1;' : '';
      const arrow = m.async ? 'endArrow=open;endFill=0;' : 'endArrow=classic;endFill=1;';
      cells.push(
        `<mxCell id="m-${escapeXml(m.id)}" value="${escapeXml(m.label)}" style="html=1;verticalAlign=bottom;${dashed}${arrow}strokeWidth=1.5;strokeColor=#334155;fontColor=#0f172a;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${fromX}" y="${y}" as="sourcePoint"/><mxPoint x="${toX}" y="${y}" as="targetPoint"/></mxGeometry></mxCell>`
      );
    });
  } else {
    const groups = spec.groups ?? [];
    const nodes = spec.nodes ?? [];
    const edges = spec.edges ?? [];

    const groupPositions = layout?.groups ?? {};
    const nodePositions = layout?.nodes ?? {};

    // Render groups first
    groups.forEach((g, idx) => {
      const pos = groupPositions[g.id] ?? {
        x: 40 + idx * 280,
        y: 40,
        width: 240,
        height: 220,
      };
      const parentCell = g.parent ? `grp-${escapeXml(g.parent)}` : '1';
      cells.push(
        `<mxCell id="grp-${escapeXml(g.id)}" value="${escapeXml(g.label)}" style="${groupStyle(g)}" vertex="1" parent="${parentCell}"><mxGeometry x="${Math.round(pos.x)}" y="${Math.round(pos.y)}" width="${Math.round(pos.width)}" height="${Math.round(pos.height)}" as="geometry"/></mxCell>`
      );
    });

    // Render nodes
    nodes.forEach((n, idx) => {
      const pos = nodePositions[n.id] ?? {
        x: 60 + (idx % 4) * 200,
        y: 80 + Math.floor(idx / 4) * 110,
        width: 160,
        height: 60,
      };
      const parentCell = n.group ? `grp-${escapeXml(n.group)}` : '1';
      cells.push(
        `<mxCell id="node-${escapeXml(n.id)}" value="${buildNodeLabel(n)}" style="${nodeShapeStyle(n)}" vertex="1" parent="${parentCell}"><mxGeometry x="${Math.round(pos.x)}" y="${Math.round(pos.y)}" width="${Math.round(pos.width)}" height="${Math.round(pos.height)}" as="geometry"/></mxCell>`
      );
    });

    // Render edges
    edges.forEach((e) => {
      const label = e.label ? escapeXml(e.label) : '';
      cells.push(
        `<mxCell id="edge-${escapeXml(e.id)}" value="${label}" style="${edgeStyle(e)}" edge="1" parent="1" source="node-${escapeXml(e.from)}" target="node-${escapeXml(e.to)}"><mxGeometry relative="1" as="geometry"/></mxCell>`
      );
    });
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="javelin" modified="${new Date().toISOString()}" agent="Javelin JDiagram v1" version="24.0.0">
  <diagram id="${escapeXml(spec.id)}" name="${escapeXml(spec.title)}">
    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1400" pageHeight="900" math="0" shadow="0">
      <root>
        <mxCell id="0"/>
        <mxCell id="1" parent="0"/>
        ${cells.join('\n        ')}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
}
