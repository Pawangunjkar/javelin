Design 1-3 JDiagram v1 specs (`version: 1`).
Strict lint constraints:
- Non-sequence diagrams: 3-16 nodes, no orphan nodes (except `shape: "note"`).
- Sequence diagrams: 2-8 participants, 1-16 messages.
- All diagrams: 3-10 steps; every node, edge, participant, and message MUST appear in at least one step's `highlight`.
- `compare` diagrams MUST have >= 2 lane groups, and every step MUST highlight at least one item in EACH lane.
- UML edge kinds (`inherits`, `implements`, `composition`, `aggregation`) ONLY in `class` diagrams.
- Respect label caps: title <= 60, node.label <= 28, node.sublabel <= 40, edge.label <= 28, step.title <= 40, step.narration <= 220.
- Never put hex colors in specs; use semantic `tone` tokens only.
Return ONLY schema-valid JSON.