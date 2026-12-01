'use client';

import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type OnNodeDrag,
} from '@xyflow/react';
import type { DiagramLayout, DiagramSpec } from '@/lib/schema';
import {
  JavelinGroupNode,
  JavelinNode,
  type JavelinFlowNode,
  type JavelinGroupFlowNode,
} from './nodes/diagram-nodes';
import { JavelinEdge, type JavelinFlowEdge } from './edges/diagram-edges';

const nodeTypes = {
  javelinNode: JavelinNode,
  javelinGroup: JavelinGroupNode,
};

const edgeTypes = {
  javelinEdge: JavelinEdge,
};

type AnyFlowNode = JavelinFlowNode | JavelinGroupFlowNode;

interface FlowInnerProps {
  spec: DiagramSpec;
  layout: DiagramLayout;
  highlightedIds: Set<string>;
  hasActiveStep: boolean;
  reducedMotion: boolean;
  fitTrigger: number;
  editable?: boolean;
  onLayoutChange?: (next: DiagramLayout) => void;
}

function FlowInner({
  spec,
  layout,
  highlightedIds,
  hasActiveStep,
  reducedMotion,
  fitTrigger,
  editable = false,
  onLayoutChange,
}: FlowInnerProps) {
  const { fitView } = useReactFlow();

  useEffect(() => {
    const t = setTimeout(() => {
      void fitView({ padding: 0.14, duration: reducedMotion ? 0 : 250 });
    }, 40);
    return () => clearTimeout(t);
  }, [fitTrigger, fitView, reducedMotion, spec.id]);

  const computedNodes = useMemo<AnyFlowNode[]>(() => {
    const groupNodes: JavelinGroupFlowNode[] = (spec.groups ?? []).map((g, idx) => {
      const pos = layout.groups?.[g.id] ?? {
        x: 24 + idx * 260,
        y: 24,
        width: 220,
        height: 200,
      };
      const isHighlighted = hasActiveStep && highlightedIds.has(g.id);
      const hasAnyChildHighlighted =
        hasActiveStep &&
        ((spec.nodes ?? []).some(
          (n) => n.group === g.id && highlightedIds.has(n.id)
        ) ||
          (spec.groups ?? []).some(
            (cg) => cg.parent === g.id && highlightedIds.has(cg.id)
          ));

      return {
        id: g.id,
        type: 'javelinGroup',
        position: { x: pos.x, y: pos.y },
        style: { width: pos.width, height: pos.height },
        ...(pos.parentId ? { parentId: pos.parentId, extent: 'parent' as const } : {}),
        data: {
          label: g.label,
          tone: g.tone,
          isHighlighted,
          isDimmed: hasActiveStep && !isHighlighted && !hasAnyChildHighlighted,
        },
        selectable: editable,
        draggable: editable,
        zIndex: 0,
      };
    });

    const itemNodes: JavelinFlowNode[] = (spec.nodes ?? []).map((n, idx) => {
      const pos = layout.nodes[n.id] ?? {
        x: 40 + (idx % 4) * 190,
        y: 60 + Math.floor(idx / 4) * 100,
        width: 160,
        height: 58,
      };
      const isHighlighted = hasActiveStep && highlightedIds.has(n.id);

      return {
        id: n.id,
        type: 'javelinNode',
        position: { x: pos.x, y: pos.y },
        style: { width: pos.width, height: pos.height },
        ...(n.group ? { parentId: n.group, extent: 'parent' as const } : {}),
        data: {
          label: n.label,
          sublabel: n.sublabel,
          shape: n.shape,
          tone: n.tone,
          classBody: n.classBody,
          direction: spec.direction,
          isHighlighted,
          isDimmed: hasActiveStep && !isHighlighted,
        },
        selectable: editable,
        draggable: editable,
        zIndex: 10,
      };
    });

    return [...groupNodes, ...itemNodes];
  }, [spec, layout, highlightedIds, hasActiveStep, editable]);

  const [nodes, setNodes, onNodesChange] = useNodesState<AnyFlowNode>(computedNodes);

  useEffect(() => {
    setNodes(computedNodes);
  }, [computedNodes, setNodes]);

  const edges = useMemo<JavelinFlowEdge[]>(() => {
    return (spec.edges ?? []).map((e) => {
      const isHighlighted = hasActiveStep && highlightedIds.has(e.id);
      const color = isHighlighted ? '#f59e0b' : '#64748b';
      const markerEnd =
        e.arrow === 'none'
          ? undefined
          : {
              type:
                e.kind === 'inherits' || e.kind === 'implements'
                  ? MarkerType.Arrow
                  : MarkerType.ArrowClosed,
              color,
              width: 16,
              height: 16,
            };
      const markerStart =
        e.arrow === 'both'
          ? {
              type: MarkerType.ArrowClosed,
              color,
              width: 14,
              height: 14,
            }
          : undefined;

      return {
        id: e.id,
        source: e.from,
        target: e.to,
        type: 'javelinEdge',
        markerEnd,
        markerStart,
        zIndex: isHighlighted ? 20 : 5,
        data: {
          label: e.label,
          edgeStyle: e.style,
          kind: e.kind,
          isHighlighted,
          isDimmed: hasActiveStep && !isHighlighted,
          reducedMotion,
        },
      };
    });
  }, [spec.edges, highlightedIds, hasActiveStep, reducedMotion]);

  const handleNodeDragStop: OnNodeDrag<AnyFlowNode> = useCallback(
    (_event, draggedNode) => {
      if (!editable || !onLayoutChange) return;
      const nextNodes = { ...layout.nodes };
      const nextGroups = { ...(layout.groups ?? {}) };

      if (draggedNode.type === 'javelinGroup' && nextGroups[draggedNode.id]) {
        nextGroups[draggedNode.id] = {
          ...nextGroups[draggedNode.id],
          x: Math.round(draggedNode.position.x),
          y: Math.round(draggedNode.position.y),
        };
      } else if (nextNodes[draggedNode.id]) {
        nextNodes[draggedNode.id] = {
          ...nextNodes[draggedNode.id],
          x: Math.round(draggedNode.position.x),
          y: Math.round(draggedNode.position.y),
        };
      }

      onLayoutChange({
        ...layout,
        nodes: nextNodes,
        groups: Object.keys(nextGroups).length > 0 ? nextGroups : undefined,
      });
    },
    [editable, onLayoutChange, layout]
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      onNodesChange={editable ? onNodesChange : undefined}
      onNodeDragStop={editable ? handleNodeDragStop : undefined}
      nodesDraggable={editable}
      nodesConnectable={false}
      elementsSelectable={editable}
      panOnDrag
      zoomOnScroll={false}
      zoomOnPinch
      preventScrolling={false}
      fitView
      minZoom={0.35}
      maxZoom={2}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="var(--border)" />
    </ReactFlow>
  );
}

export function FlowRenderer(props: FlowInnerProps) {
  return (
    <div className="h-[380px] w-full sm:h-[440px]">
      <ReactFlowProvider>
        <FlowInner {...props} />
      </ReactFlowProvider>
    </div>
  );
}
