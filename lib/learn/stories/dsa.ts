import {
  A, along, at, b, BLU, box, burst, cells, desk, dot, E, each, face, fly, GLD, GRN, ICE, line, M, man, N, on, ORG, P, paper, path, phone,
  RED, say, story, T, tx, V, VIO, WHT, wob, X, type Stories,
} from './kit';

const DARK = '#14162B';
const lockers = (n: number, first: number, y: number, open = -1, shift: (j: number) => number = () => 0) =>
  each(n, (j) => at(-405 + j * 90 + shift(j), y, () => { const o = j === open; box(-40, -90, 80, 180, 8, o ? DARK : '#5A7FB0', WHT, 5); if (o) box(-40, -90, 18, 180, 4, '#3A5F8A'); tx(String(first + j), 0, -50, 42, o ? GLD : WHT); if (!o) dot(22, 20, 6, WHT); }));
/** People sorted by height (cm); tone per person. */
const heights = [150, 158, 165, 172, 180, 190];
const sorted = (l: number, r: number, i?: number) =>
  heights.forEach((h, j) => { const x = -350 + j * 140; man(x, 235, (h - 80) / 170, { k: j, i, a: j < l || j > r ? 0.3 : 1 }); tx(String(h), x, 268, 40, j === l || j === r ? GLD : WHT); });
type Node = [x: number, y: number, t: string, parent?: number];
const tree = (nodes: Node[], tone: (j: number) => string = () => BLU, r = 44, i?: number) => {
  nodes.forEach(([x, y, , p]) => { if (p !== undefined) line(x, y, nodes[p][0], nodes[p][1], 'rgba(255,255,255,0.45)', 7); });
  nodes.forEach(([x, y, t], j) => at(x, y, () => { dot(0, 0, r, tone(j), WHT, 5); tx(t, 0, 3, r * 0.9, WHT, r * 1.7); }, { s: i ? b(i, 0.4 + j * 0.12) : 1 }));
};

export const dsa: Stories = {
  arrays: story('office', [
    ['A row of |lockers with numbers. Open locker 57: you |walk directly there.', () => { lockers(10, 51, 60, on(2) ? 6 : -1); man(M(2, -420, 120, 1.2), 285, 0.36, { k: 1, walk: on(2) && b(2, 1.2) < 1 }); if (on(1)) P('57', 0, -160, 1, { size: 60 }); if (on(2)) V(300, -160, 60, 2); }],
    ['But you want to put |a new locker between 3 and 4. Now |all lockers after it must move.', () => { lockers(9, 1, 60, -1, (j) => (j > 2 ? M(2, 0, 90) : 0)); fly(1, -135, -190, -135, on(2) ? 60 : -100, () => { box(-40, -90, 80, 180, 8, ORG, WHT, 5); tx('NEW', 0, -20, 36); }); if (on(2)) A(2, -60, 200, 400, 200, RED, 16); }],
  ], ['The |lockers are the array. The |number is the index: reading is O(1). |Moving all the others is O(n).', [
    ['🗄️', 'Lockers', 'Array'], ['🔢', 'Locker number', 'Index: O(1)'], ['➡️', 'All must move', 'Insert: O(n)'],
  ]]),

  strings: story('room', [
    ['A String is |a printed page. You |cannot change the ink.', () => { paper(80, 0, 420, 320, ['Hello'], { size: 120 }); man(-330, 240, 0.58, { k: 1, mouth: on(2) ? 'sad' : 'smile', arms: [0.3, 1.5] }); if (on(2)) { E('🖊️', -110, -20, 110, { i: 2 }); X(80, 0, 130, 2); } }],
    ['One more word? You must |print a new page. |And another one. |And another one.', () => { [['Hello'], ['Hello', 'my'], ['Hello', 'my', 'dear']].forEach((l, j) => paper(-310 + j * 310, 10, 250, 330, l, { size: 76, i: j + 1 })); if (on(3)) E('🗑️', 420, 230, 100, { i: 3 }); }],
    ['A StringBuilder is |a whiteboard: write, delete, add, all on |the same board.', () => { box(-180, -190, 600, 360, 16, '#FFFFFF', '#AEB9E0', 14); const words = ['Hello', 'Hello my', 'Hello my dear', 'Hello my friend']; tx(on(1) ? words[Math.floor(T * 0.9) % 4] : 'Hello', 120, -10, 74, '#22264A', 540); man(-340, 240, 0.58, { k: 1, mouth: 'laugh', arms: [0.3, 1.9 + wob(0, 0.2, 9)] }); if (on(2)) burst(120, -10, 2, 260); }],
  ], ['The |printed page is a String: immutable. |Printing again and again is plus in a loop. The |whiteboard is a StringBuilder.', [
    ['📄', 'Printed page', 'String (immutable)'], ['🖨️', 'Print again', 's = s + "x" in a loop'], ['🖍️', 'Whiteboard', 'StringBuilder'],
  ]]),

  hashing: story('warm', [
    ['At the theatre you give away your coat and get |a ticket: number 12.', () => { rack(on(1) ? 12 : -1); man(-370, 245, 0.52, { k: 1 }); fly(1, 60, 60, -270, 20, () => ticket()); }],
    ['Later, the number says |exactly which hook has your coat. |Nobody looks at all the coats.', () => { rack(12, on(1)); man(-370, 245, 0.52, { k: 1, mouth: on(1) ? 'laugh' : 'smile' }); at(-270, 40, ticket); if (on(1)) A(1, -200, 20, 130, -50); if (on(2)) N('1 step', -60, 215, 80, GRN, 2); }],
  ], ['Making the |number is the hash function. The |hook is the bucket. |Two coats on one hook is a collision.', [
    ['🎫', 'Ticket number', 'hash(key)'], ['🪝', 'Hook', 'Bucket'], ['🧥', 'Two coats, one hook', 'Collision'],
  ]]),

  'two-pointers': story('day', [
    ['You look for two people who are |340 centimetres together. All stand |sorted by height.', () => { sorted(on(2) ? 0 : 9, on(2) ? 5 : 9); P('together 340', 0, -240, 1, { size: 48 }); }],
    ['Start with |the shortest and the tallest. 150 plus 190 is |340. Wow, already found!', () => { sorted(0, 5); if (on(1)) { A(1, -350, -140, -350, -20); A(1, 350, -260, 350, -130); } N('150 + 190 = 340', 0, -200, 64, GRN, 2); }],
    ['Too much together? |Move the right finger to somebody shorter. Too little? |Move the left finger to somebody taller.', () => { const l = on(2) ? 1 : 0; const r = on(1) ? 4 : 5; sorted(l, r); E('👇', M(2, -350, -210), -70, 90); E('👇', M(1, 350, 210), -170, 90); if (on(1)) A(1, 330, -230, 230, -230, RED); if (on(2)) A(2, -340, -150, -240, -150, GRN); }],
  ], ['The two |fingers are two pointers. |Sorted by height is needed. Every step |drops one person, so it is O(n).', [
    ['👇', 'Two fingers', 'left and right pointer'], ['📏', 'Sorted by height', 'Sorted array'], ['🚶', 'One person less', 'O(n), not O(n²)'],
  ]]),

  'sliding-window': story('day', [
    ['You look out of |a train window and see three trees.', () => { train(0, on(1)); }],
    ['The train moves. |One new tree comes in, and |one old tree goes out.', () => { train(M(1, 0, 1, 1.6), true); if (on(1)) P('+ new', 300, -240, 1, { col: GRN, size: 46 }); P('- old', -300, -240, 2, { col: RED, size: 46 }); }],
    ['You |do not count all trees again. |Add one, take away one.', () => { train((T * 0.35) % 5, true); N('3 + 1 - 1 = 3', 0, 240, 74, GLD, 2); }],
  ], ['The |window is the range you look at. |New tree: add it. |Old tree: remove it. So the work is O(n).', [
    ['🪟', 'Train window', 'Range left..right'], ['🌳', 'New tree', 'Add at the right'], ['🍂', 'Old tree', 'Remove at the left'],
  ]]),

  'binary-search': story('plain', [
    ['I think of a number between 1 and 100. You say |50. I say: |higher!', () => { man(-370, 250, 0.52, { k: 1, mouth: 'talk' }); man(370, 250, 0.52, { k: 2, mouth: on(2) ? 'talk' : 'smile' }); if (on(1)) say('50?', -350, -60, 1, { size: 56 }); if (on(2)) say('Higher!', 340, -60, 2, { size: 50 }); range(0, 50, on(2)); }],
    ['Half of all numbers |is out at once. So you ask |75, not 51.', () => { man(-370, 250, 0.52, { k: 1, mouth: 'talk' }); man(370, 250, 0.52, { k: 2 }); range(50, on(2) ? 75 : 50, on(1)); if (on(2)) say('75?', -350, -60, 2, { size: 56 }); }],
    ['50, 25, 13, 7, 4, 2, 1. After about |seven questions you |know the number.', () => { [100, 50, 25, 13, 7, 4, 2, 1].forEach((v, j) => { const h = Math.max(14, v * 3.4); at(-385 + j * 110, 170, () => { box(-40, -h, 80, h, 8, j === 7 ? GRN : BLU); tx(String(v), 0, 38, 42); }, { s: b(0, 0.3 + j * 0.25) }); }); N('7 questions', 150, -160, 90, GLD, 1); if (on(2)) burst(385, 160, 2); }],
  ], ['|Higher or lower only works in a sorted list. |Half is thrown away in every step. |Seven questions for 100 numbers is O(log n).', [
    ['📈', 'Higher or lower', 'Sorted array'], ['✂️', 'Half is out', 'mid = (low + high) / 2'], ['7️⃣', 'Seven questions', 'O(log n)'],
  ]]),

  recursion: story('day', [
    ['You stand in a queue. What is my position? You |ask the person in front of you. They |ask the next one.', () => { queue(); if (on(1)) A(1, 290, -70, 150, -70); if (on(2)) { A(2, 90, -70, -50, -70); A(2, -110, -70, -250, -70); } if (on(1)) say('Your number?', 250, -90, 1, { size: 36 }); }],
    ['The first person knows: I am |number 1. Now the answers |come back, and each one |adds 1.', () => { queue(); N(1, -320, -110, 100, GRN, 1); if (on(2)) { N(2, -120, -110, 100, GRN, 2); A(2, -270, -110, -180, -110, GRN); } if (on(3)) { N(3, 80, -110, 100, GRN, 3); N(4, 280, -110, 100, GRN, 3); A(3, -70, -110, 20, -110, GRN); A(3, 130, -110, 220, -110, GRN); } }],
  ], ['|Asking the next one is the recursive call. |I am number 1 is the base case. The |answers coming back are the returns.', [
    ['💬', 'Ask the next one', 'Recursive call'], ['1️⃣', 'I am number 1', 'Base case'], ['↩️', 'Answers come back', 'return 1 + ...'],
  ]]),

  backtracking: story('room', [
    ['You are in a maze. You |take a way. It ends at |a wall.', () => { maze(b(1, 2.2, (v) => v), 0); if (on(2)) { burst(...cell(4, 3), 2, 120, RED); } }],
    ['You go back |to the last crossing, and |take another way.', () => { maze(1 - b(1, 1.2, (v) => v), b(2, 2.2, (v) => v)); }],
    ['You do |not start again from the entrance. That is |the whole trick.', () => { maze(0, 1); E('🏁', 390, 180, 110); if (on(1)) X(-430, -200, 50, 1); V(390, -60, 70, 2); }],
  ], ['|Taking a way is a choice. A |wall means: this way is not valid. |Going back is undoing the choice.', [
    ['🚶', 'Take a way', 'Choose'], ['🧱', 'Wall', 'Not valid: stop here'], ['↩️', 'Go back', 'Undo the choice'],
  ]]),

  'linked-lists': story('day', [
    ['A treasure hunt. Each note |tells you where the next note is.', () => { hunt(4, on(1) ? 4 : 1); }],
    ['To find |the last note you must read |all notes before it.', () => { hunt(4, 4); const [x, y] = along([[-390, 0], [-140, 0], [110, 0], [360, 0]], on(2) ? (T * 0.3) % 1 : 0); E('👀', x, y - 150, 90); if (on(1)) dot(360, 0, 105, null, GLD, 8); }],
    ['A new note between two others? You only |change one arrow |and set a new one.', () => { hunt(4, 4, on(1)); fly(1, -15, -290, -15, -170, () => { paper(0, 0, 150, 120, ['NEW'], { size: 48, bg: '#CFF5D8' }); }); A(1, -120, -70, -70, -120, GRN); A(2, 45, -110, 90, -70, GRN); }],
  ], ['A |note is a node. The |hint to the next place is the next pointer. |Reading all notes is O(n), adding one is O(1).', [
    ['📝', 'Note', 'Node'], ['➡️', 'Hint to the next', 'next pointer'], ['⚡', 'Add one in between', 'O(1) at a known node'],
  ]]),

  'stacks-and-queues': story('room', [
    ['A stack is a pile of plates. You |put one on top, and you |take the one on top.', () => { desk(0, 170, 400, 90); each(4, (j) => plate(0, 150 - j * 36)); if (on(2)) fly(2, 0, 6, 290, -90, () => plate(0, 0), { arc: 120 }); else fly(1, -290, -120, 0, 6, () => plate(0, 0), { arc: 60 }); P('last in, first out', 0, -210, 2, { size: 46 }); }],
    ['A queue is people |waiting for a bus. The one who |came first |gets in first.', () => { E('🚌', 330, 130, 260, { flip: true }); each(4, (j) => man(120 - j * 135 + M(3, 0, 120) , 245, 0.48, { k: j, walk: on(3) && b(3) < 1, a: j === 0 ? 1 - b(3, 0.9) : 1 })); each(4, (j) => { if (on(2)) N(j + 1, 120 - j * 135 + M(3, 0, 120), -60, 60, GLD, j === 0 && on(3) ? undefined : 2); }); P('first in, first out', 0, -210, 3, { size: 46 }); }],
  ], ['The |plates are a stack: push and pop at the top. The |bus line is a queue: offer at the end, poll at the front.', [
    ['🍽️', 'Pile of plates', 'Stack: LIFO'], ['🚌', 'Bus line', 'Queue: FIFO'],
  ]]),

  heaps: story('office', [
    ['In an emergency room, |the most serious patient is next, |not the one who came first.', () => { ([['🤧', 2], ['🤕', 5], ['🤒', 3], ['💔', 9]] as const).forEach(([e, n], j) => { const x = -350 + j * 160; E(e, x, 60, 130); P(String(n), x, 170, undefined, { col: n === 9 ? RED : GLD, size: 44 }); if (n === 9 && on(1)) dot(x, 60, 90, null, RED, 9); }); A(1, 200, 60, 330, 60, RED); E('🧑‍⚕️', 420, 60, 140); if (on(2)) P('first', -350, -60, 2, { size: 34 }); }],
    ['New patients come |all the time. The staff always know |who is next.', () => { tree([[0, -150, '9'], [-180, 0, '5', 0], [180, 0, '3', 0], [-270, 150, '2', 1], ...(on(1) ? [[-90, 150, '4', 1] as Node] : [])], (j) => (j === 0 ? RED : BLU), 54); if (on(1)) burst(-90, 150, 1, 100); if (on(2)) { A(2, 230, -200, 70, -165, GLD); tx('next', 310, -205, 56, GLD); } }],
  ], ['The |emergency room is a priority queue. |Next is always at the top of the heap. |Adding one costs only O(log n).', [
    ['🏥', 'Emergency room', 'PriorityQueue'], ['🔝', 'Most serious one', 'Top: peek() is O(1)'], ['➕', 'New patient', 'offer(): O(log n)'],
  ]]),

  'binary-trees': story('day', [
    ['A family tree, upside down: |one person on top, and below each one |at most two children.', () => { family(on(2) ? 7 : on(1) ? 1 : 0); }],
    ['Every child is |the top of its own small tree. So |the same question works for all.', () => { family(7); if (on(1)) { dot(-230, 90, 215, 'rgba(255,176,32,0.12)', GLD, 8); } if (on(2)) dot(230, 90, 215, 'rgba(91,214,122,0.12)', GRN, 8); }],
  ], ['A |person is a node. The |one on top is the root. The |small tree is a subtree, so recursion fits well.', [
    ['🧑', 'Person', 'Node'], ['👑', 'The one on top', 'Root'], ['🌿', 'Small tree', 'Subtree: recursion'],
  ]]),

  'binary-search-trees': story('plain', [
    ['Ask at each point: smaller or bigger? |Smaller goes left, |bigger goes right.', () => { bst([]); if (on(1)) { A(1, -70, -170, -190, -90, BLU); tx('smaller', -230, -190, 52, BLU); } if (on(2)) { A(2, 70, -170, 190, -90, ORG); tx('bigger', 230, -190, 52, ORG); } }],
    ['You look for 40. It is |smaller than 50, then |bigger than 30. |Found!', () => { bst([on(1) ? 1 : -1, on(2) ? 4 : -1, 0]); P('40?', -400, -230, undefined, { size: 56 }); if (on(1)) at(230, 90, () => box(-190, -170, 380, 300, 40, 'rgba(10,13,38,0.65)')); if (on(3)) { burst(-120, 170, 3); V(-30, 200, 40, 3, 12); } }],
  ], ['The |other side is out, like in binary search. That makes it |O(log n). But only if the tree is |balanced.', [
    ['✂️', 'Other side is out', 'Half is gone'], ['⚡', 'Few questions', 'O(log n)'], ['⚖️', 'Both sides equal', 'Balanced: TreeMap'],
  ]]),

  tries: story('night', [
    ['You type |J, then |A. Your phone shows java, jam and |january.', () => { phone(-260, 0, 1.45, [on(2) ? 'ja' : on(1) ? 'j' : '', ...(on(3) ? ['java', 'jam', 'january'] : [])]); trie(on(3) ? 9 : on(2) ? 3 : on(1) ? 2 : 1); }],
    ['It does |not check all words. It walks |from J to A and shows |what is below.', () => { trie(9, on(2)); if (on(1)) { E('📚', -300, 0, 220); X(-300, 0, 120, 1); } if (on(3)) box(-40, 40, 520, 230, 30, 'rgba(255,176,32,0.12)', GLD, 6); }],
  ], ['Each |letter is a node. |Same beginning means same path. The time depends on |the length of the word, not on the number of words.', [
    ['🔤', 'Letter', 'Node'], ['🛤️', 'Same beginning', 'Shared path (prefix)'], ['📏', 'Word length', 'O(length)'],
  ]]),

  'graphs-bfs-dfs': story('night', [
    ['BFS: a stone falls |into water. The waves go out |ring by ring.', () => { box(-500, 60, 1000, 260, 0, '#123A78'); fly(1, 0, -280, 0, 170, () => E('🪨', 0, 0, 80), { arc: 0, len: 0.5, keep: false }); if (on(2)) each(4, (j) => { const r = ((T * 0.35 + j / 4) % 1) * 460; at(0, 170, () => { box(-r, -r * 0.24, r * 2, r * 0.48, r * 0.24, null, ICE, 7); }, { a: 1 - r / 460 }); }); if (on(2)) each(3, (j) => N(j + 1, 130 + j * 130, 170, 60, GLD, 2)); }],
    ['DFS: you explore |a cave. You follow one tunnel |to the end, and come |back to the last crossing.', () => { cave(on(3) ? 3 : on(2) ? 2 : on(1) ? 1 : 0); }],
  ], ['|Ring by ring needs a queue, and it finds the shortest way. |One tunnel to the end needs a stack or recursion.', [
    ['🌊', 'Ring by ring', 'BFS: queue, shortest path'], ['🔦', 'One tunnel to the end', 'DFS: stack or recursion'],
  ]]),

  'topological-sort': story('room', [
    ['Getting dressed. |Socks before shoes. |Trousers before shoes. |Shirt before jacket.', () => { const p: Record<string, [number, number]> = { '🧦': [-330, -130], '👖': [-330, 70], '👞': [-60, -30], '👕': [150, -30], '🧥': [390, -30] }; Object.entries(p).forEach(([e, [x, y]]) => { dot(x, y, 78, 'rgba(10,13,38,0.5)', WHT, 5); E(e, x, y, 96); }); A(1, -250, -110, -145, -60); A(2, -250, 50, -145, 0); A(3, 232, -30, 305, -30); }],
    ['Start with things that |need nothing before them. Then |the next ones. Shoes |never come before socks.', () => { ['🧦', '👖', '👕', '👞', '🧥'].forEach((e, j) => at(-380 + j * 190, 0, () => { box(-80, -90, 160, 180, 24, 'rgba(10,13,38,0.5)', j < 3 ? GRN : GLD, 7); E(e, 0, -10, 110); tx(String(j + 1), 0, 62, 40); }, { s: b(j < 3 ? 1 : 2, 0.5 + (j % 3) * 0.25) })); if (on(3)) P('one correct order', 0, 190, 3, { size: 46 }); }],
  ], ['|Socks before shoes is an edge. |Needs nothing means in-degree zero. If the arrows make a |circle, there is no order.', [
    ['➡️', 'Socks before shoes', 'Edge'], ['0️⃣', 'Needs nothing first', 'In-degree 0'], ['🔄', 'A circle', 'Cycle: no order'],
  ]]),

  dijkstra: story('day', [
    ['A navigation app. The way with |the fewest streets takes |13 minutes.', () => { roads(1, on(1)); N('13 min', 0, -235, 80, RED, 2); }],
    ['Another way has more streets, but it takes only |11 minutes. The app always goes on from the place it can |reach earliest.', () => { roads(2, on(1)); N('11 min', 0, -235, 80, GRN, 1); if (on(2)) E('🚗', ...wayPoint((T * 0.3) % 1), 90, { flip: true }); }],
  ], ['|Minutes are the weights of the edges. |Reach earliest is a priority queue. A |better time replaces the old one: this is relaxing.', [
    ['⏱️', 'Minutes', 'Edge weights'], ['🥇', 'Reach earliest', 'PriorityQueue'], ['🔁', 'Better time found', 'Relax the edge'],
  ]]),

  'union-find': story('day', [
    ['Every group of friends |has a boss.', () => { groups(on(1), false); }],
    ['Are two people in the same group? |Ask both: who is your boss? |Different bosses, so no.', () => { groups(true, false); if (on(1)) { say('Crown A', -350, -50, 1, { size: 34 }); say('Crown B', 385, -50, 1, { size: 34 }); } if (on(2)) N('A ≠ B', 0, -220, 90, RED, 2); }],
    ['When two groups join, |one boss accepts the other |as the new boss.', () => { groups(true, on(1)); if (on(1)) A(1, 190, -150, -170, -150, GLD, 14); if (on(2)) P('one big group', 0, -240, 2, { size: 50 }); }],
  ], ['The |boss is the root of the group. |Who is your boss is find. |Joining two groups is union.', [
    ['👑', 'Boss', 'Root'], ['❓', 'Who is your boss?', 'find(x)'], ['🤝', 'Two groups join', 'union(a, b)'],
  ]]),

  'dynamic-programming': story('room', [
    ['What is 1 plus 1 plus 1 plus 1 plus 1 plus 1 plus 1? You |count: |7.', () => { man(-380, 240, 0.52, { k: 1, mouth: 'talk' }); cells([1, 1, 1, 1, 1, 1, 1], 90, -60, 80, { col: (j) => (on(1) && b(1, 1.8, (v) => v) > j / 7 ? GRN : BLU) }); N('= 7', 90, 110, 130, GLD, 2); }],
    ['And |one more plus 1? You say |8 at once. You did not count again.', () => { man(-380, 240, 0.52, { k: 1, mouth: 'laugh', arms: [2.3, 2.3] }); cells([1, 1, 1, 1, 1, 1, 1], 50, -60, 80, { col: () => GRN }); at(410, -60, () => { box(-40, -40, 80, 80, 14, '#5A3A12', GLD, 6); tx('1', 0, 3, 42); }, { s: b(1) }); N('7 + 1 = 8', 90, 110, 120, GLD, 2); }],
    ['Why? Because you |remembered the 7.', () => { man(-200, 240, 0.62, { k: 1, mouth: 'smile' }); if (on(1)) { dot(-70, -100, 14, WHT); dot(-30, -140, 22, WHT); at(170, -140, () => { box(-160, -90, 320, 180, 90, WHT); tx('7', 0, 4, 130, '#22264A'); }, { s: b(1) }); } }],
  ], ['|Remembering is the table, or memo. |One more plus 1 is building on a smaller answer. |Never counting twice makes it fast.', [
    ['🧠', 'Remember the 7', 'Table or memo'], ['➕', 'One more', 'dp[n] = dp[n-1] + 1'], ['⚡', 'Never count twice', 'Each part only once'],
  ]]),

  greedy: story('warm', [
    ['You pay 80 rupees with |as few notes as possible: first |50, then |20, then |10.', () => { P('80', 0, -220, 1, { size: 64 }); ([[50, VIO], [20, GRN], [10, ORG]] as const).forEach(([v, col], j) => at(-290 + j * 290, 20, () => note(v, col), { s: b(j + 2) })); N('3 notes', 0, 210, 90, GRN, 4); }],
    ['With |strange coins it can fail. Pay 6 with coins of 4, 3 and 1. Greedy takes |4, 1, 1. Better is |3 and 3.', () => { P('6', 0, -230, 1, { size: 64 }); [4, 1, 1].forEach((v, j) => at(-370 + j * 130, 0, () => coin(v), { s: b(2, 0.4 + j * 0.2) })); if (on(2)) N('3 coins', -240, 150, 70, RED, 2); [3, 3].forEach((v, j) => at(190 + j * 140, 0, () => coin(v), { s: b(3, 0.4 + j * 0.2) })); if (on(3)) N('2 coins', 260, 150, 70, GRN, 3); }],
  ], ['|Always the biggest that fits is the greedy choice. |Strange coins show: it is not always right. |Then you need dynamic programming.', [
    ['💵', 'Biggest that fits', 'Greedy choice'], ['🪙', 'Strange coins', 'Greedy can fail'], ['🧠', 'Try all, remember', 'Dynamic programming'],
  ]]),
};

function rack(hook: number, glow = false) {
  line(-180, -110, 470, -110, '#C98A5A', 18);
  each(6, (j) => { const n = 9 + j; const x = -130 + j * 112; line(x, -110, x, -80, WHT, 7); tx(String(n), x, -160, 46, n === hook ? GLD : WHT); if (n !== 12 || hook === 12) { E('🧥', x, 0, 130); } if (n === hook && glow) dot(x, 0, 84, null, GLD, 9); });
  desk(140, 150, 640, 110);
}
function ticket() { box(-55, -36, 110, 72, 12, GLD, '#FFF3C9', 5); tx('12', 0, 2, 54, DARK); }

function train(shift: number, open: boolean) {
  each(9, (j) => { const x = -200 + (j - shift) * 200; if (x > -480 && x < 480) { E('🌳', x, 10, 170); tx(String(j + 1), x, 125, 46, DARK); } });
  if (!open) return;
  for (const [x, w] of [[-500, 170], [330, 170]]) box(x, -200, w, 380, 0, '#5A3A2A');
  box(-500, -300, 1000, 110, 0, '#5A3A2A'); box(-500, 170, 1000, 140, 0, '#5A3A2A'); box(-330, -190, 660, 360, 24, null, '#E8B04A', 16);
}
function range(from: number, ask: number, cut: boolean) {
  box(-250, 60, 500, 50, 10, '#33384F'); box(-250 + from * 5, 60, 500 - from * 5, 50, 10, BLU);
  if (cut) at(0, 0, () => { box(-250, 60, 250, 50, 10, '#7A2A38'); X(-125, 85, 24, 0, 8); });
  line(-250 + ask * 5, 40, -250 + ask * 5, 130, GLD, 8); tx(String(ask), -250 + ask * 5, 165, 50, GLD); tx('1', -250, 165, 38); tx('100', 250, 165, 38);
}
function queue() { each(4, (j) => man(-320 + j * 200, 240, 0.55, { k: j, mouth: 'talk', flip: true })); }

const MAZE = ['#########', '#...#...#', '#.#.#.#.#', '#.#..##.#', '#.#####.#', '#.......F'];
function cell(x: number, y: number): [number, number] { return [-360 + x * 90, -210 + y * 84]; }
function maze(dead: number, good: number) {
  MAZE.forEach((row, y) => [...row].forEach((ch, x) => { const [cx, cy] = cell(x, y); box(cx - 45, cy - 42, 90, 84, 0, ch === '#' ? '#2A1E40' : '#C9B8E8'); if (ch === '#') box(cx - 41, cy - 38, 82, 76, 8, '#5A4A8A'); }));
  const wrong: Array<[number, number]> = [[1, 1], [3, 1], [3, 3], [4, 3]].map(([x, y]) => cell(x, y)) as Array<[number, number]>;
  const right: Array<[number, number]> = [[1, 1], [1, 3], [1, 5], [4, 5], [8, 5]].map(([x, y]) => cell(x, y)) as Array<[number, number]>;
  if (dead > 0.01) path(wrong, RED, 14, dead);
  if (good > 0.01) path(right, GRN, 14, good);
  const [x, y] = good > 0.01 ? along(right, good) : along(wrong, dead);
  face(x, y, 0.34, { k: 1, mouth: dead > 0.98 ? 'sad' : 'smile' });
}
function hunt(n: number, seen: number, gap = false) {
  each(n, (j) => { const x = -390 + j * 250; if (j < seen) { if (j < n - 1) { if (!(gap && j === 1)) line(x + 85, 0, x + 155, 0, GLD, 12); if (!(gap && j === 1)) at(x + 160, 0, () => path([[-24, -20], [4, 0], [-24, 20]], GLD, 12)); } paper(x, 0, 160, 140, j === n - 1 ? ['💰'] : ['Look at', ['the tree', 'the door', 'the lake'][j]], { size: j === n - 1 ? 90 : 40 }); } });
  if (gap) X(-15, 0, 24, 1, 10);
  each(3, (j) => E(['🌳', '🚪', '🌊'][j], -140 + j * 250, 150, 90));
}
function plate(x: number, y: number) { at(x, y, () => { box(-120, -15, 240, 30, 15, '#F7F3EA', '#AEB9E0', 5); }); }
function family(n: number) {
  const pos: Array<[number, number]> = [[0, -190], [-230, -20], [230, -20], [-340, 160], [-120, 160], [120, 160], [340, 160]];
  pos.forEach(([x, y], j) => { if (j && j < n) { const [px, py] = pos[Math.floor((j - 1) / 2)]; line(x, y, px, py, WHT, 8); } });
  pos.forEach(([x, y], j) => { if (j < n) { dot(x, y, 70, [GLD, BLU, GRN, BLU, BLU, GRN, GRN][j], WHT, 6); face(x, y + 4, 0.5, { k: j }); } });
}
function bst(found: number[]) {
  tree([[0, -200, '50'], [-230, -20, '30', 0], [230, -20, '70', 0], [-340, 170, '20', 1], [-120, 170, '40', 1], [120, 170, '60', 2], [340, 170, '80', 2]], (j) => (found.includes(j) ? GRN : '#3E5FA0'), 58);
}
function trie(n: number, glow = false) {
  const nodes: Node[] = [[220, -230, '•'], [220, -120, 'j', 0], [220, 0, 'a', 1], [60, 100, 'v', 2], [220, 100, 'm', 2], [380, 100, 'n', 2], [60, 210, 'a', 3], [380, 210, 'u…', 5]];
  tree(nodes.slice(0, n), (j) => (j > 0 && j < 3 && (glow || n < 9) ? GRN : j > 2 ? ORG : '#3E5FA0'), 42);
}
function cave(k: number) {
  box(-500, -300, 1000, 600, 0, '#2A2130');
  const main: Array<[number, number]> = [[-440, 0], [-200, 0], [0, -120], [200, -180], [400, -180]];
  const side: Array<[number, number]> = [[0, -120], [160, 20], [380, 40]];
  const low: Array<[number, number]> = [[-200, 0], [0, 170], [380, 200]];
  for (const p of [main, side, low]) path(p, '#6B5A70', 84);
  const go = b(2, 2.2, (v) => v);
  const back = b(3, 1.2, (v) => v);
  const [x, y] = k < 2 ? main[0] : k === 2 ? along(main, go) : back < 1 ? along(main, 1 - back * 0.5) : along(side, b(3, 3.2, (v) => v * 1.6 - 0.6));
  if (k >= 2) path(main, GLD, 10, go);
  dot(x, y, 66, 'rgba(255,220,120,0.3)'); face(x, y, 0.34, { k: 1, hat: 'helmet' });
  dot(0, -120, 14, GRN);
}
const ROAD: Record<string, [number, number]> = { A: [-380, 40], B: [-60, -110], C: [-120, 180], D: [170, -20], E: [390, 90] };
function wayPoint(k: number): [number, number] { return along([ROAD.A, ROAD.C, ROAD.B, ROAD.D, ROAD.E], k); }
function roads(way: number, lit: boolean) {
  const edges: Array<[string, string, number]> = [['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2], ['B', 'D', 5], ['D', 'E', 3], ['C', 'E', 12]];
  const on1 = way === 1 ? ['AC', 'CE'] : ['AC', 'CB', 'BD', 'DE'];
  edges.forEach(([a, z, w]) => { const [p, q] = [ROAD[a], ROAD[z]]; const hot = lit && on1.includes(a + z); line(p[0], p[1], q[0], q[1], '#444A66', 34); line(p[0], p[1], q[0], q[1], hot ? (way === 1 ? RED : GRN) : '#8A93B8', hot ? 14 : 5); const [x, y] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; dot(x, y, 28, WHT); tx(String(w), x, y + 2, 38, DARK); });
  Object.entries(ROAD).forEach(([n, [x, y]]) => { dot(x, y, 44, n === 'E' ? RED : BLU, WHT, 6); tx(n, x, y + 2, 50); });
}
function groups(crown: boolean, joined: boolean) {
  const kids: Array<[number, number, number]> = [[-240, 0.6, 0], [-370, 0.42, 1], [-110, 0.42, 2], [260, 0.6, 3], [130, 0.42, 4], [400, 0.42, 5]];
  kids.forEach(([x, s, k], j) => { const boss = j % 3 === 0; man(x, 245, s, { k, shirt: j < 3 || joined ? BLU : ORG, hat: boss && crown && !(joined && j === 3) ? 'crown' : undefined }); });
}
function note(v: number, col: string) { box(-125, -70, 250, 140, 12, col, WHT, 6); dot(0, 0, 48, 'rgba(255,255,255,0.25)'); tx('₹' + v, 0, 3, 64); }
function coin(v: number) { dot(0, 0, 58, GLD, '#FFF3C9', 8); tx(String(v), 0, 3, 64, DARK); }
