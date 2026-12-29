import {
  A, at, b, bar, BLU, board, box, burst, card, clock, desk, dot, E, each, face, fly, GLD, GRN, house, lerp, line, M, man, N, on, ORG, P, paper, RED,
  say, story, T, TEA, tower, tx, V, VIO, WHT, wob, X, type Stories,
} from './kit';

const INK = '#22264A';
/** Paper list: columns with x centres; cell tone can be changed. */
const list = (x: number, y: number, w: number, rows: string[][], o: { head?: boolean; row?: number; tone?: (r: number, c: number) => string | undefined; size?: number; ink?: (r: number, c: number) => string } = {}) => {
  const row = o.row ?? 58; const h = rows.length * row; const cw = w / rows[0].length;
  box(x - w / 2 - 12, y - h / 2 - 12, w + 24, h + 24, 12, '#FBF6E6', '#C9B98A', 5);
  rows.forEach((cs, r) => cs.forEach((t, k) => {
    const cx = x - w / 2 + cw * (k + 0.5); const cy = y - h / 2 + row * (r + 0.5);
    const tone = o.tone?.(r, k) ?? (o.head && !r ? '#D9CDA6' : undefined);
    if (tone) box(cx - cw / 2 + 2, cy - row / 2 + 2, cw - 4, row - 4, 6, tone);
    tx(t, cx, cy + 2, o.size ?? 38, o.ink?.(r, k) ?? INK, cw - 14);
  }));
};
const coin = (x: number, y: number, v: number, r = 34) => { dot(x, y, r, [GLD, '#D7DCEB', '#D98C4E'][v === 10 ? 0 : v === 5 ? 1 : 2], '#FFF3C9', 5); tx(String(v), x, y + 2, r * 1.05, INK); };
const apple = (x: number, y: number, s: number) => E('🍎', x, y, s);
const receipt = (x: number, y: number, v: string, i?: number, dim = false) => at(x, y, () => { box(-62, -80, 124, 160, 4, '#FBF6E6'); each(3, (j) => line(-40, -48 + j * 22, 40 - j * 14, -48 + j * 22, '#C9B98A', 6)); tx(v, 0, 45, 46, INK, 110); }, { s: i ? b(i) : 1, a: dim ? 0.35 : 1 });

export const sql: Stories = {
  select: story('office', [
    ['You have |a big paper list with many columns.', () => { list(40, 0, 760, PEOPLE, { head: true }); man(-430, 255, 0.42, { k: 1 }); if (on(1)) burst(40, 0, 1, 330); }],
    ['You put |a stencil on it. Now you see only |name and city. The list below |is not changed.', () => { list(40, 0, 760, PEOPLE, { head: true }); at(0, M(1, -420, 0), () => { [[-372, 210], [30, 190]].forEach(([x, w]) => { box(x, -170, w, 340, 0, '#2E4A8A'); }); }); if (on(2)) { box(-164, -160, 194, 320, 12, null, GLD, 8); box(222, -160, 194, 320, 12, null, GLD, 8); } if (on(3)) P('list: same as before', 40, 225, 3, { size: 40, col: GRN }); }],
  ], ['The |list is the table. The |holes in the stencil are the columns after SELECT. |Not changed means: SELECT only reads.', [
    ['📃', 'Paper list', 'Table'], ['🔲', 'Holes', 'SELECT name, city'], ['👀', 'Only looking', 'Reads, never changes'],
  ]]),

  where: story('night', [
    ['A guard stands at the door with |rules on a paper. The guard looks at |every person, one by one.', () => { guard(on(1)); each(4, (j) => { const x = -450 + ((T * 70 + j * 130) % 470); man(x, 245, 0.4, { k: j, walk: true, t: ['19', '16', '25', '17'][j] }); }); if (on(2)) E('👀', 80, -100, 80, { i: 2 }); }],
    ['Rule: older than 18. |Yes: you may go in. |No: you stay outside.', () => { guard(true); man(M(1, -150, 400, 1.6), 245, 0.45, { k: 2, t: '25', walk: on(1) && b(1, 1.6) < 1, mouth: 'laugh' }); man(M(2, -300, -140, 0.8), 245, 0.4, { k: 1, t: '16', mouth: on(2) ? 'sad' : 'smile' }); if (on(1)) V(400, -110, 50, 1, 14); if (on(2)) X(-140, 20, 45, 2, 12); }],
  ], ['The |rule is the condition after WHERE. |Each person is a row. |Only rows with yes come into the result.', [
    ['📜', 'Rule at the door', 'WHERE age > 18'], ['🧍', 'Each person', 'Each row'], ['🚪', 'May go in', 'Row is in the result'],
  ]]),

  'order-by': story('room', [
    ['Your contacts are |sorted by last name.', () => { list(0, 0, 560, on(1) ? [['Patil', 'Ravi'], ['Rao', 'Meena'], ['Shah', 'Zoya'], ['Shah', 'Asha']] : [['Shah', 'Zoya'], ['Rao', 'Meena'], ['Patil', 'Ravi'], ['Shah', 'Asha']], { row: 84, size: 54, tone: (r, c) => (on(1) && c === 0 ? '#FFE3A8' : undefined) }); if (on(1)) A(1, -360, -140, -360, 140); }],
    ['Two people have |the same last name? Then |the first name decides.', () => { list(0, 0, 560, [['Patil', 'Ravi'], ['Rao', 'Meena'], ...(on(2) ? [['Shah', 'Asha'], ['Shah', 'Zoya']] : [['Shah', 'Zoya'], ['Shah', 'Asha']])], { row: 84, size: 54, tone: (r, c) => (r > 1 && on(1) ? (c === 0 ? '#FFE3A8' : on(2) ? '#BFF0CB' : undefined) : undefined) }); if (on(2)) A(2, 360, 50, 360, 140, GRN); }],
  ], ['|Last name is the first sort column. |First name is the second one. Without ORDER BY, |the order is not sure.', [
    ['1️⃣', 'Last name', 'ORDER BY last_name'], ['2️⃣', 'Then first name', ', first_name'], ['🎲', 'No sorting', 'Any order can come'],
  ]]),

  'group-by': story('warm', [
    ['You empty your pockets: |many coins on the table.', () => { desk(0, 170, 860, 100); COINS.forEach((v, j) => at(-330 + j * 82, 100 - ((j * 47) % 90), () => coin(0, 0, v), { s: b(1, 0.3 + j * 0.06) })); }],
    ['You make piles: |all tens together, all fives together, all ones together. Then you |count each pile.', () => { desk(0, 170, 860, 100); const seen: Record<number, number> = {}; COINS.forEach((v, j) => { const n = (seen[v] = (seen[v] ?? 0) + 1); const g = [10, 5, 1].indexOf(v); coin(M(1, -330 + j * 82, -280 + g * 280), M(1, 100 - ((j * 47) % 90), 125 - (n - 1) * 44), v); }); if (on(2)) [2, 4, 3].forEach((n, g) => N(n, -280 + g * 280, -130, 90, GRN, 2)); }],
  ], ['A |pile is a group. The |kind of coin is the column after GROUP BY. |Counting a pile gives one row per group.', [
    ['🪙', 'Pile', 'Group'], ['🏷️', 'Kind of coin', 'GROUP BY kind'], ['🔢', 'Count the pile', 'COUNT(*): one row each'],
  ]]),

  having: story('day', [
    ['A school trip. First you |check the tickets: who has no ticket |stays at home.', () => { each(7, (j) => { const no = j === 2 || j === 5; man(-420 + j * 140, 245, 0.42, { k: j, a: no && on(2) ? 0.25 : 1, mouth: no && on(1) ? 'sad' : 'smile' }); E('🎫', -420 + j * 140, -10, 60, { i: no ? undefined : 1, a: no ? 0 : 1 }); if (no && on(2)) X(-420 + j * 140, 120, 50, 2, 12); }); }],
    ['Then you make |teams. Teams with less than three children are |not allowed.', () => { ([[-334, 4, BLU], [0, 3, GRN], [334, 2, ORG]] as const).forEach(([x, n, col], g) => { const bad = n < 3 && on(2); box(x - 155, -40, 310, 320, 24, 'rgba(10,13,38,0.35)', bad ? RED : col, 8); each(n, (j) => man(x + (j - (n - 1) / 2) * 68, 255, 0.36, { k: g * 2 + j, shirt: col, a: bad ? 0.4 : 1 })); N(n, x, -100, 90, bad ? RED : WHT, 1); if (bad) X(x, 120, 100, 2); }); }],
  ], ['|Checking tickets is WHERE: before the teams. |Checking team size is HAVING: |after GROUP BY.', [
    ['🎫', 'Ticket check', 'WHERE: single rows'], ['🧑‍🤝‍🧑', 'Team size check', 'HAVING COUNT(*) >= 3'], ['⏱️', 'Order', 'WHERE, GROUP BY, HAVING'],
  ]]),

  distinct: story('room', [
    ['Everybody calls out |the city they come from: Pune, Delhi, Pune, |Pune again.', () => { ['Pune', 'Delhi', 'Pune', 'Pune', 'Goa'].forEach((t, j) => { man(-400 + j * 200, 245, 0.46, { k: j, mouth: 'talk' }); if (j < 2 ? on(1) : on(2)) say(t, -400 + j * 200, -70 - (j % 2) * 70, j < 2 ? 1 : 2); }); }],
    ['On the board you write |each city only once.', () => { board(130, -20, 440, 380, on(1) ? ['Pune', 'Delhi', 'Goa'] : [' ']); man(-280, 245, 0.58, { k: 1, arms: [0.3, 1.9] }); if (on(1)) V(400, 120, 55, 1); }],
  ], ['The |calls are the rows. The |board is the result with DISTINCT. |Double rows are removed.', [
    ['💬', 'All the calls', 'SELECT city: 5 rows'], ['📋', 'The board', 'DISTINCT city: 3 rows'], ['✂️', 'Same again', 'Double rows are removed'],
  ]]),

  'limit-offset': story('plain', [
    ['A search shows |ten results on each page.', () => { pages(on(1) ? 1 : 0); }],
    ['You want page three: |skip twenty, |show ten.', () => { pages(3, true); }],
    ['Page 5,000? The database must |count 49,990 rows first and |throw them away. That is slow.', () => { bar(0, 40, 780, on(1) ? Math.min(1, 0.05 + b(1, 2.6, (v) => v) * 0.94) : 0.02, RED, 60); tx('49,990 rows', -60, 40, 44); if (on(1)) E('🐌', lerp(-390, 330, b(1, 2.6, (v) => v)), -50, 110, { flip: true }); if (on(2)) E('🗑️', 0, 170, 140, { i: 2 }); }],
  ], ['|Ten per page is LIMIT. |Skip twenty is OFFSET. For far pages, |remember the last id instead.', [
    ['🔟', 'Ten per page', 'LIMIT 10'], ['⏭️', 'Skip twenty', 'OFFSET 20'], ['🔖', 'Remember the last one', 'WHERE id > 5120'],
  ]]),

  'inner-join': story('warm', [
    ['A dance evening. Everybody gets |a number. |Same number means: dance together.', () => { DANCE.forEach(([x, k, n, col]) => { man(x, 245, 0.45, { k, shirt: col }); P(String(n), x, -65, on(2) ? undefined : 1, { size: 44, col: on(2) ? (n === 1 || n === 2 ? GRN : GLD) : GLD }); }); }],
    ['Number 1 finds number 1. Number 2 finds number 2. Whoever has |no partner |does not dance.', () => { const pos: Record<number, number> = { 0: -330, 1: -60, 2: 430, 3: -210, 4: 60, 5: 330 }; const start = b(0, 1.2); DANCE.forEach(([x, k, n, col], j) => { const alone = n > 2; man(lerp(x, pos[j], start), alone ? 250 : 215 + Math.abs(Math.sin(T * 5 + n)) * -14 + 20, 0.45, { k, shirt: col, a: alone && on(2) ? 0.25 : 1, mouth: alone ? 'sad' : 'laugh', arms: alone ? undefined : [1.2, 1.2] }); P(String(n), lerp(x, pos[j], start), -65, undefined, { size: 44, col: alone ? RED : GRN }); if (alone && on(1)) N('?', lerp(x, pos[j], start), -160, 80, RED, 1); }); E('🎵', -130 + wob(0, 14), -170, 100); }],
  ], ['The |number is the key in both tables. |Dancing pairs are rows of the result. |No partner means: not in an INNER JOIN.', [
    ['🔢', 'Number', 'Key: a.id = b.a_id'], ['💃', 'Dancing pair', 'Row in the result'], ['🧍', 'No partner', 'Left out'],
  ]]),

  'left-join': story('office', [
    ['A teacher has |the class list and collects the homework.', () => { man(-390, 245, 0.52, { k: 1, arms: [0.3, 1.5] }); list(-80, 0, 260, [['Asha'], ['Ravi'], ['Meena']], { row: 92, size: 56 }); each(2, (j) => paper(260 + j * 130, 20 + j * 20, 130, 170, [['Asha', 'Meena'][j], '✏️'], { size: 40, i: 1 })); }],
    ['Every child is on the list. Homework is there? |Write it next to the name. No homework? The child |stays on the list, with the word |nothing.', () => { list(0, 0, 640, [['Asha', on(1) ? 'page 12' : ''], ['Ravi', on(3) ? 'nothing' : ''], ['Meena', on(1) ? 'page 14' : '']], { row: 104, size: 60, tone: (r, c) => (r === 1 && on(2) ? '#FFD9A8' : c === 1 && on(1) ? '#BFF0CB' : undefined), ink: (r, c) => (r === 1 && c === 1 ? '#B5533A' : INK) }); if (on(2)) A(2, -460, 0, -340, 0); }],
  ], ['The |class list is the left table: all rows stay. The |homework is the right table. |Nothing is NULL.', [
    ['📋', 'Class list', 'Left table: all rows'], ['✏️', 'Homework', 'Right table: if found'], ['🕳️', 'Nothing', 'NULL'],
  ]]),

  'count-sum-avg': story('warm', [
    ['In the evening a shop has |a pile of receipts.', () => { desk(0, 180, 860, 90); ['20', '40', '10', '?', '30'].forEach((v, j) => receipt(-300 + j * 150, 85, v, 1)); }],
    ['Three questions: |how many receipts? |How much money in all? |How much on average?', () => { ['20', '40', '10', '30'].forEach((v, j) => receipt(-225 + j * 150, -130, v)); ([['How many?', '4', BLU], ['In all?', '100', GRN], ['Average?', '25', GLD]] as const).forEach(([t, v, col], j) => card(-300 + j * 300, 140, 270, 200, col, j + 1, () => tx(v, 0, 15, 110, col), t)); }],
    ['One receipt has |no price on it. It does |not count for the average.', () => { ['20', '40', '10', '30', '?'].forEach((v, j) => receipt(-300 + j * 150, -80, v, undefined, j === 4 && on(2))); if (on(1)) dot(300, -80, 105, null, RED, 9); if (on(2)) N('100 / 4 = 25', 0, 130, 90, GLD, 2); }],
  ], ['|How many is COUNT. |In all is SUM. |Average is AVG. |No price is NULL, and it is skipped.', [
    ['🔢', 'How many?', 'COUNT(*)'], ['➕', 'In all?', 'SUM(price)'], ['⚖️', 'Average?', 'AVG(price)'], ['🕳️', 'No price', 'NULL is skipped'],
  ]]),

  'case-when': story('office', [
    ['A machine sorts |apples. Bigger than 9 centimetres: |box A.', () => { sorter(); if (on(2)) appleRun(2, 0, 130); else apple(-300, -160, 110); }],
    ['Bigger than 6: |box B. Everything else: |box C.', () => { sorter(); if (on(1)) appleRun(1, 1, 95); if (on(2)) appleRun(2, 2, 62); }],
    ['The machine checks |from top to bottom, and takes |the first rule that fits.', () => { ['> 9 cm ?  A', '> 6 cm ?  B', 'else  C'].forEach((t, j) => at(-60, -150 + j * 140, () => { box(-230, -52, 460, 104, 20, j === 1 && on(2) ? '#1F6B3A' : 'rgba(255,255,255,0.12)', j === 1 && on(2) ? GRN : WHT, 6); tx(t, 0, 3, 60); })); if (on(1)) A(1, -360, -190, -360, 190); apple(330, lerp(-150, -10, on(2) ? b(2) : 0), 100); tx('7 cm', 330, lerp(-150, -10, on(2) ? b(2) : 0) + 80, 48); }],
  ], ['Each |rule is a WHEN. The |box is the value after THEN. |Everything else is ELSE.', [
    ['📏', 'Rule', 'WHEN size > 9'], ['📦', 'Box', "THEN 'A'"], ['🧺', 'Everything else', "ELSE 'C'"],
  ]]),

  'with-cte': story('warm', [
    ['A pizza recipe: first |make the dough, then |make the sauce, then |put both together.', () => { ([['🥣', 'dough', '1'], ['🍅', 'sauce', '2'], ['🍕', 'pizza', '3']] as const).forEach(([e, t, n], j) => { card(-320 + j * 320, 10, 250, 280, [GLD, RED, GRN][j], j + 1, () => { E(e, 0, -30, 150); tx(t, 0, 90, 56); }, n); }); A(3, -190, 10, -130, 10); A(3, 130, 10, 190, 10); }],
    ['Without names, everything is |one endless sentence. Nobody |understands it.', () => { paper(-60, 0, 620, 340, ['Take the thing from the', 'thing that you made with', 'the thing that you …'], { size: 46, i: 1 }); man(380, 245, 0.52, { k: 2, mouth: on(2) ? 'sad' : 'flat' }); if (on(2)) N('??', 380, -130, 130, RED, 2); }],
  ], ['|Dough and sauce are named steps after WITH. |Putting together is the last SELECT. |Names make it easy to read.', [
    ['🥣', 'Dough, sauce', 'WITH dough AS (...)'], ['🍕', 'Put together', 'Last SELECT'], ['🏷️', 'Names', 'Easy to read and test'],
  ]]),

  'row-number': story('day', [
    ['A race with |two age groups. Each group gets |its own places: 1, 2, 3.', () => { ([[-250, BLU, 'under 12'], [250, ORG, 'over 12']] as const).forEach(([x, col, t], g) => { P(t, x, -240, 1, { col, size: 42 }); [[0, 120], [-130, 80], [130, 50]].forEach(([dx, h], j) => { box(x + dx - 60, 240 - h, 120, h, 6, col, WHT, 5); if (on(2)) tx(String(j + 1), x + dx, 240 - h / 2, 56); man(x + dx, 240 - h, 0.36, { k: g * 3 + j, mouth: j ? 'smile' : 'laugh', arms: j ? undefined : [2.4, 2.4] }); }); }); }],
    ['The list shows |all children, not only the winners. You only |add a number to each one.', () => { list(0, 0, 780, [['name', 'group', 'time', on(2) ? 'place' : ''], ['Asha', 'under 12', '41 s', on(2) ? '1' : ''], ['Ravi', 'under 12', '44 s', on(2) ? '2' : ''], ['Zoya', 'over 12', '35 s', on(2) ? '1' : ''], ['Om', 'over 12', '38 s', on(2) ? '2' : '']], { head: true, row: 72, size: 46, tone: (r, c) => (r && c === 3 && on(2) ? '#FFE3A8' : r && c === 1 ? (r < 3 ? '#CFE4FF' : '#FFDDBF') : undefined) }); }],
  ], ['The |age group is PARTITION BY. The |time is ORDER BY. The |place is ROW_NUMBER. No row is lost.', [
    ['🧑‍🤝‍🧑', 'Age group', 'PARTITION BY age_group'], ['⏱️', 'Fastest first', 'ORDER BY time'], ['🏅', 'Place', 'ROW_NUMBER()'],
  ]]),

  'insert-into': story('office', [
    ['You fill in |a form and hand it in at an office.', () => { man(-300, 245, 0.58, { k: 1, arms: [0.3, 1.5] }); paper(-90, 0, 200, 250, ['Asha', 'Pune', '28'], { size: 56, i: 1 }); clerk(260); }],
    ['A field is missing, or a date is wrong? |The form comes back.', () => { man(-300, 245, 0.58, { k: 1, mouth: on(1) ? 'sad' : 'smile' }); const x = on(1) ? M(1, 130, -80) : 130; paper(x, 0, 200, 250, ['Asha', '???', '28'], { size: 56, col: RED }); clerk(260, on(1)); if (on(1)) X(x, 0, 90, 1); }],
    ['Everything is right? It goes |into the folder and gets |a new number.', () => { clerk(-300); at(200, 60, () => { box(-190, -130, 380, 280, 14, '#D9A441', '#8A5A1A', 6); box(-190, -160, 150, 50, 10, '#D9A441'); }); fly(1, -180, 0, 200, 40, () => paper(0, 0, 180, 220, ['Asha', 'Pune', '28'], { size: 50 })); if (on(2)) { P('No. 43', 200, -160, 2, { size: 60, col: GRN }); burst(200, 40, 2, 260); } }],
  ], ['The |form is one INSERT. |Coming back is an error from a constraint. The |new number is the generated id.', [
    ['📝', 'Form', 'INSERT INTO ... VALUES'], ['↩️', 'Comes back', 'Constraint error'], ['🔢', 'New number', 'Generated id'],
  ]]),

  update: story('room', [
    ['You correct names in a paper list with |a pen. Your finger shows |the line you mean.', () => { list(40, 0, 520, [['41', 'Asha'], ['42', on(1) && b(1, 1.6) > 0.6 ? 'Ravi' : 'Rvai'], ['43', 'Meena']], { row: 100, size: 62, tone: (r) => (r === 1 && on(2) ? '#FFE3A8' : undefined) }); E('✏️', 250, -30 + wob(0, 6, 16), 110, { i: 1 }); if (on(2)) E('👉', -330, 0, 130, { i: 2 }); }],
    ['Without the finger you write |the same name into every line. |Oh no!', () => { list(-60, 0, 520, [['41', on(1) ? 'Ravi' : 'Asha'], ['42', on(1) ? 'Ravi' : 'Rvai'], ['43', on(1) ? 'Ravi' : 'Meena']], { row: 100, size: 62, tone: (r, c) => (c === 1 && on(1) ? '#FFB9BF' : undefined) }); man(370, 245, 0.52, { k: 1, mouth: on(2) ? 'o' : 'smile', arms: on(2) ? [2.6, 2.6] : undefined }); if (on(2)) N('!!!', 370, -140, 120, RED, 2); }],
  ], ['The |new text comes after SET. The |finger is WHERE. |No finger: all rows change.', [
    ['✏️', 'New text', "SET name = 'Ravi'"], ['👉', 'Finger', 'WHERE id = 42'], ['😱', 'No finger', 'All rows change'],
  ]]),

  delete: story('office', [
    ['You want to throw away |folder number 12. But three other papers say: |see folder 12.', () => { E('📁', -220, 40, 260); P('12', -220, 60, 1, { size: 60 }); each(3, (j) => paper(180 + (j % 2) * 190, -160 + j * 145, 200, 110, ['see 12'], { size: 48, i: 2 })); if (on(2)) each(3, (j) => A(2, 70 + (j % 2) * 190, -160 + j * 145, -90, 30 + j * 10, GLD, 8)); }],
    ['A good archive says |no first.', () => { man(230, 245, 0.62, { k: 4, mouth: 'talk', arms: [0.3, on(1) ? 1.5 : 0.3] }); E('📁', -220, 60, 220); E('🗑️', -420, 180, 130); if (on(1)) { X(-220, 60, 110, 1); say('No! It is in use.', 180, -120, 1); } }],
    ['Often it is better to |put a sticker on it: no longer used. Then you can |bring it back.', () => { E('📁', 0, 30, 330); if (on(1)) at(20, 60, () => { box(-170, -45, 340, 90, 14, RED, WHT, 6); tx('NOT USED', 0, 3, 62); }, { rot: -0.12, s: b(1) }); if (on(2)) { E('↩️', 330, 30, 140, { i: 2 }); V(330, -110, 50, 2, 14); } }],
  ], ['|Throwing away is DELETE. |See folder 12 is a foreign key. The |sticker is a soft delete.', [
    ['🗑️', 'Throw away', 'DELETE ... WHERE id = 12'], ['🔗', 'See folder 12', 'Foreign key'], ['🏷️', 'Sticker', 'Soft delete: deleted_at'],
  ]]),

  'create-table': story('office', [
    ['You design |a paper form. |A field for the name, |a box for the date, and |one field with a star: must be filled in.', () => { box(-260, -230, 520, 460, 12, '#FBF6E6', '#C9B98A', 6); tx('FORM', 0, -185, 56, INK); ([['Name', 2, ''], ['Date', 3, '__.__.____'], ['Email *', 4, '']] as const).forEach(([t, i, v], j) => at(0, -90 + j * 115, () => { tx(t, -160, 0, 44, j === 2 ? '#D2324A' : INK, 170); box(-60, -36, 290, 72, 10, WHT, j === 2 ? '#D2324A' : '#8A93B8', 5); if (v) tx(v, 85, 2, 40, '#8A93B8'); }, { s: b(i) })); man(400, 245, 0.5, { k: 1, arms: [1.5, 0.3] }); }],
    ['A good form |stops most mistakes, before |anybody can make them.', () => { man(-330, 245, 0.55, { k: 2, arms: [0.3, 1.5], mouth: on(1) ? 'o' : 'smile' }); box(-130, -110, 520, 220, 12, '#FBF6E6', '#C9B98A', 6); tx('Date', -50, 0, 52, INK); box(40, -45, 310, 90, 10, WHT, on(1) ? '#D2324A' : '#8A93B8', 6); tx('tomorrow', 195, 3, 54, '#D2324A'); if (on(1)) X(195, 0, 60, 1, 14); if (on(2)) P('only a real date', 130, 170, 2, { size: 44 }); }],
  ], ['Each |field is a column. The |kind of field is the data type. The |star is NOT NULL.', [
    ['📄', 'Form', 'CREATE TABLE'], ['📅', 'Box for the date', 'Data type: DATE'], ['⭐', 'Star', 'NOT NULL'],
  ]]),

  'alter-table': story('day', [
    ['You change a house |while people live in it.', () => { house(0, 230, 2.2, { col: ORG }); [-1, 1].forEach((q) => face(q * 100, 80, 0.4, { k: q + 2 })); if (on(1)) E('👷', 380, 150, 170, { i: 1 }); }],
    ['A |new shelf? Quick. |Move the kitchen? Then nobody |can cook for hours.', () => { card(-250, 20, 420, 380, GRN, 1, () => { box(-130, -60, 260, 14, 4, '#C98A5A'); each(5, (j) => box(-100 + j * 42, -130, 34, 70, 4, [BLU, VIO, TEA, RED, GLD][j])); clock(0, 70, 55, 0.2); }, 'new shelf'); card(250, 20, 420, 380, RED, 2, () => { E('🍳', 0, -50, 190); if (on(3)) X(0, -50, 110, 3); clock(0, 110, 55, T * 1.2); }, 'move kitchen'); }],
  ], ['The |house is a table in use. A |new shelf is a new empty column. |Moving the kitchen changes a type: the table can be locked.', [
    ['🏠', 'House with people', 'Table in use'], ['📚', 'New shelf', 'ADD COLUMN: quick'], ['🍳', 'Move the kitchen', 'Change type: can lock'],
  ]]),

  'create-index': story('room', [
    ['You look for the word Java in a thick book. |Page by page takes |very long.', () => { E('📖', 60, 40, 360, { rot: on(1) ? wob(0, 0.03, 16) : 0 }); man(-350, 245, 0.55, { k: 1, mouth: 'flat' }); if (on(1)) P('page ' + Math.floor(1 + T * 9), 60, -190, 1, { size: 50 }); if (on(2)) clock(400, -150, 80, T * 0.8); }],
    ['At the end of the book there is |an index: Java, page 212. You |go directly there.', () => { list(-190, 0, 460, [['Heap', '88'], ['Java', '212'], ['Kafka', '340']], { row: 96, size: 60, tone: (r) => (r === 1 && on(1) ? '#FFE3A8' : undefined) }); if (on(2)) { A(2, 70, 0, 180, 0, GRN); at(330, 0, () => { paper(0, 0, 240, 300, ['212', 'Java is …'], { size: 60, col: GRN }); }, { s: b(2) }); } }],
    ['But if you write |a new page, you must |change the index too.', () => { paper(-250, 0, 280, 340, ['341', 'NEW'], { size: 76, i: 1, col: GRN }); list(230, 0, 400, [['Heap', '88'], ['Java', on(2) ? '212, 341' : '212'], ['Kafka', '340']], { row: 96, size: 54, tone: (r, c) => (r === 1 && c === 1 && on(2) ? '#BFF0CB' : undefined) }); A(2, -90, 0, 10, 0); }],
  ], ['|Page by page is a full table scan. The |index of the book is the database index. |Change it too: writing gets a little slower.', [
    ['📖', 'Page by page', 'Full table scan'], ['🔎', 'Index of the book', 'CREATE INDEX'], ['✍️', 'Change it too', 'INSERT is slower'],
  ]]),

  'drop-table': story('room', [
    ['A shelf full of books. |Take the books out |one by one.', () => { bigShelf((j) => (on(1) ? j >= Math.floor(b(2, 2.4, (v) => v) * 6) : true)); if (on(1)) P('DELETE', 0, -245, 1, { size: 50 }); man(-420, 260, 0.42, { k: 1, arms: [0.3, 1.8] }); }],
    ['Empty |the whole shelf at once. The shelf |is still there.', () => { bigShelf(() => !on(1)); if (on(1)) { P('TRUNCATE', 0, -245, 1, { size: 50 }); each(8, (j) => at(-260 + j * 74, lerp(0, 420, b(1, 0.9)), () => box(-20, -50, 40, 100, 4, [BLU, VIO, TEA, RED][j % 4]), { rot: b(1) * (j % 2 ? 2 : -2) })); } if (on(2)) V(400, 0, 60, 2); }],
    ['|Burn the shelf |with the books. Nothing is left.', () => { if (!on(2)) bigShelf(() => true); if (on(1)) { P('DROP', 0, -245, 1, { size: 50, col: RED }); each(5, (j) => E('🔥', -280 + j * 140, 130 + wob(j, 12, 9), on(2) ? 90 : 200, { i: 1 })); } if (on(2)) N('nothing left', 0, -20, 90, RED, 2); }],
  ], ['|One by one is DELETE. |Empty at once is TRUNCATE. |Burn everything is DROP TABLE.', [
    ['📕', 'One by one', 'DELETE: rows'], ['🧹', 'Empty at once', 'TRUNCATE: all rows'], ['🔥', 'Burn the shelf', 'DROP: rows + table'],
  ]]),
};

const PEOPLE = [['id', 'name', 'age', 'city'], ['1', 'Asha', '28', 'Pune'], ['2', 'Ravi', '34', 'Delhi'], ['3', 'Meena', '22', 'Goa'], ['4', 'Om', '41', 'Pune']];
const COINS = [10, 1, 5, 5, 1, 10, 5, 1, 5];
const DANCE: Array<[number, number, number, string]> = [[-420, 0, 1, BLU], [-270, 2, 2, BLU], [-120, 4, 4, BLU], [120, 1, 1, ORG], [270, 3, 2, ORG], [420, 5, 3, ORG]];

function guard(rule: boolean) {
  tower(330, 220, 2, 1.5, { col: '#5A3A8A' }); box(260, 60, 140, 165, 6, '#14162B', GLD, 6); tx('CLUB', 330, -165, 60, GLD);
  man(80, 245, 0.6, { k: 0, shirt: '#22264A', mouth: 'flat' }); if (rule) paper(180, -40, 170, 110, ['age > 18'], { size: 40 });
}
function pages(p: number, words = false) {
  each(4, (j) => { const x = -345 + j * 230; const now = words ? j === 2 && on(2) : j === p - 1; const skip = words && j < 2 && on(1); at(x, 20, () => { box(-95, -160, 190, 320, 14, now ? '#FFF6DC' : '#D7DCEB', now ? GLD : '#8A93B8', now ? 10 : 5); each(5, (r) => { box(-70, -125 + r * 46, 140, 28, 6, now ? '#FFC65A' : '#AEB9E0'); }); tx(String(j + 1), 0, 130, 50, INK); }, { a: skip ? 0.4 : 1 }); if (skip) X(x, 0, 60, 1); });
  if (words) { P('skip 20', -230, -200, 1, { size: 46, col: RED }); P('show 10', 115, -200, 2, { size: 46, col: GRN }); } else P('10 on each page', 0, -200, 1, { size: 46 });
}
function sorter() {
  box(-400, -90, 270, 150, 20, '#5A6390', WHT, 6); tx('sorter', -265, -15, 52); line(-130, 10, 430, 10, '#8A93B8', 16);
  ['A', 'B', 'C'].forEach((t, j) => { const x = -10 + j * 200; box(x - 80, 110, 160, 130, 8, '#C98A5A', '#8A5F42', 6); tx(t, x, 198, 66); });
}
function appleRun(i: number, bin: number, size: number) {
  const k = b(i, 1.5, (v) => v); const x = -10 + bin * 200;
  if (k < 0.6) apple(lerp(-260, x, k / 0.6), -50, size); else apple(x, lerp(-50, 78, (k - 0.6) / 0.4), size);
}
function clerk(x: number, no = false) { man(x, 195, 0.52, { k: 4, shirt: '#22264A', mouth: no ? 'flat' : 'smile' }); desk(x, 130, 240, 120, '#8A5A3A', 'Office'); }
function bigShelf(full: (j: number) => boolean) {
  box(-330, -190, 660, 420, 12, '#6B4326'); each(2, (r) => { box(-305, -165 + r * 200, 610, 170, 4, '#3A2415'); });
  each(12, (j) => { if (full(j % 6)) { const x = -290 + (j % 6) * 98; const y = 5 + Math.floor(j / 6) * 200; each(2, (q) => box(x + q * 44, y - 130 + q * 12, 38, 130 - q * 12, 4, [BLU, VIO, TEA, RED, GLD, ORG][(j + q * 2) % 6])); } });
}
