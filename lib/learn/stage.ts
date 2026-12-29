/**
 * Learn-tab animation model.
 *
 * An animation is a small stage (420 units wide, so text stays readable on a
 * phone) with items that really move. Lessons describe it with `scene()`:
 * create items, then call `step(text, ...beats)`. A beat is either
 *   - a string:  packets that travel, e.g. 'client>lb GET | client>lb GET'
 *                ('|' = at the same time, '*5' = five dots, '!red' = colour)
 *   - an object: changes, e.g. { s1: 'red|CPU 95%' }  ("tone|sub text|label")
 * Beats of one step play one after another.
 */

export const STAGE_W = 420;

export const TONES = [
  'plain',
  'blue',
  'violet',
  'cyan',
  'amber',
  'green',
  'red',
  'orange',
  'gray',
] as const;
export type Tone = (typeof TONES)[number];

export type IconName =
  | 'user'
  | 'users'
  | 'phone'
  | 'laptop'
  | 'server'
  | 'db'
  | 'cache'
  | 'scale'
  | 'shield'
  | 'door'
  | 'queue'
  | 'globe'
  | 'lock'
  | 'key'
  | 'box'
  | 'cloud'
  | 'mail'
  | 'file'
  | 'cpu'
  | 'disk'
  | 'router'
  | 'network'
  | 'clock'
  | 'eye'
  | 'bell'
  | 'card'
  | 'cart'
  | 'truck'
  | 'search'
  | 'folder'
  | 'terminal'
  | 'book'
  | 'gear'
  | 'chart';

export type ItemKind = 'node' | 'cell' | 'dot' | 'text' | 'zone' | 'tag' | 'row';

export interface Item {
  id: string;
  k: ItemKind;
  /** Centre position and size, in stage units. */
  x: number;
  y: number;
  w: number;
  h: number;
  t?: string;
  s?: string;
  tone?: Tone;
  icon?: IconName;
  /** Opacity 0–1. 0 = not on stage yet. */
  o?: number;
  /** 0–100 load bar at the bottom of a node. */
  load?: number;
  /** Crossed out (crashed / rejected). */
  down?: boolean;
  /** Text size for `text` items. */
  fs?: number;
  /** Drawing only: size while it pops up or is hit, and sideways shake. */
  z?: number;
  dx?: number;
  /** Which way a pointer tag points. */
  dir?: 'up' | 'down';
  /** Table row: cell texts and column widths. */
  c?: string[];
  cw?: number[];
  head?: boolean;
}

export interface Edge {
  id: string;
  a: string;
  b: string;
  tone?: Tone;
  dash?: boolean;
  arrow?: boolean;
  t?: string;
  o?: number;
}

export interface Packet {
  a: string;
  b: string;
  t: string;
  tone: Tone;
  n: number;
}

export type ItemPatch = Partial<Omit<Item, 'id' | 'k'>>;
export type EdgePatch = Partial<Omit<Edge, 'id' | 'a' | 'b'>>;

export interface Beat {
  p?: Packet[];
  set?: Record<string, ItemPatch>;
  edge?: Record<string, EdgePatch>;
}

export interface Step {
  say: string;
  beats: Beat[];
  /** Highlighted code lines, 1-based. */
  hl?: number[];
  /** Live variables shown under the stage. */
  v?: Array<[string, string]>;
  cmd?: string;
  out?: string;
  /** Story: places (0–1 of the text) where something happens in the picture. */
  marks?: number[];
}

export interface Anim {
  kind: 'stage' | 'term' | 'story';
  /** Story: topic and lesson, to find its drawings. */
  story?: [topic: string, lesson: string];
  title: string;
  h: number;
  items: Item[];
  edges: Edge[];
  steps: Step[];
  code?: string;
  lang?: string;
}

type PatchInput = Record<string, string | ItemPatch>;
type NodeOpts = Partial<Omit<Item, 'id' | 'k' | 'x' | 'y' | 't'>>;

const isTone = (v: string): v is Tone => (TONES as readonly string[]).includes(v);

/** 'red|CPU 95%|Server' → { tone, s, t }; also 'hide', 'show', 'down', 'up'. */
function parsePatch(input: string): ItemPatch {
  const [head = '', sub, label] = input.split('|');
  const out: ItemPatch = {};
  for (const word of head.split(' ').filter(Boolean)) {
    if (word === 'hide') out.o = 0;
    else if (word === 'show') out.o = 1;
    else if (word === 'dim') out.o = 0.28;
    else if (word === 'down') {
      out.down = true;
      out.tone = 'red';
    } else if (word === 'up') {
      out.down = false;
      out.tone = 'green';
    } else if (isTone(word)) out.tone = word;
    else throw new Error(`Unknown patch word "${word}" in "${input}"`);
  }
  if (sub !== undefined) out.s = sub;
  if (label !== undefined) out.t = label;
  return out;
}

export interface SceneOptions {
  code?: string;
  lang?: string;
}

export class Scene {
  readonly items = new Map<string, Item>();
  readonly edges = new Map<string, Edge>();
  readonly steps: Step[] = [];
  /** Code line(s) to highlight on the next steps. */
  hl: number | number[] | undefined;
  /** Variables to show on the next steps. */
  v: Record<string, string | number | boolean> | undefined;

  private pending: Record<string, ItemPatch> = {};
  private pendingEdges: Record<string, EdgePatch> = {};
  private arrays = new Map<string, { ids: string[]; xs: number[]; y: number; size: number }>();

  constructor(
    readonly title: string,
    readonly h: number,
    readonly options: SceneOptions = {}
  ) {}

  private add(item: Item): string {
    if (this.items.has(item.id)) {
      throw new Error(`[${this.title}] duplicate item "${item.id}"`);
    }
    if (item.k === 'node' && this.steps.length === 0 && item.o === undefined) item.o = 1;
    if (this.steps.length > 0) {
      const target = item.o ?? 1;
      this.items.set(item.id, { ...item, o: 0 });
      this.set(item.id, { o: target });
    } else {
      this.items.set(item.id, item);
    }
    return item.id;
  }

  node(id: string, x: number, y: number, t: string, icon?: IconName, o: NodeOpts = {}): string {
    const longest = Math.max(t.length * 8, (o.s ?? '').length * 6.2);
    return this.add({
      id,
      k: 'node',
      x,
      y,
      t,
      icon,
      w: Math.max(70, Math.ceil(longest + 16)),
      h: icon ? 64 : 42,
      ...o,
    });
  }

  dot(id: string, x: number, y: number, t: string, o: NodeOpts = {}): string {
    return this.add({ id, k: 'dot', x, y, t, w: 38, h: 38, ...o });
  }

  cell(id: string, x: number, y: number, t: string, o: NodeOpts = {}): string {
    return this.add({ id, k: 'cell', x, y, t, w: 40, h: 40, ...o });
  }

  text(id: string, x: number, y: number, t: string, o: NodeOpts = {}): string {
    const fs = o.fs ?? 12;
    return this.add({ id, k: 'text', x, y, t, w: t.length * fs * 0.56, h: fs + 4, ...o });
  }

  /** Dashed area drawn behind other items; x/y are the top-left corner. */
  zone(id: string, x: number, y: number, w: number, h: number, t: string, o: NodeOpts = {}): string {
    return this.add({ id, k: 'zone', x: x + w / 2, y: y + h / 2, w, h, t, ...o });
  }

  tag(id: string, x: number, y: number, t: string, o: NodeOpts = {}): string {
    return this.add({
      id,
      k: 'tag',
      x,
      y,
      t,
      w: Math.max(26, t.length * 7.6 + 12),
      h: 20,
      dir: 'down',
      ...o,
    });
  }

  /** 'a-b' plain, 'a>b' arrow, '~' suffix dashed, ':text' label. */
  link(...specs: string[]): void {
    for (const spec of specs) {
      const m = /^([\w.]+)([->])([\w.]+)(~?)(?::(.*))?$/.exec(spec);
      if (!m) throw new Error(`[${this.title}] bad link "${spec}"`);
      const [, a, type, b, dash, t] = m;
      const id = `${a}-${b}`;
      const edge: Edge = { id, a, b };
      if (type === '>') edge.arrow = true;
      if (dash) edge.dash = true;
      if (t) edge.t = t;
      if (!this.items.has(a) || !this.items.has(b)) {
        throw new Error(`[${this.title}] link "${spec}" uses an unknown item`);
      }
      if (this.steps.length > 0) {
        this.edges.set(id, { ...edge, o: 0 });
        this.pendingEdges[id] = { ...this.pendingEdges[id], o: 1 };
      } else {
        this.edges.set(id, edge);
      }
    }
  }

  /** Row of cells with index numbers. Cells are `${id}0`, `${id}1`, … */
  arr(
    id: string,
    values: Array<string | number>,
    y: number,
    o: { x?: number; size?: number; gap?: number; idx?: boolean; tone?: Tone } = {}
  ): void {
    const size = o.size ?? 42;
    const gap = o.gap ?? 5;
    const width = values.length * size + (values.length - 1) * gap;
    const left = o.x ?? (STAGE_W - width) / 2;
    const xs = values.map((_, i) => left + size / 2 + i * (size + gap));
    values.forEach((value, i) => {
      this.cell(`${id}${i}`, xs[i], y, String(value), { w: size, h: size, tone: o.tone });
      if (o.idx !== false) {
        this.text(`${id}.i${i}`, xs[i], y + size / 2 + 10, String(i), { fs: 10.5, tone: 'gray' });
      }
    });
    this.arrays.set(id, { ids: values.map((_, i) => `${id}${i}`), xs, y, size });
  }

  private array(id: string) {
    const found = this.arrays.get(id);
    if (!found) throw new Error(`[${this.title}] unknown array "${id}"`);
    return found;
  }

  /** Id of the cell that currently sits at an index. */
  at(id: string, index: number): string {
    return this.array(id).ids[index];
  }

  xOf(id: string, index: number): number {
    const { xs, size } = this.array(id);
    if (index < 0) return xs[0] - size;
    if (index >= xs.length) return xs[xs.length - 1] + size;
    return xs[index];
  }

  /** Swap two cells: they physically trade places. */
  swap(id: string, i: number, j: number): void {
    const arr = this.array(id);
    [arr.ids[i], arr.ids[j]] = [arr.ids[j], arr.ids[i]];
    this.set(arr.ids[i], { x: arr.xs[i] });
    this.set(arr.ids[j], { x: arr.xs[j] });
  }

  /** Pointer above ('down') or below ('up') an array cell. */
  ptr(tagId: string, label: string, arrId: string, index: number, side: 'above' | 'below' = 'above', tone: Tone = 'amber'): void {
    const { y, size } = this.array(arrId);
    this.tag(tagId, this.xOf(arrId, index), side === 'above' ? y - size / 2 - 17 : y + size / 2 + 34, label, {
      dir: side === 'above' ? 'down' : 'up',
      tone,
    });
  }

  mv(tagId: string, arrId: string, index: number): void {
    this.set(tagId, { x: this.xOf(arrId, index) });
  }

  /** Table: rows are `${id}0`…, header is `${id}.h`. x/y = top-left corner. */
  table(
    id: string,
    x: number,
    y: number,
    cw: number[],
    head: string[],
    rows: Array<Array<string | number>>,
    o: { rh?: number; name?: string } = {}
  ): void {
    const rh = o.rh ?? 24;
    const w = cw.reduce((a, b) => a + b, 0);
    if (o.name) this.text(`${id}.n`, x + w / 2, y - 9, o.name, { fs: 11.5, tone: 'cyan' });
    this.add({ id: `${id}.h`, k: 'row', x: x + w / 2, y: y + rh / 2, w, h: rh, c: head, cw, head: true });
    rows.forEach((row, i) => {
      this.add({
        id: `${id}${i}`,
        k: 'row',
        x: x + w / 2,
        y: y + rh / 2 + (i + 1) * (rh + 3),
        w,
        h: rh,
        c: row.map(String),
        cw,
      });
    });
  }

  /** One table row (x = left edge, y = centre). With `from` it flies out of that item. */
  row(id: string, x: number, y: number, cw: number[], c: Array<string | number>, o: NodeOpts & { from?: string } = {}): void {
    const { from, ...rest } = o;
    const w = cw.reduce((a, b) => a + b, 0);
    this.add({ id, k: 'row', x: x + w / 2, y, w, h: 24, c: c.map(String), cw, ...rest });
    const source = from ? this.items.get(from) : undefined;
    if (source) {
      const item = this.items.get(id)!;
      this.items.set(id, { ...item, x: source.x, y: source.y, o: 0 });
      this.set(id, { x: item.x, y: item.y, o: rest.o ?? 1 });
    }
  }

  /** Queue a change that happens at the start of the next step. */
  set(id: string, patch: string | ItemPatch): void {
    const value = typeof patch === 'string' ? parsePatch(patch) : patch;
    this.pending[id] = { ...this.pending[id], ...value };
  }

  setAll(ids: string[], patch: string | ItemPatch): void {
    for (const id of ids) this.set(id, patch);
  }

  private compilePatch(input: PatchInput): Beat {
    const beat: Beat = {};
    for (const [key, raw] of Object.entries(input)) {
      for (const id of key.split(',').map((k) => k.trim())) {
        const patch = typeof raw === 'string' ? parsePatch(raw) : raw;
        if (this.items.has(id)) {
          beat.set = { ...beat.set, [id]: { ...beat.set?.[id], ...patch } };
        } else if (this.edges.has(id)) {
          const { tone, o, t } = patch;
          const edgePatch: EdgePatch = {};
          if (tone) edgePatch.tone = tone;
          if (o !== undefined) edgePatch.o = o;
          if (t !== undefined) edgePatch.t = t;
          beat.edge = { ...beat.edge, [id]: { ...beat.edge?.[id], ...edgePatch } };
        } else {
          throw new Error(`[${this.title}] step ${this.steps.length + 1}: unknown id "${id}"`);
        }
      }
    }
    return beat;
  }

  private compilePackets(input: string): Beat {
    const p = input.split(' | ').map((part): Packet => {
      const m = /^\s*([\w.]+)>([\w.]+)\s*(.*)$/.exec(part);
      if (!m) throw new Error(`[${this.title}] bad packet "${part}"`);
      const [, a, b] = m;
      let label = m[3].trim();
      let tone: Tone = 'amber';
      let n = 1;
      label = label
        .replace(/(?:^|\s)!(\w+)/, (_, name: string) => {
          if (!isTone(name)) throw new Error(`[${this.title}] bad tone "${name}"`);
          tone = name;
          return '';
        })
        .replace(/(?:^|\s)\*(\d+)$/, (_, count: string) => {
          n = Number(count);
          return '';
        })
        .trim();
      for (const id of [a, b]) {
        if (!this.items.has(id)) {
          throw new Error(`[${this.title}] step ${this.steps.length + 1}: unknown id "${id}"`);
        }
      }
      return { a, b, t: label, tone, n };
    });
    return { p };
  }

  step(say: string, ...beats: Array<string | PatchInput>): void {
    const compiled: Beat[] = [];
    if (Object.keys(this.pending).length > 0 || Object.keys(this.pendingEdges).length > 0) {
      const first = this.compilePatch(this.pending);
      if (Object.keys(this.pendingEdges).length > 0) {
        first.edge = { ...first.edge, ...this.pendingEdges };
      }
      compiled.push(first);
      this.pending = {};
      this.pendingEdges = {};
    }
    for (const beat of beats) {
      compiled.push(typeof beat === 'string' ? this.compilePackets(beat) : this.compilePatch(beat));
    }
    const step: Step = { say, beats: compiled };
    if (this.hl !== undefined) step.hl = Array.isArray(this.hl) ? this.hl : [this.hl];
    if (this.v) step.v = Object.entries(this.v).map(([k, val]) => [k, String(val)]);
    this.steps.push(step);
  }

  build(): Anim {
    const order: Record<ItemKind, number> = { zone: 0, row: 1, node: 2, dot: 2, cell: 2, text: 3, tag: 4 };
    return {
      kind: 'stage',
      title: this.title,
      h: this.h,
      items: [...this.items.values()].sort((a, b) => order[a.k] - order[b.k]),
      edges: [...this.edges.values()],
      steps: this.steps,
      code: this.options.code?.replace(/^\n|\s+$/g, ''),
      lang: this.options.lang ?? (this.options.code ? 'java' : undefined),
    };
  }
}

export function scene(title: string, h: number, make: (s: Scene) => void, options?: SceneOptions): Anim {
  const s = new Scene(title, h, options);
  make(s);
  return s.build();
}

/** Terminal animation: [explanation, command, output]. */
export function term(title: string, steps: Array<[say: string, cmd: string, out?: string]>): Anim {
  return {
    kind: 'term',
    title,
    h: 0,
    items: [],
    edges: [],
    steps: steps.map(([say, cmd, out]) => ({ say, beats: [], cmd, out: out ?? '' })),
  };
}

/* ------------------------------------------------------------------ */
/* Timing and state                                                    */
/* ------------------------------------------------------------------ */

export interface StageState {
  items: Map<string, Item>;
  edges: Map<string, Edge>;
}

const PACKET_MS = 950;
const PACKET_GAP_MS = 150;
const PATCH_MS = 600;
const TYPE_MS = 42;

export function beatMs(beat: Beat): number {
  if (beat.p) return PACKET_MS + Math.max(...beat.p.map((p) => (p.n - 1) * PACKET_GAP_MS));
  return PATCH_MS;
}

/** Where each beat starts, in ms of movement. */
export function beatStarts(step: Step): number[] {
  let sum = 0;
  return step.beats.map((beat) => (sum += beatMs(beat)) - beatMs(beat));
}

/** A little time after the last movement, so the last hit can swing out. */
export const TAIL_MS = 360;

/** How long the movement of a step takes, without reading time. */
export function motionMs(step: Step): number {
  if (step.cmd !== undefined) return step.cmd.length * TYPE_MS + 500;
  return step.beats.reduce((sum, beat) => sum + beatMs(beat), 0);
}

const outMs = (step: Step) => (step.out ? step.out.split('\n').length * 260 : 0);

/** Shortest time for a step that is read aloud; the voice may need longer. */
export function spokenStepMs(step: Step): number {
  return motionMs(step) + 400 + outMs(step);
}

/** Movement plus enough time to read the caption. */
export function stepMs(step: Step): number {
  const out = outMs(step);
  return Math.max(motionMs(step) + 1100 + out, 1300 + step.say.length * 50);
}

export function typedChars(step: Step, clock: number): number {
  return Math.min(step.cmd?.length ?? 0, Math.floor(clock / TYPE_MS));
}

/** State after each beat: result[step][beat]; index 0 of a step = before it starts. */
export function foldStates(anim: Anim): StageState[][] {
  let current: StageState = {
    items: new Map(anim.items.map((i) => [i.id, i])),
    edges: new Map(anim.edges.map((e) => [e.id, e])),
  };
  return anim.steps.map((step) => {
    const states = [current];
    for (const beat of step.beats) {
      if (beat.set || beat.edge) {
        const items = new Map(current.items);
        const edges = new Map(current.edges);
        for (const [id, patch] of Object.entries(beat.set ?? {})) {
          items.set(id, { ...items.get(id)!, ...patch });
        }
        for (const [id, patch] of Object.entries(beat.edge ?? {})) {
          edges.set(id, { ...edges.get(id)!, ...patch });
        }
        current = { items, edges };
      }
      states.push(current);
    }
    return states;
  });
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Grows a little too far and comes back. */
const back = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export interface MovingPacket {
  key: string;
  x: number;
  y: number;
  t: string;
  tone: Tone;
  o: number;
  /** Direction of travel, for the light trail. */
  dx: number;
  dy: number;
}

export interface StageFrame {
  items: Item[];
  edges: Array<Edge & { x1: number; y1: number; x2: number; y2: number }>;
  packets: MovingPacket[];
  /** ms of movement in this step, for small things like blinking lights. */
  time: number;
}

/** Point where the line from `from` towards `to` leaves the box of `from`. */
function border(from: Item, to: Item, pad: number): [number, number] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return [from.x, from.y];
  if (from.k === 'dot') {
    const len = Math.hypot(dx, dy);
    return [from.x + (dx / len) * (from.w / 2 + pad), from.y + (dy / len) * (from.w / 2 + pad)];
  }
  const sx = dx === 0 ? Infinity : (from.w / 2 + pad) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (from.h / 2 + pad) / Math.abs(dy);
  const s = Math.min(sx, sy, 0.5);
  return [from.x + dx * s, from.y + dy * s];
}

/** Everything on stage at `clock` ms into a step. */
export function frameAt(anim: Anim, states: StageState[][], stepIndex: number, clock: number): StageFrame {
  const step = anim.steps[stepIndex];
  const stepStates = states[stepIndex];
  let beatIndex = 0;
  let rest = clock;
  while (beatIndex < step.beats.length && rest >= beatMs(step.beats[beatIndex])) {
    rest -= beatMs(step.beats[beatIndex]);
    beatIndex += 1;
  }
  const beat = step.beats[beatIndex];
  const from = stepStates[Math.min(beatIndex, stepStates.length - 1)];
  const to = beat ? stepStates[beatIndex + 1] : from;
  const t = beat && !beat.p ? ease(rest / PATCH_MS) : 1;

  const moved = new Map<string, Item>();
  for (const [id, a] of from.items) {
    const b = to.items.get(id)!;
    if (a === b) {
      moved.set(id, a);
      continue;
    }
    moved.set(id, {
      ...(t > 0.35 ? b : a),
      x: mix(a.x, b.x, t),
      y: mix(a.y, b.y, t),
      w: mix(a.w, b.w, t),
      h: mix(a.h, b.h, t),
      o: mix(a.o ?? 1, b.o ?? 1, t),
      load: b.load === undefined ? undefined : mix(a.load ?? 0, b.load, t),
      z: (a.o ?? 1) < 0.02 && (b.o ?? 1) > 0.02 ? 0.5 + 0.5 * back(rest / PATCH_MS) : 1,
      dx: b.down && !a.down ? Math.sin(rest / 22) * 6 * (1 - rest / PATCH_MS) : 0,
    });
  }

  // An item that was just hit by a packet swells for a moment.
  const starts = beatStarts(step);
  step.beats.forEach((hit, hi) => {
    hit.p?.forEach((packet) => {
      for (let i = 0; i < packet.n; i += 1) {
        const age = clock - starts[hi] - i * PACKET_GAP_MS - PACKET_MS * 0.96;
        const item = moved.get(packet.b);
        if (age > 0 && age < 320 && item && item.k !== 'zone') {
          moved.set(packet.b, { ...item, z: (item.z ?? 1) * (1 + 0.09 * Math.sin((age / 320) * Math.PI)) });
        }
      }
    });
  });

  const edges = [...from.edges.entries()].flatMap(([id, a]) => {
    const b = to.edges.get(id)!;
    const head = moved.get(a.a)!;
    const tail = moved.get(a.b)!;
    const o = mix(a.o ?? 1, b.o ?? 1, t) * Math.min(head.o ?? 1, tail.o ?? 1);
    if (o < 0.02) return [];
    const [x1, y1] = border(head, tail, 2);
    const [x2, y2] = border(tail, head, a.arrow ? 5 : 2);
    return [{ ...(t > 0.35 ? b : a), o, x1, y1, x2, y2 }];
  });

  const packets: MovingPacket[] = [];
  beat?.p?.forEach((packet, pi) => {
    const a = moved.get(packet.a)!;
    const b = moved.get(packet.b)!;
    const [x1, y1] = border(a, b, 0);
    const [x2, y2] = border(b, a, 0);
    for (let i = 0; i < packet.n; i += 1) {
      const raw = (rest - i * PACKET_GAP_MS) / PACKET_MS;
      if (raw < 0 || raw > 1) continue;
      const e = ease(raw);
      packets.push({
        key: `${stepIndex}.${beatIndex}.${pi}.${i}`,
        x: mix(x1, x2, e),
        y: mix(y1, y2, e),
        // A burst is drawn as dots; labels would cover each other.
        t: packet.n > 1 ? '' : packet.t,
        tone: packet.tone,
        o: Math.min(1, raw * 8, (1 - raw) * 8 + 0.15),
        dx: (x2 - x1) / (Math.hypot(x2 - x1, y2 - y1) || 1),
        dy: (y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1),
      });
    }
  });

  return { items: [...moved.values()].filter((i) => (i.o ?? 1) > 0.02), edges, packets, time: clock };
}
