import {
  A, along, at, b, bar, board, box, burst, card, clock, crowd, desk, dot, door, E, each, face, fly, GLD, GRN, house, ICE, lerp, line,
  M, mail, man, N, on, ORG, P, paper, phone, RED, run, say, shop, steam, story, T, TEA, tower, tx, V, VIO, WHT, wob, X, BLU, type Stories,
} from './kit';

const cook = (x: number, k: number, i?: number, sick = false, s = 0.5) => {
  man(x, 215, s, { k, i, hat: 'chef', shirt: '#E8ECF8', mouth: sick ? 'sad' : 'smile', arms: sick ? [0.2, 0.2] : [0.5, 0.9 + wob(k, 0.25, 8)] });
};

export const systemDesign: Stories = {
  'vertical-vs-horizontal-scaling': story('warm', [
    ['A small restaurant has one cook. Now |many guests come, and the cook is |too slow.', () => {
      cook(-300, 0, undefined, on(2));
      desk(-300, 150, 260, 130);
      steam(-250, 130);
      each(6, (j) => man(-40 + j * 92, 235, 0.42, { k: j + 1, i: j ? 1 : undefined, mouth: on(2) ? 'flat' : 'smile' }));
      if (on(2)) say('Hurry!', 180, 30, 2);
      P('1 cook', -300, -230);
    }],
    ['You can hire a |super cook who works four times faster. But if the super cook is |sick, the kitchen is closed.', () => {
      man(-160, 235, M(1, 0.45, 0.72), { k: 0, hat: 'chef', shirt: on(1) ? RED : '#E8ECF8', mouth: on(2) ? 'sad' : 'laugh', arms: on(2) ? [0.2, 0.2] : [2.2, 2.2] });
      if (on(1)) N('x4', 60, -140, 110, GLD, 1);
      door(300, 235, on(2) ? 0 : 0.7, 1.05);
      if (on(2)) { E('🤒', -30, 40, 110, { i: 2 }); P('CLOSED', 300, -10, 2, { col: RED }); }
    }],
    ['Or you hire |more normal cooks. A |manager shares the orders. If |one cook is sick, the others go on.', () => {
      man(-400, 235, 0.5, { k: 5, i: 2, shirt: '#22264A', mouth: 'talk', arms: [0.3, 1.5] });
      P('Manager', -390, -110, 2, { size: 34 });
      each(4, (j) => cook(-150 + j * 170, j, j ? 1 : undefined, j === 2 && on(3), 0.42));
      desk(105, 170, 720, 110);
      if (on(2)) run(5, 0.45, (p, i, f) => { const to = [0, 1, 3, 0, 3][i]; at(lerp(-330, -150 + to * 170, p), lerp(20, 130, p) - Math.sin(p * 3.1) * 70, () => paper(0, 0, 54, 62, ['1x']), { a: f }); });
      X(190, 20, 70, 3);
    }],
  ], ['So: a |bigger cook is vertical scaling. |More cooks are horizontal scaling. The |manager is the load balancer.', [
    ['💪', 'Bigger cook', 'Vertical scaling'], ['🧑‍🍳', 'More cooks', 'Horizontal scaling'], ['🧑‍💼', 'Manager', 'Load balancer'],
  ]]),

  'load-balancing': story('office', [
    ['You enter a bank. A |helper at the door says: |go to counter 3.', () => {
      each(3, (j) => { man(85 + j * 155, 190, 0.42, { k: j + 2, mouth: 'smile' }); desk(85 + j * 155, 130, 138, 130, '#3A5F8A', String(j + 1)); });
      man(-180, 240, 0.55, { k: 0, i: 1, shirt: '#22264A', mouth: on(2) ? 'talk' : 'smile', arms: [0.3, 1.5] });
      man(M(2, -400, -330, 1), 240, 0.5, { k: 1, walk: !on(1) });
      say('Counter 3, please!', -150, -80, 2, { size: 38 });
      A(2, -90, 60, 370, 60);
    }],
    ['The next guests go to |counter 1, then |2, then |3. Nobody waits long.', () => {
      man(-330, 240, 0.52, { k: 0, shirt: '#22264A', mouth: 'talk', arms: [0.3, 1.5] });
      each(3, (j) => {
        man(20 + j * 180, 115, 0.4, { k: j + 2 });
        desk(20 + j * 180, 55, 150, 120, '#3A5F8A', String(j + 1));
        fly(j + 1, -260, 238, 20 + j * 180, 238, () => face(0, 0, 0.3, { k: j + 1 }), { arc: 30 });
      });
    }],
    ['Counter 2 |closes. The helper simply |sends nobody there any more.', () => {
      man(-330, 240, 0.52, { k: 0, shirt: '#22264A', mouth: 'talk', arms: [0.3, 1.5] });
      each(3, (j) => {
        if (j !== 1 || !on(1)) man(20 + j * 180, 115, 0.4, { k: j + 2 });
        desk(20 + j * 180, 55, 150, 120, j === 1 && on(1) ? '#7A2A38' : '#3A5F8A', String(j + 1));
      });
      P('CLOSED', 200, -35, 1, { col: RED });
      if (on(2)) run(4, 0.5, (p, i, f) => at(lerp(-250, i % 2 ? 380 : 20, p), 240 - Math.sin(p * 3.1) * 20, () => face(0, 0, 0.26, { k: i }), { a: f }));
    }],
  ], ['The |helper is the load balancer. The |counters are the servers. Asking if a counter is |open is the health check.', [
    ['🧑‍💼', 'Helper', 'Load balancer'], ['🏦', 'Counters', 'Servers'], ['👋', 'Are you open?', 'Health check'],
  ]]),

  caching: story('room', [
    ['You cook, and you need salt again and again. The big |storage room is far down in the basement.', () => {
      man(-280, 150, 0.5, { k: 1, hat: 'chef', shirt: '#E8ECF8', mouth: 'flat', arms: [0.4, 1.2] });
      desk(-90, 60, 230, 100); E('🍲', -120, 10, 100); steam(-120, -50);
      box(150, 90, 330, 190, 14, '#2A1E40', '#8A5F42', 8);
      each(6, (j) => E(['🧂', '🥫', '🌾', '🧂', '🍚', '🥫'][j], 205 + (j % 3) * 110, 145 + Math.floor(j / 3) * 80, 62));
      P('Storage', 315, 60, 1);
      if (on(1)) each(5, (j) => box(40 + j * 24, 160 + j * 24, 60, 14, 4, '#C9A27A'));
    }],
    ['Do you |walk down for every little bit of salt? That |takes much too long.', () => {
      const p = (T * 0.22) % 1;
      const way: Array<[number, number]> = [[-330, 130], [-60, 130], [120, 250], [330, 250], [120, 250], [-60, 130], [-330, 130]];
      const [x, y] = along(way, p);
      path2(); man(x, y, 0.42, { k: 1, hat: 'chef', shirt: '#E8ECF8', walk: true, mouth: on(2) ? 'sad' : 'flat', flip: p > 0.5 });
      E('🧂', 400, 210, 90); E('🍲', -430, 90, 90);
      clock(60, -170, 80, T * 0.6); if (on(2)) N('slow!', 60, -50, 70, RED, 2);
    }],
    ['So you keep |a little salt on the table. Now it takes |one second.', () => {
      man(-200, 235, 0.62, { k: 1, hat: 'chef', shirt: '#E8ECF8', mouth: on(1) ? 'laugh' : 'smile', arms: [0.3, on(1) ? 1.3 + wob(0, 0.2, 6) : 0.4] });
      desk(120, 120, 460, 140); E('🍲', 230, 60, 130); steam(230, -20);
      E('🧂', 10, 70, 110, { i: 1 }); burst(10, 70, 1);
      N('1 s', 120, -130, 120, GRN, 2);
    }],
  ], ['The salt |on the table is the cache. The |basement is the database. |Finding it on the table is a cache hit.', [
    ['🧂', 'Salt on the table', 'Cache'], ['📦', 'Basement', 'Database'], ['✅', 'It is on the table', 'Cache hit'],
  ]]),

  cdn: story('day', [
    ['A bakery in New York sells bread to India. |Every bread flies by plane. That is |slow.', () => {
      shop(-330, 210, 1.15, { t: 'New York' }); man(360, 235, 0.5, { k: 1, mouth: on(2) ? 'sad' : 'smile' }); P('India', 360, -100);
      if (on(1)) run(2, 0.22, (p, i, f) => at(lerp(-280, 300, p), -60 - Math.sin(p * 3.1) * 120, () => { E('✈️', 0, 0, 110, { rot: 0.7 }); E('🍞', 10, 70, 60); }, { a: f }));
      if (on(2)) { clock(60, 130, 70, T * 0.5); N('10 hours', 60, 245, 60, RED, 2); }
    }],
    ['So the bakery opens |small shops in Mumbai and Delhi. They |already have bread on the shelf.', () => {
      shop(-370, 210, 0.95, { t: 'New York' });
      shop(80, 210, 0.95, { t: 'Mumbai', i: 1, col: TEA }); shop(360, 210, 0.95, { t: 'Delhi', i: 1, col: ORG });
      if (on(2)) [80, 360].forEach((x) => each(3, (j) => E('🍞', x - 60 + j * 60, -30, 60, { i: 2 })));
    }],
    ['Customers |go to the nearest shop and have fresh bread |in a minute.', () => {
      shop(240, 215, 1.35, { t: 'Mumbai', col: TEA });
      each(3, (j) => man(M(1, -420, -200 + j * 115, 1.4) + j * 20, 240, 0.45, { k: j, walk: on(1) && b(1, 1.4) < 1, mouth: 'laugh', arms: on(2) ? [0.3, 1.6] : undefined }));
      if (on(2)) each(3, (j) => E('🍞', -135 + j * 135, 60, 66, { i: 2 }));
      N('1 min', -200, -180, 100, GRN, 2);
    }],
  ], ['The |New York bakery is the origin server. The |small shops are CDN edge servers. The |bread is your images and files.', [
    ['🏭', 'Main bakery', 'Origin server'], ['🏪', 'Shops nearby', 'CDN edge servers'], ['🍞', 'Bread', 'Images, CSS, video'],
  ]]),

  'database-sharding': story('office', [
    ['One phone book for the whole country is |so heavy that nobody can |use it.', () => {
      box(-90, M(1, 60, -140), 330, M(1, 170, 370), 16, '#8A2F3E', '#F0DFC0', 10); tx('A – Z', 75, 30, 90);
      man(-280, 235, 0.55, { k: 2, mouth: on(2) ? 'sad' : 'o', arms: on(2) ? [2.4, 2.4] : [0.4, 1.3] });
      if (on(2)) E('💦', -190, -90, 80, { i: 2 });
    }],
    ['So we |split it: one book for A to H, |one for I to P, and |one for Q to Z.', () => {
      ['A – H', 'I – P', 'Q – Z'].forEach((t, j) => at(-300 + j * 300, 60, () => { box(-105, -130, 210, 260, 14, [BLU, GRN, ORG][j], '#F0DFC0', 8); tx(t, 0, 0, 66); }, { s: b(j + 1) }));
    }],
    ['You look for Ravi. The |first letter is R, so you take |only the third book.', () => {
      say('Ravi', -330, -110, undefined, { size: 56 }); man(-330, 235, 0.55, { k: 0, arms: [0.3, on(2) ? 1.6 : 0.4] });
      N('R', -110, -160, 130, GLD, 1);
      ['A – H', 'I – P', 'Q – Z'].forEach((t, j) => at(-80 + j * 210, j === 2 ? M(2, 90, 50) : 90, () => { box(-85, -105, 170, 210, 12, [BLU, GRN, ORG][j], j === 2 && on(2) ? GLD : '#F0DFC0', 8); tx(t, 0, 0, 54); }, { a: j === 2 || !on(2) ? 1 : 0.35, s: j === 2 ? M(2, 1, 1.2) : 1 }));
    }],
  ], ['Each |small book is a shard. The |first letter is the shard key. |Taking the right book is the routing.', [
    ['📕', 'One small book', 'Shard'], ['🔤', 'First letter', 'Shard key'], ['👉', 'Take the right book', 'Routing'],
  ]]),

  replication: story('room', [
    ['A teacher writes on the |main board. |Helpers copy everything to boards in other rooms.', () => {
      board(-270, -60, 330, 220, on(1) ? ['2 + 2 = 4'] : [], { size: 60 }); man(-420, 240, 0.5, { k: 1, arms: [0.3, 2.2 + (on(1) ? wob(0, 0.2, 9) : 0)] });
      [110, 370].forEach((x, j) => { board(x, -60, 220, 170, b(2, 1.4) >= 1 ? ['2 + 2 = 4'] : [], { size: 44 }); man(x + 60, 240, 0.4, { k: j + 2, i: 2, arms: [2.4 + wob(j, 0.2, 9), 0.3] }); });
      A(2, -90, -150, 0, -150);
    }],
    ['Now |many students can read at the same time. But |only the teacher writes.', () => {
      [-320, 0, 320].forEach((x, j) => { board(x, -110, 240, 150, ['2 + 2 = 4'], { size: 44 }); if (on(1)) crowd(3, x - 75, 235, 75, 0.3, { k: j * 3 }); });
      if (on(2)) { E('✏️', -200, -170, 100, { i: 2 }); P('read only', 0, -15, 2, { size: 32 }); P('read only', 320, -15, 2, { size: 32 }); }
    }],
    ['The teacher |changes a number. For |a few seconds, the other board still shows the old one.', () => {
      board(-240, -80, 340, 220, [on(1) ? '2 + 3 = 5' : '2 + 2 = 4'], { size: 62 }); board(240, -80, 340, 220, [b(2, 3, (v) => v) >= 1 ? '2 + 3 = 5' : '2 + 2 = 4'], { size: 62 });
      man(-430, 245, 0.45, { k: 1, arms: [0.3, 2.2] }); man(240, 245, 0.42, { k: 2, mouth: on(2) ? 'o' : 'smile' });
      if (on(2)) clock(430, 150, 62, T * 0.4);
      P(b(2, 3, (v) => v) >= 1 ? 'now equal' : 'old', 240, -215, 2, { col: b(2, 3, (v) => v) >= 1 ? GRN : RED });
    }],
  ], ['The |teacher is the leader database. The |helpers are followers. The |few seconds are the replication lag.', [
    ['🧑‍🏫', 'Teacher', 'Leader: all writes'], ['📋', 'Helpers', 'Followers: reads'], ['⏱️', 'A few seconds', 'Replication lag'],
  ]]),

  'cap-theorem': story('day', [
    ['Two shops sell tickets for the same show. After |every sale they |call each other.', () => {
      shop(-320, 215, 1.1, { t: 'Shop A', col: BLU }); shop(320, 215, 1.1, { t: 'Shop B', col: ORG });
      line(-180, 20, 180, 20, WHT, 6); if (on(1)) E('🎟️', -320, -70, 100, { i: 1 });
      if (on(2)) run(3, 0.6, (p, i, f) => at(lerp(-170, 170, i % 2 ? 1 - p : p), 20, () => E('📞', 0, 0, 60), { a: f }));
      P('seats left: ' + (on(1) ? 1 : 2), 0, -170);
    }],
    ['Then the |phone line is dead. One seat is left, and |a customer comes.', () => {
      shop(-320, 215, 1.1, { t: 'Shop A', col: BLU }); shop(320, 215, 1.1, { t: 'Shop B', col: ORG });
      line(-180, 20, on(1) ? -40 : 180, on(1) ? 60 : 20, WHT, 6); if (on(1)) line(40, 60, 180, 20, WHT, 6);
      E('⚡', 0, 20, 130, { i: 1 }); burst(0, 20, 1, 160, RED); P('1 seat left', 0, -170, undefined, { col: RED });
      man(M(2, -60, -100), 250, 0.38, { k: 2, i: 2, walk: on(2) && b(2) < 1 });
    }],
    ['You can say |sorry, not now. That is safe. Or you |sell it, and maybe the seat is sold twice.', () => {
      card(-245, 20, 440, 440, BLU, 1, () => { man(-60, 190, 0.5, { k: 0, mouth: 'flat' }); say('Sorry!', 80, -70, undefined, { size: 42 }); }, 'Consistent');
      card(245, 20, 440, 440, ORG, 2, () => { man(-110, 190, 0.45, { k: 2, mouth: 'laugh', arms: [0.3, 1.8] }); man(110, 190, 0.45, { k: 3, mouth: 'laugh', arms: [1.8, 0.3] }); E('🎟️', 0, -20, 90); }, 'Available');
    }],
  ], ['The |dead line is a network partition. Saying |sorry is choosing consistency. |Selling anyway is choosing availability.', [
    ['⚡', 'Dead phone line', 'Network partition (P)'], ['🙅', 'Sorry, not now', 'Consistency (C)'], ['🎟️', 'Sell anyway', 'Availability (A)'],
  ]]),

  'consistency-models': story('day', [
    ['You have a |new phone number, and all your friends need it.', () => {
      man(-280, 240, 0.62, { k: 1, mouth: 'talk', arms: [0.3, 1.7] }); phone(-130, 0, 0.8, on(1) ? ['new:', '98765'] : ['old:', '12345']);
      crowd(4, 80, 235, 115, 0.45, { k: 2 }); burst(-130, 0, 1);
    }],
    ['Strong: you |wait until every friend has saved it. |Only then it counts.', () => {
      man(-360, 240, 0.52, { k: 1, mouth: on(2) ? 'laugh' : 'flat' }); clock(-340, -170, 60, T * 0.4);
      each(4, (j) => { man(-90 + j * 150, 240, 0.45, { k: j + 2 }); if (b(1, 2.4, (v) => v) > (j + 1) / 5) V(-90 + j * 150, -60, 40, 0, 14); });
      N('Now it counts', 135, -190, 70, GRN, 2);
    }],
    ['Eventual: you |post it in the group. Sooner or later |all have it. But somebody may |call the old number first.', () => {
      man(-380, 240, 0.52, { k: 1, arms: [0.3, 1.6] }); phone(-250, 20, 0.6, on(1) ? ['new:', '98765'] : []);
      each(4, (j) => { man(-90 + j * 150, 240, 0.45, { k: j + 2, mouth: j === 3 && on(3) ? 'o' : 'smile' }); if (j < 3 && b(2, 1.2, (v) => v) > j / 3) V(-90 + j * 150, -60, 40, 0, 14); if (on(1)) fly(1, -250, -80, -90 + j * 150, -60, () => mail(0, 0, 0.4), { keep: false, len: 1 + j * 0.3 }); });
      if (on(3)) say('12345?', 330, -40, 3, { size: 44, bg: '#FFD6DC' });
    }],
  ], ['|Waiting for all is strong consistency. |Posting and going on is eventual consistency. |An old number is a stale read.', [
    ['⏳', 'Wait for all', 'Strong consistency'], ['💬', 'Post in the group', 'Eventual consistency'], ['📞', 'Old number', 'Stale read'],
  ]]),

  'consistent-hashing': story('plain', [
    ['Children sit |around a round table. Each child takes the |sweets up to the next child.', () => {
      ring([0, 120, 240], 1, 2);
    }],
    ['Now |one more child sits down. Only |one neighbour gives some sweets away.', () => {
      ring(on(1) ? [0, 120, 180, 240] : [0, 120, 240], 0, 0); if (on(1)) burst(...spot(180, 190), 1);
      P('Only a few sweets move', 0, 0, 2, { size: 36 });
    }],
  ], ['The |table is the hash ring. The |children are servers. The |sweets are keys. When a server comes or goes, |only a few keys move.', [
    ['⭕', 'Round table', 'Hash ring'], ['🧒', 'Children', 'Servers'], ['🍬', 'Sweets', 'Keys'], ['👍', 'One neighbour gives', 'Few keys move'],
  ]]),

  'message-queues': story('warm', [
    ['In a coffee shop the cashier |writes your order on a cup and |puts it in a line.', () => {
      man(-330, 235, 0.5, { k: 2 }); man(-150, 180, 0.5, { k: 0, shirt: TEA, arms: [0.4, 1.3], mouth: 'talk' }); desk(-150, 110, 210, 150);
      desk(210, 120, 440, 120, '#6B4326'); E('☕', -110, 60, 80, { i: 1 }); each(3, (j) => E('☕', 80 + j * 90, 75, 80));
      fly(2, -110, 60, 350, 75, () => E('☕', 0, 0, 80));
    }],
    ['The cashier can |serve the next guest at once. Nobody waits for the coffee machine.', () => {
      man(0, 180, 0.52, { k: 0, shirt: TEA, mouth: 'talk', arms: [0.4, 1.2] }); desk(0, 110, 230, 150);
      each(4, (j) => man(-170 - j * 95 + (on(1) ? ((T * 40) % 95) : 0), 240, 0.42, { k: j + 1, walk: on(1) }));
      each(5, (j) => E('☕', 190 + j * 66, 80, 66)); desk(320, 120, 370, 120, '#6B4326');
      if (on(1)) say('Next, please!', 0, -80, 1);
    }],
    ['The barista takes |one cup after the other, at |their own speed.', () => {
      const n = (T * 0.5) % 1;
      each(5, (j) => E('☕', -380 + j * 100 + n * 100, 80, 80, { a: j === 4 ? 1 - n : 1 })); desk(-200, 130, 500, 120, '#6B4326');
      man(190, 235, 0.62, { k: 3, shirt: ORG, mouth: 'smile', arms: [1.3 + wob(0, 0.2, 6), 0.8] }); steam(330, 20); E('☕', 330, 60, 110); desk(340, 120, 200, 120);
      P('calm, one by one', -150, -150, 2);
    }],
  ], ['The |cashier is the producer. The |line of cups is the queue. The |barista is the consumer.', [
    ['🧑‍💼', 'Cashier', 'Producer'], ['☕', 'Line of cups', 'Message queue'], ['🧑‍🍳', 'Barista', 'Consumer'],
  ]]),

  'rate-limiting': story('day', [
    ['At a water slide, |everybody wants to jump at once. Somebody would |get hurt.', () => {
      slide(); each(6, (j) => man(-440 + j * 66 + (on(1) ? wob(j, 10, 12) : 0), 70, 0.32, { k: j, mouth: 'laugh', arms: [2.4, 2.4] })); E('💥', 60, 60, 170, { i: 2 });
    }],
    ['So a |guard lets one person go |every five seconds.', () => {
      slide(); each(4, (j) => man(-440 + j * 70, 70, 0.32, { k: j })); man(-110, 70, 0.4, { k: 5, i: 1, hat: 'cap', shirt: RED, arms: [1.5, 0.3] });
      if (on(2)) { const p = (T * 0.4) % 1; const [x, y] = along([[-20, 30], [140, 90], [300, 200], [420, 215]], p); face(x, y - 20, 0.3, { k: 2, mouth: 'laugh' }); }
      clock(330, -150, 80, T * 0.4); N('5 s', 330, -30, 60, GLD, 2);
    }],
    ['Too early? The guard says: |please wait. The slide stays |safe for all.', () => {
      man(120, 240, 0.65, { k: 5, hat: 'cap', shirt: RED, arms: [1.5, 0.3], mouth: 'talk' }); man(-170, 240, 0.52, { k: 1, mouth: on(1) ? 'flat' : 'laugh' });
      E('✋', -20, 10, 150, { i: 1 }); say('Please wait!', 180, -140, 1); V(380, 60, 70, 2);
    }],
  ], ['The |guard is the rate limiter. |One person every five seconds is the limit. |Please wait is status 429.', [
    ['👮', 'Guard', 'Rate limiter'], ['⏱️', 'One every 5 s', 'The limit'], ['✋', 'Please wait', '429 Too Many Requests'],
  ]]),

  'api-gateway': story('office', [
    ['A big office building has |one reception. Every visitor |must go there first.', () => {
      tower(280, 215, 5, 1, { col: '#3E5FA0' }); man(-40, 190, 0.46, { k: 1, i: 1, shirt: '#22264A' }); desk(-40, 120, 240, 130, '#8A5A3A', 'Reception');
      each(3, (j) => man(-230 - j * 95 + M(2, -60, 0), 240, 0.42, { k: j + 2, walk: on(2) && b(2, 0.9) < 1 }));
    }],
    ['The reception |checks your ID, tells you |the right floor, and |stops unwanted visitors.', () => {
      man(-120, 190, 0.5, { k: 1, shirt: '#22264A', mouth: 'talk' }); desk(-120, 120, 280, 130, '#8A5A3A', 'Reception'); tower(320, 215, 5, 0.95, { col: '#3E5FA0' });
      if (!on(3)) man(-370, 240, 0.5, { k: 2 }); E('🪪', -260, 0, 100, { i: 1 }); if (on(2)) say('Floor 3', -60, -110, 2); A(2, 30, -20, 220, 0);
      if (on(3)) { man(-370, 240, 0.5, { k: 3, shirt: '#333333', mouth: 'flat' }); X(-370, 60, 100, 3); }
    }],
  ], ['The |reception is the API gateway. The |floors are your services. |Checking the ID is authentication, done once, in one place.', [
    ['🛎️', 'Reception', 'API gateway'], ['🏢', 'Floors', 'Services'], ['🪪', 'Check the ID', 'Authentication'],
  ]]),

  'monolith-vs-microservices': story('day', [
    ['A monolith is |one big family house. Cheap, and |everybody can talk across the room.', () => {
      house(-40, 235, 2.1, { col: ORG }); if (on(1)) burst(-40, 40, 1, 260);
      crowd(4, 190, 240, 85, 0.36, { mouth: 'talk' }); if (on(2)) say('Dinner!', 230, 30, 2);
    }],
    ['But if one |water pipe breaks, |all have a problem.', () => {
      house(-40, 235, 2.1, { col: ORG }); if (on(1)) { leak(-40); E('🔧', -230, -30, 90, { i: 1 }); }
      crowd(4, 190, 240, 85, 0.36, { mouth: on(2) ? 'sad' : 'smile' }); if (on(2)) box(-500, 215, 1000, 90, 0, 'rgba(79,169,255,0.55)');
    }],
    ['Microservices are |separate flats. If one has water, the |others are dry. But they must |phone each other.', () => {
      each(4, (j) => { house(-370 + j * 245, 215, 0.95, { col: [ORG, TEA, VIO, BLU][j], i: 1 }); });
      if (on(2)) { leak(-125, 0.6); V(-370, 40, 34, 2, 12); V(120, 40, 34, 2, 12); V(365, 40, 34, 2, 12); }
      if (on(3)) run(3, 0.5, (p, i, f) => at(lerp(-370 + i * 245, -125 + i * 245, p), -60 - Math.sin(p * 3.1) * 90, () => E('📞', 0, 0, 60), { a: f }));
    }],
  ], ['|One house is a monolith. |Separate flats are microservices. |The phone is the network: it can be slow or fail.', [
    ['🏠', 'One big house', 'Monolith'], ['🏘️', 'Separate flats', 'Microservices'], ['📞', 'Phone calls', 'Network calls'],
  ]]),

  'sql-vs-nosql': story('office', [
    ['SQL is an office with forms. |Every form has the same fields, and |forms point to each other by number.', () => {
      paper(-250, -20, 330, 330, ['CUSTOMER', 'id: 7', 'name: Asha', 'city: Pune'], { size: 46, col: BLU });
      paper(250, -20, 330, 330, ['ORDER', 'id: 71', 'item: Lamp', 'customer: 7'], { size: 46, col: GRN, i: 1 });
      A(2, 80, 85, -75, -30);
    }],
    ['A document database is a |set of folders. Everything about one customer is |in one folder. Each folder can |look different.', () => {
      each(3, (j) => at(-320 + j * 320, 10, () => {
        box(-130, -160, 130, 50, 12, GLD); box(-130, -130, 260, 290, 14, '#E8B04A');
        paper(0, -10, 220, 220, [['Asha', '2 orders', 'phone'], ['Ravi', '9 orders', 'birthday', 'likes tea'], ['Meena', 'e-mail']][j], { size: 36, i: 2 });
      }, { s: j ? b(3) || b(1) * 0.96 : b(1) }));
    }],
  ], ['|Same fields everywhere is a table with a schema. |A number that points to another form is a foreign key. |One folder is a document.', [
    ['📋', 'Same form for all', 'Table with schema'], ['🔢', 'Number on the form', 'Foreign key'], ['📁', 'One folder', 'Document (NoSQL)'],
  ]]),

  indexing: story('room', [
    ['You look for the word caching in a book with 900 pages. |Page by page takes |forever.', () => {
      book(0, on(1)); man(-360, 240, 0.52, { k: 2, mouth: on(2) ? 'sad' : 'flat', arms: [0.3, 1.2] }); if (on(1)) N('page ' + (1 + (Math.floor(T * 9) % 900)), 40, -215, 70, GLD, 1);
      if (on(2)) clock(380, -60, 80, T * 0.8);
    }],
    ['But the book has an |index at the end. It says: |caching, page 412.', () => {
      paper(60, -10, 420, 400, ['INDEX', 'cache …… 398', 'caching … 412', 'CDN ……. 455', 'CPU …… 501'], { size: 48, i: 1 });
      if (on(2)) box(-140, -55, 400, 72, 12, 'rgba(255,176,32,0.35)', GLD, 5); man(-360, 240, 0.52, { k: 2, mouth: 'o', arms: [0.3, on(2) ? 1.7 : 0.5] });
    }],
    ['You |open page 412 directly. |Done in two seconds.', () => {
      book(0, false, on(1) ? '412' : ''); man(-360, 240, 0.52, { k: 2, mouth: 'laugh', arms: [2.4, 2.4] }); burst(60, 40, 1, 220); N('2 s', 380, -120, 100, GRN, 2);
    }],
  ], ['|Page by page is a full table scan. The |list at the end is the index. The |page number is the row address.', [
    ['🐌', 'Page by page', 'Full table scan'], ['📇', 'List at the end', 'Index'], ['🔢', 'Page number', 'Row address'],
  ]]),

  'forward-and-reverse-proxy': story('day', [
    ['Forward proxy: you ask |a friend to buy something for you. The shop |sees only the friend.', () => {
      man(-390, 240, 0.52, { k: 1, mouth: 'talk' }); P('You', -390, -80); man(M(1, -240, 40, 1.4), 240, 0.52, { k: 2, i: 1, walk: on(1) && b(1, 1.4) < 1 }); shop(330, 215, 1.2);
      if (on(2)) { P('Friend', 40, -80, 2); E('👀', 230, -90, 90, { i: 2 }); line(-160, -120, -160, 240, 'rgba(10,13,38,0.6)', 10, [20, 18]); }
    }],
    ['Reverse proxy: you |call the main number of a company. The reception |connects you to somebody. You do not know |who it is.', () => {
      man(-390, 240, 0.52, { k: 1, mouth: 'talk' }); E('📞', -300, 40, 80, { i: 1 }); man(-60, 185, 0.46, { k: 0, shirt: '#22264A' }); desk(-60, 120, 220, 130, '#8A5A3A', 'Reception');
      A(1, -270, 80, -180, 80); each(3, (j) => { man(200 + j * 125, 235, 0.4, { k: j + 2, a: on(3) ? 0.35 : 1 }); if (on(3)) N('?', 200 + j * 125, 0, 80, GLD, 3); }); A(2, 60, 60, 270, 100);
    }],
  ], ['A |forward proxy stands in front of the clients. A |reverse proxy stands in front of the servers.', [
    ['🧑‍🤝‍🧑', 'Friend buys for you', 'Forward proxy: hides client'], ['🛎️', 'Company reception', 'Reverse proxy: hides servers'],
  ]]),

  'heartbeats-and-health-checks': story('night', [
    ['Heartbeat: a child on a school trip |calls home every evening.', () => {
      house(-330, 215, 1.1, { t: 'Home' }); man(330, 240, 0.45, { k: 3, mouth: 'talk' }); E('⛺', 200, 190, 130);
      if (on(1)) run(2, 0.4, (p, i, f) => at(lerp(270, -260, p), 30 - Math.sin(p * 3.1) * 130, () => { E('💚', 0, 0, 70); }, { a: f })); if (on(1)) say("I'm fine!", 340, 0, 1);
    }],
    ['If |no call comes for three evenings, the |parents act.', () => {
      house(-330, 215, 1.1, { t: 'Home' }); each(3, (j) => { card(-40 + j * 150, -140, 120, 120, RED, undefined, () => tx(String(j + 1), 0, 0, 60)); X(-40 + j * 150, -140, 40, 1, 10); });
      if (on(2)) { man(M(2, -200, 60, 1.8), 245, 0.48, { k: 1, walk: true, mouth: 'o' }); E('🚗', M(2, -60, 230, 1.8), 200, 130, { flip: true }); }
    }],
    ['Health check: the |teacher walks around and asks each child: |are you OK?', () => {
      crowd(4, -100, 240, 140, 0.42, { k: 2 }); man(-380 + (on(1) ? ((T * 90) % 560) : 0), 250, 0.55, { k: 1, shirt: ORG, walk: on(1), mouth: 'talk' }); if (on(2)) say('Are you OK?', 100, -60, 2);
    }],
  ], ['The |call home is a heartbeat: the server speaks first. The |teacher is a health check: somebody asks. |No answer means the server is taken out.', [
    ['💚', 'Child calls home', 'Heartbeat'], ['🧑‍🏫', 'Teacher asks', 'Health check'], ['🚫', 'No answer', 'Server is removed'],
  ]]),

  idempotency: story('office', [
    ['You press the lift button |five times. The lift comes |once.', () => {
      man(-250, 240, 0.6, { k: 1, mouth: 'flat', arms: [0.3, 1.45 + (on(1) ? wob(0, 0.12, 18) : 0)] }); box(-100, 10, 70, 110, 14, '#22264A', WHT); dot(-65, 65, 20, on(1) ? GLD : '#555B80');
      box(120, -190, 260, 420, 8, '#8A93B8'); const o = b(2, 1); box(130, -180, 120 * (1 - o * 0.85), 400, 0, '#5A6390'); box(370 - 120 * (1 - o * 0.85), -180, 120 * (1 - o * 0.85), 400, 0, '#5A6390');
      N('x5', -65, -80, 80, GLD, 1); N('1 lift', 250, -235, 66, GRN, 2);
    }],
    ['A coffee machine is different. |Five times pressed gives |five coffees.', () => {
      box(-330, -170, 240, 400, 24, '#8A2F3E', '#F0DFC0', 8); dot(-210, -90, 34, on(1) ? GLD : '#555B80'); box(-280, 40, 140, 130, 10, DRK2); steam(-210, 60);
      N('x5', -60, -110, 90, GLD, 1); each(5, (j) => { if (b(2, 1.5, (v) => v) > j / 5) E('☕', 20 + j * 98, 170, 96); });
      if (on(2)) E('😵', 250, 0, 170, { i: 2 });
    }],
  ], ['The |lift is idempotent: repeating changes nothing. The |coffee machine is not. So we |give each order a number, and the server ignores a repeat.', [
    ['🛗', 'Lift button', 'Idempotent (PUT, DELETE)'], ['☕', 'Coffee button', 'Not idempotent (POST)'], ['🎫', 'Number per order', 'Idempotency key'],
  ]]),

  'bloom-filters': story('night', [
    ['A guard remembers only the |colours of the shirts that came in, |not the people.', () => {
      door(260, 235, 0.8, 1.1, '#6B4326', 'Party'); man(60, 240, 0.55, { k: 1, hat: 'cap', shirt: TEA });
      each(3, (j) => man(-400 + j * 110 + M(1, 0, 40), 240, 0.42, { k: j, shirt: [BLU, RED, GLD][j], walk: on(1) && b(1) < 1 })); if (on(2)) card(60, -190, 300, 110, WHT, 2, () => each(3, (j) => dot(-80 + j * 80, 0, 28, [BLU, RED, GLD][j])));
    }],
    ['Is my friend with the |green shirt inside? No green came in. So |definitely not.', () => {
      man(-280, 240, 0.55, { k: 2, mouth: 'talk' }); man(160, 240, 0.58, { k: 1, hat: 'cap', shirt: TEA, mouth: on(2) ? 'talk' : 'smile' }); if (on(1)) { say('Green?', -260, -90, 1); dot(-80, -140, 34, GRN); }
      card(330, -190, 280, 110, WHT, undefined, () => each(3, (j) => dot(-80 + j * 80, 0, 28, [BLU, RED, GLD][j]))); if (on(2)) N('NO', -60, 20, 110, RED, 2);
    }],
    ['And a |red shirt? Red came in. But maybe it was |somebody else. So: |maybe.', () => {
      man(-280, 240, 0.55, { k: 2, mouth: 'talk' }); man(160, 240, 0.58, { k: 1, hat: 'cap', shirt: TEA, mouth: 'flat' }); if (on(1)) { say('Red?', -260, -90, 1); dot(-80, -140, 34, RED); }
      if (on(2)) { man(330, 245, 0.42, { k: 3, i: 2, shirt: RED }); man(430, 245, 0.42, { k: 4, i: 2, shirt: RED }); } if (on(3)) N('MAYBE', 160, -190, 100, GLD, 3);
    }],
  ], ['The |colours are bits. |No is always right. |Maybe means: now look in the real database.', [
    ['🎨', 'Colours', 'Bits, set by hashes'], ['❌', 'No', 'Definitely not there'], ['🤔', 'Maybe', 'Check the database'],
  ]]),

  'distributed-transactions': story('day', [
    ['You book a holiday: |flight, |hotel and |car, from three companies.', () => {
      man(-380, 240, 0.55, { k: 1 }); trip([1, 2, 3], ['', '', '']);
    }],
    ['Two-phase commit: |ask all three, can you hold it for me? If all say yes, |book all together.', () => {
      man(-380, 240, 0.55, { k: 1, mouth: 'talk' }); if (on(1) && !on(2)) say('Hold it?', -330, -80, 1); trip([0, 0, 0], on(2) ? ['BOOKED', 'BOOKED', 'BOOKED'] : on(1) ? ['HOLD', 'HOLD', 'HOLD'] : ['', '', '']);
    }],
    ['A saga: |book one after another. The |car is not free? |Cancel the hotel and the flight again.', () => {
      man(-380, 240, 0.55, { k: 1, mouth: on(2) ? 'sad' : 'smile' }); trip([0, 0, 0], [on(3) ? 'CANCELLED' : on(1) ? 'BOOKED' : '', on(3) ? 'CANCELLED' : b(1, 1.4) >= 1 ? 'BOOKED' : '', on(2) ? 'FULL' : '']);
      if (on(3)) { A(3, 330, 200, 150, 200, RED); A(3, 100, 200, -80, 200, RED); }
    }],
  ], ['|Hold, then book all: two-phase commit. |One by one, with cancelling: a saga. |Cancel is called a compensation.', [
    ['🤝', 'Hold, then book all', 'Two-phase commit'], ['➡️', 'One after another', 'Saga'], ['↩️', 'Cancel again', 'Compensation'],
  ]]),
};

const DRK2 = '#14162B';

function path2() {
  box(-500, 130, 1000, 180, 0, '#2A1E40');
  box(-500, 130, 440, 180, 0, '#8A5F42');
  for (let j = 0; j < 6; j += 1) box(-60 + j * 30, 130 + j * 20, 31, 180, 0, '#8A5F42');
  box(-60, 250, 560, 60, 0, '#6B4326');
}

function spot(deg: number, r: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [Math.cos(a) * r * 1.5, 10 + Math.sin(a) * r];
}

/** Children (at these degrees) around a table with 12 sweets. */
function ring(kids: number[], from: number, sweets: number) {
  at(0, 10, () => { shapeOval(); });
  each(12, (j) => {
    const deg = j * 30 + 15;
    const owner = kids.reduce((best, k, i) => (k <= deg ? i : best), kids.length - 1);
    const col = [BLU, GRN, ORG, VIO][kids.length === 4 ? owner : [0, 1, 3][owner]];
    const [x, y] = spot(deg, 128);
    if (!sweets || on(sweets)) dot(x, y, 24, col);
    if (!sweets || on(sweets)) E('🍬', x, y, 34);
  });
  kids.forEach((deg, i) => {
    const [x, y] = spot(deg, 222);
    const look = kids.length === 4 ? i : [0, 1, 3][i];
    dot(x, y, 58, [BLU, GRN, ORG, VIO][look]);
    if (!from || on(from)) face(x, y, 0.46, { k: look });
  });
}
function shapeOval() {
  at(0, 0, () => { box(-265, -170, 530, 340, 170, '#8A5A3A', '#C98A5A', 12); });
}

function slide() {
  box(-500, 70, 480, 240, 0, '#8A5A3A'); box(-500, 60, 480, 20, 0, '#C98A5A');
  line(-20, 74, 140, 130, ICE, 34); line(140, 130, 300, 240, ICE, 34); line(300, 240, 460, 250, ICE, 34);
  bar(390, 280, 220, 1, BLU, 40);
}

function leak(x: number, s = 1) {
  run(14, 1.1, (p, i, f) => at(x + (((i * 0.618) % 1) - 0.5) * 300 * s, 60 + p * 160, () => dot(0, 0, 12 * s, BLU), { a: f }));
}

function book(x: number, flip: boolean, page = '') {
  at(x + 60, 30, () => {
    box(-250, -150, 500, 320, 14, '#8A2F3E'); box(-236, -140, 232, 296, 6, '#FBF6E6'); box(4, -140, 232, 296, 6, '#FBF6E6');
    each(6, (j) => { line(-210, -100 + j * 42, -34, -100 + j * 42, '#B8B09A', 7); line(30, -100 + j * 42, 206, -100 + j * 42, '#B8B09A', 7); });
    if (page) { box(20, 40, 200, 76, 10, GLD); tx(page, 120, 80, 60, DRK2); }
    if (flip) { const p = (T * 3) % 1; box(4 - 232 * p, -146 - Math.sin(p * 3.1) * 40, 232 * Math.abs(1 - 2 * p), 296, 6, '#FFFFFF', '#C9B98A', 3); }
  });
}

function trip(marks: number[], state: string[]) {
  ['✈️', '🏨', '🚗'].forEach((e, j) => {
    const st = state[j];
    card(-110 + j * 230, 10, 200, 250, st === 'FULL' || st === 'CANCELLED' ? RED : st === 'BOOKED' ? GRN : st ? GLD : WHT, marks[j] || undefined, () => { E(e, 0, st ? -25 : 0, 120); });
    if (st) P(st, -110 + j * 230, 100, undefined, { size: 32, w: 160, col: st === 'BOOKED' ? GRN : st === 'HOLD' ? GLD : RED });
  });
}

