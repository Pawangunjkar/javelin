/**
 * Drawing kit for the everyday stories, taken from the owner's own animation
 * engine (aha-sutra-studio) and cut down for the website.
 *
 * The stage is 1000 x 600 with the origin in the middle (x -500..500,
 * y -300..300). A drawing is a function of time only: `T` = seconds in the
 * step, `b(i)` = 0..1 since the voice reached the i-th "|" mark of the text
 * (b(0) = since the start). Everything below draws on the canvas that
 * `paint()` was called with.
 */

export const VIEW_W = 1000;
export const VIEW_H = 600;

export const RED = '#FF5D73';
export const GRN = '#5BD67A';
export const BLU = '#4FA9FF';
export const GLD = '#FFB020';
export const VIO = '#9B7BFF';
export const TEA = '#2EC4B6';
export const ORG = '#FF8A3D';
export const ICE = '#A8E4FF';
export const WHT = '#F7F3EA';
export const DRK = '#0A0D26';
const COLS = [BLU, GRN, ORG, VIO, TEA, RED, GLD];

type Ctx = CanvasRenderingContext2D;
type Ease = (k: number) => number;
type Pt = [number, number];

let c: Ctx;
let font = 'sans-serif';
let ages: number[] = [];
/** Seconds since the step started. */
export let T = 0;

const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, z = 1) => Math.max(a, Math.min(z, x));
export const lerp = (a: number, z: number, k: number) => a + (z - a) * k;
export const eOut: Ease = (k) => 1 - (1 - clamp(k)) ** 3;
export const eIO: Ease = (k) => (k < 0.5 ? 4 * clamp(k) ** 3 : 1 - (-2 * clamp(k) + 2) ** 3 / 2);
const eBack: Ease = (k) => (k <= 0 ? 0 : 1 + 2.7 * (clamp(k) - 1) ** 3 + 1.7 * (clamp(k) - 1) ** 2);

/** Progress 0..1 since mark i (0 = start of the step). */
export const b = (i: number, len = 0.6, ease: Ease = eOut) =>
  ease(clamp((i ? (ages[i - 1] ?? -1) : T) / len));
/** Has the voice reached mark i? */
export const on = (i: number) => (i ? (ages[i - 1] ?? -1) : T) > 0;
/** Move a value when mark i is spoken. */
export const M = (i: number, from: number, to: number, len = 0.9) => lerp(from, to, b(i, len, eIO));
export const wob = (i = 0, a = 8, s = 3) => Math.sin(T * s + i * 1.7) * a;
/** Endless stream: n things, each with its own phase 0..1. */
export const run = (n: number, sp: number, fn: (p: number, i: number, fade: number) => void) => {
  for (let i = 0; i < n; i += 1) {
    const p = (((T * sp + i / n) % 1) + 1) % 1;
    fn(p, i, Math.min(1, Math.sin(Math.PI * p) * 3));
  }
};
export const each = (n: number, fn: (i: number) => void) => {
  for (let i = 0; i < n; i += 1) fn(i);
};
const pop = (i?: number) => (i === undefined ? 1 : b(i, 0.45, eBack));

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a: string, z: string, k: number) => {
  const [A, Z] = [hex(a), hex(z)];
  return `#${A.map((v, i) => Math.round(lerp(v, Z[i], clamp(k))).toString(16).padStart(2, '0')).join('')}`;
};

/* ------------------------------ shapes ------------------------------ */

interface Opt {
  /** Pops up when mark i is spoken. */
  i?: number;
  a?: number;
  rot?: number;
  flip?: boolean;
  col?: string;
}

export const at = (x: number, y: number, fn: () => void, o: { s?: number; rot?: number; a?: number; flip?: boolean } = {}) => {
  const s = o.s ?? 1;
  if (s < 0.01 || (o.a ?? 1) < 0.01) return;
  c.save();
  c.globalAlpha *= clamp(o.a ?? 1);
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  c.scale(o.flip ? -s : s, s);
  fn();
  c.restore();
};

export const shape = (fill: string | CanvasGradient | null, fn: (q: Ctx) => void, stroke?: string, lw = 6) => {
  c.beginPath();
  fn(c);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke();
  }
};
export const box = (x: number, y: number, w: number, h: number, r: number | number[], fill: string | CanvasGradient | null, stroke?: string, lw = 6) =>
  shape(fill, (q) => q.roundRect(x, y, w, h, r), stroke, lw);
export const dot = (x: number, y: number, r: number, fill: string | CanvasGradient | null, stroke?: string, lw = 6) =>
  shape(fill, (q) => q.arc(x, y, Math.max(0, r), 0, TAU), stroke, lw);
export const oval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient | null, stroke?: string, lw = 6) =>
  shape(fill, (q) => q.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU), stroke, lw);
export const line = (x1: number, y1: number, x2: number, y2: number, col: string, lw = 8, dash?: number[]) => {
  if (dash) c.setLineDash(dash);
  shape(null, (q) => (q.moveTo(x1, y1), q.lineTo(x2, y2)), col, lw);
  if (dash) c.setLineDash([]);
};
/** Line through points; k = how much of it is drawn. */
export const path = (pts: Pt[], col: string, lw = 8, k = 1) => {
  const n = (pts.length - 1) * clamp(k);
  if (n <= 0) return;
  shape(
    null,
    (q) => {
      q.moveTo(...pts[0]);
      for (let i = 1; i <= Math.floor(n); i += 1) q.lineTo(...pts[i]);
      const f = n - Math.floor(n);
      if (f) {
        const [p, z] = [pts[Math.floor(n)], pts[Math.floor(n) + 1]];
        q.lineTo(lerp(p[0], z[0], f), lerp(p[1], z[1], f));
      }
    },
    col,
    lw
  );
};
/** Point on a way through points, k 0..1. */
export const along = (pts: Pt[], k: number): Pt => {
  const n = (pts.length - 1) * clamp(k);
  const i = Math.min(pts.length - 2, Math.floor(n));
  return [lerp(pts[i][0], pts[i + 1][0], n - i), lerp(pts[i][1], pts[i + 1][1], n - i)];
};
const lin = (y0: number, y1: number, ...cols: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), s));
  return g;
};
const ball = (r: number, ...cols: string[]) => {
  const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r);
  cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), s));
  return g;
};

/* ------------------------------- text ------------------------------- */

/** Plain text that shrinks to fit w. */
export const tx = (s: string, x: number, y: number, size: number, col = WHT, w = 940, outline = false) => {
  let f = size;
  c.font = `800 ${f}px ${font}`;
  const wide = c.measureText(s).width;
  if (wide > w) {
    f *= w / wide;
    c.font = `800 ${f}px ${font}`;
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (outline) {
    c.lineJoin = 'round';
    c.lineWidth = f * 0.2;
    c.strokeStyle = DRK;
    c.strokeText(s, x, y);
  }
  c.fillStyle = col;
  c.fillText(s, x, y);
};
/** Big number or word with an outline. */
export const N = (s: string | number, x: number, y: number, size: number, col = WHT, i?: number) =>
  at(x, y, () => tx(String(s), 0, 0, size, col, 940, true), { s: pop(i) });
/** Label in a dark pill. */
export const P = (s: string, x: number, y: number, i?: number, o: Opt & { size?: number; w?: number } = {}) =>
  at(
    x,
    y,
    () => {
      const size = o.size ?? 38;
      c.font = `800 ${size}px ${font}`;
      const inner = Math.min(o.w ?? 420, c.measureText(s).width);
      box(-inner / 2 - size * 0.55, -size * 0.8, inner + size * 1.1, size * 1.6, size * 0.8, 'rgba(10,13,38,0.88)', o.col ?? GLD, 4);
      tx(s, 0, 2, size, WHT, inner + 1);
    },
    { s: pop(i), a: o.a }
  );
/** Emoji. */
export const E = (e: string, x: number, y: number, size: number, o: Opt = {}) =>
  at(
    x,
    y,
    () => {
      c.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = WHT;
      c.fillText(e, 0, size * 0.06);
    },
    { s: pop(o.i), rot: o.rot, flip: o.flip, a: o.a }
  );
/** Speech bubble; the tail points down to (x, y). */
export const say = (s: string, x: number, y: number, i?: number, o: { w?: number; size?: number; bg?: string } = {}) =>
  at(
    x,
    y,
    () => {
      const size = o.size ?? 40;
      c.font = `800 ${size}px ${font}`;
      const w = Math.min(o.w ?? 420, c.measureText(s).width) + 48;
      shape(o.bg ?? '#FFFFFF', (q) => {
        q.roundRect(-w / 2, -size * 1.7 - 26, w, size * 1.7, 24);
        q.moveTo(-14, -30);
        q.lineTo(0, 0);
        q.lineTo(18, -30);
      });
      tx(s, 0, -size * 0.85 - 25, size, DRK, w - 40);
    },
    { s: pop(i) }
  );

/* ------------------------------- marks ------------------------------ */

/** Arrow that grows when mark i is spoken. */
export const A = (i: number, x1: number, y1: number, x2: number, y2: number, col = GLD, lw = 12) => {
  const k = b(i);
  if (k <= 0) return;
  const [x, y] = [lerp(x1, x2, k), lerp(y1, y2, k)];
  const r = Math.atan2(y2 - y1, x2 - x1);
  const h = lw * 2.8;
  line(x1, y1, x - Math.cos(r) * h * 0.7, y - Math.sin(r) * h * 0.7, col, lw);
  shape(col, (q) => {
    q.moveTo(x, y);
    for (const d of [-0.5, 0.5]) q.lineTo(x - h * Math.cos(r + d), y - h * Math.sin(r + d));
    q.closePath();
  });
};
export const X = (x: number, y: number, r: number, i: number, lw = 18) => {
  const q = b(i, 0.4);
  path([[x - r, y - r], [x + r, y + r]], RED, lw, q * 2);
  path([[x + r, y - r], [x - r, y + r]], RED, lw, q * 2 - 1);
};
export const V = (x: number, y: number, r: number, i: number, lw = 18) =>
  path([[x - r, y], [x - r * 0.25, y + r * 0.7], [x + r, y - r * 0.8]], GRN, lw, b(i, 0.45));
/** Flash with sparks when mark i is spoken. */
export const burst = (x: number, y: number, i: number, r = 160, col = GLD) => {
  const k = b(i, 0.8, (v) => v);
  if (k <= 0 || k >= 1) return;
  at(x, y, () => {
    dot(0, 0, r * eOut(k), null, col, 12 * (1 - k));
    each(12, (j) => {
      const a = (j / 12) * TAU;
      const d = r * eOut(k) * (j % 2 ? 0.75 : 1.1);
      dot(Math.cos(a) * d, Math.sin(a) * d, 10 * (1 - k), j % 2 ? WHT : col);
    });
  });
};
/** Load bar 0..1. */
export const bar = (x: number, y: number, w: number, k: number, col = k > 0.85 ? RED : k > 0.6 ? GLD : GRN, h = 20) => {
  box(x - w / 2, y - h / 2, w, h, h / 2, 'rgba(255,255,255,0.18)');
  if (k > 0.02) box(x - w / 2, y - h / 2, Math.max(h, w * clamp(k)), h, h / 2, col);
};

/* ------------------------------- people ----------------------------- */

export type Mouth = 'smile' | 'flat' | 'o' | 'sad' | 'talk' | 'laugh';
export interface PersonOpt extends Opt {
  /** Look number: shirt, skin and hair. */
  k?: number;
  shirt?: string;
  mouth?: Mouth;
  look?: Pt;
  arms?: Pt;
  hat?: 'chef' | 'cap' | 'crown' | 'helmet';
  walk?: boolean;
  /** Text on the shirt. */
  t?: string;
}
const SKINS = ['#E0A878', '#C98A5A', '#F2C6A0', '#A86B42'];
const HAIR = ['#2B1B17', '#3A241A', '#6B4326', '#1A1C2A'];

export const face = (x: number, y: number, s: number, o: PersonOpt = {}) =>
  at(
    x,
    y,
    () => {
      const k = o.k ?? 0;
      const skin = SKINS[k % 4];
      const hair = HAIR[(k * 3 + 1) % 4];
      const dark = mix(skin, '#7A3F20', 0.25);
      const [lx, ly] = o.look ?? [0, 0];
      const lips = '#7A2030';
      if (k % 2) for (const q of [-1, 1]) box(q * 92 - 30, -60, 60, 190, 30, hair);
      dot(-98, 8, 19, dark);
      dot(98, 8, 19, dark);
      oval(0, 0, 100, 106, ball(130, mix(skin, '#FFFFFF', 0.25), skin, dark));
      shape(hair, (q) => {
        q.moveTo(-104, -8);
        q.bezierCurveTo(-128, -150, 128, -150, 104, -8);
        q.bezierCurveTo(84, -66, 34, -74, -8, -62);
        q.bezierCurveTo(-50, -60, -88, -50, -104, -8);
      });
      const closed = (T * 0.31 + k * 0.37) % 1 > 0.96 || o.mouth === 'laugh';
      for (const e of [-38, 38]) {
        if (closed) path([[e - 18, 0], [e, -9], [e + 18, 0]], '#2B1B17', 7);
        else {
          oval(e, -4, 20, 23, '#FFFFFF');
          dot(e + lx * 8, -4 + ly * 9, 12, '#2B1B17');
          dot(e + lx * 8 - 4, -9 + ly * 9, 4, '#FFFFFF');
        }
        const worry = o.mouth === 'sad' ? (e < 0 ? 1 : -1) * 9 : 0;
        line(e - 20, -40 + worry, e + 20, -40 - worry, hair, 8);
      }
      const m = o.mouth ?? 'smile';
      if (m === 'smile') shape(null, (q) => q.arc(0, 34, 32, 0.25, Math.PI - 0.25), lips, 8);
      else if (m === 'flat') line(-22, 56, 22, 56, lips, 8);
      else if (m === 'sad') shape(null, (q) => q.arc(0, 80, 28, Math.PI + 0.35, TAU - 0.35), lips, 8);
      else if (m === 'o') oval(0, 58, 17, 21, lips);
      else if (m === 'talk') oval(0, 56, 23, 7 + 14 * Math.abs(Math.sin(T * 11) * Math.cos(T * 4.3)), lips);
      else shape(lips, (q) => (q.arc(0, 40, 38, 0, Math.PI), q.closePath()));
      if (o.hat === 'chef') {
        box(-78, -128, 156, 56, 12, '#FFFFFF');
        for (const [hx, hr] of [[-58, 46], [0, 60], [58, 46]]) dot(hx, -152, hr, '#FFFFFF');
      } else if (o.hat === 'cap' || o.hat === 'helmet') {
        const col = o.hat === 'cap' ? '#2D3561' : GLD;
        shape(col, (q) => (q.arc(0, -46, 104, Math.PI, TAU), q.closePath()));
        box(-122, -56, 244, 24, 12, mix(col, '#000000', 0.25));
      } else if (o.hat === 'crown') {
        shape(GLD, (q) => {
          q.moveTo(-76, -84);
          for (const [hx, hy] of [[-88, -170], [-40, -124], [0, -184], [40, -124], [88, -170], [76, -84]]) q.lineTo(hx, hy);
          q.closePath();
        });
      }
    },
    { s, rot: o.rot }
  );

/** Whole person standing with the feet at y. s 0.62 is about 330 high. arms = angles from hanging down. */
export const man = (x: number, y: number, s = 0.6, o: PersonOpt = {}) =>
  at(
    x,
    y,
    () => {
      c.translate(0, -448);
      const shirt = o.shirt ?? COLS[(o.k ?? 0) % COLS.length];
      const skin = SKINS[(o.k ?? 0) % 4];
      const swing = o.walk ? Math.sin(T * 9) * 0.45 : 0.1;
      [-1, 1].forEach((q, j) => {
        const r = o.walk ? swing * q : q * 0.1;
        const [fx, fy] = [q * 28 + Math.sin(r) * 170, 262 + Math.cos(r) * 170];
        line(q * 28, 262, fx, fy, '#2D3561', 46);
        line(fx, fy, fx + (o.walk ? 24 : q * 22), fy + 6, '#1A1C2A', 30);
        if (j === 1) box(-74, 92, 148, 196, 56, lin(92, 288, mix(shirt, '#FFFFFF', 0.15), shirt));
      });
      [-1, 1].forEach((q, j) => {
        const r = (o.arms?.[j] ?? 0.3) * q + (o.walk ? -swing * q * 0.6 : 0);
        const [hx, hy] = [q * 62 + Math.sin(r) * 150, 126 + Math.cos(r) * 150];
        line(q * 62, 126, hx, hy, mix(shirt, '#000000', 0.18), 38);
        dot(hx, hy, 24, skin);
      });
      if (o.t) tx(o.t, 0, 190, 64, WHT, 124);
      box(-20, 74, 40, 40, 14, mix(skin, '#7A3F20', 0.25));
      face(0, 0, 0.9, { ...o, rot: 0 });
    },
    { s: s * pop(o.i), rot: o.rot, flip: o.flip, a: o.a }
  );
/** Row of people. */
export const crowd = (n: number, x: number, y: number, gap: number, s = 0.4, o: PersonOpt = {}) =>
  each(n, (j) => man(x + j * gap, y + Math.abs(wob(j, 6, 4)), s, { ...o, k: (o.k ?? 0) + j }));

/* ------------------------------- things ----------------------------- */

const placed = (x: number, y: number, s: number, o: Opt, fn: () => void) =>
  at(x, y, fn, { s: s * pop(o.i), rot: o.rot, a: o.a, flip: o.flip });

/** Counter or table; its top edge is at y. */
export const desk = (x: number, y: number, w = 300, h = 150, col = '#8A5A3A', label?: string) => {
  box(x - w / 2, y, w, h, 10, lin(y, y + h, col, mix(col, '#000000', 0.35)));
  box(x - w / 2 - 14, y - 14, w + 28, 28, 14, mix(col, '#FFFFFF', 0.25));
  if (label) tx(label, x, y + h / 2 + 8, 38, WHT, w - 24);
};
export const house = (x: number, y: number, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.col ?? ORG;
    box(-90, -120, 180, 120, 6, lin(-120, 0, mix(col, '#FFFFFF', 0.35), col));
    shape(mix(col, '#000000', 0.45), (q) => (q.moveTo(-116, -112), q.lineTo(0, -206), q.lineTo(116, -112), q.closePath()));
    box(-24, -66, 48, 66, 6, '#4A2E1E');
    box(-74, -92, 38, 36, 5, '#FFE9A8');
    box(36, -92, 38, 36, 5, '#FFE9A8');
    if (o.t) tx(o.t, 0, 32, 38, WHT, 230, true);
  });
/** Building with n floors, bottom at y. */
export const tower = (x: number, y: number, n = 3, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.col ?? '#5A6BB0';
    box(-95, -n * 72 - 34, 190, n * 72 + 34, 8, lin(-n * 72, 0, mix(col, '#FFFFFF', 0.25), col));
    each(n, (j) => each(3, (k) => box(-74 + k * 54, -n * 72 - 12 + j * 72, 40, 42, 5, (j + k) % 3 ? '#FFE9A8' : '#8FB4E8')));
    if (o.t) tx(o.t, 0, 32, 38, WHT, 260, true);
  });
/** Shop with a striped roof, bottom at y. */
export const shop = (x: number, y: number, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.col ?? RED;
    box(-120, -150, 240, 150, 8, '#F0DFC0');
    box(-100, -96, 120, 70, 6, '#8FD0F5');
    box(40, -100, 60, 100, 6, '#6B4326');
    each(6, (j) => box(-135 + j * 45, -196, 45, 58, [0, 0, 18, 18], j % 2 ? WHT : col));
    if (o.t) tx(o.t, 0, 32, 40, WHT, 280, true);
  });
/** Sheet of paper with lines of text. */
export const paper = (x: number, y: number, w: number, h: number, lines: string[] = [], o: Opt & { size?: number; bg?: string; ink?: string } = {}) =>
  placed(x, y, 1, o, () => {
    box(-w / 2 + 6, -h / 2 + 8, w, h, 12, 'rgba(0,0,0,0.3)');
    box(-w / 2, -h / 2, w, h, 12, o.bg ?? '#FBF6E6', o.col, 6);
    const step = h / (lines.length + 0.6);
    lines.forEach((s, j) => tx(s, 0, -h / 2 + step * (j + 0.85), Math.min(o.size ?? 38, step * 0.85), o.ink ?? '#22264A', w - 28));
  });
/** Blackboard. */
export const board = (x: number, y: number, w: number, h: number, lines: string[] = [], o: Opt & { size?: number } = {}) =>
  paper(x, y, w, h, lines, { bg: '#1E4A3A', ink: '#F2FFF6', col: '#A8703E', ...o });
/** Door; open 0..1. */
export const door = (x: number, y: number, open = 0, s = 1, col = '#8A5A3A', label?: string) =>
  at(
    x,
    y,
    () => {
      box(-74, -252, 148, 252, 8, '#120E24', '#D9B98A', 12);
      box(-66, -244, 132 * (1 - open * 0.82), 244, 4, lin(-244, 0, mix(col, '#FFFFFF', 0.2), col));
      if (open < 0.6) dot(44 - open * 100, -120, 9, GLD);
      if (label) tx(label, 0, -286, 40, WHT, 300, true);
    },
    { s }
  );
/** Envelope or parcel box. */
export const mail = (x: number, y: number, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    box(-70, -46, 140, 92, 10, o.col ?? '#FBF6E6', '#C9B98A', 5);
    path([[-66, -40], [0, 14], [66, -40]], '#C9B98A', 5);
    if (o.t) P(o.t, 0, 74, undefined, { size: 32, w: 260 });
  });
export const parcel = (x: number, y: number, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.col ?? '#C98A4E';
    box(-60, -52, 120, 104, 10, lin(-52, 52, mix(col, '#FFFFFF', 0.25), col), mix(col, '#000000', 0.3), 5);
    box(-12, -52, 24, 104, 0, 'rgba(255,255,255,0.35)');
    if (o.t) tx(o.t, 0, 4, 40, DRK, 110);
  });
/** Phone with a screen that lists lines. */
export const phone = (x: number, y: number, s = 1, lines: string[] = [], o: Opt = {}) =>
  placed(x, y, s, o, () => {
    box(-92, -170, 184, 340, 28, '#14162B', '#8A93B8', 7);
    box(-78, -148, 156, 296, 14, '#2A3260');
    lines.forEach((t, j) => {
      box(-68, -134 + j * 58, 136, 48, 10, 'rgba(255,255,255,0.14)');
      tx(t, 0, -109 + j * 58, 34, WHT, 124);
    });
  });
/** Server rack with blinking lights, middle at (x, y). */
export const server = (x: number, y: number, s = 1, o: Opt & { t?: string; load?: number; down?: boolean } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.down ? '#6B2A38' : (o.col ?? '#3E4C86');
    each(3, (j) => {
      box(-80, -88 + j * 60, 160, 52, 9, lin(-88 + j * 60, -36 + j * 60, mix(col, '#FFFFFF', 0.22), col), mix(col, '#FFFFFF', 0.35), 4);
      each(2, (k) => dot(-58 + k * 22, -62 + j * 60, 7, o.down ? RED : Math.sin(T * 7 + j * 2 + k * 4) > -0.2 ? GRN : '#1E5A3A'));
      line(4, -62 + j * 60, 60, -62 + j * 60, 'rgba(255,255,255,0.35)', 6);
    });
    if (o.load !== undefined) bar(0, 104, 160, o.load);
    if (o.t) tx(o.t, 0, o.load === undefined ? 118 : 138, 40, WHT, 260, true);
  });
/** Database cylinder. */
export const db = (x: number, y: number, s = 1, o: Opt & { t?: string } = {}) =>
  placed(x, y, s, o, () => {
    const col = o.col ?? VIO;
    box(-74, -66, 148, 140, 0, lin(-66, 74, mix(col, '#FFFFFF', 0.15), mix(col, '#000000', 0.35)));
    oval(0, 74, 74, 24, mix(col, '#000000', 0.35));
    for (const q of [30, -18]) shape(null, (g) => g.ellipse(0, q, 74, 24, 0, 0, Math.PI), 'rgba(255,255,255,0.45)', 5);
    oval(0, -66, 74, 24, mix(col, '#FFFFFF', 0.45));
    if (o.t) tx(o.t, 0, 122, 40, WHT, 280, true);
  });
/** Card with a border around some drawing. */
export const card = (x: number, y: number, w: number, h: number, col = GLD, i?: number, fn?: () => void, title?: string) =>
  at(
    x,
    y,
    () => {
      box(-w / 2, -h / 2, w, h, 24, 'rgba(10,13,38,0.5)', col, 6);
      fn?.();
      if (title) P(title, 0, -h / 2, undefined, { col, w: w - 60 });
    },
    { s: pop(i) }
  );
export const clock = (x: number, y: number, r: number, turns: number, col = GLD) => {
  dot(x, y, r, '#F7F3EA', col, r * 0.14);
  each(12, (j) => {
    const a = (j / 12) * TAU;
    line(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74, x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, '#8A93B8', r * 0.05);
  });
  const a = turns * TAU - Math.PI / 2;
  const h = (turns * TAU) / 12 - Math.PI / 2;
  line(x, y, x + Math.cos(h) * r * 0.42, y + Math.sin(h) * r * 0.42, DRK, r * 0.11);
  line(x, y, x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, RED, r * 0.07);
};
/** Row or column of numbered boxes. */
export const cells = (vals: Array<string | number>, x: number, y: number, size = 90, o: { col?: (i: number) => string; gap?: number; from?: number } = {}) => {
  const gap = o.gap ?? 10;
  vals.forEach((v, j) => {
    const cx = x + (j - (vals.length - 1) / 2) * (size + gap);
    at(cx, y, () => {
      const col = o.col?.(j) ?? BLU;
      box(-size / 2, -size / 2, size, size, 14, mix(col, DRK, 0.55), col, 6);
      tx(String(v), 0, 3, size * 0.5, WHT, size - 14);
    }, { s: o.from === undefined ? 1 : b(o.from + j, 0.45, eBack) });
  });
};
/** Water drops, smoke and other small moving things. */
export const drops = (n: number, x: number, y: number, w: number, h: number, col = '#7CCBFF', r = 9) =>
  run(n, 0.9, (p, i, f) => at(x + ((i * 0.618) % 1) * w - w / 2, y + p * h, () => dot(0, 0, r, col), { a: f }));
export const steam = (x: number, y: number, h = 90) =>
  run(4, 0.5, (p, i, f) => at(x + (i % 2 ? 16 : -16) + Math.sin(p * 6 + i) * 9, y - p * h, () => dot(0, 0, 10 + p * 16, '#FFFFFF'), { a: 0.3 * f }));
/** Something that flies from one point to another when mark i is spoken. */
export const fly = (i: number, x1: number, y1: number, x2: number, y2: number, fn: () => void, o: { len?: number; arc?: number; keep?: boolean } = {}) => {
  const k = b(i, o.len ?? 0.9, eIO);
  if (k <= 0 || (k >= 1 && o.keep === false)) return;
  at(lerp(x1, x2, k), lerp(y1, y2, k) - Math.sin(k * Math.PI) * (o.arc ?? 60), fn);
};

/* ---------------------------- backgrounds --------------------------- */

export type Bg = 'day' | 'room' | 'night' | 'office' | 'warm' | 'plain';
const BGS: Record<Bg, [top: string, bottom: string, floor: string | null]> = {
  day: ['#3E8FE0', '#BFE6FF', '#4FA85E'],
  room: ['#4A3A78', '#6E5AA8', '#8A5F42'],
  night: ['#0B1030', '#2A2A66', '#20264F'],
  office: ['#22436B', '#3F719C', '#3A4668'],
  warm: ['#7A3A2A', '#D9824A', '#6B3F2A'],
  plain: ['#1B1546', '#33257A', null],
};
/** The floor line: people stand around here. */
export const FLOOR = 230;

function background(bg: Bg) {
  const [top, bottom, floor] = BGS[bg];
  box(-500, -300, VIEW_W, VIEW_H, 0, lin(-300, 300, top, bottom));
  if (bg === 'plain') {
    each(12, (j) => {
      const a = (j / 12) * TAU + T * 0.04;
      shape('rgba(255,255,255,0.035)', (q) => {
        q.moveTo(0, 0);
        q.lineTo(Math.cos(a) * 800, Math.sin(a) * 800);
        q.lineTo(Math.cos(a + 0.26) * 800, Math.sin(a + 0.26) * 800);
        q.closePath();
      });
    });
  }
  if (bg === 'night') each(40, (j) => at(((j * 397) % 1000) - 500, ((j * 211) % 420) - 300, () => dot(0, 0, 2 + (j % 3), '#FFFFFF'), { a: 0.4 + 0.4 * Math.sin(T * 2 + j) }));
  if (bg === 'day') {
    each(3, (j) => {
      const x = ((j * 380 + T * 12) % 1240) - 620;
      at(x, -220 + j * 34, () => {
        for (const [dx, dy, r] of [[-44, 8, 28], [0, -8, 40], [44, 8, 30]]) dot(dx, dy, r, '#FFFFFF');
        box(-70, 6, 140, 32, 16, '#FFFFFF');
      }, { a: 0.75, s: 0.8 });
    });
  }
  if (floor) box(-500, 150, VIEW_W, 200, 0, lin(150, 300, floor, mix(floor, '#000000', 0.4)));
}

/* ------------------------------- story ------------------------------ */

export interface StoryStep {
  say: string;
  /** Places of the "|" marks as a part 0..1 of the text. */
  marks: number[];
  draw: () => void;
}
export interface Story {
  bg: Bg;
  steps: StoryStep[];
}

const parse = (text: string) => {
  const say = text.replaceAll('|', '');
  const marks: number[] = [];
  let seen = 0;
  for (const part of text.split('|').slice(0, -1)) {
    seen += part.length;
    marks.push(seen / say.length);
  }
  return { say, marks };
};

/** Text in one line, or in two when one line would be too small. */
const two = (s: string, x: number, y: number, size: number, col: string, w: number) => {
  c.font = `800 ${size}px ${font}`;
  const words = s.split(' ');
  if (c.measureText(s).width <= w * 1.12 || words.length < 2) return tx(s, x, y, size, col, w);
  const wide = (from: number, to?: number) => c.measureText(words.slice(from, to).join(' ')).width;
  let cut = 1;
  for (let i = 2; i < words.length; i += 1) if (Math.max(wide(0, i), wide(i)) < Math.max(wide(0, cut), wide(cut))) cut = i;
  tx(words.slice(0, cut).join(' '), x, y - size * 0.52, size * 0.92, col, w);
  tx(words.slice(cut).join(' '), x, y + size * 0.52, size * 0.92, col, w);
};

/** Last picture of a story: everyday thing = technical word, one row per mark. */
export type Pair = [emoji: string, everyday: string, technical: string];
const pairs = (rows: Pair[]) => () => {
  const h = Math.min(150, 500 / rows.length);
  rows.forEach(([e, l, r], j) => {
    const y = (j - (rows.length - 1) / 2) * h;
    at(lerp(-60, 0, b(j + 1)), y, () => {
      box(-470, -h * 0.42, 400, h * 0.84, 24, 'rgba(255,255,255,0.12)');
      E(e, -410, 0, h * 0.56, { rot: wob(j, 0.05) });
      two(l, -215, 2, 42, WHT, 260);
    }, { a: b(j + 1) });
    at(0, y, () => {
      A(j + 1, -54, 0, 54, 0, GLD, 12);
    });
    at(lerp(120, 0, b(j + 1)), y, () => {
      box(76, -h * 0.42, 394, h * 0.84, 24, 'rgba(46,196,182,0.28)', TEA, 5);
      two(r, 273, 2, 42, '#D6FFF8', 360);
    }, { a: b(j + 1) });
  });
};

/** A story: pictures with text, and at the end what each thing means. */
export function story(bg: Bg, scenes: Array<[text: string, draw: () => void]>, end: [text: string, rows: Pair[]]): Story {
  const [text, rows] = end;
  return {
    bg,
    steps: [...scenes, [text, pairs(rows)] as const].map(([t, draw]) => ({ ...parse(t), draw })),
  };
}

export type Stories = Record<string, Story>;

/** Draws one moment of a story. hits = seconds since each mark (negative = not yet). */
export function paint(ctx: Ctx, width: number, family: string, s: Story, index: number, time: number, hits: number[]) {
  c = ctx;
  font = family;
  T = time;
  ages = hits;
  const scale = width / VIEW_W;
  c.setTransform(scale, 0, 0, scale, width / 2, (VIEW_H * scale) / 2);
  c.globalAlpha = 1;
  const last = index === s.steps.length - 1;
  background(last ? 'plain' : s.bg);
  c.save();
  s.steps[index].draw();
  c.restore();
}
