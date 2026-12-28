import { scene, type Anim, type Scene } from '../stage';

/** Edge id for an undirected edge, whichever way it was declared. */
const edgeId = (s: Scene, a: string, b: string) => (s.edges.has(`${a}-${b}`) ? `${a}-${b}` : `${b}-${a}`);

export const dsa: Record<string, Anim[]> = {
  arrays: [
    scene('Read is fast, insert in the middle is slow', 190, (s) => {
      const values = [10, 20, 30, 40, 50];
      s.arr('a', values, 90, { x: 40, size: 48, gap: 6 });
      s.zone('free', 306, 62, 60, 58, '');
      s.text('i5', 336, 130, 'free', { fs: 10.5, tone: 'gray' });
      s.step('An array is one block of memory. The boxes stand next to each other, and each has a number: the index, starting at 0.');
      s.ptr('p', 'a[3]', 'a', 3);
      s.step('Read a[3]: the computer calculates the address (start + 3 × size) and jumps there. It does not walk through the others. This is O(1).', { a3: 'green' });
      s.set('a3', 'plain');
      s.set('p', 'hide');
      s.step('Now insert 25 at index 2. There is no gap, so first we must make room.');
      s.set('a4', { x: 336, tone: 'red' });
      s.step('Start from the end: 50 moves one place to the right…');
      s.set('a3', { x: s.xOf('a', 4), tone: 'red' });
      s.set('a2', { x: s.xOf('a', 3), tone: 'red' });
      s.step('…then 40, then 30. With a million items, that can be a million moves. This is O(n).');
      s.cell('n', s.xOf('a', 2), 90, '25', { w: 48, h: 48, tone: 'green' });
      s.set('i5', { t: '5' });
      s.step('Now index 2 is free, and 25 goes in.', { 'a2,a3,a4': 'plain' });
      s.step('Remember: read by index is O(1). Insert or delete in the middle is O(n). Add at the end of an ArrayList is O(1) on average.');
    }),
  ],

  strings: [
    scene('A Java String never changes', 230, (s) => {
      s.node('v', 60, 110, 's', undefined, { tone: 'amber', w: 60 });
      s.zone('h', 150, 14, 260, 204, 'Heap (objects)', { tone: 'violet' });
      s.node('a', 280, 60, '"cat"', undefined, { w: 110, tone: 'blue' });
      s.link('v>a');
      s.step('String s = "cat". The variable s does not hold the text. It points to an object in the heap.');
      s.node('b', 280, 115, '"cats"', undefined, { w: 110, tone: 'green' });
      s.link('v>b');
      s.set('v-a', 'hide');
      s.step('s = s + "s". Java cannot change "cat". It creates a new object "cats", copies the letters, and s points to it.');
      s.node('c', 280, 170, '"cats!"', undefined, { w: 110, tone: 'green' });
      s.link('v>c');
      s.set('v-b', 'hide');
      s.step('s = s + "!". Again a new object, again a full copy.', { 'a,b': 'gray' });
      s.step('In a loop with 10,000 additions, Java copies the growing text 10,000 times. That is O(n²), and it leaves a lot of garbage.', { 'a,b': 'red' });
      s.set('v', { t: 'sb' });
      s.setAll(['a', 'b'], 'hide');
      s.set('c', { t: 'StringBuilder: c a t s !', w: 200, tone: 'green', y: 115 });
      s.step('Use a StringBuilder instead. It is one object with an array inside that can grow. append() writes at the end, with no full copy each time: O(n) in total.');
    }),
  ],

  hashing: [
    scene('How a HashMap finds a key', 310, (s) => {
      const y = (i: number) => 50 + i * 52;
      for (let i = 0; i < 5; i += 1) s.cell(`b${i}`, 170, y(i), String(i), { w: 44, h: 42, tone: 'gray' });
      s.text('bt', 170, 14, 'buckets', { fs: 12, tone: 'gray' });
      s.node('k', 58, 154, 'key 12', undefined, { tone: 'amber', w: 88 });
      s.step('A HashMap has an array of buckets. Here there are 5. (Java starts with 16.)');
      s.step('put(12, "Asha"): calculate the bucket from the hash. Here it is simple: 12 % 5 = 2.', 'k>b2 → 2', { b2: 'amber' });
      s.node('e1', 262, y(2), '12 = Asha', undefined, { w: 96, tone: 'green' });
      s.link('b2>e1');
      s.step('The pair goes into bucket 2.');
      s.set('b2', 'gray');
      s.set('k', { t: 'key 8' });
      s.node('e2', 262, y(3), '8 = Ravi', undefined, { w: 96, tone: 'green' });
      s.link('b3>e2');
      s.step('put(8, "Ravi"): 8 % 5 = 3. Bucket 3.');
      s.set('k', { t: 'key 22' });
      s.step('put(22, "Meena"): 22 % 5 = 2. Bucket 2 is not empty. This is a collision.', 'k>b2 → 2 !red', { b2: 'red' });
      s.node('e3', 366, y(2), '22 = Meena', undefined, { w: 96, tone: 'green' });
      s.link('e1>e3');
      s.step('No problem: both pairs stay in the same bucket as a small list. (Java makes a tree when the list gets long.)');
      s.setAll(['e1', 'e2', 'e3'], 'plain');
      s.set('b2', 'gray');
      s.step('get(22): go directly to bucket 2. Compare with equals(): 12? No. 22? Yes!', 'k>b2 get 22 !cyan', { b2: 'cyan' }, { e1: 'red' }, { e3: 'green' });
      s.step('We looked at 2 entries, not at all of them. With a good hash the buckets stay short, so put and get are O(1) on average.');
    }),
    (() => {
      const nums = [4, 9, 2, 7, 5];
      const target = 11;
      return scene('Two Sum with a HashMap', 230, (s) => {
        s.arr('a', nums, 75, { size: 46, gap: 8 });
        s.zone('m', 30, 140, 360, 74, 'Map: value → index');
        const seen = new Map<number, number>();
        s.hl = [1, 2];
        s.step(`Find two numbers with the sum ${target}. The trick: for each number ask, "Did I already see the partner I need?"`);
        nums.some((n, i) => {
          const need = target - n;
          if (i === 0) s.ptr('p', 'i', 'a', 0);
          else s.mv('p', 'a', i);
          s.set(`a${i}`, 'amber');
          s.v = { i, 'nums[i]': n, need };
          s.hl = [4, 5];
          if (seen.has(need)) {
            const j = seen.get(need)!;
            s.step(`Number ${n}: we need ${target} − ${n} = ${need}. The map has ${need}, at index ${j}. Found: [${j}, ${i}]!`, { [`m${j}`]: 'green', [`a${j}`]: 'green', [`a${i}`]: 'green' });
            s.hl = 5;
            s.step('One pass is enough: O(n). Two loops inside each other would be O(n²). We pay with extra memory for the map: O(n).');
            return true;
          }
          s.step(`Number ${n}: we need ${target} − ${n} = ${need}. The map does not have ${need}.`);
          seen.set(n, i);
          s.cell(`m${i}`, 80 + i * 85, 184, `${n} → ${i}`, { w: 72, h: 34, tone: 'cyan' });
          s.set(`a${i}`, 'plain');
          s.hl = 6;
          s.step(`So remember ${n} with its index ${i}, and go on.`);
          return false;
        });
      }, {
        code: `int[] twoSum(int[] nums, int target) {
  Map<Integer,Integer> seen = new HashMap<>();
  for (int i = 0; i < nums.length; i++) {
    int need = target - nums[i];
    if (seen.containsKey(need)) return new int[]{seen.get(need), i};
    seen.put(nums[i], i);
  }
  return new int[0];
}`,
      });
    })(),
  ],

  'two-pointers': [
    (() => {
      const a = [1, 3, 4, 6, 8, 11];
      const target = 10;
      return scene('Find a pair with sum 10 in a sorted array', 180, (s) => {
        s.arr('a', a, 85, { size: 48, gap: 8 });
        let l = 0;
        let r = a.length - 1;
        s.ptr('L', 'left', 'a', l, 'above', 'amber');
        s.ptr('R', 'right', 'a', r, 'above', 'cyan');
        s.hl = 2;
        s.step('The array is sorted. One pointer starts at the smallest number, one at the biggest.');
        while (l < r) {
          const sum = a[l] + a[r];
          s.v = { left: l, right: r, sum: `${a[l]} + ${a[r]} = ${sum}` };
          if (sum === target) {
            s.hl = 5;
            s.setAll([`a${l}`, `a${r}`], 'green');
            s.step(`${a[l]} + ${a[r]} = ${sum}. Found it!`);
            break;
          }
          if (sum < target) {
            s.hl = 6;
            s.step(`${a[l]} + ${a[r]} = ${sum}. Too small. We need more, so left moves right to a bigger number.`, { L: { x: s.xOf('a', l + 1) }, [`a${l}`]: 'dim' });
            l += 1;
          } else {
            s.hl = 7;
            s.step(`${a[l]} + ${a[r]} = ${sum}. Too big. We need less, so right moves left to a smaller number.`, { R: { x: s.xOf('a', r - 1) }, [`a${r}`]: 'dim' });
            r -= 1;
          }
        }
        s.step('Each step throws away one number for good. So we need at most n steps: O(n) time and O(1) memory.');
      }, {
        code: `int[] pairSum(int[] a, int target) {
  int left = 0, right = a.length - 1;
  while (left < right) {
    int sum = a[left] + a[right];
    if (sum == target) return new int[]{left, right};
    if (sum < target) left++;
    else right--;
  }
  return new int[0];
}`,
      });
    })(),
  ],

  'sliding-window': [
    (() => {
      const text = 'abcadbe';
      return scene('Longest part without a repeated letter', 190, (s) => {
        s.arr('a', [...text], 85, { size: 44, gap: 7 });
        const mid = (l: number, r: number) => ({ x: (s.xOf('a', l) + s.xOf('a', r)) / 2, w: (r - l) * 51 + 54 });
        s.zone('w', s.xOf('a', 0) - 27, 58, 54, 54, '', { tone: 'amber' });
        s.ptr('L', 'left', 'a', 0, 'below', 'amber');
        s.ptr('R', 'right', 'a', 0, 'above', 'cyan');
        const last = new Map<string, number>();
        let left = 0;
        let best = 0;
        s.hl = [1, 2];
        s.step('The window is the yellow frame. "right" makes it bigger. "left" makes it smaller when the rule is broken.');
        [...text].forEach((c, right) => {
          s.set('R', { x: s.xOf('a', right) });
          const prev = last.get(c);
          if (prev !== undefined && prev >= left) {
            s.set('w', mid(left, right));
            s.v = { left, right, best };
            s.hl = [5, 6];
            const old = left;
            left = prev + 1;
            s.step(`"${c}" is already in the window, at index ${prev}. The rule is broken, so left jumps to ${left}, just after the old "${c}".`, { [`a${right}`]: 'red', [`a${prev}`]: 'red' }, {
              L: { x: s.xOf('a', left) },
              w: mid(left, right),
              ...Object.fromEntries(Array.from({ length: left - old }, (_, k) => [`a${old + k}`, 'dim plain'])),
              [`a${right}`]: 'green',
            });
          } else {
            best = Math.max(best, right - left + 1);
            s.v = { left, right, best };
            s.hl = [7, 8];
            s.set('w', mid(left, right));
            s.set(`a${right}`, 'green');
            s.step(`"${c}" is new. The window grows to length ${right - left + 1}. The best so far is ${best}.`);
          }
          best = Math.max(best, right - left + 1);
          last.set(c, right);
        });
        s.v = { best };
        s.hl = 10;
        s.step(`The answer is ${best}. Both pointers only move to the right, so each letter is visited at most twice: O(n), not O(n²).`);
      }, {
        code: `int longestUnique(String s) {
  Map<Character,Integer> last = new HashMap<>();
  int left = 0, best = 0;
  for (int right = 0; right < s.length(); right++) {
    char c = s.charAt(right);
    left = Math.max(left, last.getOrDefault(c, -1) + 1);
    last.put(c, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
      });
    })(),
  ],

  'binary-search': [
    (() => {
      const a = [2, 5, 8, 12, 16, 23, 38, 45, 56];
      const target = 23;
      return scene('Find 23: throw away half each time', 190, (s) => {
        s.arr('a', a, 80, { size: 40, gap: 5 });
        let lo = 0;
        let hi = a.length - 1;
        s.ptr('L', 'lo', 'a', lo, 'below', 'amber');
        s.ptr('H', 'hi', 'a', hi, 'below', 'cyan');
        // lo and hi can meet at one index, so each keeps to its own side.
        s.set('L', { x: s.xOf('a', lo) - 11 });
        s.set('H', { x: s.xOf('a', hi) + 3 });
        s.hl = 2;
        s.step('The array must be sorted. We search between lo and hi. At the start, that is the complete array.');
        s.ptr('M', 'mid', 'a', (lo + hi) >> 1, 'above', 'violet');
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          s.v = { lo, hi, mid, 'a[mid]': a[mid] };
          s.mv('M', 'a', mid);
          s.set(`a${mid}`, 'violet');
          if (a[mid] === target) {
            s.hl = 5;
            s.step(`The middle is index ${mid} with value ${a[mid]}. Found! Only 3 looks for 9 numbers.`, { [`a${mid}`]: 'green' });
            break;
          }
          const right = a[mid] < target;
          const gone = Array.from({ length: a.length }, (_, i) => i).filter((i) => i >= lo && i <= hi && (right ? i <= mid : i >= mid));
          s.hl = right ? 6 : 7;
          s.step(
            `The middle is index ${mid} with value ${a[mid]}. That is ${right ? 'smaller' : 'bigger'} than ${target}, so everything ${right ? 'on the left' : 'on the right'} is impossible. ${right ? `lo becomes ${mid + 1}.` : `hi becomes ${mid - 1}.`}`,
            { [gone.map((i) => `a${i}`).join(',')]: 'dim plain', [right ? 'L' : 'H']: { x: s.xOf('a', right ? mid + 1 : mid - 1) + (right ? -14 : 14) } }
          );
          if (right) lo = mid + 1;
          else hi = mid - 1;
        }
        s.step('Each look halves the rest. One million numbers need only about 20 looks: O(log n).');
      }, {
        code: `int search(int[] a, int target) {
  int lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}`,
      });
    })(),
  ],

  recursion: [
    scene('factorial(4) on the call stack', 270, (s) => {
      s.zone('z', 110, 10, 200, 250, 'Call stack', { tone: 'violet' });
      const y = (n: number) => 234 - (4 - n) * 50;
      s.hl = 1;
      s.step('A recursive method calls itself with a smaller problem. Every call gets its own box (frame) on the stack.');
      for (let n = 4; n >= 1; n -= 1) {
        s.node(`f${n}`, 210, y(n), `factorial(${n})`, undefined, { w: 176, s: n === 1 ? 'base case' : `${n} × factorial(${n - 1}) = ?`, tone: n === 1 ? 'green' : 'blue' });
        s.hl = n === 1 ? 2 : 3;
        s.step(n === 1 ? 'factorial(1) is the base case. It knows the answer directly: 1. The calls stop here.' : `factorial(${n}) needs factorial(${n - 1}) first. So it waits, and a new call goes on top.`);
      }
      let value = 1;
      for (let n = 2; n <= 4; n += 1) {
        value *= n;
        s.set(`f${n - 1}`, 'hide');
        s.hl = 3;
        s.step(`factorial(${n - 1}) is finished and leaves the stack. Now factorial(${n}) can calculate ${n} × ${value / n} = ${value}.`, { [`f${n}`]: `green|${n} × ${value / n} = ${value}` });
      }
      s.step('Done: 24. Without a base case the boxes would never stop, and Java throws a StackOverflowError.');
    }, {
      code: `int factorial(int n) {
  if (n == 1) return 1;            // base case
  return n * factorial(n - 1);     // smaller problem
}`,
    }),
  ],

  backtracking: [
    (() => {
      const items = ['A', 'B', 'C'];
      return scene('All subsets of A, B, C', 300, (s) => {
        const pos = (depth: number, i: number): [number, number] => [(420 / 2 ** depth) * (i + 0.5), 28 + depth * 66];
        const label = (depth: number, i: number) =>
          items.filter((_, d) => d < depth && ((i >> (depth - 1 - d)) & 1) === 0).join('') || '∅';
        for (let d = 0; d <= 3; d += 1) {
          for (let i = 0; i < 2 ** d; i += 1) {
            const [x, y] = pos(d, i);
            s.dot(`n${d}_${i}`, x, y, label(d, i), { w: 40, h: 40, o: d === 0 ? 1 : 0.28 });
            if (d > 0) s.link(`n${d - 1}_${i >> 1}-n${d}_${i}`);
          }
        }
        s.text('r', 210, 285, 'results:', { fs: 13, tone: 'green' });
        s.hl = 1;
        s.step('For each letter we have two choices: left = take it, right = skip it. This gives a tree of all possibilities.');
        const found: string[] = [];
        let previous: number | null = null;
        for (let leaf = 0; leaf < 8; leaf += 1) {
          const path = [0, 1, 2, 3].map((d) => `n${d}_${leaf >> (3 - d)}`);
          const patches: Record<string, string> = {};
          let common = 3;
          if (previous !== null) {
            common = [0, 1, 2, 3].filter((d) => leaf >> (3 - d) === previous! >> (3 - d)).pop()!;
            for (let d = common + 1; d <= 3; d += 1) patches[`n${d}_${previous >> (3 - d)}`] = d === 3 ? 'green' : 'gray';
          }
          const go: Record<string, string> = {};
          path.forEach((id, d) => {
            go[id] = d === 3 ? 'show green' : 'show amber';
          });
          found.push(label(3, leaf));
          s.hl = leaf === 0 ? [3, 6, 7] : [8, 9];
          const say =
            leaf === 0
              ? 'Take A, take B, take C. We are at the end, so ABC is the first result.'
              : `Go back ${3 - common} step${3 - common > 1 ? 's' : ''} (undo the last choice) and try the other way. New result: ${label(3, leaf)}.`;
          s.v = { path: label(3, leaf) };
          if (Object.keys(patches).length) s.step(say, patches, go, { r: { t: `results: ${found.join('  ')}` } });
          else s.step(say, go, { r: { t: `results: ${found.join('  ')}` } });
          previous = leaf;
        }
        s.v = undefined;
        s.hl = [6, 7, 8, 9];
        s.step('8 = 2³ results. Choose, explore, undo: that is backtracking.');
      }, {
        code: `void subsets(int i, List<String> path) {
  if (i == items.length) {
    result.add(new ArrayList<>(path));
    return;
  }
  path.add(items[i]);          // choose
  subsets(i + 1, path);        // explore
  path.removeLast();           // undo
  subsets(i + 1, path);        // without it
}`,
      });
    })(),
  ],

  'linked-lists': [
    scene('Reverse a linked list', 200, (s) => {
      const x = (i: number) => 110 + i * 88;
      s.node('nl', 34, 100, 'null', undefined, { w: 48, tone: 'gray' });
      for (let i = 0; i < 4; i += 1) s.dot(`n${i}`, x(i), 100, String(i + 1), { w: 46, h: 46 });
      s.link('n0>n1', 'n1>n2', 'n2>n3');
      s.tag('p', 34, 150, 'prev', { dir: 'up', tone: 'cyan' });
      s.tag('c', x(0), 50, 'cur', { tone: 'amber' });
      s.hl = 2;
      s.step('Each node knows only the next node. We want to turn all arrows around: 4 → 3 → 2 → 1.');
      for (let i = 0; i < 4; i += 1) {
        const back = i === 0 ? 'nl' : `n${i - 1}`;
        s.link(`n${i}>${back}`);
        s.set(`n${i}-${back}`, 'green');
        if (i < 3) s.set(`n${i}-n${i + 1}`, 'hide');
        s.set(`n${i}`, 'green');
        s.hl = [4, 5];
        s.step(
          i === 0
            ? 'Save the next node first, or we lose the rest of the list. Then turn the arrow of node 1: it points to prev, which is null.'
            : i === 3
              ? 'Last node: 4 points back to 3.'
              : `Save next, then turn the arrow of node ${i + 1}: it points back to ${i}.`
        );
        if (i < 3) {
          s.hl = [6, 7];
          s.step('Now both pointers move one step to the right.', { p: { x: x(i) }, c: { x: x(i + 1) } });
        }
      }
      s.set('p', { x: x(3) });
      s.set('c', 'hide');
      s.hl = 9;
      s.step('cur is null, so we are finished. prev is the new head: node 4. One pass, O(n) time, O(1) memory.');
    }, {
      code: `Node reverse(Node head) {
  Node prev = null, cur = head;
  while (cur != null) {
    Node next = cur.next;   // save the rest
    cur.next = prev;        // turn the arrow
    prev = cur;             // move forward
    cur = next;
  }
  return prev;              // new head
}`,
    }),
  ],

  'stacks-and-queues': [
    (() => {
      const text = '{[()]}(';
      const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
      return scene('Stack: are the brackets correct?', 260, (s) => {
        s.arr('a', [...text], 45, { size: 40, gap: 8, idx: false });
        s.zone('z', 150, 88, 120, 164, 'Stack', { tone: 'violet' });
        const y = (n: number) => 228 - n * 44;
        const stack: string[] = [];
        s.hl = 2;
        s.step('A stack is a pile of plates: last in, first out (LIFO). Every open bracket goes on top.');
        [...text].forEach((c, i) => {
          s.set(`a${i}`, 'amber');
          if (i > 0) s.set(`a${i - 1}`, 'dim plain');
          if (!pairs[c]) {
            const id = `s${i}`;
            s.cell(id, 210, y(stack.length), c, { w: 60, h: 38, tone: 'violet' });
            stack.push(id);
            s.hl = 4;
            s.step(`"${c}" opens, so push it on the stack.`);
          } else {
            const id = stack.pop()!;
            s.hl = [5, 6];
            s.step(`"${c}" closes. The top of the stack is "${pairs[c]}". They match, so pop it.`, { [id]: 'green', [`a${i}`]: 'green' }, { [id]: 'hide' });
          }
        });
        s.hl = 8;
        s.step('The text is finished, but the stack is not empty: one "(" was never closed. So the answer is false.', { [stack[0]]: 'red' });
      }, {
        code: `boolean isValid(String s) {
  Deque<Character> stack = new ArrayDeque<>();
  for (char c : s.toCharArray()) {
    if ("([{".indexOf(c) >= 0) stack.push(c);
    else if (stack.isEmpty()
          || !match(stack.pop(), c)) return false;
  }
  return stack.isEmpty();
}`,
      });
    })(),
    scene('Queue: first come, first served', 170, (s) => {
      s.zone('z', 80, 40, 260, 90, 'Queue', { tone: 'cyan' });
      const slot = (i: number) => 306 - i * 58;
      s.step('A queue is a waiting line: first in, first out (FIFO). You join at the back and leave at the front.');
      ['A', 'B', 'C'].forEach((c, i) => {
        s.cell(`q${c}`, slot(i), 90, c, { w: 46, h: 46, tone: 'cyan' });
        s.step(`offer("${c}"): ${c} joins at the back.`);
      });
      s.set('qA', { x: 385, tone: 'green' });
      s.set('qB', { x: slot(0) });
      s.set('qC', { x: slot(1) });
      s.step('poll(): A was first, so A leaves first. The others move forward.');
      s.set('qA', 'hide');
      s.cell('qD', slot(2), 90, 'D', { w: 46, h: 46, tone: 'cyan' });
      s.step('offer("D"): D goes to the back, behind C. Queues are used in BFS, printers, and thread pools.');
    }),
  ],

  heaps: [
    (() => {
      const pos: Array<[number, number]> = [[210, 35], [115, 100], [305, 100], [65, 165], [165, 165], [255, 165]];
      return scene('Min-heap: the smallest is always on top', 270, (s) => {
        const start = [3, 5, 8, 9, 7];
        const tree: string[] = [];
        const val: Record<string, number> = {};
        const add = (v: number, i: number) => {
          s.dot(`n${v}`, pos[i][0], pos[i][1], String(v), { w: 42, h: 42 });
          val[`n${v}`] = v;
          tree.push(`n${v}`);
        };
        pos.forEach(([x, y], i) => {
          if (i === 5) s.dot(`g${i}`, x, y, '', { w: 4, h: 4, tone: 'gray', o: 0 });
          else s.dot(`g${i}`, x, y, '', { w: 4, h: 4, tone: 'gray' });
        });
        start.forEach(add);
        for (let i = 1; i < 6; i += 1) s.link(`g${(i - 1) >> 1}-g${i}`);
        const cells = () => tree.forEach((id, i) => s.set(`c${i}`, { t: String(val[id]) }));
        for (let i = 0; i < 6; i += 1) {
          s.cell(`c${i}`, 85 + i * 50, 232, start[i] === undefined ? '' : String(start[i]), { w: 42, h: 34, tone: 'gray', o: i < 5 ? 1 : 0 });
        }
        s.step('A heap looks like a tree, but it is stored in a simple array (below). Rule: every parent is smaller than its children.');
        add(1, 5);
        s.set('n1', 'amber');
        s.set('g5', { o: 1 });
        s.set('c5', { o: 1, t: '1' });
        s.step('offer(1): put it in the next free place, at the end.');
        let i = 5;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (val[tree[p]] <= val[tree[i]]) break;
          const a = tree[i];
          const b = tree[p];
          [tree[i], tree[p]] = [b, a];
          s.set(a, { x: pos[p][0], y: pos[p][1] });
          s.set(b, { x: pos[i][0], y: pos[i][1] });
          cells();
          s.step(`${val[a]} is smaller than its parent ${val[b]}, so they swap. This is called "bubble up".`);
          i = p;
        }
        s.step('Now 1 is on top and the rule is correct again. peek() reads the smallest in O(1).', { n1: 'green' });
        const last = tree.pop()!;
        s.set('n1', 'hide');
        s.set(last, { x: pos[0][0], y: pos[0][1], tone: 'amber' });
        tree[0] = last;
        s.set('g5', { o: 0 });
        s.set('c5', { o: 0 });
        cells();
        s.step(`poll(): take out the 1. The last item (${val[last]}) jumps to the top to fill the hole.`);
        i = 0;
        for (;;) {
          const kids = [2 * i + 1, 2 * i + 2].filter((k) => k < tree.length);
          if (!kids.length) break;
          const k = kids.reduce((m, c) => (val[tree[c]] < val[tree[m]] ? c : m));
          if (val[tree[k]] >= val[tree[i]]) break;
          const a = tree[i];
          const b = tree[k];
          [tree[i], tree[k]] = [b, a];
          s.set(a, { x: pos[k][0], y: pos[k][1] });
          s.set(b, { x: pos[i][0], y: pos[i][1] });
          cells();
          s.step(`${val[a]} is bigger than its smallest child ${val[b]}, so they swap. This is "sink down".`);
          i = k;
        }
        s.step('The rule is correct again. offer and poll walk only one path of the tree: O(log n). In Java this is PriorityQueue.', { [last]: 'plain', [tree[0]]: 'green' });
      });
    })(),
  ],

  'binary-trees': [
    (() => {
      const nodes: Record<string, [number, number]> = { F: [210, 30], B: [110, 90], G: [310, 90], A: [60, 150], D: [160, 150], I: [360, 150] };
      const kids: Record<string, [string?, string?]> = { F: ['B', 'G'], B: ['A', 'D'], G: [undefined, 'I'], A: [], D: [], I: [] };
      const build = (s: Scene) => {
        for (const [id, [x, y]] of Object.entries(nodes)) s.dot(id, x, y, id, { w: 40, h: 40 });
        s.link('F-B', 'F-G', 'B-A', 'B-D', 'G-I');
        s.text('o', 210, 205, 'output:', { fs: 15, tone: 'green' });
      };
      return scene('Three ways to go deep, one way to go wide', 220, (s) => {
        build(s);
        s.step('A binary tree: each node has up to two children, left and right. F is the root. A, D and I are leaves.');
        const run = (name: string, intro: string, order: string[], notes: Record<string, string>) => {
          s.setAll(Object.keys(nodes), 'plain');
          s.set('o', { t: `${name}:` });
          s.step(intro);
          order.forEach((id, i) => {
            const out = order.slice(0, i + 1).join(' ');
            if (notes[id]) s.step(notes[id], { [id]: 'green', o: { t: `${name}: ${out}` } });
            else s.set(id, 'green');
          });
        };
        const inorder: string[] = [];
        const preorder: string[] = [];
        const visit = (id?: string) => {
          if (!id) return;
          preorder.push(id);
          visit(kids[id][0]);
          inorder.push(id);
          visit(kids[id][1]);
        };
        visit('F');
        const levels = ['F', 'B', 'G', 'A', 'D', 'I'];
        run('Inorder', 'Inorder: left, node, right. First go left as far as possible.', inorder, {
          A: 'A has no left child, so A is the first output.',
          B: 'The left side of B is finished. Now B itself.',
          D: 'Then the right child of B: D.',
          F: 'The complete left side of the root is finished. Now F.',
          I: 'Then G and I. Result: A B D F G I. In a search tree, inorder gives sorted values.',
        });
        run('Preorder', 'Preorder: node, left, right. The node comes before its children.', preorder, {
          F: 'Start with the root F.',
          B: 'Then the left child B.',
          D: 'Then A and D: the whole left side.',
          I: 'Then G and I. Preorder is good for copying a tree.',
        });
        run('Level order', 'Level order (BFS): row by row, from top to bottom. It uses a queue.', levels, {
          F: 'Row 1: F.',
          G: 'Row 2: B and G.',
          I: 'Row 3: A, D and I. Use it for "print each level" or "shortest depth".',
        });
      });
    })(),
  ],

  'binary-search-trees': [
    (() => {
      const pos: Record<number, [number, number]> = { 50: [210, 30], 30: [110, 95], 70: [310, 95], 20: [60, 160], 40: [160, 160], 60: [260, 160], 80: [360, 160], 65: [300, 225] };
      return scene('Search 60, then insert 65', 260, (s) => {
        for (const v of [50, 30, 70, 20, 40, 60, 80]) s.dot(`n${v}`, pos[v][0], pos[v][1], String(v), { w: 42, h: 42 });
        s.link('n50-n30', 'n50-n70', 'n30-n20', 'n30-n40', 'n70-n60', 'n70-n80');
        s.step('The rule of a binary search tree: everything on the left is smaller, everything on the right is bigger. This is true for each node.');
        s.hl = 3;
        s.step('Search 60. Start at the root: 60 is bigger than 50, so go right. The complete left side is not interesting any more.', { n50: 'amber', 'n30,n20,n40': 'dim' }, { 'n50-n70': 'amber' });
        s.hl = 4;
        s.step('60 is smaller than 70, so go left.', { n70: 'amber', n80: 'dim' }, { 'n70-n60': 'amber' });
        s.hl = 2;
        s.step('Found 60 with 3 comparisons.', { n60: 'green' });
        s.setAll(['n50', 'n70', 'n60'], 'plain');
        s.setAll(['n30', 'n20', 'n40', 'n80'], 'show');
      s.setAll(['n50-n70', 'n70-n60'], 'gray');
        s.hl = undefined;
        s.dot('n65', 40, 30, '65', { w: 42, h: 42, tone: 'cyan' });
        s.step('Insert 65: walk in the same way until there is a free place.');
        s.step('Bigger than 50: right. Smaller than 70: left. Bigger than 60: right. That place is free.', { n65: { x: 262, y: 48 } }, { n65: { x: 360, y: 60 } }, { n65: { x: pos[65][0], y: pos[65][1], tone: 'green' } });
        s.link('n60-n65');
        s.step('65 becomes the right child of 60. In a balanced tree, search, insert and delete need O(log n).');
        s.step('The danger: insert 1, 2, 3, 4, 5 in order, and the tree becomes a long line. Then everything is O(n). Balanced trees, like the red-black tree in TreeMap, repair themselves.');
      }, {
        code: `Node search(Node n, int key) {
  if (n == null || n.val == key) return n;
  if (key > n.val) return search(n.right, key);
  return search(n.left, key);
}`,
      });
    })(),
  ],

  tries: [
    scene('Words that share their first letters', 320, (s) => {
      s.dot('root', 210, 26, '•', { w: 34, h: 34, tone: 'gray' });
      s.step('A trie (say "try") is a tree of letters. The root is empty. Every path down spells a word.');
      const add = (id: string, parent: string, x: number, y: number, c: string) => {
        s.dot(id, x, y, c, { w: 40, h: 40, tone: 'blue' });
        s.link(`${parent}-${id}`);
      };
      add('c', 'root', 130, 92, 'c');
      add('ca', 'c', 130, 160, 'a');
      add('cat', 'ca', 75, 228, 't');
      s.step('Insert "cat": create the nodes c, a, t. Mark the last one as "end of a word" (green).', { cat: 'green' });
      add('car', 'ca', 185, 228, 'r');
      s.step('Insert "car": c and a exist already. Only r is new. Shared beginnings are stored once.', { car: 'green' });
      add('d', 'root', 300, 92, 'd');
      add('do', 'd', 300, 160, 'o');
      add('dog', 'do', 300, 228, 'g');
      s.step('Insert "dog": a new branch.', { dog: 'green' });
      add('card', 'car', 185, 294, 'd');
      s.step('Insert "card": continue below r. "car" is still a word of its own.', { card: 'green' });
      s.step('Autocomplete for "ca": walk c, then a…', { 'root-c,c-ca': 'amber', c: 'amber' }, { ca: 'amber' });
      s.step('…and collect every word below: cat, car, card. We never looked at "dog".', { 'cat,car,card': 'cyan', 'd,do,dog': 'dim' });
      s.setAll(['cat', 'car', 'card'], 'green');
      s.setAll(['d', 'do', 'dog'], 'show');
      s.step('The time depends only on the length of the word, not on how many words are stored: O(length).');
    }),
  ],

  'graphs-bfs-dfs': (() => {
    const pos: Record<string, [number, number]> = { A: [60, 100], B: [150, 45], C: [150, 155], D: [250, 45], E: [250, 155], F: [345, 100] };
    const adj: Record<string, string[]> = { A: ['B', 'C'], B: ['A', 'D'], C: ['A', 'E'], D: ['B', 'F'], E: ['C', 'F'], F: ['D', 'E'] };
    const graph = (s: Scene) => {
      for (const [id, [x, y]] of Object.entries(pos)) s.dot(id, x, y, id, { w: 42, h: 42 });
      s.link('A-B', 'A-C', 'B-D', 'C-E', 'D-F', 'E-F');
    };
    return [
      scene('BFS: ring by ring, with a queue', 270, (s) => {
        graph(s);
        s.zone('z', 60, 205, 300, 58, 'Queue (front is left)', { tone: 'cyan' });
        s.step('BFS (breadth-first search) visits all near nodes first, then the ones further away. It uses a queue.');
        const queue: string[] = ['A'];
        const dist: Record<string, number> = { A: 0 };
        const slot = (i: number) => 100 + i * 52;
        s.cell('qA', slot(0), 243, 'A', { w: 40, h: 28, tone: 'cyan' });
        s.set('A', 'cyan|0');
        s.step('Put the start node A into the queue. Its distance is 0.');
        while (queue.length) {
          const cur = queue.shift()!;
          const fresh = adj[cur].filter((n) => dist[n] === undefined);
          s.set(`q${cur}`, 'hide');
          queue.forEach((id, i) => s.set(`q${id}`, { x: slot(i) }));
          s.set(cur, 'green');
          for (const n of fresh) {
            dist[n] = dist[cur] + 1;
            s.set(n, `cyan|${dist[n]}`);
            s.set(edgeId(s, cur, n), 'green');
            s.cell(`q${n}`, slot(queue.length), 243, n, { w: 40, h: 28, tone: 'cyan' });
            queue.push(n);
          }
          s.step(
            fresh.length
              ? `Take ${cur} from the front. New: ${fresh.join(' and ')}, with distance ${dist[cur] + 1}. ${fresh.length > 1 ? 'They go' : 'It goes'} to the back of the queue.`
              : `Take ${cur}. All its neighbours are already known, so there is nothing to add.`
          );
        }
        s.step('The numbers are the shortest number of steps from A. That is the big strength of BFS (when all edges cost the same).');
      }),
      scene('DFS: go deep first, then come back', 270, (s) => {
        graph(s);
        s.zone('z', 60, 205, 300, 58, 'Current path (call stack)', { tone: 'violet' });
        s.step('DFS (depth-first search) follows one way to the end, then comes back and tries the next one. It uses recursion or a stack.');
        const seen = new Set<string>();
        const path: string[] = [];
        const slot = (i: number) => 88 + i * 48;
        const go = (cur: string, from?: string) => {
          seen.add(cur);
          s.cell(`p${cur}`, slot(path.length), 243, cur, { w: 40, h: 28, tone: 'violet' });
          path.push(cur);
          s.set(cur, `violet|${seen.size}`);
          if (from) s.set(edgeId(s, from, cur), 'violet');
          s.step(from ? `From ${from} go directly to ${cur}. Do not look at the other neighbours yet.` : `Start at ${cur} and mark it as visited.`);
          for (const n of adj[cur]) if (!seen.has(n)) go(n, cur);
          path.pop();
          s.set(`p${cur}`, 'hide');
          s.set(cur, 'green');
          if (cur === 'C') s.step('C has no new neighbour: A is already visited. So we go back.');
        };
        go('A');
        s.step('All nodes are done. The numbers show the order of the visit. DFS is good for "is there a path?", cycles and components.');
      }),
    ];
  })(),

  'topological-sort': [
    (() => {
      const pos: Record<string, [number, number, string]> = { java: [70, 45, 'Java'], sql: [70, 150, 'SQL'], spring: [210, 45, 'Spring'], jpa: [210, 150, 'JPA'], app: [345, 98, 'Project'] };
      const edges: Array<[string, string]> = [['java', 'spring'], ['java', 'jpa'], ['sql', 'jpa'], ['spring', 'app'], ['jpa', 'app']];
      return scene('In which order do I learn the courses?', 260, (s) => {
        const indeg: Record<string, number> = Object.fromEntries(Object.keys(pos).map((k) => [k, edges.filter(([, b]) => b === k).length]));
        for (const [id, [x, y, t]] of Object.entries(pos)) s.node(id, x, y, t, undefined, { w: 88, h: 48, s: `waits for ${indeg[id]}` });
        s.link(...edges.map(([a, b]) => `${a}>${b}`));
        s.text('o', 210, 235, 'order:', { fs: 15, tone: 'green' });
        s.step('An arrow means "must be done before". JPA needs Java and SQL first. We want an order that respects all arrows.');
        const ready = Object.keys(pos).filter((k) => indeg[k] === 0);
        s.setAll(ready, 'amber');
        s.step('Count the incoming arrows of each course. Java and SQL wait for nothing, so they are ready now (yellow).');
        const order: string[] = [];
        while (ready.length) {
          const cur = ready.shift()!;
          order.push(pos[cur][2]);
          const out = edges.filter(([a]) => a === cur).map(([, b]) => b);
          const free: string[] = [];
          for (const b of out) {
            indeg[b] -= 1;
            s.set(`${cur}-${b}`, 'hide');
            s.set(b, `${indeg[b] === 0 ? 'amber' : 'plain'}|waits for ${indeg[b]}`);
            if (indeg[b] === 0) {
              ready.push(b);
              free.push(pos[b][2]);
            }
          }
          s.set(cur, 'green|done');
          s.set('o', { t: `order: ${order.join(' → ')}` });
          s.step(`Take ${pos[cur][2]} and remove its arrows.${free.length ? ` ${free.join(' and ')} waits for nothing now, so it is ready.` : ''}`);
        }
        s.step('All courses are done, so the order is valid. If some courses were left and none was ready, there would be a cycle, and no order exists.');
      });
    })(),
  ],

  dijkstra: [
    (() => {
      const pos: Record<string, [number, number]> = { A: [50, 125], B: [165, 45], C: [165, 205], D: [285, 45], E: [370, 150] };
      const edges: Array<[string, string, number]> = [['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2], ['B', 'D', 5], ['C', 'D', 8], ['D', 'E', 3], ['C', 'E', 12]];
      return scene('The cheapest way from A to every place', 270, (s) => {
        for (const [id, [x, y]] of Object.entries(pos)) s.dot(id, x, y, id, { w: 44, h: 44, s: id === 'A' ? '0' : '∞' });
        s.link(...edges.map(([a, b, w]) => `${a}-${b}:${w}`));
        s.step('The numbers on the lines are the costs, for example minutes. At the start we know only A = 0. All others are "infinite".');
        const dist: Record<string, number> = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity };
        const from: Record<string, string> = {};
        const done = new Set<string>();
        while (done.size < 5) {
          const cur = Object.keys(pos).filter((k) => !done.has(k)).reduce((m, k) => (dist[k] < dist[m] ? k : m));
          done.add(cur);
          s.set(cur, `green|${dist[cur]}`);
          const notes: string[] = [];
          for (const [a, b, w] of edges) {
            const n = a === cur ? b : b === cur ? a : null;
            if (!n || done.has(n)) continue;
            const next = dist[cur] + w;
            if (next < dist[n]) {
              notes.push(dist[n] === Infinity ? `${n} = ${dist[cur]} + ${w} = ${next}` : `${n} gets better: ${next} instead of ${dist[n]}`);
              dist[n] = next;
              if (from[n]) s.set(edgeId(s, from[n], n), 'plain');
              from[n] = cur;
              s.set(edgeId(s, cur, n), 'amber');
              s.set(n, `amber|${next}`);
            } else notes.push(`${n} stays ${dist[n]}, because ${next} is not better`);
          }
          s.step(`The cheapest open node is ${cur} (${dist[cur]}). It is final now.${notes.length ? ` ${notes.join('. ')}.` : ''}`);
        }
        for (const [n, p] of Object.entries(from)) s.set(edgeId(s, p, n), 'green');
        s.step(`The green lines are the cheapest ways. A to E costs ${dist.E}: A → C → B → D → E. The way with the fewest steps, A → C → E, costs 13.`);
      });
    })(),
  ],

  'union-find': [
    scene('Who belongs to the same group?', 260, (s) => {
      const x = (i: number) => 50 + i * 64;
      for (let i = 0; i < 6; i += 1) s.dot(`n${i}`, x(i), 190, String(i), { w: 42, h: 42, tone: 'blue' });
      s.step('Six people. At the start each one is alone, and each one is the boss (root) of their own group.');
      s.link('n1>n0');
      s.set('n1', { x: 50, y: 190, tone: 'plain' });
      s.set('n0', { x: 82, y: 110 });
      s.step('union(0, 1): 1 now points to 0. The group {0, 1} has the boss 0.');
      s.link('n3>n2');
      s.set('n3', { x: 210, y: 190, tone: 'plain' });
      s.set('n2', { x: 210, y: 110 });
      s.step('union(2, 3): the group {2, 3} has the boss 2.');
      s.link('n2>n0');
      s.set('n0', { x: 146, y: 40 });
      s.set('n1', { x: 82, y: 110 });
      s.set('n2', { tone: 'plain' });
      s.step('union(1, 3): find the boss of 1, it is 0. Find the boss of 3: 3 → 2. Then connect the bosses: 2 points to 0.');
      s.step('connected(1, 3)? Walk up: 1 → 0, and 3 → 2 → 0. Same boss, so yes.', { 'n1-n0,n3-n2,n2-n0': 'green', n0: 'green' });
      s.link('n3>n0');
      s.set('n3-n2', 'hide');
      s.set('n3', { x: 146, y: 130 });
      s.setAll(['n1-n0', 'n2-n0'], 'plain');
      s.set('n0', 'blue');
      s.step('Path compression: after the search, 3 points directly to the boss 0. The next search needs only one step.');
      s.step('connected(1, 5)? The boss of 1 is 0, the boss of 5 is 5. Different bosses, so no.', { n0: 'red', n5: 'red' });
      s.set('n0', 'blue');
      s.set('n5', 'blue');
      s.step('With path compression and union by size, each operation is almost O(1), even with millions of items.');
    }),
  ],

  'dynamic-programming': [
    (() => {
      const coins = [1, 3, 4];
      const amount = 6;
      return scene('Coin change: fewest coins for 6', 200, (s) => {
        s.text('c', 210, 20, `coins: ${coins.join(', ')}`, { fs: 14, tone: 'amber' });
        s.arr('d', Array.from({ length: amount + 1 }, () => '?'), 90, { size: 46, gap: 8 });
        s.text('l', 210, 155, 'index = amount, value = fewest coins', { fs: 12, tone: 'gray' });
        const dp = [0];
        s.hl = [2, 3];
        s.step('We build a table. dp[x] means "the fewest coins for the amount x". For the amount 0 we need 0 coins.', { d0: { t: '0', tone: 'green' } });
        for (let x = 1; x <= amount; x += 1) {
          const options = coins.filter((c) => c <= x).map((c) => ({ c, n: dp[x - c] + 1 }));
          const best = options.reduce((m, o) => (o.n < m.n ? o : m));
          dp[x] = best.n;
          s.hl = [4, 5, 6, 7];
          s.v = { x, options: options.map((o) => `coin ${o.c}: ${o.n}`).join(', ') };
          const packets = options.map((o) => `d${x - o.c}>d${x} +1 ${o.c === best.c ? '!green' : '!gray'}`).join(' | ');
          s.set(`d${x}`, 'amber');
          s.step(
            `Amount ${x}: the last coin can be ${options.map((o) => o.c).join(' or ')}. ${options.map((o) => `With ${o.c} we need dp[${x - o.c}] + 1 = ${o.n}`).join('. ')}. The best is ${best.n}.`,
            packets,
            { [`d${x}`]: { t: String(best.n), tone: 'green' } }
          );
        }
        s.v = undefined;
        s.hl = 9;
        s.step('dp[6] = 2 coins (3 + 3). Always taking the biggest coin first would give 4 + 1 + 1 = 3 coins, which is worse.');
        s.step('Each small answer is calculated once and used many times. That is dynamic programming: O(amount × coins).');
      }, {
        code: `int coinChange(int[] coins, int amount) {
  int[] dp = new int[amount + 1];
  Arrays.fill(dp, amount + 1); dp[0] = 0;
  for (int x = 1; x <= amount; x++)
    for (int c : coins)
      if (c <= x)
        dp[x] = Math.min(dp[x], dp[x - c] + 1);

  return dp[amount] > amount ? -1 : dp[amount];
}`,
      });
    })(),
  ],

  greedy: [
    (() => {
      const meetings: Array<[string, number, number]> = [['A', 1, 4], ['B', 3, 5], ['C', 0, 6], ['D', 5, 7], ['E', 6, 9], ['F', 8, 10]];
      return scene('One room, as many meetings as possible', 270, (s) => {
        const x = (h: number) => 35 + h * 35;
        for (let h = 0; h <= 10; h += 1) s.text(`t${h}`, x(h), 258, String(h), { fs: 11, tone: 'gray' });
        const place = (row: number, a: number, b: number) => ({ x: (x(a) + x(b)) / 2, y: 28 + row * 38 });
        const sorted = [...meetings].sort((p, q) => p[2] - q[2]);
        [...meetings].sort((p, q) => p[1] - q[1]).forEach(([id, a, b], row) => {
          const p = place(row, a, b);
          s.cell(id, p.x, p.y, `${id} ${a}–${b}`, { w: x(b) - x(a), h: 28 });
        });
        s.step('Six meetings want the same room. Two meetings cannot overlap. How many can we fit?');
        sorted.forEach(([id, a, b], row) => s.set(id, place(row, a, b)));
        s.hl = 2;
        s.step('Greedy idea: sort by the END time. A meeting that ends early leaves the most time for the others.');
        let end = -1;
        let count = 0;
        for (const [id, a, b] of sorted) {
          if (a >= end) {
            count += 1;
            const before = end;
            end = b;
            s.v = { count, end };
            s.hl = [5, 6, 7];
            s.step(before < 0 ? `${id} ends first, so take it. The room is busy until ${b}.` : `${id} starts at ${a}. The room is free since ${before}, so take it.`, { [id]: 'green' });
          } else {
            s.hl = 5;
            s.step(`${id} starts at ${a}, but the room is busy until ${end}. Skip it.`, { [id]: 'red' }, { [id]: 'dim' });
          }
        }
        s.hl = 9;
        s.step(`${count} meetings. We never went back to change a decision: that is greedy. The sorting costs O(n log n).`);
      }, {
        code: `int maxMeetings(int[][] m) {
  Arrays.sort(m, Comparator.comparingInt(x -> x[1]));
  int count = 0, end = -1;
  for (int[] x : m) {
    if (x[0] >= end) {
      count++;
      end = x[1];
    }
  } return count;
}`,
      });
    })(),
  ],
};
