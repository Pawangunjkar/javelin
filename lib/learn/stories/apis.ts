import {
  A, at, b, bar, BLU, box, burst, card, clock, crowd, desk, door, dot, E, each, face, fly, GLD, GRN, house, lerp, line, M, mail, man, N, on, ORG, P, paper,
  parcel, RED, run, say, server, shop, steam, story, T, TEA, tx, V, VIO, WHT, wob, X, type Stories,
} from './kit';

const waiter = (x: number, y = 240, s = 0.52, talk = false) => man(x, y, s, { k: 0, shirt: '#22264A', mouth: talk ? 'talk' : 'smile', arms: [0.3, 1.5] });
const kitchen = (x: number) => { box(x - 130, -180, 260, 400, 14, '#5A6B8A', '#C9D2EA', 8); man(x, 200, 0.44, { k: 1, hat: 'chef', shirt: '#E8ECF8' }); desk(x, 130, 240, 90, '#8A93B8'); steam(x + 70, 100); tx('Kitchen', x, -215, 44); };
const reception = (x: number, t = 'Reception', talk = false) => { man(x, 185, 0.48, { k: 1, shirt: '#22264A', mouth: talk ? 'talk' : 'smile' }); desk(x, 120, 260, 130, '#8A5A3A', t); };
const shelf = (x: number, y: number, w: number) => box(x - w / 2, y, w, 16, 4, '#C98A5A');
const books = (x: number, y: number, n: number, mark = -1, col = BLU) => each(n, (j) => box(x + j * 44, y - 110 + (j % 3) * 8, 38, 110 - (j % 3) * 8, 5, j === mark ? GLD : [col, VIO, TEA, RED][j % 4]));

export const apis: Stories = {
  'what-is-an-api': story('warm', [
    ['In a restaurant you do not walk |into the kitchen. You read |the menu.', () => {
      kitchen(330); man(-280, 240, 0.58, { k: 2 }); if (on(1)) { door(130, 235, 0, 0.9); X(130, 120, 70, 1); }
      paper(-90, -30, 220, 270, ['MENU', 'Soup', 'Pizza', 'Tea'], { size: 46, i: 2 });
    }],
    ['You |tell the waiter what you want, and you |get your food.', () => {
      kitchen(330); man(-360, 240, 0.55, { k: 2, mouth: on(2) ? 'laugh' : 'talk' }); if (on(1) && !on(2)) say('Pizza, please', -300, -80, 1);
      waiter(on(2) ? M(2, 150, -180, 1.2) : M(1, -180, 150, 1.2)); if (on(2)) E('🍕', M(2, 230, -90, 1.2), 30, 100);
    }],
    ['The cook changes, the kitchen gets |new machines. You do |not notice it. The menu stays the same.', () => {
      kitchen(330); E('🤖', 330, on(1) ? 20 : 400, 150, { i: 1 }); burst(330, 20, 1); man(-280, 240, 0.58, { k: 2, mouth: on(2) ? 'laugh' : 'smile' }); paper(-60, -30, 220, 270, ['MENU', 'Soup', 'Pizza', 'Tea'], { size: 46 }); V(-60, 170, 50, 2);
    }],
  ], ['The |menu is the API. The |waiter carries requests and answers. The |kitchen is the server, hidden inside.', [
    ['📋', 'Menu', 'API'], ['🧑‍💼', 'Waiter', 'Request and response'], ['🧑‍🍳', 'Kitchen', 'Server code'],
  ]]),

  rest: story('room', [
    ['In a library, |each book has a fixed place number.', () => {
      each(2, (r) => { books(-420 + r * 20, -20 + r * 170, 19, on(1) && r === 0 ? 7 : -1); shelf(0, -20 + r * 170, 900); });
      P('/books/7', -90, -190, 1, { size: 50 }); if (on(1)) A(1, -90, -165, -90, -135);
    }],
    ['There are only a few actions: |look at it, |bring a new one, |replace it, or |remove it.', () => {
      ['👀', '➕', '🔁', '🗑️'].forEach((e, j) => card(-345 + j * 230, 0, 200, 250, [BLU, GRN, GLD, RED][j], j + 1, () => { E('📘', 0, 30, 110); E(e, 45, -50, 80); }, ['look', 'bring', 'replace', 'remove'][j]));
    }],
    ['You need |no special rule for each book. |The same four actions always work.', () => {
      books(-410, 60, 19); shelf(0, 60, 900); man(-200, 260, 0.45, { k: 1, mouth: 'laugh' }); ['👀', '➕', '🔁', '🗑️'].forEach((e, j) => E(e, 0 + j * 120, 175, 90, { i: 2 }));
    }],
  ], ['The |book is a resource. Its |place number is the URL. The |few actions are the HTTP methods.', [
    ['📘', 'Book', 'Resource'], ['🔢', 'Place number', 'URL: /books/7'], ['✋', 'Few actions', 'GET, POST, PUT, DELETE'],
  ]]),

  'http-methods': story('office', [
    ['Think of a paper in an office. You can |read it, or |hand in a new one.', () => {
      man(-330, 240, 0.55, { k: 1, look: [1, 0] }); paper(-140, 10, 170, 210, ['Name:', 'Asha', 'Pune'], { i: 1, size: 44 }); P('read = GET', -160, -170, 1);
      man(130, 240, 0.55, { k: 2, arms: [0.3, 1.5], i: 2 }); fly(2, 230, 30, 390, 60, () => paper(0, 0, 150, 190, ['new'], { size: 50 })); P('hand in = POST', 270, -170, 2);
    }],
    ['You can |exchange the whole paper, or |correct only one line.', () => {
      paper(-250, 20, 220, 270, b(1) > 0.5 ? ['Ravi', 'Delhi', '2027'] : ['Asha', 'Pune', '2026'], { size: 52, col: on(1) ? GRN : undefined }); P('all new = PUT', -250, -190, 1); burst(-250, 20, 1, 220, GRN);
      paper(250, 20, 220, 270, ['Asha', on(2) ? 'Mumbai' : 'Pune', '2026'], { size: 52 }); P('one line = PATCH', 250, -190, 2); if (on(2)) { box(150, -20, 200, 70, 10, null, GLD, 6); E('✏️', 400, -40, 90, { i: 2 }); }
    }],
    ['Or you |put it into the shredder. Then |it is gone.', () => {
      const k = b(1, 1.6); at(0, 0, () => { box(-150, 60, 300, 180, 16, '#5A6390', WHT, 6); box(-120, 70, 240, 14, 6, '#14162B'); });
      if (k < 1) at(0, lerp(-130, 60, k), () => paper(0, 0, 180, 220 * (1 - k * 0.9), ['Asha'], { size: 50 })); if (k > 0.2) run(12, 1, (p, i, f) => at(-100 + i * 18, 240 + p * 50, () => box(-5, 0, 10, 40, 2, WHT), { a: f }));
      P('shred = DELETE', 0, -240, 1, { col: RED }); if (on(2)) E('💨', 260, 100, 130, { i: 2 });
    }],
  ], ['|Read is GET. |Hand in is POST. |Exchange is PUT. |One line is PATCH. |Shred is DELETE.', [
    ['👀', 'Read', 'GET'], ['📥', 'Hand in', 'POST'], ['🔁', 'Exchange all', 'PUT'], ['✏️', 'One line', 'PATCH'], ['🗑️', 'Shred', 'DELETE'],
  ]]),

  'status-codes': story('day', [
    ['Think of a traffic light for your request. |Green means: fine.', () => { light(on(1) ? 2 : -1); E('🚗', M(1, -380, 420, 1.8), 190, 170, { flip: true }); N('2xx', -220, -120, 130, GRN, 1); }],
    ['A |sign with an arrow means: please go over there. |Red means: stop.', () => {
      light(on(2) ? 0 : -1); at(-280, -20, () => { box(-120, -60, 240, 120, 14, BLU, WHT, 8); A(1, -70, 0, 80, 0, WHT, 22); line(0, 60, 0, 240, '#8A93B8', 14); }); N('3xx', -280, -160, 90, BLU, 1); E('🚗', 330, 190, 170, { flip: true }); N('STOP', 330, -40, 90, RED, 2);
    }],
    ['But who made the mistake? |You drove wrong, or the |road is broken.', () => {
      card(-245, 20, 430, 430, ORG, 1, () => { man(0, 190, 0.52, { k: 2, mouth: 'sad' }); N('4xx', 130, -110, 80, ORG); }, 'your mistake');
      card(245, 20, 430, 430, RED, 2, () => { box(-190, 90, 380, 70, 0, '#444A66'); E('🚧', -60, 60, 130); E('🕳️', 90, 110, 110); N('5xx', 100, -110, 80, RED); }, 'our mistake');
    }],
  ], ['|Fine is 2xx. |Go there is 3xx. |Your mistake is 4xx. |The server has a problem: 5xx.', [
    ['🟢', 'Fine', '200 OK, 201 Created'], ['↪️', 'Go over there', '301, 302 Redirect'], ['🙈', 'Your mistake', '400, 401, 404'], ['🔥', 'Server problem', '500, 503'],
  ]]),

  'request-and-response': story('day', [
    ['You send a letter. On the |envelope: the address and some notes. |Inside: the content.', () => {
      at(-120, 10, () => { box(-250, -150, 500, 300, 16, '#FBF6E6', '#C9B98A', 8); });
      if (on(1)) { tx('To: /orders', -120, -60, 56, '#22264A'); tx('Note: JSON please', -120, 20, 44, '#B5533A'); E('📮', 60, 90, 70); } else tx('…', -120, 0, 80, '#22264A');
      paper(330, 30, 200, 250, ['Pizza', '2 pieces'], { size: 44, i: 2 }); if (on(2)) A(2, 220, 30, 150, 30);
    }],
    ['The other side |reads it, and |sends a letter back.', () => {
      house(-340, 215, 1, { t: 'You' }); server(330, 90, 1.1, { t: 'Shop' }); fly(1, -260, 40, 230, 40, () => mail(0, 0, 1), { keep: false, len: 1.3, arc: 120 }); if (on(2)) fly(2, 230, 40, -240, 40, () => mail(0, 0, 1.1, { col: '#CFF5D8', t: '200 OK' }), { len: 1.3, arc: 120 });
    }],
  ], ['The |address line is method and path. The |notes are headers. The |paper inside is the body.', [
    ['✉️', 'Address', 'POST /orders'], ['📝', 'Notes outside', 'Headers'], ['📄', 'Paper inside', 'Body'],
  ]]),

  headers: story('day', [
    ['A parcel has |notes on the outside: |fragile, |keep cool, |from Asha.', () => {
      parcel(0, 60, 3); P('⚠ fragile', -290, -80, 2, { size: 48, col: RED }); P('keep cool', 290, -80, 3, { size: 48, col: BLU }); P('from: Asha', 0, -200, 4, { size: 48 }); if (on(1)) burst(0, 60, 1, 260);
    }],
    ['The notes are not the content. But |everybody who carries the parcel |reads them.', () => {
      const x = on(1) ? -380 + ((T * 130) % 760) : -380; each(3, (j) => man(-300 + j * 300, 240, 0.48, { k: j + 1, shirt: ORG, look: [Math.sign(x + 300 - j * 300), 0] })); parcel(x, -60, 1); if (on(2)) each(3, (j) => E('👀', -300 + j * 300, -170, 80, { i: 2 }));
    }],
  ], ['The |notes are HTTP headers. |Keep cool is like Cache-Control. |From is like Authorization. The |parcel is the body.', [
    ['🏷️', 'Notes outside', 'Headers'], ['❄️', 'Keep cool', 'Cache-Control'], ['🧑', 'From Asha', 'Authorization'], ['📦', 'Parcel', 'Body'],
  ]]),

  json: story('plain', [
    ['Two people speak |different languages. They |do not understand each other.', () => {
      man(-330, 240, 0.62, { k: 1, mouth: 'talk' }); man(330, 240, 0.62, { k: 2, mouth: on(2) ? 'o' : 'talk' }); say('नमस्ते!', -230, -100, 1, { size: 56 }); say('Hallo!', 230, -100, 1, { size: 56 }); if (on(2)) N('?', 0, 40, 200, GLD, 2);
    }],
    ['But both know |numbers and a few signs. So they write |a small list.', () => {
      man(-370, 240, 0.55, { k: 1, arms: [0.3, 1.5] }); man(370, 240, 0.55, { k: 2 }); paper(0, 0, 420, 330, on(2) ? ['{', '"city": "Pune",', '"temp": 31', '}'] : ['{   }', ':   ,', '1 2 3'], { size: 60, i: 1 });
    }],
    ['Now |both understand it. It does not matter |which language they speak.', () => {
      man(-330, 240, 0.6, { k: 1, mouth: 'laugh', arms: [2.3, 2.3] }); man(330, 240, 0.6, { k: 2, mouth: 'laugh', arms: [2.3, 2.3] }); paper(0, 0, 300, 230, ['"temp": 31'], { size: 54 }); V(-150, -200, 50, 1); V(150, -200, 50, 1); P('Java', -330, -190, 2); P('Python', 330, -190, 2);
    }],
  ], ['The |list is JSON. A |name with a value is a field. |Two languages can be Java and JavaScript.', [
    ['📃', 'Small list', 'JSON document'], ['🏷️', 'Name and value', '"temp": 31'], ['🌍', 'Two languages', 'Any two programs'],
  ]]),

  'endpoints-and-resources': story('day', [
    ['A resource is like |a house. It has |an address.', () => { house(60, 220, 2, { col: ORG }); burst(60, 40, 1, 260); P('Main Street 5', 60, -250, 2, { size: 50 }); man(-330, 240, 0.5, { k: 1 }); }],
    ['The endpoint is the address |and what you do there: |visit the house, or |paint it.', () => {
      house(140, 220, 1.8, { col: on(3) ? TEA : ORG }); P('Main Street 5', 140, -215); man(M(2, -380, -160, 1.2), 245, 0.5, { k: 1, walk: on(2) && b(2, 1.2) < 1 }); if (on(1)) N('+', -250, -190, 100, GLD, 1); P(on(3) ? 'paint' : on(2) ? 'visit' : 'do what?', -370, -190, 1, { size: 46, col: GRN }); if (on(3)) E('🖌️', 330, 0, 130, { i: 3 });
    }],
  ], ['The |house is a resource. The |address is the path. |What you do there is the method. Method plus path is the endpoint.', [
    ['🏠', 'House', 'Resource: a user'], ['📍', 'Address', 'Path: /users/5'], ['🖌️', 'What you do', 'Method: GET, PUT'],
  ]]),

  'query-and-path-params': story('room', [
    ['|Go to shelf 7. That is |one exact place.', () => {
      each(4, (j) => { box(-430 + j * 225, -120, 190, 340, 10, j === 2 && on(1) ? '#6B5320' : '#3A2A5A', j === 2 && on(1) ? GLD : '#8A5F42', 8); books(-415 + j * 225, 20, 4); books(-415 + j * 225, 190, 4); tx(String(j + 5), -335 + j * 225, -165, 60, j === 2 && on(1) ? GLD : WHT); });
      man(M(1, -420, -60, 1.4), 270, 0.42, { k: 1, walk: on(1) && b(1, 1.4) < 1 }); if (on(2)) A(2, 115, -290, 115, -205);
    }],
    ['Show me |only the red ones, |the cheapest first. That is a |wish about the list.', () => {
      const all: Array<[string, number]> = [[RED, 9], [BLU, 4], [RED, 3], [GRN, 7], [RED, 5]]; const red = on(2) ? [2, 4, 0] : [0, 2, 4];
      all.forEach(([col, price], j) => { const keep = red.indexOf(j); const from = -360 + j * 180; const x = keep < 0 ? from : lerp(from, -200 + keep * 200, on(2) ? 1 : b(1)); at(x, 40, () => { parcel(0, 0, 1.25, { col }); tx('₹' + price, 0, 105, 52); }, { a: keep < 0 ? 1 - b(1) : 1 }); });
      P('red', -120, -170, 1, { col: RED, size: 46 }); P('cheap first', 110, -170, 2, { size: 46 }); if (on(3)) burst(0, 40, 3, 300);
    }],
  ], ['|Shelf 7 is a path parameter: which one. |Red and cheap are query parameters: how you want the list.', [
    ['📍', 'Shelf 7', '/shelves/7'], ['🔎', 'Red, cheapest first', '?color=red &sort=price'],
  ]]),

  'api-keys': story('office', [
    ['A gym gives you a |member card. The card |opens the door and counts your visits.', () => {
      man(-300, 240, 0.58, { k: 2, arms: [0.3, on(1) ? 1.5 : 0.3] }); idCard(-130, 40, 1); door(250, 235, M(2, 0, 1), 1.2, '#3A5F8A', 'GYM'); if (on(2)) P('visits: 18', 30, -200, 2);
    }],
    ['It says member 17. But it |does not check your face. |Whoever has the card can come in.', () => {
      man(-300, 240, 0.58, { k: 3, shirt: '#333A55', hat: 'cap', arms: [0.3, 1.5], mouth: on(2) ? 'laugh' : 'flat' }); idCard(-130, 40); door(250, 235, M(2, 0, 1), 1.2, '#3A5F8A', 'GYM'); if (on(1)) { E('🧑', -10, -150, 100, { i: 1 }); X(-10, -150, 60, 1); } if (on(2)) E('😱', 420, -120, 100, { i: 2 });
    }],
  ], ['The |card is the API key. |Counting visits is the usage limit. A |lost card means: make a new key at once, and never put it into your code.', [
    ['💳', 'Member card', 'API key'], ['🔢', 'Counts visits', 'Usage and limits'], ['🚨', 'Lost card', 'Replace the key'],
  ]]),

  'oauth-and-jwt': story('office', [
    ['At a hotel you |show your passport once, at the reception. You get |a key card.', () => {
      man(-300, 240, 0.55, { k: 2, arms: [0.3, 1.4] }); reception(160, 'Reception', true); E('🛂', -140, 40, 110, { i: 1 }); fly(2, 150, 60, -40, -60, () => keyCard(0, 0));
    }],
    ['The card opens |only your room, and |only until Friday.', () => {
      man(-330, 240, 0.55, { k: 2, arms: [0.3, 1.5] }); keyCard(-160, 40); door(90, 235, M(1, 0, 1), 1, GRN, '214'); door(330, 235, 0, 1, '#8A5A3A', '215'); X(330, 110, 60, 1); P('until Friday', -160, -110, 2);
    }],
    ['Your room number is |printed on the card, with a |stamp that nobody can copy.', () => {
      at(0, 0, () => { box(-300, -170, 600, 340, 30, '#F7F3EA', GLD, 10); tx('Room 214', 0, on(1) ? -80 : -20, 80, '#22264A'); if (on(1)) tx('Asha · until Fri', 0, 20, 56, '#22264A'); }); if (on(2)) { at(210, 100, () => { dot(0, 0, 70, null, RED, 10); tx('SIGNED', 0, 0, 36, RED); }, { rot: -0.3 }); burst(210, 100, 2, 180, RED); }
    }],
  ], ['The |reception is the login server. The |key card is the access token. The |stamp is the JWT signature.', [
    ['🛎️', 'Reception', 'Login server (OAuth)'], ['💳', 'Key card', 'Access token'], ['🔏', 'Stamp', 'JWT signature'],
  ]]),

  'rate-limiting': story('warm', [
    ['A free buffet has a sign: |three plates per person, please.', () => {
      desk(150, 110, 560, 140); ['🍕', '🥗', '🍰', '🍜'].forEach((e, j) => E(e, -50 + j * 135, 60, 110)); board(150, -150, 420, 130, on(1) ? ['3 plates per person'] : ['Buffet']); man(-330, 240, 0.58, { k: 1, mouth: 'laugh' });
    }],
    ['|One, |two, |three. All fine.', () => { man(-330, 240, 0.58, { k: 1, mouth: 'laugh', arms: [0.4, 1.4] }); each(3, (j) => { E('🍽️', -90 + j * 210, 40, 170, { i: j + 1 }); if (on(j + 1)) N(j + 1, -90 + j * 210, -110, 90, GRN, j + 1); }); }],
    ['At the |fourth plate the waiter says: |please wait for the next round.', () => {
      man(-280, 240, 0.58, { k: 1, mouth: on(2) ? 'flat' : 'laugh', arms: [0.4, 1.4] }); E('🍽️', -90, 40, 130, { i: 1 }); if (on(2)) X(-90, 40, 80, 2); waiter(230, 240, 0.6, true); say('Next round, please', 180, -130, 2); if (on(2)) clock(420, 150, 60, T * 0.4);
    }],
  ], ['|Three plates is the limit. |Please wait is status 429. The |next round is the Retry-After time.', [
    ['🍽️', 'Three plates', '100 requests per minute'], ['✋', 'Please wait', '429 Too Many Requests'], ['⏰', 'Next round', 'Retry-After header'],
  ]]),

  pagination: story('room', [
    ['Nobody gives you |all 900 pages at once. You read |page by page.', () => {
      man(-330, 240, 0.58, { k: 2, mouth: on(2) ? 'smile' : 'o' }); if (!on(2)) each(12, (j) => paper(120 + wob(j, 6, 2), 200 - j * M(1, 4, 30), 320, 40)); else paper(120, 20, 280, 360, ['page ' + (1 + (Math.floor(T) % 9)), '…', '…'], { size: 60 });
    }],
    ['But if somebody |puts in a new page at the front, page 12 is |suddenly something else.', () => {
      each(5, (j) => { const x = -370 + j * 145 + M(1, 0, 145); paper(x, 30, 130, 190, [String(10 + j + (on(2) ? 1 : 0)), 'ABCDE'[j]], { size: 60, col: 10 + j + (on(2) ? 1 : 0) === 12 ? GLD : undefined }); }); fly(1, -370, -230, -370, 30, () => paper(0, 0, 130, 190, ['new'], { size: 50, col: RED })); if (on(2)) N('?', -80, -170, 130, GLD, 2);
    }],
    ['A |bookmark stays correct. You just |go on from there.', () => {
      each(5, (j) => paper(-300 + j * 150, 30, 130, 190, ['ABCDE'[j]], { size: 70 })); if (on(1)) { box(-22, -170, 44, 130, 4, RED); burst(0, -110, 1); } if (on(2)) A(2, 60, 200, 330, 200, GRN, 18);
    }],
  ], ['|Page 12 is offset pagination: it can jump. The |bookmark is a cursor: it stays correct.', [
    ['📄', 'Page 12', 'Offset: ?page=12'], ['🔖', 'Bookmark', 'Cursor: ?after=C'],
  ]]),

  versioning: story('day', [
    ['Your shop |moves to a new address. You do |not close the old one on the same day.', () => { shop(-250, 215, 1.4, { t: 'old', col: BLU }); shop(250, 215, 1.4, { t: 'new', col: GRN, i: 1 }); if (on(2)) P('OPEN', -250, -110, 2, { col: GRN }); }],
    ['|Both are open for some time. A |sign says: please come to the new address.', () => {
      shop(-250, 215, 1.4, { t: 'v1', col: BLU }); shop(250, 215, 1.4, { t: 'v2', col: GRN }); P('We are moving →', -250, -120, 2, { size: 40 }); if (on(1)) { crowd(2, -60, 250, 80, 0.34, { k: 1 }); man(M(2, 60, 130), 250, 0.34, { k: 4, walk: on(2) && b(2) < 1 }); }
    }],
    ['When |everybody has moved, you |close the old shop.', () => { shop(-250, 215, 1.4, { t: 'v1', col: '#7A7F99' }); shop(250, 215, 1.4, { t: 'v2', col: GRN }); each(3, (j) => man(M(1, -300, 60, 1.4) + j * 80, 250, 0.36, { k: j + 1, walk: on(1) && b(1, 1.4) < 1 })); if (on(2)) P('CLOSED', -250, -110, 2, { col: RED, size: 46 }); }],
  ], ['The |two shops are version 1 and version 2. The |sign is the deprecation notice. |Closing late is: do not break old clients.', [
    ['🏪', 'Old and new shop', '/v1 and /v2'], ['🪧', 'Sign', 'Deprecation notice'], ['📅', 'Close it later', 'Old clients keep working'],
  ]]),

  idempotency: story('night', [
    ['Set the alarm to 7. Say it |five times: |one alarm at 7.', () => { man(-300, 240, 0.58, { k: 1, mouth: on(1) ? 'talk' : 'smile' }); if (on(1)) say('Alarm at 7!', -230, -100, 1); clock(200, 0, 150, 7); if (on(1)) N('x5', -30, 100, 90, GLD, 1); N('1 alarm', 200, 215, 70, GRN, 2); }],
    ['Add one more alarm. Say it |five times: |five alarms!', () => { man(-340, 240, 0.58, { k: 1, mouth: on(2) ? 'o' : 'talk' }); if (on(1)) say('One more!', -270, -100, 1); each(5, (j) => { if (on(2) && b(2, 1.5, (v) => v) > j / 5) at(-60 + (j % 3) * 190, -60 + Math.floor(j / 3) * 200, () => clock(0, 0, 80, 7), { rot: wob(j, 0.12, 24) }); }); N('5!', 360, 150, 130, RED, 2); }],
  ], ['|Set it to 7 is PUT: safe to repeat. |Add one more is POST: a repeat makes a second one. An |idempotency key makes POST safe too.', [
    ['⏰', 'Set to 7:00', 'PUT: safe to repeat'], ['➕', 'Add one more', 'POST: makes doubles'], ['🎫', 'Same ticket number', 'Idempotency-Key'],
  ]]),

  cors: story('night', [
    ['You are at a |party in house A. You want something |from the fridge in house B.', () => { house(-300, 220, 1.5, { t: 'House A', col: ORG }); house(300, 220, 1.5, { t: 'House B', col: BLU }); man(-60, 245, 0.42, { k: 2, i: 1 }); if (on(2)) { say('Cola?', -50, -20, 2); E('🥤', 300, -130, 100, { i: 2 }); } }],
    ['Your guard first |asks the owner of B: may a |guest of A take something?', () => { house(320, 220, 1.4, { t: 'House B', col: BLU }); man(-380, 245, 0.45, { k: 2 }); man(M(1, -240, -60, 1.2), 245, 0.55, { k: 1, hat: 'cap', shirt: TEA, mouth: 'talk', walk: on(1) && b(1, 1.2) < 1 }); man(150, 245, 0.5, { k: 4 }); if (on(2)) say('A guest of A?', -40, -120, 2, { size: 38 }); }],
    ['Says yes: |fine. |No answer means no.', () => { card(-245, 10, 430, 420, GRN, 1, () => { E('🥤', 0, -30, 170); V(100, 110, 60, 1); }, 'yes, A may'); card(245, 10, 430, 420, RED, 2, () => { E('🥤', 0, -30, 170); X(0, -30, 110, 2); }, 'no answer'); }],
  ], ['The |guard is your browser. The |houses are origins. The |yes is the header Access-Control-Allow-Origin.', [
    ['👮', 'Guard', 'Your browser'], ['🏠', 'House A and B', 'Two origins'], ['👍', 'Yes, A may', 'Access-Control- Allow-Origin'],
  ]]),

  graphql: story('warm', [
    ['REST is a menu with |fixed dishes. For a little of everything you order |three dishes.', () => { each(3, (j) => card(-310 + j * 310, 10, 270, 300, ORG, on(1) ? undefined : 1, () => { E(['🍕', '🥗', '🍰'][j], 0, -20, 150); }, ['Dish 1', 'Dish 2', 'Dish 3'][j])); if (on(2)) N('3 trips', 0, 225, 80, RED, 2); }],
    ['GraphQL is a buffet with |one plate. You take |exactly what you want, in |one walk.', () => {
      desk(120, 90, 700, 100); ['🍕', '🥗', '🍰', '🍜', '🍇'].forEach((e, j) => E(e, -160 + j * 140, 40, 100)); man(-390, 240, 0.52, { k: 1, mouth: 'laugh' }); oval2(0, 220); if (on(1)) burst(0, 220, 1); ['🍕', '🍰', '🍇'].forEach((e, j) => fly(2, -160 + j * 280, 40, -70 + j * 70, 205, () => E(e, 0, 0, 62), { len: 0.8 + j * 0.3 })); N('1 trip', 330, 235, 80, GRN, 3);
    }],
  ], ['|Fixed dishes are REST endpoints. |Your plate is the query. |One walk is one request to one endpoint.', [
    ['🍕', 'Fixed dishes', 'REST endpoints'], ['🍽️', 'Your own plate', 'GraphQL query'], ['1️⃣', 'One walk', 'POST /graphql'],
  ]]),

  grpc: story('office', [
    ['REST is a |letter. Everybody can read it, but it is |long.', () => { paper(0, 0, 520, 380, ['Dear shop,', 'the customer with number 42', 'would like to buy', 'one lamp for 19.99 …'], { size: 44, i: 1 }); man(-400, 240, 0.45, { k: 1 }); if (on(2)) N('long', 380, -180, 80, RED, 2); }],
    ['gRPC is a phone line between two offices with |short codes. Very |fast.', () => {
      man(-360, 240, 0.55, { k: 1, mouth: 'talk' }); man(360, 240, 0.55, { k: 2 }); line(-250, 20, 250, 20, TEA, 10); if (on(1)) run(4, on(2) ? 1.2 : 0.5, (p, i, f) => at(lerp(-240, 240, p), 20, () => { box(-52, -32, 104, 64, 12, TEA); tx(['1:42', '2:19', '3:07', '1:88'][i], 0, 2, 40, '#08302C'); }, { a: f }));
      if (on(2)) E('⚡', 0, -120, 130, { i: 2 });
    }],
    ['But both offices need |the same code book.', () => { [-260, 260].forEach((x) => { man(x - 110, 240, 0.5, { k: x < 0 ? 1 : 2 }); paper(x + 70, 20, 230, 290, ['CODES', '1 = id', '2 = price', '3 = shop'], { size: 46, i: 1, col: TEA }); }); if (on(1)) N('=', 25, 20, 130, GRN, 1); }],
  ], ['The |letter is JSON text. The |short codes are Protobuf bytes. The |code book is the proto file.', [
    ['✉️', 'Letter', 'JSON over HTTP'], ['⚡', 'Short codes', 'Protobuf (binary)'], ['📖', 'Code book', '.proto file'],
  ]]),

  webhooks: story('day', [
    ['You wait for a parcel. You |look out of the door every five minutes. |Nothing. |Nothing. Nothing.', () => { house(200, 225, 2, { col: ORG }); man(-60 + (on(1) ? Math.sin(T * 1.5) * 30 : 0), 245, 0.5, { k: 1, mouth: on(2) ? 'flat' : 'smile', look: [-1, 0] }); clock(-370, -150, 80, T * 0.8); N('0', -330, 40, 110, RED, 2); N('0', -220, 40, 110, RED, 3); }],
    ['Better: the driver |rings the bell |when the parcel is there. You can |relax until then.', () => { house(200, 225, 2, { col: ORG }); E('🚚', M(1, -650, -300, 0.9), 190, 170, { flip: true }); man(-60, 245, 0.5, { k: 5, hat: 'cap', shirt: ORG, i: 1, arms: [0.3, 1.8] }); if (on(1)) E('🔔', 60, -60, 100, { i: 1, rot: wob(0, 0.3, 20) }); if (on(2)) parcel(-150, 190, 0.8, { i: 2 }); if (on(3)) E('😌', 330, -190, 120, { i: 3 }); }],
  ], ['|Looking again and again is polling. The |bell is a webhook: the other server calls your URL. |Your door is the callback URL.', [
    ['👀', 'Look every 5 minutes', 'Polling'], ['🔔', 'Driver rings', 'Webhook'], ['🚪', 'Your door', 'Callback URL'],
  ]]),

  'openapi-docs': story('office', [
    ['A house has |a building plan. It shows |every door and every pipe.', () => { plan(120); if (on(2)) { P('door', -30, 150, 2); P('pipe', 300, -100, 2, { col: BLU }); } man(-370, 240, 0.52, { k: 1, arms: [0.3, 1.5] }); burst(120, 0, 1, 260); }],
    ['The |electrician, the |painter and the |buyer all use the same plan. Nobody must ask.', () => { at(0, -110, () => plan(0), { s: 0.62 }); ([['⚡', GLD], ['🖌️', TEA], ['🤝', VIO]] as const).forEach(([e, col], j) => { man(-300 + j * 300, 255, 0.45, { k: j + 1, i: j + 1, shirt: col, hat: j ? undefined : 'helmet' }); E(e, -210 + j * 300, 110, 80, { i: j + 1 }); }); }],
  ], ['The |plan is the OpenAPI file. The |people are frontend, testers and other teams. From the plan, |tools can make docs and client code.', [
    ['📐', 'Building plan', 'openapi.yaml'], ['👷', 'All use it', 'Frontend, testers, partners'], ['🛠️', 'Tools read it', 'Swagger UI, client code'],
  ]]),
};

function board(x: number, y: number, w: number, h: number, lines: string[]) {
  paper(x, y, w, h, lines, { bg: '#1E4A3A', ink: '#F2FFF6', col: '#A8703E', size: 50 });
}
function light(lit: number) {
  line(60, 60, 60, 250, '#444A66', 24); box(-15, -260, 150, 340, 34, '#1A1C2A', '#444A66', 8);
  [RED, GLD, GRN].forEach((col, j) => dot(60, -205 + j * 105, 42, lit === j ? col : '#33384F'));
}
function idCard(x: number, y: number, i?: number) {
  card(x, y, 190, 120, GLD, i, () => { box(-95, -60, 190, 120, 20, '#F7F3EA'); face(-50, 5, 0.32, { k: 2 }); tx('No. 17', 40, 5, 40, '#22264A', 100); });
}
function keyCard(x: number, y: number) {
  at(x, y, () => { box(-85, -54, 170, 108, 16, GLD, '#FFF3C9', 6); tx('214', 10, 4, 60, '#22264A'); box(-85, -30, 26, 60, 0, '#8A5A1A'); });
}
function oval2(x: number, y: number) {
  at(x, y, () => { bar(0, 0, 0.1, 0); box(-150, -40, 300, 80, 40, '#F7F3EA', '#AEB9E0', 8); });
}
function plan(x: number) {
  at(x, 0, () => { box(-280, -210, 560, 420, 12, '#1E4F9A', '#BFE0FF', 8); box(-220, -150, 440, 300, 0, null, WHT, 8); line(0, -150, 0, 40, WHT, 8); line(-220, 40, 0, 40, WHT, 8); line(-190, 150, -110, 150, '#1E4F9A', 14); line(-190, 150, -150, 90, WHT, 6); line(110, -150, 110, 150, '#7CCBFF', 8); line(110, 40, 220, 40, '#7CCBFF', 8); });
}
