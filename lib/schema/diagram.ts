import { z } from 'zod';

export const DiagramKindSchema = z.enum([
  'architecture',
  'flow',
  'sequence',
  'state',
  'memory',
  'class',
  'compare',
]);
export type DiagramKind = z.infer<typeof DiagramKindSchema>;

export const ToneSchema = z.enum([
  'compute',
  'memory',
  'storage',
  'network',
  'external',
  'success',
  'danger',
  'warning',
  'neutral',
]);
export type Tone = z.infer<typeof ToneSchema>;

export const NodeShapeSchema = z.enum([
  'rect',
  'rounded',
  'cylinder',
  'diamond',
  'circle',
  'doc',
  'actor',
  'stack',
  'class',
  'note',
  'start',
  'end',
]);
export type NodeShape = z.infer<typeof NodeShapeSchema>;

export const EdgeStyleSchema = z.enum(['solid', 'dashed', 'dotted']);
export type EdgeStyle = z.infer<typeof EdgeStyleSchema>;

export const EdgeArrowSchema = z.enum(['end', 'both', 'none']);
export type EdgeArrow = z.infer<typeof EdgeArrowSchema>;

export const EdgeKindSchema = z.enum([
  'call',
  'data',
  'reference',
  'inherits',
  'implements',
  'composition',
  'aggregation',
]);
export type EdgeKind = z.infer<typeof EdgeKindSchema>;

export const DiagramGroupSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  tone: ToneSchema.optional(),
  parent: z.string().optional(),
});
export type DiagramGroup = z.infer<typeof DiagramGroupSchema>;

export const ClassBodySchema = z.object({
  stereotype: z.string().optional(),
  fields: z.array(z.string()).optional(),
  methods: z.array(z.string()).optional(),
});
export type ClassBody = z.infer<typeof ClassBodySchema>;

export const DiagramNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(28),
  sublabel: z.string().max(40).optional(),
  shape: NodeShapeSchema.optional(),
  tone: ToneSchema.optional(),
  group: z.string().optional(),
  icon: z.string().optional(),
  classBody: ClassBodySchema.optional(),
});
export type DiagramNode = z.infer<typeof DiagramNodeSchema>;

export const DiagramEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().max(28).optional(),
  style: EdgeStyleSchema.optional(),
  arrow: EdgeArrowSchema.optional(),
  kind: EdgeKindSchema.optional(),
});
export type DiagramEdge = z.infer<typeof DiagramEdgeSchema>;

export const SequenceParticipantSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(32),
  shape: z.enum(['actor', 'rect']).optional(),
  tone: ToneSchema.optional(),
});
export type SequenceParticipant = z.infer<typeof SequenceParticipantSchema>;

export const SequenceMessageSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  label: z.string().min(1).max(48),
  reply: z.boolean().optional(),
  async: z.boolean().optional(),
  note: z.string().optional(),
});
export type SequenceMessage = z.infer<typeof SequenceMessageSchema>;

export const DiagramStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(40),
  narration: z.string().min(1).max(220),
  highlight: z.array(z.string().min(1)).min(1),
  durationMs: z.number().int().positive().optional(),
});
export type DiagramStep = z.infer<typeof DiagramStepSchema>;

export const DiagramSpecSchema = z.object({
  version: z.literal(1),
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  kind: DiagramKindSchema,
  title: z.string().min(1).max(60),
  direction: z.enum(['LR', 'TB']).optional(),
  groups: z.array(DiagramGroupSchema).optional(),
  nodes: z.array(DiagramNodeSchema).optional(),
  edges: z.array(DiagramEdgeSchema).optional(),
  participants: z.array(SequenceParticipantSchema).optional(),
  messages: z.array(SequenceMessageSchema).optional(),
  steps: z.array(DiagramStepSchema).min(3).max(10),
});
export type DiagramSpec = z.infer<typeof DiagramSpecSchema>;

export const NodePositionSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  parentId: z.string().optional(),
});
export type NodePosition = z.infer<typeof NodePositionSchema>;

export const DiagramLayoutSchema = z.object({
  nodes: z.record(z.string(), NodePositionSchema),
  groups: z.record(z.string(), NodePositionSchema).optional(),
  width: z.number(),
  height: z.number(),
});
export type DiagramLayout = z.infer<typeof DiagramLayoutSchema>;
