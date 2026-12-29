import { scene, type Anim, type Scene } from '../stage';

const join = (id: string, idx: number[]) => idx.map((i) => `${id}${i}`).join(',');
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** Grid of cells `${id}${row}_${col}`. */
function grid(s: Scene, id: string, rows: string[][], x: number, y: number, size: number, gap = 4) {
  rows.forEach((row, r) =>
    row.forEach((t, c) => s.cell(`${id}${r}_${c}`, x + c * (size + gap) + size / 2, y + r * (size + gap) + size / 2, t, { w: size, h: size }))
  );
}

export const dsa: Record<string, Anim[]> = {
  arrays: [
    scene('Row first or column first: the cache decides', 320, (s) => {
      grid(s, 'm', range(0, 3).map((r) => range(0, 7).map((c) => `${r},${c}`)), 38, 20, 38, 5);
      s.node('c', 110, 255, 'L1 cache', 'cpu', { s: 'empty', tone: 'gray', w: 130 });
      s.text('t', 310, 245, 'miss 0, hit 0', { fs: 14 });
      s.text('u', 310, 275, '', { fs: 13 });
      const row = (r: number) => range(0, 7).map((c) => `m${r}_${c}`).join(',');
      s.hl = [1, 2, 3];
      s.step('An int array of arrays. Each row is one block in memory. The CPU never loads one int. It loads a cache line of 64 bytes.');
      s.step('Row first: reading the first cell costs a miss, about 100 nanoseconds. But 16 ints came with it.', { m0_0: 'red' }, { [row(0)]: 'cyan', c: 'cyan|row 0', t: { t: 'miss 1, hit 0' } });
      s.step('The next cells are hits, one nanosecond each. And the hardware sees the pattern and loads the next line before you ask.', { [row(0)]: 'green', t: { t: 'miss 1, hit 7', tone: 'green' } });
      s.hl = [5, 6, 7];
      s.step('Column first: every step jumps to another row, so to another cache line. Nearly every read is a miss.', { [row(0)]: 'plain', c: 'red|always the wrong line' }, { m0_0: 'red' }, { m1_0: 'red' }, { m2_0: 'red' }, { m3_0: 'red', t: { t: 'miss 4, hit 0', tone: 'red' } });
      s.step('Both loops are O of n squared. In a big matrix, the second one is 5 to 20 times slower. Big O does not know the cache.', { u: { t: 'same Big O, 10x slower', tone: 'red' } });
      s.step('This is also why ArrayList beats LinkedList nearly always, even for inserting in the middle: moving memory is fast, following pointers is not.', { c: 'green|likes arrays', u: { t: 'pointer chasing = misses', tone: 'amber' } });
    }, {
      code: `for (int r = 0; r < n; r++)        // row first: fast
  for (int c = 0; c < n; c++)
    sum += m[r][c];

for (int c = 0; c < n; c++)        // column first: slow
  for (int r = 0; r < n; r++)
    sum += m[r][c];`,
    }),
  ],

  strings: [
    (() => {
      const text = 'ababcabab';
      const pat = 'abab';
      const fail = [0, 0, 1, 2];
      return scene('KMP: never go back in the text', 290, (s) => {
        s.arr('t', [...text], 60, { size: 36, gap: 5 });
        const x0 = s.xOf('t', 0);
        [...pat].forEach((ch, i) => s.cell(`p${i}`, x0 + i * 41, 145, ch, { w: 36, h: 36, tone: 'cyan' }));
        s.text('f', 210, 215, 'fail table of "abab": 0 0 1 2', { fs: 14 });
        s.ptr('I', 'i', 't', 0, 'above', 'amber');
        s.hl = [1, 2];
        s.step('We search abab. The slow way goes back in the text after every mismatch. KMP never does.');
        s.step('The table says: how long is the start of the pattern that is also its end? After abab, the last two letters, ab, are again a start.', { f: { tone: 'amber' } });
        let k = 0;
        const found: number[] = [];
        for (let i = 0; i < text.length; i += 1) {
          let jumped = '';
          s.mv('I', 't', i);
          while (k > 0 && (k === pat.length || text[i] !== pat[k])) {
            const old = k;
            k = fail[k - 1];
            jumped = `${jumped || `"${text[i]}" does not fit after ${old} letters. `}`;
          }
          if (text[i] === pat[k]) k += 1;
          const shift = i - k + 1;
          s.v = { i, k };
          s.hl = jumped ? 4 : 5;
          const move = Object.fromEntries(range(0, 3).map((j) => [`p${j}`, { x: x0 + (Math.min(shift, text.length - 1) + j) * 41, tone: j < k ? 'green' : 'cyan', o: shift + j < text.length ? 1 : 0.15 } as const]));
          if (k === pat.length) {
            found.push(i - k + 1);
            s.hl = 6;
            s.step(`Found at index ${i - k + 1}. For the next search we do not start from zero. We keep the two letters that already fit.`, move, { [`t${i - 3},t${i - 2},t${i - 1},t${i}`]: 'green' });
          } else if (jumped) {
            s.step(`${jumped}The pattern slides, k becomes ${k}, and i stays where it is.`, move, { [`t${i}`]: k ? 'amber' : 'red' });
          } else if (i === 1 || i === 6) {
            s.step(`Letters fit, so k grows to ${k}.`, move);
          } else {
            s.set('I', { x: s.xOf('t', i) });
            for (const [id, p] of Object.entries(move)) s.set(id, p);
          }
        }
        s.step(`Found at ${found.join(' and ')}. Every letter of the text was read once: O of n plus m, and it works on a stream.`);
      }, {
        code: `int[] fail = buildTable(p);           // longest border per prefix
int k = 0;                            // matched letters
for (int i = 0; i < t.length(); i++) {
  while (k > 0 && (k == m || t.charAt(i) != p.charAt(k))) k = fail[k - 1];
  if (t.charAt(i) == p.charAt(k)) k++;
  if (k == m) report(i - m + 1);
}`,
      });
    })(),
  ],

  hashing: [
    scene('HashMap: resize, and the attack on one bucket', 330, (s) => {
      const place = (id: string, h: number, n: number, y = 70) => ({ x: s.xOf('b', h % n), y });
      s.arr('b', ['', '', '', '', '', '', '', ''], 120, { size: 40, gap: 8 });
      s.set('b4', 'dim');
      const hs = [1, 5, 9, 13];
      s.step('A table with 4 places, later 8. The index is hash and n minus 1. That is only the last bits, so n must be a power of two.', { 'b4,b5,b6,b7': 'dim' });
      hs.forEach((h, i) => s.dot(`h${h}`, s.xOf('b', 1), 170 + i * 42, String(h), { tone: 'blue', w: 34, h: 34 }));
      s.step('The hashes 1, 5, 9 and 13 all end with the bits 01. All four go into bucket 1, and the map is only a slow list now.', { b1: 'red' });
      s.step('At 75 percent, the table doubles. Now one more bit counts. For each entry there are only two ways: stay, or move by the old size, 4.', { 'b4,b5,b6,b7': 'show plain' });
      s.step('5 and 13 have this bit, so they move from 1 to 5. No hash is calculated again.', { h5: { ...place('b', 5, 8, 170) }, h13: { ...place('b', 13, 8, 212) }, h9: { y: 212 }, b1: 'green', b5: 'green' });
      s.step('Resizing copies everything. For a million entries it happens 17 times. So give the size: HashMap.newHashMap(1_000_000).');
      s.step('An attacker sends many keys with the same hash. Since Java 8, a bucket with 8 entries becomes a red-black tree, if the table has 64 places or more.', { b1: 'red', 'h1,h9': 'red' });
      s.step('So the worst case is log n and not n, but only if the keys are Comparable. Strings are. Your own key class maybe not.', { b1: 'green', 'h1,h9': 'green' });
      s.step('And never change a key inside the map. Its hash changes, but it stays in the old bucket. The entry is there, and nobody finds it.', { h9: 'gray' });
    }, {
      code: `int h = key.hashCode();
int index = (h ^ (h >>> 16)) & (n - 1);   // mix high bits in
// resize: n doubles
if ((h & oldCap) == 0) stayAt(index);
else                   moveTo(index + oldCap);`,
    }),
  ],

  'two-pointers': [
    (() => {
      const a = [3, 0, 2, 0, 4, 1, 3];
      return scene('Trapping rain water in O(1) memory', 300, (s) => {
        const base = 210;
        const x = (i: number) => 60 + i * 50;
        a.forEach((h, i) => {
          if (h) s.cell(`w${i}`, x(i), base - (h * 38) / 2, String(h), { w: 44, h: h * 38, tone: 'gray' });
          s.text(`i${i}`, x(i), base + 14, String(i), { fs: 11, tone: 'gray' });
        });
        s.tag('L', x(0), base + 42, 'left', { dir: 'up', tone: 'amber' });
        s.tag('R', x(6), base + 68, 'right', { dir: 'up', tone: 'cyan' });
        s.hl = [1, 2];
        s.step('Water over a place = the smaller one of the highest wall on the left and on the right, minus its own height.');
        let l = 0;
        let r = a.length - 1;
        let ml = 0;
        let mr = 0;
        let sum = 0;
        while (l < r) {
          const left = a[l] < a[r];
          const i = left ? l : r;
          if (left) ml = Math.max(ml, a[i]);
          else mr = Math.max(mr, a[i]);
          const limit = left ? ml : mr;
          const water = limit - a[i];
          sum += water;
          if (left) l += 1;
          else r -= 1;
          s.v = { maxLeft: ml, maxRight: mr, water: sum };
          s.hl = left ? [4, 5, 6] : [8, 9];
          if (water > 0) s.cell(`q${i}`, x(i), base - a[i] * 38 - (water * 38) / 2, `+${water}`, { w: 44, h: water * 38, tone: 'cyan' });
          const side = left ? 'left' : 'right';
          s.step(
            `The ${side} side is ${left ? 'lower' : 'not higher'}, so it decides. Highest wall on the ${side} is ${limit}. ${water ? `Place ${i} holds ${limit} minus ${a[i]}, so ${water}.` : `Place ${i} is this wall itself, no water.`}`,
            { [left ? 'L' : 'R']: { x: x(left ? l : r) } }
          );
        }
        s.step(`The pointers meet. Total: ${sum}. The trick: on the lower side, the other wall is surely high enough, so we need not know it exactly.`);
      }, {
        code: `int l = 0, r = h.length - 1;
int maxL = 0, maxR = 0, water = 0;
while (l < r) {
  if (h[l] < h[r]) {
    maxL = Math.max(maxL, h[l]);
    water += maxL - h[l++];
  } else {
    maxR = Math.max(maxR, h[r]);
    water += maxR - h[r--];
  }
}`,
      });
    })(),
  ],

  'sliding-window': [
    (() => {
      const a = [4, 2, 5, 1, 3, 6, 2];
      const k = 3;
      return scene('Maximum of each window with a monotonic deque', 290, (s) => {
        s.arr('a', a, 70, { size: 44, gap: 7 });
        s.zone('w', s.xOf('a', 0) - 26, 42, 52 + 2 * 51, 56, '', { tone: 'amber' });
        s.text('d', 210, 165, 'deque: empty', { fs: 16, tone: 'cyan' });
        s.text('m', 210, 215, 'maximum: -', { fs: 16 });
        s.hl = 1;
        s.step('The window has 3 numbers. Calculating the maximum again each time costs n times k. We want O of n.');
        const dq: number[] = [];
        const out: number[] = [];
        a.forEach((v, i) => {
          const old = dq.length && dq[0] <= i - k ? dq.shift() : undefined;
          const gone: number[] = [];
          while (dq.length && a[dq[dq.length - 1]] <= v) gone.push(a[dq.pop()!]);
          dq.push(i);
          if (i >= k - 1) out.push(a[dq[0]]);
          s.v = { i, deque: dq.map((j) => a[j]).join(' ') };
          s.hl = gone.length ? 4 : old !== undefined ? 3 : [5, 6];
          const from = Math.max(0, i - k + 1);
          const say = `${old !== undefined ? `${a[old]} left the window, so it leaves the front. ` : ''}${gone.length ? `${v} comes. ${gone.join(' and ')} ${gone.length > 1 ? 'are' : 'is'} smaller and older, and can never be a maximum again. Out.` : `${v} comes to the end. It may become the maximum later.`}`;
          s.step(say, { w: { x: (s.xOf('a', from) + s.xOf('a', Math.max(i, k - 1))) / 2 } }, {
            [join('a', range(0, a.length - 1).filter((j) => !dq.includes(j)))]: 'plain',
            [join('a', dq)]: 'cyan',
          }, { d: { t: `deque: ${dq.map((j) => a[j]).join('  ')}` }, m: { t: out.length ? `maximum: ${out.join('  ')}` : 'maximum: -', tone: 'green' } });
        });
        s.step('Every number goes in once and out once, so it is O of n in total. The front is always the maximum.');
      }, {
        code: `Deque<Integer> dq = new ArrayDeque<>();   // indexes, values go down
for (int i = 0; i < a.length; i++) {
  if (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();
  while (!dq.isEmpty() && a[dq.peekLast()] <= a[i]) dq.pollLast();
  dq.addLast(i);
  if (i >= k - 1) out.add(a[dq.peekFirst()]);
}`,
      });
    })(),
  ],

  'binary-search': [
    (() => {
      const w = [3, 2, 2, 4, 1, 4];
      const days = 3;
      const need = (cap: number) => {
        let d = 1;
        let load = 0;
        for (const x of w) {
          if (load + x > cap) {
            d += 1;
            load = 0;
          }
          load += x;
        }
        return d;
      };
      return scene('Binary search on the answer', 290, (s) => {
        s.arr('p', w, 45, { size: 40, gap: 8, idx: false, tone: 'orange' });
        const caps = range(4, 16);
        caps.forEach((c, i) => s.cell(`c${c}`, 30 + i * 30, 150, String(c), { w: 27, h: 36 }));
        s.text('t', 210, 215, 'capacity of the ship', { fs: 13 });
        s.hl = 1;
        s.step('Send these packages in this order within 3 days. How small can the ship be? Nothing is sorted here. But the answers are.');
        s.step('If 7 is enough, then 8 is enough too. So the line of capacities looks like: no, no, no, yes, yes, yes. We search the first yes.', { p0: 'orange' });
        let lo = 4;
        let hi = 16;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          const d = need(mid);
          const ok = d <= days;
          s.v = { lo, hi, mid, 'days needed': d };
          s.hl = ok ? 5 : 6;
          const cut = ok ? range(mid + 1, hi) : range(lo, mid);
          s.step(`Try ${mid}: load greedily, it takes ${d} days. ${ok ? `Good, so all bigger ones are good too. ${mid} stays a candidate.` : 'Too slow, so all smaller ones are too slow as well.'}`, { [`c${mid}`]: 'amber' }, { [join('c', cut)]: ok ? 'dim green' : 'dim red', ...(ok ? { [`c${mid}`]: 'green' } : {}) });
          if (ok) hi = mid;
          else lo = mid + 1;
        }
        s.v = { answer: lo };
        s.hl = 7;
        s.step(`lo and hi meet at ${lo}. That is the smallest ship.`, { [`c${lo}`]: 'show green' });
        s.step('Signal words in an interview: the smallest maximum, or the largest minimum. Then ask if a yes stays a yes. The cost is n times log of the range.');
      }, {
        code: `int lo = max(w), hi = sum(w);           // range of answers
while (lo < hi) {                       // find the first "yes"
  int mid = lo + (hi - lo) / 2;
  boolean ok = daysNeeded(w, mid) <= days;
  if (ok) hi = mid;                     // mid may be the answer
  else    lo = mid + 1;                 // mid is surely not
}
return lo;`,
      });
    })(),
  ],

  recursion: [
    (() => {
      const L = [2, 5, 8];
      const R = [1, 4, 9];
      return scene('Merge sort counts wrong pairs on the way', 310, (s) => {
        s.arr('l', L, 60, { size: 46, gap: 8, x: 30, idx: false, tone: 'blue' });
        s.arr('r', R, 60, { size: 46, gap: 8, x: 236, idx: false, tone: 'violet' });
        s.arr('o', ['', '', '', '', '', ''], 190, { size: 46, gap: 8, idx: false });
        s.text('t', 210, 260, 'inversions: 0', { fs: 15 });
        s.hl = [1, 2, 3];
        s.step('An inversion is a bigger number before a smaller one. Comparing all pairs is O of n squared. Merge sort gives the count nearly for free.');
        s.step('Trust the recursion: both halves are already sorted, and their own inversions are counted. Only the pairs between the halves are missing.');
        let i = 0;
        let j = 0;
        let inv = 0;
        for (let k = 0; k < 6; k += 1) {
          const fromLeft = j >= R.length || (i < L.length && L[i] <= R[j]);
          const id = fromLeft ? `l${i}` : `r${j}`;
          const v = fromLeft ? L[i] : R[j];
          const rest = L.length - i;
          if (fromLeft) i += 1;
          else {
            j += 1;
            inv += rest;
          }
          s.v = { i, j, inversions: inv };
          s.hl = fromLeft ? 6 : [7, 8];
          const beat = { [id]: { x: s.xOf('o', k), y: 190, tone: fromLeft ? 'green' : 'amber' }, [`o${k}`]: { o: 0 } } as const;
          if (fromLeft) s.step(`${v} comes from the left. No new inversion.`, beat);
          else if (rest) s.step(`${v} comes from the right, but ${rest} number${rest > 1 ? 's are' : ' is'} still waiting on the left. All of them are bigger. So plus ${rest} at once.`, beat, { t: { t: `inversions: ${inv}`, tone: 'amber' } });
          else s.step(`${v} is the last one, and nobody waits on the left.`, beat);
        }
        s.step(`The answer is ${inv}, in O of n log n. The pattern: solve both halves, and do the work for the pairs while combining.`);
      }, {
        code: `long sort(int[] a, int lo, int hi) {         // returns inversions
  if (hi - lo < 1) return 0;
  long inv = sort(a, lo, mid) + sort(a, mid + 1, hi);
  int i = lo, j = mid + 1;
  while (i <= mid || j <= hi) {
    if (j > hi || (i <= mid && a[i] <= a[j])) out[k++] = a[i++];
    else { out[k++] = a[j++];
           inv += mid - i + 1; }             // all that wait on the left
  }
  return inv;
}`,
      });
    })(),
  ],

  backtracking: [
    (() => {
      const n = 4;
      return scene('4 queens: prune early, undo always', 320, (s) => {
        grid(s, 'q', range(0, 3).map(() => range(0, 3).map(() => '')), 30, 30, 52, 5);
        s.text('t', 340, 60, 'row 0', { fs: 15 });
        s.text('u', 340, 100, 'full tree: 256', { fs: 13 });
        s.text('w', 340, 130, 'visited: 0', { fs: 13, tone: 'green' });
        s.hl = [1, 2];
        s.step('Four queens, and none may attack another one. One queen per row, so we only choose the column. That is 4 to the power of 4 ways.');
        const cols: number[] = [];
        let visited = 0;
        let done = false;
        const attack = (r: number, c: number) => cols.findIndex((cc, rr) => cc === c || Math.abs(cc - c) === r - rr);
        const solve = (r: number) => {
          if (r === n) {
            done = true;
            return;
          }
          const bad = range(0, 3).filter((c) => attack(r, c) >= 0);
          const free = range(0, 3).filter((c) => attack(r, c) < 0);
          s.v = { row: r, 'free columns': free.length ? free.join(', ') : 'none' };
          if (!free.length) {
            s.hl = 4;
            s.step(`Row ${r}: every column is attacked. Dead end. We stop here and do not try the rows below. This is pruning.`, { [bad.map((c) => `q${r}_${c}`).join(',')]: 'red', t: { t: `row ${r}: dead end`, tone: 'red' } });
            s.set(bad.map((c) => `q${r}_${c}`).join(','), 'plain');
            return;
          }
          for (const c of free) {
            cols.push(c);
            visited += 1;
            s.hl = [5, 6];
            for (const b of bad) s.set(`q${r}_${b}`, 'dim');
            s.step(`Row ${r}: put the queen on column ${c}. ${r === 0 ? 'Its column and diagonals are now closed for the others.' : 'It is the next free place.'}`, { [`q${r}_${c}`]: { t: 'Q', tone: 'green' }, t: { t: `row ${r}`, tone: 'plain' }, w: { t: `visited: ${visited}` } });
            solve(r + 1);
            if (done) return;
            cols.pop();
            s.hl = 7;
            s.set(`q${r}_${c}`, { t: '', tone: 'plain' });
          }
          for (const b of bad) s.set(`q${r}_${b}`, { o: 1 });
        };
        // `set` on several ids at once
        const set = s.set.bind(s);
        s.set = (id, patch) => id.split(',').forEach((one) => set(one, patch));
        solve(0);
        s.v = { solution: cols.join(', ') };
        s.hl = 3;
        s.step(`Solved after ${visited} placed queens and not 256. For 8 queens it is about 2,000 and not 16 million. The pruning is the algorithm.`, { t: { t: 'solved', tone: 'green' } });
      }, {
        code: `boolean solve(int row) {
  if (row == n) return true;              // all placed
  for (int c = 0; c < n; c++) {
    if (col[c] || diag1[row + c] || diag2[row - c + n]) continue;
    col[c] = diag1[row + c] = diag2[row - c + n] = true;    // choose
    if (solve(row + 1)) return true;                        // explore
    col[c] = diag1[row + c] = diag2[row - c + n] = false;   // undo
  }
  return false;
}`,
      });
    })(),
  ],

  'linked-lists': [
    scene('LRU cache: a map and a doubly linked list', 310, (s) => {
      s.text('m', 210, 25, 'map: key to node, O(1)', { fs: 14, tone: 'cyan' });
      s.node('head', 40, 110, 'new', undefined, { w: 56, tone: 'gray' });
      s.node('tail', 380, 110, 'old', undefined, { w: 56, tone: 'gray' });
      const X = [125, 210, 295];
      s.node('C', X[0], 110, 'C=3', undefined, { w: 64, tone: 'blue' });
      s.node('B', X[1], 110, 'B=2', undefined, { w: 64, tone: 'blue' });
      s.node('A', X[2], 110, 'A=1', undefined, { w: 64, tone: 'blue' });
      s.link('head-C', 'C-B', 'B-A', 'A-tail');
      s.text('t', 210, 250, 'capacity 3', { fs: 14 });
      s.hl = [1, 2];
      s.step('Capacity 3. The newest is on the left, the oldest on the right. Read and write must both be O of 1.');
      s.hl = [5, 6];
      s.step('get A. The map finds the node at once. No walk through the list.', { A: 'amber', t: { t: 'get A = 1' } });
      s.link('C-A', 'B-tail', 'head-A');
      s.set('head-C', 'hide');
      s.step('Unlink A: its neighbours B and tail now point to each other. Then A goes behind the head. Only four pointers change. That is why it is doubly linked.', { 'B-A,A-tail,head-C': 'hide' }, { A: { x: X[0], y: 110, tone: 'green' }, C: { x: X[1] }, B: { x: X[2] } });
      s.hl = [10, 11];
      s.step('put D. The cache is full, so the node before the tail must go: B. The node stores its key, because we must delete it from the map too.', { B: 'red', t: { t: 'evict B', tone: 'red' } });
      s.node('D', 125, 190, 'D=4', undefined, { w: 64, tone: 'green' });
      s.link('head-D', 'D-A', 'C-tail');
      s.hl = [12, 13];
      s.step('D goes to the front. Everything was O of 1, and two empty border nodes save all the null checks.', { 'B-tail,C-B,head-A': 'hide', B: 'hide' }, { D: { x: X[0], y: 110 }, A: { x: X[1], tone: 'blue' }, C: { x: X[2] }, t: { t: 'D, A, C', tone: 'green' } });
      s.step('In Java, LinkedHashMap with access order does this in three lines. For many threads take Caffeine: a lock around every read would be the bottleneck.', { t: { t: 'LinkedHashMap(16, .75f, true)', tone: 'cyan' } });
    }, {
      code: `Map<K, Node> map = new HashMap<>();
Node head = new Node(), tail = new Node();   // border nodes

V get(K key) {
  Node n = map.get(key);
  if (n == null) return null;
  unlink(n); addFirst(n);                    // now the newest
  return n.value;
}
void put(K key, V value) {
  if (map.size() == capacity) {              // full: remove the oldest
    map.remove(tail.prev.key); unlink(tail.prev); }
  Node n = new Node(key, value);
  map.put(key, n); addFirst(n);
}`,
    }),
  ],

  'stacks-and-queues': [
    (() => {
      const a = [2, 1, 5, 6, 2, 3];
      return scene('Largest rectangle with a monotonic stack', 330, (s) => {
        const base = 210;
        const x = (i: number) => 60 + i * 58;
        a.forEach((h, i) => s.cell(`b${i}`, x(i), base - (h * 26) / 2, String(h), { w: 52, h: h * 26, tone: 'gray' }));
        s.text('st', 210, 245, 'stack: empty', { fs: 15, tone: 'cyan' });
        s.text('m', 210, 280, 'best: 0', { fs: 15, tone: 'green' });
        s.hl = [1, 2];
        s.step('For each bar: how far can it grow to the left and right, until a lower bar stops it? Trying all is O of n squared.');
        const st: number[] = [];
        let best = 0;
        for (let i = 0; i <= a.length; i += 1) {
          const h = i === a.length ? 0 : a[i];
          const notes: string[] = [];
          let last: number[] = [];
          while (st.length && a[st[st.length - 1]] >= h) {
            const top = st.pop()!;
            const left = st.length ? st[st.length - 1] + 1 : 0;
            const area = a[top] * (i - left);
            notes.push(`${a[top]} times ${i - left} is ${area}`);
            if (area > best) {
              best = area;
              last = range(left, i - 1);
            }
          }
          if (i < a.length) st.push(i);
          s.v = { i, h, best };
          s.hl = notes.length ? [4, 5, 6, 7] : 8;
          const say = notes.length
            ? `${i === a.length ? 'The end works like a bar of height 0.' : `Bar ${h} is lower.`} The higher ones on the stack cannot grow any more, so we count them now: ${notes.join(', ')}.`
            : `Bar ${h} is higher than the top of the stack, so nobody is stopped. It waits on the stack.`;
          s.step(say, { [join('b', range(0, 5))]: 'gray', ...(st.length ? { [join('b', st)]: 'cyan' } : {}) }, { ...(last.length ? { [join('b', last)]: 'green' } : {}), st: { t: `stack: ${st.map((j) => a[j]).join('  ') || 'empty'}` }, m: { t: `best: ${best}` } });
        }
        s.step(`The best is ${best}: the bars 5 and 6 with height 5. Each bar goes on the stack once and leaves once, so O of n.`);
      }, {
        code: `Deque<Integer> st = new ArrayDeque<>();      // indexes, heights go up
for (int i = 0; i <= n; i++) {
  int h = i == n ? 0 : a[i];                 // 0 empties the stack at the end
  while (!st.isEmpty() && a[st.peek()] >= h) {
    int height = a[st.pop()];
    int left = st.isEmpty() ? 0 : st.peek() + 1;
    best = Math.max(best, height * (i - left)); }
  st.push(i);
}`,
      });
    })(),
  ],

  heaps: [
    (() => {
      const data = [5, 15, 1, 3, 8];
      return scene('Running median with two heaps', 320, (s) => {
        s.zone('lo', 20, 60, 180, 170, 'max-heap: lower half', { tone: 'blue' });
        s.zone('hi', 220, 60, 180, 170, 'min-heap: upper half', { tone: 'orange' });
        data.forEach((v, i) => s.dot(`d${v}`, 110 + i * 50, 30, String(v), { tone: 'gray', w: 34, h: 34 }));
        s.text('m', 210, 265, 'median: -', { fs: 17, tone: 'green' });
        s.hl = [1, 2];
        s.step('Numbers come one by one, and after each one we want the median. Sorting again each time is too slow.');
        const lo: number[] = [];
        const hi: number[] = [];
        for (const v of data) {
          const toLo = !lo.length || v <= lo[0];
          (toLo ? lo : hi).push(v);
          lo.sort((a, b) => b - a);
          hi.sort((a, b) => a - b);
          let moved = '';
          if (lo.length > hi.length + 1) {
            const x = lo.shift()!;
            hi.unshift(x);
            moved = ` The left side has two more, so its top, ${x}, moves over.`;
          } else if (hi.length > lo.length) {
            const x = hi.shift()!;
            lo.unshift(x);
            moved = ` The right side is bigger, so its top, ${x}, moves over.`;
          }
          const med = lo.length > hi.length ? lo[0] : (lo[0] + hi[0]) / 2;
          s.v = { lower: lo.join(' '), upper: hi.join(' '), median: med };
          s.hl = moved ? [6, 7] : 5;
          const place = Object.fromEntries([
            ...lo.map((n, i) => [`d${n}`, { x: 165 - (i % 3) * 50, y: 120 + Math.floor(i / 3) * 60 + (i ? 45 : 0), tone: i ? 'blue' : 'green' } as const]),
            ...hi.map((n, i) => [`d${n}`, { x: 255 + (i % 3) * 50, y: 120 + Math.floor(i / 3) * 60 + (i ? 45 : 0), tone: i ? 'orange' : 'amber' } as const]),
          ]);
          s.step(`${v} goes to the ${toLo ? 'lower' : 'upper'} half.${moved} The median is ${med}.`, place, { m: { t: `median: ${med}` } });
        }
        s.hl = 8;
        s.step('Adding is log n, reading the median is O of 1, because it is always at the tops. In production, a t-digest or HDR histogram gives p99 with little memory.');
      }, {
        code: `Queue<Integer> lo = new PriorityQueue<>(reverseOrder());  // max on top
Queue<Integer> hi = new PriorityQueue<>();                // min on top

void add(int x) {
  if (lo.isEmpty() || x <= lo.peek()) lo.add(x); else hi.add(x);
  if (lo.size() > hi.size() + 1) hi.add(lo.poll());
  else if (hi.size() > lo.size()) lo.add(hi.poll()); }
double median() { return lo.size() > hi.size() ? lo.peek() : (lo.peek() + hi.peek()) / 2.0; }`,
      });
    })(),
  ],

  'binary-trees': [
    scene('Lowest common ancestor: answers travel up', 330, (s) => {
      const p: Record<string, [number, number]> = { 3: [210, 35], 5: [115, 105], 1: [305, 105], 6: [60, 180], 2: [165, 180], 0: [260, 180], 8: [355, 180], 7: [130, 255], 4: [200, 255] };
      for (const [k, [x, y]] of Object.entries(p)) s.dot(`n${k}`, x, y, k, { w: 40, h: 40 });
      s.link('n3-n5', 'n3-n1', 'n5-n6', 'n5-n2', 'n1-n0', 'n1-n8', 'n2-n7', 'n2-n4');
      s.set('n6', 'amber');
      s.hl = 1;
      s.step('Find the lowest common ancestor of 6 and 4. Every node answers one question for its parent: did you find something?', { n4: 'amber' });
      s.hl = 2;
      s.step('The leaves answer first. 6 is a target, so it says: me. It does not even look further down.', { n6: 'green' }, 'n6>n5 6 !green');
      s.step('7 finds nothing and says null. 4 is a target and says: me.', { n7: 'gray', n4: 'green' }, 'n7>n2 null !red | n4>n2 4 !green');
      s.hl = 6;
      s.step('Node 2 has one answer from below. So it is not the common one, and only passes the 4 on.', { n2: 'cyan' }, 'n2>n5 4 !green');
      s.hl = 5;
      s.step('Node 5 has an answer from the left and one from the right. The two paths meet here. So 5 is the ancestor.', { n5: 'violet' }, 'n5>n3 5 !violet');
      s.hl = 6;
      s.step('The right part says null, so the root passes the 5 on. Each node is visited once: O of n time, and the stack is as deep as the tree.', { 'n1,n0,n8': 'gray' }, 'n1>n3 null !red', { n3: 'cyan' });
      s.step('This is the master pattern for trees: get the answers of the children, combine, return one small thing up. Diameter, balance and path sum work the same way.');
    }, {
      code: `Node lca(Node n, Node p, Node q) {
  if (n == null || n == p || n == q) return n;
  Node left  = lca(n.left,  p, q);
  Node right = lca(n.right, p, q);
  if (left != null && right != null) return n;   // paths meet here
  return left != null ? left : right;            // pass it up
}`,
    }),
  ],

  'binary-search-trees': [
    scene('Sorted input kills a tree, rotation saves it', 330, (s) => {
      const d = (id: string, x: number, y: number) => s.dot(id, x, y, id, { w: 42, h: 42, tone: 'blue' });
      d('10', 70, 45);
      s.text('t', 300, 40, 'height 1', { fs: 15 });
      s.hl = [1, 2];
      s.step('Insert sorted data, for example growing ids: 10, 20, 30.');
      d('20', 130, 115);
      s.link('10-20');
      s.step('20 is bigger, so it goes to the right.', { t: { t: 'height 2' } });
      d('30', 190, 185);
      s.link('20-30');
      s.step('30 goes to the right again. This is a linked list. With a million ids, a search needs a million steps, and recursion overflows the stack.', { '10,20,30': 'red', t: { t: 'height 3 = list', tone: 'red' } });
      s.link('20-10');
      s.hl = [5, 6, 7, 8, 9];
      s.step('A balanced tree sees it and rotates: 20 goes up, and 10 becomes its left child. Two pointers change, and the order stays right.', { '10-20': 'hide' }, { '20': { x: 210, y: 60, tone: 'green' }, '10': { x: 130, y: 140, tone: 'green' }, '30': { x: 290, y: 140, tone: 'green' }, t: { y: 20, x: 340, t: 'height 2', tone: 'green' } });
      d('40', 340, 220);
      s.link('30-40');
      s.step('Java\'s TreeMap is a red-black tree. Its height is at most two times log n. So a million keys need at most 40 steps, usually about 20.', { '10,20,30,40': 'blue', t: { t: '1M keys: ~20 steps' } });
      s.step('In a database, nodes are not small boxes but pages with hundreds of keys. That is a B+ tree, with only 3 or 4 levels.', { t: { t: 'B+ tree: 4 levels', tone: 'cyan' } });
      s.step('The reason to take a tree and not a HashMap: order. Floor, ceiling, ranges and the smallest key are all log n.', { '30': 'amber' }, '20>30 ceiling(25) !green');
    }, {
      code: `Node insert(Node n, int key) {
  if (n == null) return new Node(key);
  // ... go left or right, then on the way back:
  if (balance(n) < -1) return rotateLeft(n);
Node rotateLeft(Node x) {
  Node y = x.right;
  x.right = y.left;        // middle part changes its parent
  y.left = x;
  return y;                // new top
}`,
    }),
  ],

  tries: [
    scene('Autocomplete: the answer waits in the node', 330, (s) => {
      const N: Array<[string, number, number, string]> = [['r', 210, 30, '·'], ['c', 120, 95, 'c'], ['d', 310, 95, 'd'], ['ca', 120, 165, 'a'], ['car', 60, 235, 'r'], ['cat', 180, 235, 't'], ['do', 310, 165, 'o']];
      N.forEach(([id, x, y, t]) => s.dot(id, x, y, t, { w: 38, h: 38 }));
      s.link('r-c', 'r-d', 'c-ca', 'ca-car', 'ca-cat', 'd-do');
      s.text('t', 210, 300, '', { fs: 14 });
      s.hl = [1, 2, 3];
      s.step('A user types c, a. We want the 3 most searched words that start with it, within 5 milliseconds.', { r: 'amber' });
      s.step('Simple way: walk to the node, then collect all words below it and sort. For the letter c, that can be a million words.', { 'c,ca': 'amber' }, { 'car,cat': 'red', t: { t: 'collect + sort: too slow', tone: 'red' } });
      s.hl = 3;
      s.step('Better: every node already stores its top 3. Reading costs only the length of the prefix.', { 'c,ca': 'green', 'car,cat': 'plain', t: { t: 'node "ca": car 90, cat 70, cart 12', tone: 'green' } });
      s.hl = [6, 7, 8];
      s.step('Writing pays for it: when the count of cat changes, only the nodes on its path must update their small list.', { 'r,c,ca,cat': 'amber', t: { t: 'update path: r, c, a, t', tone: 'amber' } }, 'cat>ca !amber', 'ca>c !amber', 'c>r !amber');
      s.step('The memory is the weak point. A HashMap per node costs 100 bytes or more. An array of 26 is fast, but nearly empty.', { 'r,c,ca,cat': 'plain', t: { t: '1M words: up to 1 GB', tone: 'red' } });
      s.step('A radix tree joins chains with only one child into one node. Here d and o become do. Redis streams and the Linux page cache use it.', { do: 'hide', 'd-do': 'hide' }, { d: { t: 'do', tone: 'green' }, t: { t: 'radix tree', tone: 'green' } });
      s.step('For a fixed word list, a sorted array with binary search on the prefix is often enough: compact, and friendly to the cache.', { t: { t: 'sorted array: also fine', tone: 'cyan' } });
    }, {
      code: `class Node {
  Map<Character, Node> next = new HashMap<>();
  List<Word> top3 = List.of();           // answer, ready to read
}
void add(String w, int count) {
  Node n = root;
  for (char c : w.toCharArray()) {
    n = n.next.computeIfAbsent(c, x -> new Node());
    n.top3 = best3(n.top3, new Word(w, count));
  }
}`,
    }),
  ],

  'graphs-bfs-dfs': [
    (() => {
      const g = ['S.#..', '..#..', '...#S', '#....'].map((r) => [...r]);
      return scene('BFS from many starts at once', 300, (s) => {
        grid(s, 'g', g.map((r) => r.map((c) => (c === '.' ? '' : c === 'S' ? '0' : ''))), 78, 20, 48, 5);
        const walls = g.flatMap((r, y) => r.flatMap((c, x) => (c === '#' ? [`g${y}_${x}`] : [])));
        const starts = g.flatMap((r, y) => r.flatMap((c, x) => (c === 'S' ? [[y, x]] : [])));
        s.text('t', 210, 260, 'distance to the nearest hospital', { fs: 14 });
        for (const w of walls) s.set(w, 'dim gray');
        s.hl = [1, 2, 3];
        s.step('Two hospitals, some walls. For every place: how far is the nearest hospital? One BFS from each place would be n times n.', { [starts.map(([y, x]) => `g${y}_${x}`).join(',')]: 'green' });
        s.step('Turn it around: put all hospitals into the queue at the start, with distance 0. As if one invisible point were connected to all of them.');
        const dist = new Map(starts.map(([y, x]) => [`${y}_${x}`, 0]));
        let ring = starts;
        let d = 0;
        const tones = ['cyan', 'blue', 'violet', 'amber', 'orange'] as const;
        while (ring.length) {
          const next: number[][] = [];
          for (const [y, x] of ring)
            for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const [ny, nx] = [y + dy, x + dx];
              if (!g[ny]?.[nx] || g[ny][nx] === '#' || dist.has(`${ny}_${nx}`)) continue;
              dist.set(`${ny}_${nx}`, d + 1);
              next.push([ny, nx]);
            }
          if (!next.length) break;
          d += 1;
          s.v = { ring: d, 'queue size': next.length };
          s.hl = [5, 6, 7, 8];
          s.step(d === 1 ? 'Ring 1: all neighbours that were not seen get distance 1. We mark them when they go INTO the queue, not later. Otherwise they are in it many times.' : `Ring ${d}: ${next.length} new place${next.length > 1 ? 's' : ''}. The first wave that arrives is the nearest hospital.`, { [next.map(([y, x]) => `g${y}_${x}`).join(',')]: { t: String(d), tone: tones[d - 1] } });
          ring = next;
        }
        s.step('One BFS for everything: O of rows times columns. It works because all steps cost the same. With different costs you need Dijkstra.');
      }, {
        code: `Queue<int[]> q = new ArrayDeque<>();
for (int[] h : hospitals) { q.add(h); dist[h[0]][h[1]] = 0; }  // all starts
while (!q.isEmpty()) {
  int[] p = q.poll();
  for (int[] d : DIRS) {
    int y = p[0] + d[0], x = p[1] + d[1];
    if (outside(y, x) || wall[y][x] || dist[y][x] != -1) continue;
    dist[y][x] = dist[p[0]][p[1]] + 1;   // mark now, then add
    q.add(new int[]{y, x});
  }
}`,
      });
    })(),
  ],

  'topological-sort': [
    scene('Build in parallel, and find the critical path', 320, (s) => {
      const P: Record<string, [number, number, number]> = { api: [70, 60, 2], db: [70, 200, 4], svc: [210, 60, 3], etl: [210, 200, 1], app: [350, 130, 2] };
      for (const [id, [x, y, m]] of Object.entries(P)) s.node(id, x, y, id, 'box', { s: `${m} min`, w: 90 });
      s.link('api>svc', 'db>svc', 'db>etl', 'svc>app', 'etl>app');
      s.text('t', 210, 285, 'one after another: 12 min', { fs: 14.5 });
      s.hl = [1, 2];
      s.step('Five modules of a build. An arrow means: this must be ready first. One after another it takes 12 minutes.');
      s.step('Count the incoming arrows. api and db have none, so both can start now, in parallel.', { 'api,db': 'amber', t: { t: 'start: api, db' } });
      s.hl = [5, 6, 7];
      s.step('Minute 2: api is ready. svc still waits for db. Its counter goes from 2 to 1.', { api: 'green|done at 2', svc: '|waits for db' }, 'api>svc -1 !green');
      s.step('Minute 4: db is ready. The counters of svc and etl are 0, so both start.', { db: 'green|done at 4', 'svc,etl': 'amber|3 min' }, 'db>svc -1 !green | db>etl -1 !green', { etl: '|1 min' });
      s.step('Finish time is the maximum of all inputs plus the own time. svc is ready at 7, etl at 5. app starts at 7 and ends at 9.', { svc: 'green|done at 7', etl: 'green|done at 5' }, 'svc>app 7 !green | etl>app 5 !green', { app: 'green|done at 9', t: { t: '9 min, not 12', tone: 'green' } });
      s.step('The longest path is db, svc, app. This is the critical path. Making api faster changes nothing at all.', { 'db,svc,app': 'red', 'db-svc,svc-app': 'red', t: { t: 'critical path: db, svc, app', tone: 'red' } });
      s.step('And if some counters never reach zero, there is a cycle. That is how Spring finds circular beans and Gradle circular modules.');
    }, {
      code: `Map<Task, Integer> open = countIncoming(graph);
Queue<Task> ready = tasksWith(open, 0);
int done = 0;
while (!ready.isEmpty()) {
  Task t = ready.poll(); done++;
  for (Task next : graph.get(t)) {
    finish[next] = max(finish[next], finish[t] + time[next]);
    if (open.merge(next, -1, Integer::sum) == 0) ready.add(next);
  }
}
if (done < graph.size()) throw new CycleException();`,
    }),
  ],

  dijkstra: [
    scene('Old entries in the queue, and why negative costs break it', 330, (s) => {
      const P: Record<string, [number, number]> = { A: [60, 120], B: [200, 45], C: [200, 200], D: [350, 120] };
      for (const [id, [x, y]] of Object.entries(P)) s.node(id, x, y, id, undefined, { s: id === 'A' ? '0' : 'far', w: 70, h: 48 });
      s.link('A>B:10', 'A>C:3', 'C>B:4', 'B>D:2', 'C>D:8');
      s.text('q', 210, 285, 'queue: A0', { fs: 15, tone: 'cyan' });
      s.hl = [1, 2];
      s.step('Always take the nearest open place. Its distance is final, because every other way is already longer.', { A: 'green' });
      s.hl = [6, 7, 8];
      s.step('From A: B costs 10, C costs 3. Both go into the queue.', 'A>B 10 | A>C 3', { B: 'amber|10', C: 'amber|3', q: { t: 'queue: C3  B10' } });
      s.step('C is the nearest. Over C, B costs only 7. Java\'s PriorityQueue cannot change an entry, so we simply add B again.', { C: 'green|3' }, 'C>B 7 | C>D 11', { B: 'amber|7', D: 'amber|11', q: { t: 'queue: B7  B10  D11' } });
      s.step('B with 7 is taken and final. D gets 9.', { B: 'green|7' }, 'B>D 9', { D: 'amber|9', q: { t: 'queue: D9  B10  D11' } });
      s.hl = 5;
      s.step('D is final with 9. Then the old entry B10 comes. 10 is more than 7, so skip it. This one line keeps the algorithm fast.', { D: 'green|9', q: { t: 'queue: B10 old  D11 old', tone: 'red' } });
      s.link('D>C~:-6');
      s.hl = [1, 2];
      s.step('Now a street with minus 6, from D to C. A, C, B, D, C costs 3. Each round gets no cheaper here, but with minus 7 it would go down forever.', { 'D-C': 'red', q: { t: 'negative edge!', tone: 'red' } });
      s.step('With negative edges, "nearest is final" is wrong. Use Bellman-Ford: it also finds negative cycles. That is how you find arbitrage in currencies.', { q: { t: 'Bellman-Ford: O(V x E)', tone: 'amber' } });
    }, {
      code: `PriorityQueue<Entry> q = new PriorityQueue<>(comparingLong(Entry::dist));
q.add(new Entry(start, 0)); dist[start] = 0;
while (!q.isEmpty()) {
  Entry e = q.poll();
  if (e.dist() > dist[e.node()]) continue;        // old entry
  for (Edge x : graph[e.node()]) {
    long d = e.dist() + x.cost();
    if (d < dist[x.to()]) { dist[x.to()] = d; q.add(new Entry(x.to(), d)); }
  }
}`,
    }),
  ],

  'union-find': [
    scene('Kruskal: connect all cities, as cheap as possible', 330, (s) => {
      const P: Record<string, [number, number]> = { A: [60, 60], B: [210, 40], C: [360, 60], D: [110, 200], E: [310, 200] };
      for (const [id, [x, y]] of Object.entries(P)) s.dot(id, x, y, id, { w: 42, h: 42 });
      s.link('A-B:1', 'B-C:4', 'A-D:3', 'B-D:2', 'D-E:6', 'C-E:5');
      s.text('g', 210, 260, 'groups: A | B | C | D | E', { fs: 14.5, tone: 'cyan' });
      s.text('t', 210, 295, 'cost 0', { fs: 14.5 });
      s.hl = [1, 2];
      s.step('Sort all cables by price. Take the cheapest first, but never one that makes a circle.');
      s.hl = [4, 5];
      s.step('Cable A to B costs 1. Find says: different groups. So take it and join the groups.', { 'A-B': 'green', 'A,B': 'green', g: { t: 'groups: A B | C | D | E' }, t: { t: 'cost 1' } });
      s.step('B to D costs 2. Different groups. Take it.', { 'B-D': 'green', D: 'green', g: { t: 'groups: A B D | C | E' }, t: { t: 'cost 3' } });
      s.hl = 4;
      s.step('A to D costs 3. Both have the same root already. This cable would make a circle, so skip it. The question took nearly O of 1.', { 'A-D': 'red' });
      s.hl = [4, 5];
      s.step('B to C costs 4. Take it. C to E costs 5. Take it. Now we have 4 cables for 5 cities, and we can stop.', { 'A-D': 'hide', 'B-C': 'green', C: 'green' }, { 'C-E': 'green', E: 'green', 'D-E': 'hide', g: { t: 'groups: A B C D E', tone: 'green' }, t: { t: 'cost 12', tone: 'green' } });
      s.hl = [9, 10, 11];
      s.step('Why so fast? Find makes the path shorter on every visit. And union puts the smaller tree under the bigger one. For any real size, the depth stays below 5.');
      s.step('The weak side: it can only join, never split. When connections are removed, process the events backwards.', { t: { t: 'join: yes, split: no', tone: 'amber' } });
    }, {
      code: `edges.sort(comparingInt(Edge::cost));
for (Edge e : edges) {
  int a = find(e.from()), b = find(e.to());
  if (a == b) continue;                    // would make a circle
  union(a, b); total += e.cost();
  if (++used == n - 1) break;
}
int find(int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];         // path halving
    x = parent[x];
  }
  return x;
}`,
    }),
  ],

  'dynamic-programming': [
    (() => {
      const from = 'CAT';
      const to = 'CART';
      const dp = range(0, from.length).map((i) => range(0, to.length).map((j) => (i === 0 ? j : j === 0 ? i : 0)));
      for (let i = 1; i <= from.length; i += 1)
        for (let j = 1; j <= to.length; j += 1)
          dp[i][j] = from[i - 1] === to[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      return scene('Edit distance: CAT to CART', 320, (s) => {
        const X = 120;
        const Y = 60;
        const size = 44;
        grid(s, 'd', dp.map((r) => r.map(() => '')), X, Y, size, 5);
        ['', ...to].forEach((c, j) => s.text(`h${j}`, X + j * 49 + 22, Y - 14, c || '∅', { fs: 15, tone: 'cyan' }));
        ['', ...from].forEach((c, i) => s.text(`v${i}`, X - 20, Y + i * 49 + 22, c || '∅', { fs: 15, tone: 'amber' }));
        s.text('t', 210, 285, '', { fs: 14 });
        s.hl = [1, 2];
        s.step('How many changes from CAT to CART? The question for a cell: what is the price for the first i letters into the first j letters?');
        s.step('The border is easy. From nothing to CART you must insert 1, 2, 3, 4 letters. From CAT to nothing you delete.', Object.fromEntries([...range(0, 4).map((j) => [`d0_${j}`, { t: String(j), tone: 'gray' } as const]), ...range(1, 3).map((i) => [`d${i}_0`, { t: String(i), tone: 'gray' } as const])]));
        for (let i = 1; i <= 3; i += 1) {
          const row = Object.fromEntries(range(1, 4).map((j) => [`d${i}_${j}`, { t: String(dp[i][j]), tone: from[i - 1] === to[j - 1] ? 'green' : 'blue' } as const]));
          s.v = { letter: from[i - 1], row: dp[i].join(' ') };
          s.hl = i === 1 ? 4 : i === 2 ? [5, 6] : [4, 5, 6];
          s.step(
            i === 1
              ? 'Row C. The letters are equal, so take the number from the diagonal, for free: 0. The rest must insert letters.'
              : i === 2
                ? 'Row A. When letters differ, take the smallest of three neighbours plus 1: diagonal is replace, up is delete, left is insert.'
                : 'Row T. At the R there is a price of 1: insert it. Then T equals T, and the 1 comes down the diagonal.',
            row
          );
        }
        s.hl = 7;
        s.step('The answer is in the corner: 1. Walk back along the numbers to see the steps: C, A, insert R, T.', { d3_4: 'amber', 'd0_0,d1_1,d2_2,d2_3': 'amber', t: { t: 'C  A  +R  T', tone: 'amber' } });
        s.step('Each row needs only the row above. So two arrays are enough, and the memory falls from n times m to m.', { 'd0_0,d0_1,d0_2,d0_3,d0_4,d1_0,d1_1,d1_2,d1_3,d1_4': 'dim', t: { t: 'memory: 2 rows', tone: 'green' } });
      }, {
        code: `// dp[i][j] = price for the first i letters -> first j letters
int[][] dp = border(n, m);
for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++)
  if (a[i - 1] == b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
  else dp[i][j] = 1 + min(dp[i - 1][j - 1],      // replace
                          dp[i - 1][j], dp[i][j - 1]);  // delete, insert
return dp[n][m];`,
      });
    })(),
  ],

  greedy: [
    (() => {
      const m: Array<[number, number]> = [[9, 12], [9, 10], [10, 14], [11, 13], [13, 15]];
      return scene('How many rooms? Sweep over the time', 330, (s) => {
        const X = (h: number) => 30 + (h - 9) * 60;
        range(9, 15).forEach((h) => s.text(`h${h}`, X(h), 18, `${h}`, { fs: 12, tone: 'gray' }));
        m.forEach(([a, b], i) => s.cell(`m${i}`, (X(a) + X(b)) / 2, 50 + i * 36, `${a}-${b}`, { w: X(b) - X(a) - 4, h: 28, tone: 'blue' }));
        s.zone('line', X(9) - 2, 30, 4, 200, '', { tone: 'amber' });
        s.text('r', 210, 265, 'rooms in use: 0', { fs: 16, tone: 'cyan' });
        s.text('b', 210, 298, 'most at once: 0', { fs: 16, tone: 'green' });
        s.hl = [1, 2, 3];
        s.step('Five meetings. How many rooms do we need? Do not try combinations. Turn it into events: a start is plus 1, an end is minus 1.');
        const ev = [...new Set(m.flat())].sort((a, b) => a - b);
        let cur = 0;
        let best = 0;
        for (const t of ev) {
          const ends = m.filter(([, b]) => b === t).length;
          const starts = m.filter(([a]) => a === t).length;
          cur += starts - ends;
          best = Math.max(best, cur);
          s.v = { time: t, rooms: cur, max: best };
          s.hl = [5, 6];
          const now = m.flatMap(([a, b], i) => (a <= t && t < b ? [i] : []));
          const rest = range(0, 4).filter((i) => !now.includes(i));
          s.step(`${t} o'clock: ${[ends ? `${ends} end${ends > 1 ? '' : 's'}` : '', starts ? `${starts} start${starts > 1 ? '' : 's'}` : ''].filter(Boolean).join(', ')}. ${cur} room${cur === 1 ? '' : 's'} in use.${t === 10 ? ' The end comes first, so the room can be used again at once.' : ''}`, { line: { x: X(t) } }, {
            ...(now.length ? { [join('m', now)]: 'show amber' } : {}),
            [join('m', rest)]: 'dim',
          }, { r: { t: `rooms in use: ${cur}` }, b: { t: `most at once: ${best}` } });
        }
        s.step(`The highest number is ${best}. Fewer cannot work, because at one moment ${best} meetings run together. And ${best} are always enough. That is the proof.`, { [join('m', range(0, 4))]: 'show blue' });
        s.step('Greedy needs such a proof. With coins 1, 3, 4 and the sum 6, taking the biggest first gives 3 coins, but 3 plus 3 is only 2.', { r: { t: 'greedy: 4 + 1 + 1', tone: 'red' }, b: { t: 'best: 3 + 3', tone: 'green' } });
      }, {
        code: `TreeMap<Integer, Integer> change = new TreeMap<>();
for (int[] m : meetings) { change.merge(m[0], 1, Integer::sum);
                           change.merge(m[1], -1, Integer::sum); }
int rooms = 0, max = 0;
for (int c : change.values()) {     // sorted by time, end and start netted
  rooms += c; max = Math.max(max, rooms); }
return max;`,
      });
    })(),
  ],
};
