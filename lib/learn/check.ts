import { foldStates, frameAt, motionMs, STAGE_W, type Anim, type Item } from './stage';

const FULL = 0.5;

const labelRoom = (item: Item): number => {
  if (item.k === 'row') {
    return Math.min(
      99,
      ...(item.c ?? []).map((v, i) => (v ? ((item.cw?.[i] ?? 0) - 6) / (v.length * 0.62) : 99))
    );
  }
  const room = (text: string | undefined, width: number, ratio: number) =>
    text ? width / (text.length * ratio) : 99;
  if (item.k === 'node') return Math.min(room(item.t, item.w - 10, 0.57), room(item.s, item.w - 8, 0.57));
  if (item.k === 'cell') return Math.min(room(item.t, item.w - 6, 0.62), room(item.s, item.w - 4, 0.57));
  if (item.k === 'dot') return room(item.t, item.w - 8, 0.62);
  return 99;
};

/** Things a person would see as broken: off stage, overlapping boxes, tiny text. */
export function problems(anim: Anim): string[] {
  const found = new Set<string>();
  const states = foldStates(anim);
  anim.steps.forEach((step, si) => {
    const { items } = frameAt(anim, states, si, motionMs(step));
    for (const item of items) {
      const where = `step ${si + 1}: "${item.id}"`;
      const half = item.k === 'text' ? ((item.t?.length ?? 0) * (item.fs ?? 12) * 0.56) / 2 : item.w / 2;
      if (item.x - half < -1 || item.x + half > STAGE_W + 1) found.add(`${where} leaves the stage sideways`);
      if (item.y - item.h / 2 < -1 || item.y + item.h / 2 > anim.h + 1) found.add(`${where} leaves the stage up/down`);
      if (labelRoom(item) < 8) found.add(`${where} text too small: "${item.t}" / "${item.s}"`);
    }
    const solid = items.filter((i) => ['node', 'cell', 'row', 'dot', 'tag'].includes(i.k) && (i.o ?? 1) > FULL && i.w > 10);
    solid.forEach((a, i) => {
      for (const b of solid.slice(i + 1)) {
        const dx = (a.w + b.w) / 2 - Math.abs(a.x - b.x);
        const dy = (a.h + b.h) / 2 - Math.abs(a.y - b.y);
        const apart = a.k === 'dot' && b.k === 'dot' && Math.hypot(a.x - b.x, a.y - b.y) > (a.w + b.w) / 2 - 3;
        if (dx > 3 && dy > 3 && !apart) found.add(`step ${si + 1}: "${a.id}" overlaps "${b.id}"`);
      }
    });
  });
  return [...found];
}
