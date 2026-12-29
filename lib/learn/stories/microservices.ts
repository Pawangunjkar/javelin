import {
  A, at, b, BLU, board, box, burst, card, clock, crowd, desk, door, dot, E, each, face, fly, GLD, GRN, house, ICE, lerp, line, M, mail, man, N, on, ORG, P,
  paper, parcel, path, phone, RED, run, say, server, shape, shop, story, T, TEA, tower, tx, V, WHT, wob, X, type Stories,
} from './kit';

const reception = (x: number, talk = false, i?: number) => { man(x, 185, 0.48, { k: 1, shirt: '#22264A', mouth: talk ? 'talk' : 'smile', i }); desk(x, 120, 240, 130, '#8A5A3A', 'Reception'); };
const sea = (y: number, col = '#2E8FE0') => shape(col, (q) => { q.moveTo(-500, 320); for (let x = -500; x <= 500; x += 20) q.lineTo(x, y + Math.sin(x * 0.02 + T * 2) * 8); q.lineTo(500, 320); });
/** Ship with rooms; water = fill 0..1 of each room. */
const ship = (y: number, rooms: number[], tilt = 0) =>
  at(0, y, () => {
    box(-60, -190, 200, 100, 8, WHT); each(3, (j) => dot(-20 + j * 60, -140, 16, '#4FA9FF')); box(20, -260, 60, 80, 6, RED);
    shape('#8A3F4E', (q) => { q.moveTo(-380, -90); q.lineTo(400, -90); q.lineTo(320, 90); q.lineTo(-300, 90); q.closePath(); });
    const w = 580 / rooms.length;
    rooms.forEach((k, j) => { box(-280 + j * w, -70, w - 10, 140, 6, '#F0DFC0'); if (k > 0.02) box(-280 + j * w, 70 - 140 * k, w - 10, 140 * k, 6, BLU); });
  }, { rot: tilt });
const container = (x: number, y: number, col: string, t = '', s = 1, i?: number) =>
  at(x, y, () => { box(-100, -50, 200, 100, 6, col, 'rgba(0,0,0,0.35)', 5); each(8, (j) => line(-82 + j * 24, -40, -82 + j * 24, 40, 'rgba(0,0,0,0.18)', 5)); if (t) tx(t, 0, 2, 44, WHT, 180, true); }, { s: s * (i ? b(i) : 1) });

export const microservices: Stories = {
  'monolith-vs-microservices': story('day', [
    ['A ship with |one big hall. |Water comes in, and the |whole ship sinks.', () => { ship(M(3, 60, 190, 1.8), [b(2, 1.6)], M(3, 0, 0.12, 1.8)); sea(170); if (on(3)) E('😱', 330, -150, 120, { i: 3 }); else if (on(2)) E('💥', -300, 80, 110, { i: 2 }); }],
    ['A ship with |closed rooms. Water comes into |one room, and the ship |still floats.', () => { ship(60, [b(2, 1.6), 0, 0, 0]); sea(170); if (on(1)) burst(0, 60, 1, 260); if (on(3)) V(390, -150, 70, 3); }],
    ['But moving between the rooms is |slower, because of |all the doors.', () => { each(4, (j) => door(-300 + j * 200, 235, (Math.sin(T * 1.6 - j) + 1) / 2, 0.95, '#5A6390')); man(-420 + (on(1) ? (T * 50) % 800 : 0), 245, 0.42, { k: 1, walk: on(1), mouth: 'flat' }); if (on(2)) clock(400, -170, 75, T * 0.5); }],
  ], ['|One hall is the monolith. |Closed rooms are microservices. The |doors are network calls between them.', [
    ['🚢', 'One big hall', 'Monolith'], ['🧱', 'Closed rooms', 'Microservices'], ['🚪', 'Doors', 'Network calls'],
  ]]),

  'service-boundaries': story('office', [
    ['In a company, the word |customer means something else |in sales than |in support.', () => {
      P('customer', 0, -200, 1, { size: 60 }); card(-245, 60, 420, 330, ORG, 2, () => { man(-120, 145, 0.42, { k: 1 }); paper(80, 10, 210, 200, ['budget', 'next offer'], { size: 40 }); }, 'Sales'); card(245, 60, 420, 330, TEA, 3, () => { man(-120, 145, 0.42, { k: 2 }); paper(80, 10, 210, 200, ['problem', 'ticket 81'], { size: 40 }); }, 'Support');
    }],
    ['Countries have borders where the |language changes. Put the |border of your service there too.', () => { man(-280, 240, 0.55, { k: 1, mouth: 'talk' }); man(280, 240, 0.55, { k: 2, mouth: 'talk' }); if (on(1)) { say('budget', -240, -90, 1); say('ticket', 240, -90, 1); } if (on(2)) { each(8, (j) => box(-14, lerp(-700, -270 + j * 70, b(2, 0.5 + j * 0.1)), 28, 44, 6, j % 2 ? RED : WHT)); } }],
  ], ['Each |language area is a bounded context. The |border is the border of the service. Between them, |a clear API is the translator.', [
    ['💬', 'One language area', 'Bounded context'], ['🚧', 'Border', 'Service boundary'], ['🤝', 'Translator', 'API between them'],
  ]]),

  'api-gateway': story('office', [
    ['In a hospital you do |not walk around and look for |the right doctor.', () => { each(4, (j) => door(-60 + j * 140, 215, 0, 0.8, '#5A7FB0', ['Eye', 'Heart', 'Teeth', 'Skin'][j])); man(-330 + (on(1) ? Math.sin(T * 1.2) * 90 : 0), 245, 0.5, { k: 2, walk: on(1), mouth: 'sad' }); if (on(2)) N('?', -300, -160, 130, GLD, 2); }],
    ['You go to |the reception. They check |your papers once, and send you to |the right place.', () => { man(-390, 240, 0.5, { k: 2 }); reception(-130, on(2)); each(3, (j) => door(150 + j * 130, 215, j === 1 ? M(3, 0, 1) : 0, 0.75, j === 1 && on(3) ? GRN : '#5A7FB0', ['Eye', 'Heart', 'Teeth'][j])); E('📄', -270, 30, 90, { i: 2 }); if (on(2)) V(-270, -60, 40, 2, 12); A(3, -20, 20, 200, 60); }],
  ], ['The |reception is the API gateway. |Checking papers once is the login check. |The doctors are your services.', [
    ['🛎️', 'Reception', 'API gateway'], ['📄', 'Check papers once', 'Authentication'], ['🩺', 'Doctors', 'Services'],
  ]]),

  'service-discovery': story('day', [
    ['You do not |remember the phone number of your friend. You |look for the name.', () => { man(-260, 240, 0.62, { k: 1, mouth: 'smile', arms: [0.3, 1.5] }); phone(60, 20, 1.35, ['Asha', 'Ravi', 'Meena'], {}); if (on(1)) N('98765 …?', -260, -180, 60, RED, 1); if (on(2)) { box(-36, -92, 192, 72, 14, null, GLD, 8); A(2, 330, -56, 175, -56); } }],
    ['Ravi gets |a new number. Only |the contact is updated. You still tap |Ravi.', () => { man(330, 240, 0.52, { k: 2 }); say(on(1) ? 'new: 555' : 'my: 123', 330, -70, 1); phone(-60, 20, 1.35, ['Ravi', on(2) ? '555' : '123'], {}); if (on(2)) burst(-60, 0, 2); man(-370, 240, 0.52, { k: 1, mouth: on(3) ? 'laugh' : 'smile', arms: [0.3, on(3) ? 1.5 : 0.4] }); A(1, 230, 0, 60, 10, TEA); }],
  ], ['The |contact list is the service registry. The |name is the service name. The |number is the IP address, and it changes often.', [
    ['📒', 'Contact list', 'Service registry'], ['🏷️', 'Name', 'Service name'], ['🔢', 'Phone number', 'IP address and port'],
  ]]),

  'sync-vs-async': story('day', [
    ['A phone call: |both must have time |at the same moment. You |wait on the line.', () => { man(-300, 240, 0.6, { k: 1, mouth: 'talk', arms: [0.3, 2.6] }); man(300, 240, 0.6, { k: 2, mouth: on(2) ? 'talk' : 'smile', arms: [2.6, 0.3] }); E('📞', -190, -10, 80); E('📞', 190, -10, 80, { flip: true }); if (on(1)) path(wave(), GLD, 8); if (on(3)) clock(0, -170, 75, T * 0.5); }],
    ['A text message: |you send it and go on. |Your friend reads it |later.', () => { man(M(1, -300, -400), 240, 0.6, { k: 1, mouth: 'laugh', arms: [0.3, on(1) ? 0.5 : 1.5] }); if (on(1)) E('☕', -290, 60, 90, { i: 1 }); phone(150, 20, 1.1, on(1) ? ['Hi!'] : []); fly(1, -280, -40, 150, -90, () => mail(0, 0, 0.7), { keep: false }); man(370, 240, 0.58, { k: 2, mouth: on(2) ? 'laugh' : 'flat', look: on(2) ? [-1, 0.4] : [1, -0.6] }); P('later', 150, -210, 3); }],
  ], ['The |phone call is a synchronous call, like REST. The |message is asynchronous, over |a queue.', [
    ['📞', 'Phone call', 'Synchronous: REST, gRPC'], ['💬', 'Text message', 'Asynchronous: events'], ['📬', 'Phone keeps it', 'Queue: Kafka, RabbitMQ'],
  ]]),

  'rest-vs-grpc': story('plain', [
    ['REST is a |postcard. |Everybody can read it.', () => { at(-60, -20, () => { box(-280, -170, 560, 340, 12, '#FBF6E6', '#C9B98A', 8); line(20, -140, 20, 140, '#C9B98A', 5); tx('{"id": 42,', -130, -50, 52, '#22264A', 260); tx('"price": 19.99}', -130, 30, 52, '#22264A', 260); E('📮', 180, -80, 100); }, { rot: -0.05 }); if (on(2)) { man(400, 260, 0.45, { k: 1, mouth: 'smile' }); E('👀', 310, -190, 90, { i: 2 }); } }],
    ['gRPC is a |barcode. Small and |quick for machines. But you |need a scanner.', () => { box(-300, -130, 330, 230, 12, WHT); each(26, (j) => box(-275 + j * 11, -105, 3 + ((j * 7) % 3) * 3, 150, 0, '#14162B')); tx('42 19.99', -135, 72, 40, '#14162B'); if (on(2)) line(-320, -100 + ((T * 160) % 140), 50, -100 + ((T * 160) % 140), RED, 7); E('⚡', -330, -190, 90, { i: 2 }); at(260, 30, () => { box(-120, -60, 200, 100, 24, '#3E4C86', WHT, 6); box(-10, 20, 60, 160, 16, '#3E4C86', WHT, 6); if (on(2)) dot(-90, -10, 14, RED); }, { s: on(3) ? b(3) : 1 }); }],
  ], ['The |postcard is JSON: easy to read. The |barcode is Protobuf: small and fast. The |scanner is the generated client code.', [
    ['📮', 'Postcard', 'REST + JSON'], ['📊', 'Barcode', 'gRPC + Protobuf'], ['🔦', 'Scanner', 'Generated client'],
  ]]),

  'kafka-and-rabbitmq': story('room', [
    ['RabbitMQ is a post office. |One letter goes to |one person, and then it is |gone.', () => { shop(-300, 225, 1.15, { t: 'Post', col: ORG }); if (!on(2)) mail(-300, -60, 1, { i: 1 }); else fly(2, -300, -60, 240, 20, () => mail(0, 0, 1)); man(330, 240, 0.58, { k: 2, mouth: on(2) ? 'laugh' : 'smile' }); man(80, 240, 0.5, { k: 3 }); P('post office: empty', -290, -190, 3, { size: 34, col: RED }); }],
    ['Kafka is a |diary on a table. |Everybody can read it at |their own speed. The pages |stay.', () => { desk(0, 130, 760, 120); each(5, (j) => paper(-280 + j * 140, 50, 120, 140, ['day ' + (j + 1)], { size: 40, i: j ? 1 : undefined })); if (on(2)) { const at1 = on(3) ? Math.min(4, Math.floor((T * 0.7) % 5)) : 0; const at2 = on(3) ? Math.min(4, Math.floor((T * 0.35) % 5)) : 0; each(2, (j) => { const x = -280 + (j ? at2 : at1) * 140 + (j ? 22 : -22); face(x, -110, 0.4, { k: j + 1, look: [0, 1] }); }); } P('nothing is deleted', 0, -230, 4); }],
  ], ['The |letter is a message in a queue: read once, then gone. The |diary is a topic: a log that stays. |Your page is the offset.', [
    ['✉️', 'Letter', 'RabbitMQ: queue'], ['📔', 'Diary', 'Kafka: topic (log)'], ['🔖', 'Your page', 'Consumer offset'],
  ]]),

  'event-driven-architecture': story('day', [
    ['A school bell |just rings. It does |not say who must do what.', () => { tower(-300, 220, 3, 1.1, { col: '#B5533A', t: 'School' }); E('🔔', 60, -120, 230, { rot: on(1) ? wob(0, 0.3, 14) : 0 }); if (on(1)) each(3, (j) => dot(60, -120, ((T * 160 + j * 90) % 270) + 90, null, 'rgba(255,176,32,0.45)', 8)); crowd(4, 60, 245, 110, 0.38, { k: 1 }); if (on(2)) say('no names', 340, 30, 2, { size: 34 }); }],
    ['Each person |knows what to do: one |packs the bag, one |goes to the yard, one |opens the kitchen.', () => { E('🔔', 0, -230, 110, { rot: wob(0, 0.3, 14) }); ([['🎒', 'pack'], ['⚽', 'play'], ['🍲', 'cook']] as const).forEach(([e, t], j) => { A(j + 2, 0, -160, -300 + j * 300, -110); man(-330 + j * 300, 245, 0.5, { k: j + 1, mouth: 'laugh', arms: [0.3, on(j + 2) ? 1.5 : 0.3] }); E(e, -215 + j * 300, 50, 100, { i: j + 2 }); P(t, -300 + j * 300, -85, j + 2, { size: 34 }); }); }],
  ], ['The |bell is an event: something happened. The |children are consumers. A |new child can join, and the bell does not change.', [
    ['🔔', 'Bell', 'Event: OrderPlaced'], ['🧒', 'Children', 'Consumers'], ['➕', 'A new child', 'New service, no change'],
  ]]),

  'database-per-service': story('day', [
    ['You may |ask your neighbour for milk. You may |not walk in and open the fridge.', () => { house(270, 225, 1.9, { col: BLU }); man(60, 245, 0.45, { k: 2 }); man(-230, 245, 0.52, { k: 1, mouth: 'talk', arms: [0.3, on(1) ? 1.3 : 0.3] }); if (on(1)) say('Milk, please?', -210, -60, 1); E('🥛', 60, -10, 70, { i: 1 }); if (on(2)) { at(360, 100, () => { box(-40, -80, 80, 160, 8, WHT, '#8A93B8', 5); line(-40, -20, 40, -20, '#8A93B8', 5); }, {}); X(360, 100, 80, 2); } }],
    ['Tomorrow the fridge |is in another room. That is |not your business.', () => { house(200, 225, 2.2, { col: BLU }); at(M(1, 60, 330, 1.3), 120, () => { box(-40, -80, 80, 160, 8, WHT, '#8A93B8', 5); line(-40, -20, 40, -20, '#8A93B8', 5); }); man(-300, 245, 0.55, { k: 1, mouth: on(2) ? 'laugh' : 'smile' }); if (on(2)) say('I do not care', -280, -60, 2); }],
  ], ['The |fridge is the database of a service. |Asking at the door is calling its API. |Walking in is reading foreign tables: never do it.', [
    ['🧊', 'Fridge', 'Private database'], ['🚪', 'Ask at the door', 'Call the API'], ['🚫', 'Walk in', 'Read foreign tables'],
  ]]),

  saga: story('warm', [
    ['You plan a party. You book |the room, then |the music, then |the food.', () => { man(-380, 240, 0.52, { k: 1 }); party([1, 2, 3], ['', '', '']); A(2, -40, 180, 60, 180, GRN); A(3, 190, 180, 290, 180, GRN); }],
    ['The food company says |no.', () => { man(-380, 240, 0.52, { k: 1, mouth: on(1) ? 'sad' : 'smile' }); party([0, 0, 0], ['BOOKED', 'BOOKED', on(1) ? 'NO' : '?']); if (on(1)) burst(350, 0, 1, 200, RED); }],
    ['So you |cancel the music, then |cancel the room. There is |no big undo button.', () => { man(-380, 240, 0.52, { k: 1, mouth: 'flat' }); party([0, 0, 0], [on(2) ? 'CANCELLED' : 'BOOKED', on(1) ? 'CANCELLED' : 'BOOKED', 'NO']); A(1, 290, 190, 190, 190, RED); A(2, 60, 190, -40, 190, RED); if (on(3)) { at(-380, -190, () => { dot(0, 0, 78, RED, WHT, 6); tx('UNDO', 0, 2, 48); }); X(-380, -190, 90, 3, 10); } }],
  ], ['|Each booking is a local transaction. |Cancelling is a compensation. The |whole plan is the saga.', [
    ['✅', 'One booking', 'Local transaction'], ['↩️', 'Cancel it', 'Compensation'], ['📋', 'The whole plan', 'Saga'],
  ]]),

  cqrs: story('warm', [
    ['In a restaurant, the storage list |is made for the cooks. The menu |is made for the guests.', () => { man(-400, 240, 0.48, { k: 1, hat: 'chef', shirt: '#E8ECF8' }); paper(-210, 10, 230, 300, ['flour 12 kg', 'cheese 4 kg', 'tomato 90'], { size: 42, i: 1 }); paper(170, 10, 230, 300, ['PIZZA', '₹ 250', '🍕'], { size: 60, bg: '#FFE9A8', i: 2 }); man(400, 240, 0.48, { k: 2, mouth: 'laugh' }); }],
    ['|New food goes into the storage list first. |A moment later the menu is updated.', () => { parcel(M(1, -480, -300), 200, 0.9, { t: '🍄' }); paper(-190, 0, 240, 300, ['flour 12 kg', 'cheese 4 kg', ...(on(1) ? ['mushroom 3'] : [])], { size: 42, col: on(1) ? GRN : undefined }); paper(210, 0, 240, 300, ['PIZZA', ...(on(2) ? ['with 🍄', 'NEW'] : ['₹ 250'])], { size: 54, bg: '#FFE9A8', col: on(2) ? GRN : undefined }); A(2, -50, 0, 75, 0); }],
  ], ['The |storage list is the write model. The |menu is the read model. The |moment between is eventual consistency.', [
    ['📦', 'Storage list', 'Write model (commands)'], ['📋', 'Menu', 'Read model (queries)'], ['⏱️', 'A moment later', 'Eventual consistency'],
  ]]),

  'event-sourcing': story('room', [
    ['A chess game. You can take |one photo of the board. But |how did it get there?', () => { chess(-150, 0, 1, 5); if (on(1)) { E('📷', 260, 60, 170, { i: 1 }); burst(-150, 0, 1, 330, WHT); } if (on(2)) N('?', 290, -140, 150, GLD, 2); }],
    ['Or you |write down every move. Then you can |play it again, up to |any moment.', () => { const step = on(2) ? Math.floor((T * 1.1) % 6) : 5; chess(-210, 0, 0.95, step); ['1. e4', '2. e5', '3. Nf3', '4. Nc6', '5. Bb5'].forEach((t, j) => at(250, -170 + j * 82, () => { box(-150, -34, 300, 68, 14, j < step ? 'rgba(91,214,122,0.35)' : 'rgba(255,255,255,0.1)', j < step ? GRN : '#8A93B8', 4); tx(t, 0, 2, 46); }, { s: on(1) ? b(1, 0.4 + j * 0.2) : 0 })); }],
  ], ['The |photo is the current state. The |moves are events, and they are never changed. |Playing again is a replay.', [
    ['📷', 'Photo', 'Current state'], ['📝', 'List of moves', 'Event store'], ['▶️', 'Play it again', 'Replay'],
  ]]),

  'circuit-breaker': story('night', [
    ['Too much current runs through |the wires. They get |hot.', () => { house(-250, 225, 1.7, { col: ORG }); fuse(200, 0, false); path([[-90, 100], [60, 100], [60, 0], [120, 0]], on(2) ? RED : GLD, on(2) ? 18 : 10); if (on(1)) run(5, on(2) ? 1.6 : 0.8, (p, i, f) => at(lerp(120, -90, p), lerp(0, 100, p), () => E('⚡', 0, 0, 56), { a: f })); if (on(2)) E('🔥', -10, 40, 110, { i: 2 }); }],
    ['The fuse |switches off. The house |does not burn.', () => { house(-250, 225, 1.7, { col: ORG }); fuse(200, 0, on(1)); path([[-90, 100], [60, 100], [60, 0], [120, 0]], on(1) ? '#555B80' : RED, 12); if (on(1)) burst(200, 0, 1, 220); if (on(2)) V(-250, -170, 60, 2); }],
    ['Later you |try it again, carefully. Is everything fine? |Then it stays on.', () => { house(-250, 225, 1.7, { col: ORG }); fuse(200, 0, !on(1)); path([[-90, 100], [60, 100], [60, 0], [120, 0]], on(2) ? GRN : on(1) ? GLD : '#555B80', 12); man(400, 245, 0.45, { k: 1, arms: [on(1) ? 1.6 : 0.3, 0.3] }); if (on(2)) V(200, 170, 50, 2); }],
  ], ['|Current flows: the circuit is closed. |Switched off is open: calls fail at once. |One careful try is half-open.', [
    ['🟢', 'Current flows', 'Closed: normal'], ['🔴', 'Switched off', 'Open: fail fast'], ['🟡', 'One careful try', 'Half-open'],
  ]]),

  'retries-and-timeouts': story('day', [
    ['You call a friend, and |nobody answers. You do not |stay on the phone for an hour.', () => { man(-250, 240, 0.62, { k: 1, mouth: on(2) ? 'flat' : 'smile', arms: [0.3, 2.6] }); E('📞', -130, -20, 90, { rot: wob(0, 0.1, 20) }); if (on(1)) say('tuut … tuut …', 0, -110, 1, { size: 36 }); clock(310, -60, 110, T * 0.4); if (on(2)) { X(310, -60, 120, 2); P('timeout: 1 min', 310, 110, 2); } }],
    ['You try again |after 1 minute, then |after 5, then |after 25.', () => { man(-380, 240, 0.52, { k: 1, arms: [0.3, 2.6] }); [1, 5, 25].forEach((m, j) => { card(-120 + j * 220, 0, 190, 220, [GRN, GLD, ORG][j], j + 1, () => { E('📞', 0, -40, 80); tx(m + ' min', 0, 55, 52); }); }); }],
    ['You do |not press redial a hundred times. That only makes it |worse for everybody.', () => { crowd(5, -420, 245, 105, 0.42, { mouth: 'talk', arms: [0.3, 2.6] }); server(320, 40, 1.4, { load: on(1) ? 1 : 0.5, down: on(2) }); if (on(1)) run(16, 1.2, (p, i, f) => at(lerp(-360 + (i % 5) * 105, 260, p), 20 - ((i * 37) % 110), () => E('📞', 0, 0, 44), { a: f })); if (on(2)) E('🔥', 320, -130, 110, { i: 2 }); }],
  ], ['|Hanging up is the timeout. |Waiting longer each time is exponential backoff. |Calling a hundred times is a retry storm.', [
    ['⏱️', 'Hang up', 'Timeout'], ['📈', 'Wait longer each time', 'Exponential backoff'], ['🌪️', 'Redial 100 times', 'Retry storm'],
  ]]),

  'load-balancing': story('warm', [
    ['Server-side: a |host takes you to |a free table.', () => { tables([1, 0, 1], on(2) ? 1 : -1); man(M(2, -260, -120, 1.2), 240, 0.52, { k: 0, shirt: '#22264A', arms: [0.3, 1.5], mouth: 'talk', walk: on(2) && b(2, 1.2) < 1 }); man(M(2, -390, -240, 1.2), 240, 0.48, { k: 2, walk: on(2) && b(2, 1.2) < 1 }); if (on(1) && !on(2)) say('This way', -240, -90, 1); }],
    ['Client-side: |you see all the free tables |yourself and choose one.', () => { tables([1, 0, 0], on(2) ? 2 : -1); man(-330, 240, 0.55, { k: 2, arms: [0.3, on(2) ? 1.5 : 0.3], mouth: on(2) ? 'laugh' : 'smile' }); if (on(1)) E('👀', -330, -150, 100, { i: 1 }); if (on(2)) A(2, -200, -20, 270, -20); }],
  ], ['The |host is a load balancer in the middle. |Choosing yourself is client-side balancing, with |the list from service discovery.', [
    ['🧑‍💼', 'Host', 'Load balancer in the middle'], ['👀', 'Choose yourself', 'Client-side balancing'], ['📋', 'Free tables', 'List of healthy pods'],
  ]]),

  docker: story('day', [
    ['Long ago, ships were loaded with |sacks, |barrels and boxes in |all sizes. It took days.', () => { sea(210); boat(150); E('🛢️', -300, 120, 120, { i: 2 }); E('🎒', -420, 130, 110, { i: 1 }); parcel(-190, 140, 0.7, { i: 3 }); parcel(-120, 80, 1.1, { i: 3 }); if (on(3)) clock(-330, -140, 80, T * 0.7); }],
    ['Then came the |standard container: the |same size everywhere.', () => { [ORG, BLU, GRN].forEach((col, j) => container(-280 + j * 280, 40, col, ['app A', 'app B', 'app C'][j], 1.25, 1)); if (on(2)) { line(-405, 140, 405, 140, WHT, 6); tx('same size', 0, 185, 52); } }],
    ['Any |ship, |train or |truck can carry it. Nobody cares |what is inside.', () => { (['🚢', '🚂', '🚚'] as const).forEach((e, j) => { container(-310 + j * 310, -20, ORG, on(4) ? '?' : 'app', 1, j + 1); E(e, -310 + j * 310, 130, 180, { i: j + 1 }); }); }],
  ], ['The |container holds your app and all it needs. The |packing list is the Dockerfile. |Ship, train and truck are laptop, server and cloud.', [
    ['📦', 'Container', 'App + everything it needs'], ['📝', 'Packing list', 'Dockerfile and image'], ['🚢', 'Ship, train, truck', 'Laptop, server, cloud'],
  ]]),

  kubernetes: story('room', [
    ['You set the heating to |21 degrees. That is |your wish. You do not switch it on and off yourself.', () => { man(-300, 240, 0.58, { k: 1, arms: [0.3, on(1) ? 1.5 : 0.3] }); thermo(130, 0, on(1) ? 21 : 18, 18); if (on(2)) P('wish: 21°', 130, -200, 2); }],
    ['It gets |cold. The thermostat sees: 18, not 21. So it |heats, until it is |right again.', () => { const now = on(3) ? 21 : on(2) ? 18 + Math.floor(b(2, 2, (v) => v) * 2.9) : on(1) ? 18 : 21; thermo(-150, 0, 21, now); if (on(1) && !on(2)) E('❄️', 250, -100, 160, { i: 1 }); if (on(2) && !on(3)) E('🔥', 250, 60, 190, { i: 2 }); if (on(3)) V(250, 0, 100, 3, 26); }],
  ], ['|Your wish is the desired state: 3 copies. The |real temperature is what runs now. The |thermostat is a controller that repairs the difference.', [
    ['🎯', 'Wish: 21 degrees', 'Desired state: replicas: 3'], ['🌡️', 'Real temperature', 'Pods that run now'], ['🔁', 'Thermostat', 'Controller'],
  ]]),

  'service-mesh': story('office', [
    ['Every manager gets |an assistant.', () => { [-250, 250].forEach((x, j) => { man(x - 70, 240, 0.58, { k: j + 1, shirt: '#22264A', t: j ? 'B' : 'A' }); man(x + 90, 240, 0.44, { k: j + 3, i: 1, shirt: TEA }); }); }],
    ['The assistants |make the calls, |repeat them, |check who is speaking, and |write a list.', () => { man(-420, 240, 0.5, { k: 1, shirt: '#22264A', t: 'A' }); man(420, 240, 0.5, { k: 2, shirt: '#22264A', t: 'B' }); man(-270, 240, 0.46, { k: 3, shirt: TEA, mouth: 'talk' }); man(270, 240, 0.46, { k: 4, shirt: TEA }); A(1, -190, 60, 190, 60, TEA); (['📞', '🔁', '🪪', '📋'] as const).forEach((e, j) => E(e, -170 + j * 113, -90, 100, { i: j + 1 })); }],
    ['The managers only say: |please ask payment. They |do nothing else.', () => { man(-200, 240, 0.62, { k: 1, shirt: '#22264A', mouth: on(1) ? 'talk' : 'smile' }); man(150, 240, 0.5, { k: 3, shirt: TEA }); if (on(1)) say('Ask payment, please', -120, -110, 1); A(2, 250, 80, 420, 80, TEA); }],
  ], ['The |manager is your service. The |assistant is the sidecar proxy. The |rules for all assistants come from the control plane.', [
    ['🧑‍💼', 'Manager', 'Your service'], ['🙋', 'Assistant', 'Sidecar proxy (Envoy)'], ['📜', 'Rules for all', 'Control plane (Istio)'],
  ]]),

  'distributed-tracing': story('day', [
    ['A parcel has |a tracking number. |Every place writes down the time.', () => { track(2, on(2) ? 3 : 1); parcel(0, -160, 1.1, { t: '#81' }); if (on(1)) burst(0, -160, 1); }],
    ['You see at once |where it is stuck: at |customs, for five hours.', () => { track(0, 3); if (on(1)) { dot(300, 60, 105, null, RED, 12); clock(300, -140, 70, T * 0.5); } if (on(2)) P('5 hours!', 300, 255, 2, { col: RED, size: 46 }); }],
  ], ['The |tracking number is the trace id. |Each place is a span with start and end. The |stuck place is your slow service.', [
    ['🔢', 'Tracking number', 'Trace id'], ['📍', 'One place', 'Span'], ['🐌', 'Where it is stuck', 'The slow service'],
  ]]),

  'logging-and-monitoring': story('day', [
    ['You drive a car. A |warning light goes on: |something is wrong.', () => { box(-420, -60, 840, 300, 60, '#22264A', '#5A6390', 10); [-220, 220].forEach((x, j) => { dot(x, 90, 110, '#14162B', WHT, 8); const a = -2.4 + (j ? 1.6 : 1.1) + wob(j, 0.06, 5); line(x, 90, x + Math.cos(a) * 85, 90 + Math.sin(a) * 85, RED, 9); }); if (on(1)) at(0, 60, () => { E('⚠️', 0, 0, 130); }, { a: 0.55 + 0.45 * Math.sin(T * 8) }); if (on(2)) E('😟', 0, -180, 130, { i: 2 }); }],
    ['The mechanic finds out |which part it is. The error memory says |exactly what happened.', () => { E('🚗', -230, 90, 330); man(120, 240, 0.55, { k: 2, shirt: ORG, hat: 'cap', arms: [1.4, 0.3] }); if (on(1)) { dot(-330, 90, 60, null, GLD, 10); P('brakes', -330, -50, 1); } board(350, -60, 260, 230, ['10:03', 'brake oil', 'too low'], { size: 46, i: 2 }); }],
  ], ['The |warning light is a metric with an alert. |Which part is the trace. The |error memory is the log.', [
    ['⚠️', 'Warning light', 'Metric + alert'], ['🔧', 'Which part', 'Trace'], ['📋', 'What happened', 'Log'],
  ]]),
};

function wave(): Array<[number, number]> {
  return Array.from({ length: 31 }, (_, i) => [-140 + i * 9.3, -10 + Math.sin(i * 0.9 + T * 10) * 18]);
}
function party(marks: number[], state: string[]) {
  ['🏛️', '🎸', '🍲'].forEach((e, j) => {
    const st = state[j];
    const col = st === 'BOOKED' ? GRN : st === 'NO' || st === 'CANCELLED' ? RED : GLD;
    card(-110 + j * 230, 0, 200, 250, col, marks[j] || undefined, () => E(e, 0, st ? -25 : 0, 120));
    if (st) P(st, -110 + j * 230, 90, undefined, { size: 32, w: 160, col });
  });
}
function chess(x: number, y: number, s: number, moves: number) {
  at(x, y, () => {
    box(-210, -210, 420, 420, 10, '#6B4326');
    each(64, (i) => box(-200 + (i % 8) * 50, -200 + Math.floor(i / 8) * 50, 50, 50, 0, (i + Math.floor(i / 8)) % 2 ? '#8A5A3A' : '#F0DFC0'));
    const pos: Array<[string, number, number, number, number]> = [['♙', 4, 6, 4, 4], ['♟', 4, 1, 4, 3], ['♘', 6, 7, 5, 5], ['♞', 1, 0, 2, 2], ['♗', 5, 7, 1, 3]];
    pos.forEach(([p, x1, y1, x2, y2], j) => { const [cx, cy] = j < moves ? [x2, y2] : [x1, y1]; dot(-175 + cx * 50, -175 + cy * 50, 21, j % 2 ? '#14162B' : WHT, '#5A6390', 3); tx(p, -175 + cx * 50, -173 + cy * 50, 36, j % 2 ? WHT : '#14162B'); });
  }, { s });
}
function fuse(x: number, y: number, off: boolean) {
  box(x - 80, y - 120, 160, 240, 18, '#E8ECF8', '#8A93B8', 8); box(x - 30, off ? y + 5 : y - 75, 60, 70, 10, off ? RED : GRN); tx(off ? 'OFF' : 'ON', x, off ? y - 60 : y + 60, 50, '#22264A');
}
function tables(busy: number[], pick: number) {
  busy.forEach((full, j) => { const x = 0 + j * 180; desk(x, 130, 140, 100); if (full) face(x, 75, 0.4, { k: j + 3 }); else if (pick === j) { face(x, 75, 0.4, { k: 2, mouth: 'laugh' }); dot(x, 90, 105, null, GRN, 8); } else P('free', x, 60, undefined, { size: 34, col: GRN }); });
}
function boat(x: number) {
  shape('#8A3F4E', (q) => { q.moveTo(x - 170, 110); q.lineTo(x + 290, 110); q.lineTo(x + 230, 230); q.lineTo(x - 110, 230); q.closePath(); }); box(x + 90, 0, 130, 110, 6, WHT);
  man(x - 30, 112, 0.36, { k: 2, mouth: 'flat' });
}
function thermo(x: number, y: number, wish: number, now: number) {
  dot(x, y, 150, '#E8ECF8', '#8A93B8', 12); dot(x, y, 112, now < wish ? '#2E5FA8' : '#2A7A4A'); tx(now + '°', x, y - 14, 100); tx('wish ' + wish + '°', x, y + 60, 38, ICE);
}
function track(from: number, seen: number) {
  line(-360, 60, 360, 60, WHT, 10);
  ([['🏭', '9:00'], ['✈️', '12:00'], ['🛃', '15:00']] as const).forEach(([e, t], j) => { const x = -300 + j * 300; const i = from && j ? from : undefined; dot(x, 60, 80, '#22264A', GLD, 7); E(e, x, 60, 96); if (j < seen) P(t, x, 175, i, { size: 42 }); });
}
