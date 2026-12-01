import { DiagramSpecSchema, type DiagramSpec } from '@/lib/schema';

export interface LintError {
  code: string;
  message: string;
}

export interface LintResult {
  valid: boolean;
  errors: LintError[];
}

const UML_EDGE_KINDS = new Set([
  'inherits',
  'implements',
  'composition',
  'aggregation',
]);

export function lintDiagram(spec: DiagramSpec): LintResult {
  const errors: LintError[] = [];
  const push = (code: string, message: string) => errors.push({ code, message });

  // Basic schema validation
  const parsed = DiagramSpecSchema.safeParse(spec);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      push('SCHEMA_INVALID', `${issue.path.join('.')}: ${issue.message}`);
    }
    return { valid: false, errors };
  }

  // Length checks (explicitly double-checked even if passed directly as TS object)
  if (spec.title.length > 60) {
    push('TITLE_TOO_LONG', `Title "${spec.title}" exceeds 60 chars`);
  }
  if (spec.steps.length < 3 || spec.steps.length > 10) {
    push('STEP_COUNT', `Steps must be 3–10 (got ${spec.steps.length})`);
  }

  // Duplicate ID checks across all entities
  const seenIds = new Set<string>();
  const registerId = (id: string, kind: string) => {
    if (seenIds.has(id)) {
      push('DUPLICATE_ID', `Duplicate id "${id}" (${kind})`);
    }
    seenIds.add(id);
  };

  const groups = spec.groups ?? [];
  const nodes = spec.nodes ?? [];
  const edges = spec.edges ?? [];
  const participants = spec.participants ?? [];
  const messages = spec.messages ?? [];

  for (const g of groups) registerId(g.id, 'group');
  for (const n of nodes) registerId(n.id, 'node');
  for (const e of edges) registerId(e.id, 'edge');
  for (const p of participants) registerId(p.id, 'participant');
  for (const m of messages) registerId(m.id, 'message');

  const stepIds = new Set<string>();
  for (const s of spec.steps) {
    if (stepIds.has(s.id)) {
      push('DUPLICATE_STEP_ID', `Duplicate step id "${s.id}"`);
    }
    stepIds.add(s.id);
    if (s.title.length > 40) {
      push('STEP_TITLE_TOO_LONG', `Step "${s.id}" title exceeds 40 chars`);
    }
    if (s.narration.length > 220) {
      push(
        'STEP_NARRATION_TOO_LONG',
        `Step "${s.id}" narration exceeds 220 chars`
      );
    }
  }

  const groupIds = new Set(groups.map((g) => g.id));
  const nodeIds = new Set(nodes.map((n) => n.id));
  const edgeIds = new Set(edges.map((e) => e.id));
  const participantIds = new Set(participants.map((p) => p.id));
  const messageIds = new Set(messages.map((m) => m.id));

  // Group parent resolution
  for (const g of groups) {
    if (g.parent && !groupIds.has(g.parent)) {
      push('UNRESOLVED_GROUP_PARENT', `Group "${g.id}" parent "${g.parent}" not found`);
    }
    if (g.parent === g.id) {
      push('SELF_PARENT_GROUP', `Group "${g.id}" cannot be its own parent`);
    }
  }

  if (spec.kind === 'sequence') {
    if (participants.length < 2 || participants.length > 8) {
      push(
        'PARTICIPANT_COUNT',
        `Sequence diagrams require 2–8 participants (got ${participants.length})`
      );
    }
    if (messages.length < 1 || messages.length > 16) {
      push(
        'MESSAGE_COUNT',
        `Sequence diagrams require 1–16 messages (got ${messages.length})`
      );
    }
    for (const m of messages) {
      if (!participantIds.has(m.from)) {
        push('UNRESOLVED_MESSAGE_FROM', `Message "${m.id}" from "${m.from}" not found`);
      }
      if (!participantIds.has(m.to)) {
        push('UNRESOLVED_MESSAGE_TO', `Message "${m.id}" to "${m.to}" not found`);
      }
    }
  } else {
    // Node-based diagram rules
    if (nodes.length < 3 || nodes.length > 16) {
      push(
        'NODE_COUNT',
        `Diagram "${spec.id}" requires 3–16 nodes (got ${nodes.length})`
      );
    }

    const connectedNodes = new Set<string>();
    for (const n of nodes) {
      if (n.label.length > 28) {
        push('NODE_LABEL_TOO_LONG', `Node "${n.id}" label exceeds 28 chars`);
      }
      if (n.sublabel && n.sublabel.length > 40) {
        push('NODE_SUBLABEL_TOO_LONG', `Node "${n.id}" sublabel exceeds 40 chars`);
      }
      if (n.group && !groupIds.has(n.group)) {
        push('UNRESOLVED_NODE_GROUP', `Node "${n.id}" group "${n.group}" not found`);
      }
    }

    for (const e of edges) {
      if (e.label && e.label.length > 28) {
        push('EDGE_LABEL_TOO_LONG', `Edge "${e.id}" label exceeds 28 chars`);
      }
      if (!nodeIds.has(e.from)) {
        push('UNRESOLVED_EDGE_FROM', `Edge "${e.id}" from "${e.from}" not found`);
      } else {
        connectedNodes.add(e.from);
      }
      if (!nodeIds.has(e.to)) {
        push('UNRESOLVED_EDGE_TO', `Edge "${e.id}" to "${e.to}" not found`);
      } else {
        connectedNodes.add(e.to);
      }
      if (e.kind && UML_EDGE_KINDS.has(e.kind) && spec.kind !== 'class') {
        push(
          'UML_EDGE_WRONG_KIND',
          `UML edge kind "${e.kind}" on edge "${e.id}" is only allowed in class diagrams`
        );
      }
    }

    // No orphan nodes (unless shape === 'note')
    for (const n of nodes) {
      if (n.shape !== 'note' && !connectedNodes.has(n.id)) {
        push('ORPHAN_NODE', `Node "${n.id}" has no connected edges`);
      }
    }
  }

  // Highlight resolution & step coverage
  const highlightedIds = new Set<string>();
  for (const s of spec.steps) {
    for (const target of s.highlight) {
      const validTarget =
        nodeIds.has(target) ||
        edgeIds.has(target) ||
        groupIds.has(target) ||
        participantIds.has(target) ||
        messageIds.has(target);
      if (!validTarget) {
        push(
          'UNRESOLVED_HIGHLIGHT',
          `Step "${s.id}" highlights unknown id "${target}"`
        );
      } else {
        highlightedIds.add(target);
      }
    }
  }

  if (spec.kind === 'sequence') {
    for (const p of participants) {
      if (!highlightedIds.has(p.id)) {
        push(
          'UNCOVERED_PARTICIPANT',
          `Participant "${p.id}" never appears in any step highlight`
        );
      }
    }
    for (const m of messages) {
      if (!highlightedIds.has(m.id)) {
        push(
          'UNCOVERED_MESSAGE',
          `Message "${m.id}" never appears in any step highlight`
        );
      }
    }
  } else {
    for (const n of nodes) {
      if (!highlightedIds.has(n.id)) {
        push('UNCOVERED_NODE', `Node "${n.id}" never appears in any step highlight`);
      }
    }
    for (const e of edges) {
      if (!highlightedIds.has(e.id)) {
        push('UNCOVERED_EDGE', `Edge "${e.id}" never appears in any step highlight`);
      }
    }
  }

  // Compare diagram rules: >= 2 lane groups, and every step highlights something in each lane
  if (spec.kind === 'compare') {
    const topLanes = groups.filter((g) => !g.parent);
    const lanes = topLanes.length >= 2 ? topLanes : groups;
    if (lanes.length < 2) {
      push(
        'COMPARE_LANES',
        `Compare diagrams require at least 2 lane groups (got ${lanes.length})`
      );
    } else {
      const laneGroupIds = new Map<string, Set<string>>();
      for (const lane of lanes) {
        const memberGroups = new Set<string>([lane.id]);
        let added = true;
        while (added) {
          added = false;
          for (const g of groups) {
            if (g.parent && memberGroups.has(g.parent) && !memberGroups.has(g.id)) {
              memberGroups.add(g.id);
              added = true;
            }
          }
        }
        laneGroupIds.set(lane.id, memberGroups);
      }

      const nodeGroupMap = new Map(nodes.map((n) => [n.id, n.group]));
      const edgeNodeMap = new Map(edges.map((e) => [e.id, [e.from, e.to] as const]));

      for (const s of spec.steps) {
        for (const lane of lanes) {
          const allowedGroups = laneGroupIds.get(lane.id)!;
          const touchesLane = s.highlight.some((id) => {
            if (allowedGroups.has(id)) return true;
            const nGroup = nodeGroupMap.get(id);
            if (nGroup && allowedGroups.has(nGroup)) return true;
            const endpoints = edgeNodeMap.get(id);
            if (endpoints) {
              const g1 = nodeGroupMap.get(endpoints[0]);
              const g2 = nodeGroupMap.get(endpoints[1]);
              if ((g1 && allowedGroups.has(g1)) || (g2 && allowedGroups.has(g2))) {
                return true;
              }
            }
            return false;
          });
          if (!touchesLane) {
            push(
              'COMPARE_STEP_COVERAGE',
              `Compare step "${s.id}" does not highlight anything in lane "${lane.id}"`
            );
          }
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
