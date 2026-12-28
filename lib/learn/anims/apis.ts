import { scene, type Anim, type Scene } from '../stage';

const http = (code: string) => ({ code, lang: 'http' });

/** Client on the left, server on the right, with room for long packet labels. */
const pair = (s: Scene, y: number, left = 'Client', right = 'API') => {
  s.node('c', 50, y, left, 'laptop', { tone: 'blue' });
  s.node('a', 365, y, right, 'server', { tone: 'violet' });
  s.link('c-a');
};

export const apis: Record<string, Anim[]> = {
  'what-is-an-api': [
    scene('A weather app asks a weather service', 215, (s) => {
      s.node('p', 48, 105, 'Your app', 'phone', { tone: 'blue', w: 80 });
      s.node('a', 205, 105, 'API', 'door', { tone: 'amber' });
      s.zone('z', 268, 14, 144, 190, 'Inside the service', { tone: 'gray' });
      s.node('l', 340, 72, 'Java code', 'gear', { w: 96 });
      s.node('d', 340, 160, 'Database', 'db', { w: 96 });
      s.link('p-a', 'a-l', 'l-d');
      s.step('Your app wants the weather in Pune. The data belongs to another company. You cannot look into their database.');
      s.step('But they offer an API: a list of questions you may ask, and the form of the answers.', { a: 'amber|the menu' });
      s.step('Your app sends a request in the agreed form.', 'p>a Pune?');
      s.step('Inside, the service does its work. It runs code and reads the database. You do not see it, and you do not need to know it.', 'a>l', 'l>d SQL', 'd>l row !green');
      s.step('The answer comes back in the agreed form: 31 degrees, sunny.', 'l>a', 'a>p 31° !green', { p: 'green|31 °C' });
      s.set('l', 'violet||Go code');
      s.set('d', 'violet||New DB');
      s.step('Next year they rewrite everything inside. The API stays the same, so your app does not notice it. That is the power of an API.', 'p>a Pune?', 'a>p 29° !green', { p: 'green|29 °C' });
    }),
  ],

  rest: [
    scene('Resources, verbs, and no memory', 235, (s) => {
      s.node('c', 48, 115, 'Client', 'laptop', { tone: 'blue' });
      s.node('l', 190, 115, 'Balancer', 'scale', { w: 88 });
      s.node('s1', 340, 60, 'Server 1', 'server', { w: 100 });
      s.node('s2', 340, 175, 'Server 2', 'server', { w: 100 });
      s.link('c-l', 'l-s1', 'l-s2');
      s.step('In REST, everything is a thing with an address (a resource): /orders/7 is order number 7.');
      s.step('The verb says what to do with it. GET = give me. The address stays the same for every action.', 'c>l GET /orders/7', 'l>s1', { s1: 'green' });
      s.step('The answer is a representation of the order, usually JSON.', 's1>l JSON !green', 'l>c JSON !green');
      s.set('s1', 'plain');
      s.step('The next request goes to server 2. It does not know what server 1 did before.', 'c>l PUT /orders/7', 'l>s2', { s2: 'amber|who are you?' });
      s.step('So every request must bring everything: who I am (token) and what I want. This is called stateless.', 'c>l PUT + token', 'l>s2 PUT + token', { s2: 'green|OK' });
      s.set('s1', 'down|crashed');
      s.set('s2', 'plain|');
      s.step('Because no server remembers anything, one can crash, or ten new ones can start. Nobody loses their work.', 'c>l GET + token', 'l>s2 GET + token', 's2>l JSON !green', 'l>c JSON !green');
    }),
  ],

  'http-methods': [
    scene('Five verbs, one list of books', 235, (s) => {
      s.node('c', 52, 110, 'Client', 'laptop', { tone: 'blue' });
      s.table('t', 210, 40, [34, 90, 60], ['id', 'title', 'price'], [[1, 'Java Basics', 30], [2, 'SQL', 20]], { name: 'books on the server' });
      s.step('One resource, /books, and five things you can do with it.');
      s.step('GET reads. Nothing changes on the server, so you can repeat it as often as you like.', 'c>t0 GET /books/1', { t0: 'cyan' }, 't0>c 200 !green');
      s.set('t0', 'plain');
      s.row('t2', 210, 40 + 12 + 81, [34, 90, 60], [3, 'Docker', 25], { from: 'c', tone: 'green' });
      s.step('POST creates a new one. The server chooses the id and says where it is: 201 Created, Location: /books/3.');
      s.set('t2', 'plain');
      s.step('PUT replaces the complete book. You send all fields.', 'c>t1 PUT /books/2', { t1: { c: ['2', 'SQL 2nd Ed.', '22'], tone: 'amber' } }, 't1>c 200 !green');
      s.set('t1', 'plain');
      s.step('PATCH changes only the fields you send, here only the price.', 'c>t0 price: 35', { t0: { c: ['1', 'Java Basics', '35'], tone: 'amber' } }, 't0>c 200 !green');
      s.set('t0', 'plain');
      s.step('DELETE removes it. The answer is 204: done, nothing more to say.', 'c>t2 DELETE /books/3', { t2: 'red' }, { t2: 'hide' });
      s.step('Send the DELETE again: the book is still gone. Same result, so DELETE, PUT and GET are idempotent. POST is not: twice means two books.');
    }),
  ],

  'status-codes': [
    scene('Where did the request stop?', 215, (s) => {
      s.node('c', 42, 95, 'Client', 'laptop', { tone: 'blue' });
      s.node('g', 160, 95, 'Login?', 'lock');
      s.node('k', 268, 95, 'Code', 'gear');
      s.node('d', 376, 95, 'DB', 'db');
      s.link('c-g', 'g-k', 'k-d');
      s.text('r', 210, 185, 'The first digit tells you the story', { fs: 15, tone: 'gray' });
      const clean = () => s.setAll(['g', 'k', 'd'], 'plain|');
      s.step('A request passes several stations. The status code tells the client in one number how it ended.');
      s.step('Everything is fine: 200 OK. After creating something new: 201 Created.', 'c>g', 'g>k', 'k>d', 'd>k !green', 'k>g !green', 'g>c 200 !green', { r: { t: '2xx = success', tone: 'green' } });
      s.step('No valid login: stopped at the door. 401 = I do not know you. 403 = I know you, but you may not do this.', 'c>g', { g: 'red' }, 'g>c 401 !red', { r: { t: '4xx = the client made a mistake', tone: 'amber' } });
      clean();
      s.step('Login is fine, but the data is wrong, for example no email: 400 Bad Request.', 'c>g', 'g>k', { k: 'red|email?' }, 'k>g !red', 'g>c 400 !red');
      clean();
      s.step('The data is fine, but order 999 does not exist: 404 Not Found.', 'c>g', 'g>k', 'k>d', { d: 'red|no row' }, 'd>k !red', 'k>g !red', 'g>c 404 !red');
      clean();
      s.step('The client did everything right, but our code has a bug: 500. Repeating the same request usually does not help.', 'c>g', 'g>k', { k: 'down|exception' }, 'k>g !red', 'g>c 500 !red', { r: { t: '5xx = the server has a problem', tone: 'red' } });
      s.set('k', { down: false, tone: 'plain', s: '' });
      s.step('So the first digit says who must act: 4xx → fix your request. 5xx → the server team must fix it, or try again later (503).');
    }),
  ],

  'request-and-response': [
    scene('The parts of a message', 250, (s) => {
      pair(s, 205);
      const part = (id: string, y: number, t: string, tone: 'amber' | 'cyan' | 'green' | 'red') => s.cell(id, 210, y, t, { w: 270, h: 28, tone });
      s.hl = 1;
      part('q1', 24, 'POST /orders', 'amber');
      s.step('A request has three parts. The first line: the method and the path. What do I want, and from what?');
      s.hl = [2, 3];
      part('q2', 58, 'Content-Type: application/json', 'cyan');
      s.step('Then headers: information about the message. "My body is JSON", "here is my token".');
      s.hl = [4, 5];
      part('q3', 92, '{ "item": "Lamp", "qty": 2 }', 'green');
      s.step('After an empty line comes the body: the data itself. A GET normally has no body.');
      s.set('q1', { y: 130 });
      s.set('q2', { y: 130 });
      s.set('q3', { y: 130 });
      s.setAll(['q1', 'q2', 'q3'], { o: 0 });
      s.step('All parts travel together over the connection.', 'c>a POST /orders', { a: 'green|saving' });
      s.set('a', 'violet|');
      s.hl = 7;
      part('p1', 24, '201 Created', 'green');
      s.step('The response has the same three parts. The first line has the status code.');
      s.hl = 8;
      part('p2', 58, 'Location: /orders/71', 'cyan');
      s.step('Headers: where the new order is.');
      s.hl = 10;
      part('p3', 92, '{ "id": 71, "status": "NEW" }', 'green');
      s.step('And a body with the new order.', 'a>c 201 !green', { c: 'green|id 71' });
      s.hl = undefined;
      s.step('One request, one response. Then it is over. HTTP itself remembers nothing.');
    }, http(`POST /orders HTTP/1.1
Host: api.shop.com
Content-Type: application/json

{ "item": "Lamp", "qty": 2 }

HTTP/1.1 201 Created
Location: /orders/71

{ "id": 71, "status": "NEW" }`)),
  ],

  headers: [
    scene('ETag: do not send the same data twice', 170, (s) => {
      pair(s, 90);
      s.hl = [1, 2];
      s.step('Headers are the notes on the envelope. Let us look at two useful ones. The client asks for product 7. "Accept" says which format it wants.', 'c>a GET /products/7');
      s.hl = [4, 5];
      s.step('The answer has a body of 40 KB and a fingerprint of it: ETag "a1".', 'a>c 200 + 40 KB !green', { c: 'blue|has "a1"' });
      s.hl = [8, 9];
      s.step('Later the client needs it again. It asks: "I have version a1. Did it change?"', 'c>a If-None-Match: "a1"');
      s.hl = 11;
      s.step('Nothing changed. The answer is 304 Not Modified, without a body. The client uses its own copy. Fast and cheap.', 'a>c 304, 0 KB !green', { c: 'green|uses "a1"' });
      s.set('a', 'amber|price changed');
      s.hl = [8, 9];
      s.step('Now the price changes on the server, so the fingerprint is new.', 'c>a If-None-Match: "a1"');
      s.hl = [4, 5];
      s.step('This time it does not match. The client gets the new data with a new ETag.', 'a>c 200 + 40 KB !green', { c: 'blue|has "b2"' });
    }, http(`GET /products/7 HTTP/1.1
Accept: application/json

HTTP/1.1 200 OK
ETag: "a1"
Content-Type: application/json

GET /products/7 HTTP/1.1
If-None-Match: "a1"

HTTP/1.1 304 Not Modified`)),
  ],

  json: [
    scene('From a Java object to text and back', 225, (s) => {
      s.node('j', 68, 60, 'Java object', 'box', { tone: 'amber', w: 112, s: 'User(…)' });
      s.node('t', 210, 165, 'JSON text', 'file', { tone: 'green', w: 130, s: 'only text' });
      s.node('w', 352, 60, 'JS object', 'globe', { tone: 'blue', w: 112, s: 'in the browser' });
      s.link('j>t', 't>w');
      s.hl = 1;
      s.step('Your Java server has an object in memory. The browser speaks JavaScript and cannot read Java memory. They need a common language.');
      s.hl = [2, 3, 4, 5, 6, 7];
      s.step('A library like Jackson turns the object into JSON text. This is called serialization.', 'j>t name | j>t age | j>t tags', { t: 'green|{ "name": "Asha" … }' });
      s.hl = 3;
      s.step('JSON is simple: names in double quotes, a colon, and a value. Text is in quotes too.');
      s.hl = [4, 5, 6];
      s.step('Numbers, true, false and null have no quotes. [ ] is a list, { } is an object inside.');
      s.hl = undefined;
      s.step('The text travels over the network. The browser turns it into its own object: JSON.parse. This is deserialization.', 't>w text !green', { w: 'green|user.name' });
      s.step('Any language can do this: Python, Go, Kotlin. That is why nearly every API uses JSON.');
    }, { lang: 'json', code: `// new User("Asha", 28, true, List.of("java", "sql"))
{
  "name": "Asha",
  "age": 28,
  "active": true,
  "tags": ["java", "sql"]
}` }),
  ],

  'endpoints-and-resources': [
    scene('A URL is a path through a tree', 285, (s) => {
      const n = (id: string, x: number, y: number, t: string, w = 80) => s.node(id, x, y, t, undefined, { w, h: 34 });
      n('r', 210, 24, 'api.shop.com', 130);
      n('u', 110, 84, '/users', 80);
      n('p', 320, 84, '/products', 96);
      n('u4', 50, 144, '/4', 60);
      n('u5', 170, 144, '/5', 60);
      n('p1', 320, 144, '/88', 60);
      n('o', 170, 204, '/orders', 80);
      n('o1', 110, 264, '/12', 60);
      n('o2', 230, 264, '/13', 60);
      s.link('r-u', 'r-p', 'u-u4', 'u-u5', 'p-p1', 'u5-o', 'o-o1', 'o-o2');
      s.step('Think of your API as a tree of things. Collections have names in the plural: users, products.');
      s.step('GET /users: the complete collection.', { 'r-u': 'amber', u: 'amber' });
      s.step('GET /users/5: one single user. The id selects it.', { 'u-u5': 'amber', u5: 'amber' });
      s.step('GET /users/5/orders: all orders of this user.', { 'u5-o': 'amber', o: 'amber' });
      s.step('GET /users/5/orders/12: exactly one order.', { 'o-o1': 'amber', o1: 'green' });
      s.setAll(['r-u', 'u-u5', 'u5-o', 'o-o1'], 'gray');
      s.setAll(['u', 'u5', 'o', 'o1'], 'plain');
      s.node('b', 350, 220, '/getUserOrders', undefined, { w: 126, h: 34, tone: 'red' });
      s.step('Not good: /getUserOrders?id=5. The verb is in the URL. In REST the HTTP method is the verb, and the URL contains only nouns.', { b: 'down' });
    }),
  ],

  'query-and-path-params': [
    scene('Which one, and how?', 280, (s) => {
      const y = 30;
      s.cell('h', 72, y, '/products', { w: 92, h: 32, tone: 'blue' });
      const rows = [[1, 'Phone', 900, 'tech'], [2, 'Lamp', 60, 'home'], [3, 'Mouse', 20, 'tech'], [4, 'Desk', 250, 'home'], [5, 'Laptop', 1200, 'tech']];
      s.table('t', 90, 84, [36, 74, 60, 70], ['id', 'name', 'price', 'type'], rows, { name: 'products' });
      const all = rows.map((_, i) => `t${i}`);
      s.step('GET /products: we get all five products.', { [all.join(',')]: 'cyan' });
      s.setAll(all, 'dim plain');
      s.set('t1', 'show green');
      s.cell('id', 142, y, '/2', { w: 42, h: 32, tone: 'amber' });
      s.step('GET /products/2: the 2 is a path parameter. It is part of the address and names exactly ONE thing.');
      s.set('id', 'hide');
      s.set('t1', 'dim plain');
      s.setAll(['t0', 't2', 't4'], 'show green');
      s.cell('q1', 173, y, '?type=tech', { w: 104, h: 32, tone: 'green' });
      s.step('GET /products?type=tech: after the ? come query parameters. They filter the list.');
      s.cell('q2', 289, y, '&sort=price', { w: 120, h: 32, tone: 'green' });
      const pos = (i: number) => 84 + 12 + (i + 1) * 27;
      [2, 0, 4, 1, 3].forEach((row, i) => s.set(`t${row}`, { y: pos(i) }));
      s.step('&sort=price: the next one, connected with &. Now the list is sorted: Mouse, Phone, Laptop.');
      s.cell('q3', 380, y, '&size=2', { w: 56, h: 32, tone: 'green' });
      s.set('t4', 'dim plain');
      s.step('&size=2: only the first two. All query parameters are optional. Without them you get the normal list.');
      s.step('The rule: path = WHICH thing. Query = HOW do I want to see the list (filter, sort, page).');
    }),
  ],

  'api-keys': [
    scene('A key that says which app is calling', 235, (s) => {
      s.node('c', 58, 60, 'Your server', 'server', { tone: 'blue', w: 104, s: 'has the key' });
      s.node('a', 250, 60, 'Maps API', 'door', { tone: 'violet', w: 92 });
      s.node('k', 375, 60, 'Keys', 'key', { w: 70 });
      s.node('x', 58, 180, 'Thief', 'user', { tone: 'red', w: 104 });
      s.link('c-a', 'a-k', 'x-a~');
      s.step('You register at the Maps company and get a key: a long random text, like sk_9fK2…. It belongs to your app.');
      s.step('Your server sends the key in a header with each request.', 'c>a X-API-Key: sk_9f…');
      s.step('The API looks it up: known, active, plan "basic", 420 of 1000 calls used today.', 'a>k who?', 'k>a app 17 !green', { a: 'green|420 / 1000' }, 'a>c 200 + map !green');
      s.set('a', 'violet|');
      s.step('Somebody puts the key into the JavaScript of the web page, or pushes it to GitHub. Now everybody can read it.', 'c>x sk_9f… !red', { x: 'red|has the key' });
      s.step('The thief uses it. The API cannot see the difference, and YOU pay.', 'x>a sk_9f… !red', { a: 'red|1000 / 1000' });
      s.step('So: create a new key, switch your server to it, and disable the old one. This is called rotation.', { k: 'amber|sk_9f… off' }, 'x>a sk_9f… !red', 'a>x 401 !red', { c: 'green|new key' });
      s.set('a', 'violet|');
      s.step('Keep keys only on the server, in environment variables or a secret manager. Never in the browser, in a mobile app or in Git.');
    }),
  ],

  'oauth-and-jwt': [
    scene('Login with Google, without giving away your password', 290, (s) => {
      s.node('u', 60, 60, 'You', 'user', { tone: 'blue', s: 'browser', w: 84 });
      s.node('p', 350, 60, 'Photo app', 'phone', { tone: 'amber', w: 100 });
      s.node('g', 60, 225, 'Google login', 'lock', { tone: 'violet', w: 112 });
      s.node('r', 350, 225, 'Google Drive', 'cloud', { tone: 'cyan', w: 112 });
      s.link('u-p', 'u-g', 'p-g', 'p-r');
      s.step('The photo app wants to read your files in Google Drive. You should NOT give it your Google password.');
      s.step('You click "Continue with Google". The app sends your browser to the Google login page.', 'u>p click', 'p>u go to Google', 'u>g login page');
      s.step('You enter the password only at Google. Google asks: "May this app read your files?" You say yes.', 'u>g password + yes', { g: 'green|OK' });
      s.step('Google sends you back with a short code. It works only once and only for some seconds or minutes.', 'g>u code !green', 'u>p code !green');
      s.set('g', 'violet|');
      s.step('The app exchanges the code for an access token. This happens from server to server, so the browser never sees the token.', 'p>g code + secret', 'g>p token !green', { p: 'green|has token' });
      s.step('With the token, the app can read files. Only read, only files, and only for about one hour.', 'p>r token', 'r>p files !green');
      s.step('This is OAuth 2.0 with the authorization code flow. You can take the permission back at any time. Your password stays with Google.');
    }),
    scene('Inside a JWT: why nobody can change it', 250, (s) => {
      s.cell('h', 72, 40, 'header', { w: 100, h: 44, tone: 'red', s: 'HS256' });
      s.cell('p', 205, 40, 'payload', { w: 140, h: 44, tone: 'violet', s: 'user 5, role USER' });
      s.cell('g', 345, 40, 'signature', { w: 116, h: 44, tone: 'cyan', s: 'x7Kq…' });
      s.node('c', 60, 190, 'Client', 'laptop', { tone: 'blue' });
      s.node('a', 340, 190, 'API', 'server', { tone: 'violet', s: 'has the secret', w: 104 });
      s.link('c-a');
      s.step('A JWT is a text with three parts and dots between them: header.payload.signature.');
      s.step('The payload says who you are and how long the token is valid. It is only encoded, NOT encrypted. Everybody can read it, so never put a password in it.', { p: 'amber' });
      s.step('The signature is calculated from header + payload + a secret. Only the server knows the secret.', 'h>g | p>g', { g: 'green' });
      s.set('p', 'violet');
      s.step('The client sends the token with each request. The API calculates the signature again and compares. Equal? Then it is real. No database needed.', 'c>a Bearer eyJ…', { a: 'green|signature OK' });
      s.set('p', { s: 'user 5, role ADMIN', tone: 'red' });
      s.set('a', 'violet|has the secret');
      s.step('A bad user changes the payload to ADMIN. But without the secret, they cannot make the matching signature.', 'c>a changed token !red', { a: 'red|does not match', g: 'red' }, 'a>c 401 !red');
      s.step('The weak side: a JWT cannot easily be taken back before it expires. So make it short, for example 15 minutes, plus a refresh token.');
    }),
  ],

  'rate-limiting': [
    scene('Reading the limit headers', 235, (s) => {
      pair(s, 60);
      s.zone('z', 90, 120, 240, 60, 'Left in this minute');
      const bar = (n: number) => { for (let i = 0; i < 3; i += 1) s.set(`b${i}`, i < n ? 'show green' : 'dim red'); };
      for (let i = 0; i < 3; i += 1) s.cell(`b${i}`, 150 + i * 60, 158, '1', { w: 46, h: 30, tone: 'green' });
      s.text('t', 210, 212, '12:00:00', { fs: 15, tone: 'gray' });
      s.hl = 1;
      s.step('This API allows 3 requests per minute for each key. A good API tells you in headers how much is left.');
      [2, 1, 0].forEach((left, i) => {
        bar(left);
        s.set('t', { t: `12:00:0${i * 2 + 1}` });
        s.hl = [1, 2, 3];
        s.v = { 'X-RateLimit-Remaining': left };
        s.step(['First request. Two are left.', 'Second request. One is left. A smart client slows down now.', 'Third request. Zero left.'][i], 'c>a GET', 'a>c 200 !green');
      });
      s.set('t', { t: '12:00:07' });
      s.hl = [5, 6];
      s.v = { 'Retry-After': '53 s' };
      s.step('The fourth request is too much: 429 Too Many Requests. Retry-After says: wait 53 seconds.', 'c>a GET', 'a>c 429 !red', { c: 'red|wait' });
      s.step('A bad client repeats immediately, again and again. It gets only more 429 answers and maybe a ban.', 'c>a *4 !red', 'a>c *4 !red');
      s.set('t', { t: '12:01:00' });
      bar(3);
      s.hl = [1, 2, 3];
      s.v = { 'X-RateLimit-Remaining': 2 };
      s.step('A good client waits. In the new minute, the counter is full again and the request works.', { c: 'green|OK' }, 'c>a GET', 'a>c 200 !green', { b2: 'dim red' });
    }, http(`HTTP/1.1 200 OK
X-RateLimit-Limit: 3
X-RateLimit-Remaining: 2

HTTP/1.1 429 Too Many Requests
Retry-After: 53`)),
  ],

  pagination: [
    scene('Why page numbers can show a post twice', 290, (s) => {
      const posts = ['F', 'E', 'D', 'C', 'B', 'A'];
      const y = (i: number) => 52 + i * 32;
      posts.forEach((p, i) => s.cell(p, 90, y(i), `Post ${p}`, { w: 100, h: 28 }));
      s.text('n', 90, 20, 'server: newest first', { fs: 12, tone: 'gray' });
      s.text('m', 310, 20, 'your phone', { fs: 12, tone: 'gray' });
      const show = (id: string, i: number, t: string, tone: 'green' | 'red', from: string) => {
        s.row(id, 250, y(i), [120], [t], { from, tone, h: 28 });
      };
      s.step('A feed with six posts, newest on top. The phone loads 3 posts per page.');
      ['F', 'E', 'D'].forEach((p, i) => { s.set(p, 'green'); show(`x${i}`, i, `Post ${p}`, 'green', p); });
      s.step('Page 1: ?page=1&size=3. We get F, E, D.');
      posts.forEach((p, i) => s.set(p, { y: y(i + 1), tone: 'plain' }));
      s.cell('G', 90, y(0), 'Post G', { w: 100, h: 28, tone: 'amber' });
      s.step('While you read, somebody writes a new post G. Everything moves down by one.');
      ['D', 'C', 'B'].forEach((p, i) => { s.set(p, i === 0 ? 'red' : 'green'); show(`y${i}`, i + 3, `Post ${p}`, i === 0 ? 'red' : 'green', p); });
      s.step('Page 2: ?page=2 skips 3 posts: G, F, E. So it starts with D. You see D twice!');
      s.setAll(['y0', 'y1', 'y2'], 'hide');
      s.setAll(['D', 'C', 'B'], 'plain');
      s.set('D', 'amber');
      s.step('Better: a cursor. The phone says: "The last post I have is D. Give me the next 3 after D."', { x2: 'amber' });
      ['C', 'B', 'A'].forEach((p, i) => { s.set(p, 'green'); show(`z${i}`, i + 3, `Post ${p}`, 'green', p); });
      s.step('?after=D&size=3 gives C, B, A. No doubles, no gaps. It is also fast, because the database jumps directly to D.');
    }),
  ],

  versioning: [
    scene('Change the API without breaking old apps', 250, (s) => {
      s.node('o', 60, 65, 'Old app', 'phone', { tone: 'blue', w: 84 });
      s.node('n', 60, 185, 'New app', 'phone', { tone: 'green', w: 84 });
      s.node('v1', 330, 65, '/v1/users', 'server', { tone: 'violet', w: 130, s: '{ name }' });
      s.link('o-v1');
      s.set('n', { o: 0 });
      s.step('Your API returns { "name": "Asha Rao" }. Thousands of phones have an app that reads "name".', 'o>v1 GET', 'v1>o name !green', { o: 'green|works' });
      s.set('v1', { s: '{ first, last }', tone: 'red' });
      s.step('You want two fields: first and last. If you simply change it, the old app finds no "name" and breaks. You cannot update all phones at once.', 'o>v1 GET', 'v1>o first, last !red', { o: 'down|crash' });
      s.set('v1', { s: '{ name }', tone: 'violet' });
      s.set('o', { down: false, tone: 'blue', s: 'works' });
      s.set('n', { o: 1 });
      s.node('v2', 330, 185, '/v2/users', 'server', { tone: 'green', w: 130, s: '{ first, last }' });
      s.link('n-v2');
      s.step('So you leave v1 as it is and add v2 next to it. New apps use v2.', 'o>v1 v1 | n>v2 v2', 'v1>o name !green | v2>n first, last !green');
      s.set('v2', { s: '{ first, last, city }' });
      s.step('Adding a new optional field (city) is NOT a breaking change. Old readers ignore what they do not know. No v3 is needed.', 'n>v2 v2', 'v2>n + city !green');
      s.set('v1', 'amber|ends on 1 June');
      s.step('Tell people early that v1 will end: in the docs and with a Sunset header. Watch how many still use it.', 'o>v1 v1', 'v1>o Sunset: 1 June');
      s.set('o', 'green||Updated app');
      s.link('o-v2');
      s.set('v1', 'hide');
      s.step('When nobody uses v1 any more, switch it off.', 'o>v2 v2', 'v2>o first, last !green');
    }),
  ],

  idempotency: [
    scene('PUT twice, POST twice', 260, (s) => {
      s.node('c', 52, 120, 'Client', 'laptop', { tone: 'blue' });
      const cw = [44, 90, 60];
      s.table('t', 200, 40, cw, ['id', 'item', 'qty'], [[1, 'Lamp', 1]], { name: 'cart on the server' });
      s.step('The client changes a cart. The connection is bad, so answers can get lost. Then the client repeats the request.');
      s.step('PUT /items/1 {qty: 3}. The server sets 3. But the answer is lost.', 'c>t0 PUT qty=3', { t0: { c: ['1', 'Lamp', '3'], tone: 'amber' } });
      s.step('So the client sends it again. It sets 3 again. The result is still 3. PUT is idempotent: safe to repeat.', 'c>t0 PUT qty=3', { t0: 'green' }, 't0>c 200 !green');
      s.set('t0', 'plain');
      s.row('t1', 200, 40 + 12 + 54, cw, [2, 'Desk', 1], { from: 'c', tone: 'amber' });
      s.step('Now POST /items {Desk}. The server creates a new line. Again the answer is lost.');
      s.row('t2', 200, 40 + 12 + 81, cw, [3, 'Desk', 1], { from: 'c', tone: 'red' });
      s.step('The client repeats the POST, and a second desk appears. POST is not idempotent!', { t1: 'red' });
      s.set('t2', 'hide');
      s.set('t1', 'plain');
      s.node('k', 300, 222, 'Known keys', 'key', { w: 120, tone: 'cyan', s: 'k-77 → line 2' });
      s.step('The solution: the client adds a unique Idempotency-Key. The server remembers it together with the answer.');
      s.step('The repeated POST has the same key k-77. The server knows it, creates nothing, and sends the saved answer.', 'c>k POST, key k-77', { k: 'green' }, 'k>c 201 (saved) !green');
    }),
  ],

  cors: [
    scene('The browser protects the user', 260, (s) => {
      s.zone('z', 8, 12, 176, 236, 'Browser', { tone: 'blue' });
      s.node('p', 96, 80, 'shop.com', 'globe', { tone: 'blue', w: 120, s: 'page + JavaScript' });
      s.node('g', 96, 190, 'CORS check', 'shield', { tone: 'amber', w: 120 });
      s.node('a', 350, 80, 'api.shop.com', 'server', { tone: 'violet', w: 122 });
      s.link('p-g', 'g-a');
      s.step('You open shop.com. Its JavaScript wants data from api.shop.com. Another host is another origin, even if it is the same company.');
      s.step('A simple GET is sent directly. The browser adds: Origin: https://shop.com.', 'p>g GET', 'g>a Origin: shop.com');
      s.step('The server answers, but it says nothing about CORS. The answer arrived, but the browser does not give it to the JavaScript.', 'a>g 200 !red', { g: 'red|blocked' });
      s.step('This is the famous red CORS error in the console. The fix is on the SERVER: allow this origin.', { a: 'green|allows shop.com' });
      s.set('g', 'amber|');
      s.step('Now the answer has Access-Control-Allow-Origin: https://shop.com, and the page may read it.', 'p>g GET', 'g>a Origin: shop.com', 'a>g Allow: shop.com !green', { g: 'green|OK' }, 'g>p data !green');
      s.set('g', 'amber|');
      s.step('For a PUT, a DELETE or JSON data, the browser first asks: "May I?" This is the preflight request with OPTIONS.', 'p>g PUT', 'g>a OPTIONS: PUT ok?', 'a>g Allow: PUT !green');
      s.step('Only after a yes does it send the real request.', 'g>a PUT', 'a>g 200 !green', 'g>p 200 !green', { g: 'green|OK' });
      s.step('Postman and your Java backend have no such check. CORS exists only in browsers. It protects the user, it does not replace a login.');
    }),
  ],

  graphql: [
    scene('Three REST calls or one GraphQL query', 265, (s) => {
      s.node('p', 56, 130, 'Phone', 'phone', { tone: 'blue', w: 100 });
      s.node('u', 350, 40, '/users/5', 'server', { w: 104 });
      s.node('o', 350, 130, '/orders', 'server', { w: 104 });
      s.node('r', 350, 220, '/reviews', 'server', { w: 104 });
      s.link('p-u', 'p-o', 'p-r');
      s.step('A profile page needs the name, the last orders and the number of reviews. With REST, the data is behind three addresses.');
      s.step('Three round trips on a slow mobile network…', 'p>u GET', 'u>p 30 fields !green', 'p>o GET', 'o>p 200 rows !green', 'p>r GET', 'r>p 90 rows !green');
      s.step('…and too much data: 30 user fields, but we need only the name. This is called over-fetching.', { p: 'red|3 calls, 95 KB' });
      s.set('p', 'blue|');
      s.node('g', 212, 130, 'GraphQL', 'network', { tone: 'amber', w: 84 });
      s.setAll(['p-u', 'p-o', 'p-r'], 'hide');
      s.link('p-g', 'g-u', 'g-o', 'g-r');
      s.set('u', '||Users');
      s.set('o', '||Orders');
      s.set('r', '||Reviews');
      s.hl = [1, 2, 3, 4, 5, 6, 7];
      s.step('GraphQL has one address. The phone sends a query that describes exactly the answer it wants.', 'p>g query');
      s.step('For each field, the server calls a small function (a resolver) that gets the data.', 'g>u | g>o | g>r', 'u>g !green | o>g !green | r>g !green');
      s.step('One answer, with the same form as the query, and nothing extra.', 'g>p 1 KB !green', { p: 'green|1 call, 1 KB' });
      s.hl = 4;
      s.step('Be careful: "for each of 50 orders, load the product" can become 50 database queries (the N+1 problem). A DataLoader collects them into one.', 'g>o *5 !red', { o: 'red|N+1' });
    }, { lang: 'graphql', code: `query {
  user(id: 5) {
    name
    orders(last: 3) { id total }
    reviewCount
  }
}` }),
  ],

  grpc: [
    scene('Call a method on another machine', 260, (s) => {
      s.node('f', 210, 40, 'price.proto', 'file', { tone: 'amber', w: 116, s: 'the contract' });
      s.node('c', 70, 185, 'Order service', 'server', { tone: 'blue', w: 122, s: 'Java' });
      s.node('p', 350, 185, 'Price service', 'server', { tone: 'violet', w: 122, s: 'Go' });
      s.link('f>c~', 'f>p~', 'c-p');
      s.hl = [1, 2, 3, 4, 5];
      s.step('gRPC starts with a contract: which methods exist, and which data goes in and out.');
      s.hl = undefined;
      s.step('A tool creates code from it, for Java on the left and Go on the right. You do not write any HTTP code.', 'f>c Java code | f>p Go code');
      s.hl = 2;
      s.step('In Java it looks like a normal method: prices.getPrice(request). In fact it goes over the network.', 'c>p GetPrice(42)', 'p>c 19.99 !green');
      s.set('c', { s: 'binary: 9 bytes' });
      s.step('The data is binary (Protocol Buffers), not text. Field names are not sent, only their numbers. So it is small and fast to read.', 'c>p 08 2A !cyan', 'p>c 09 3D … !cyan');
      s.set('c', { s: 'one connection' });
      s.step('It uses HTTP/2: many calls run at the same time over one connection.', 'c>p !amber *4 | p>c !green *4');
      s.hl = 3;
      s.step('It can also stream: one question, and then many answers over time, like live prices.', 'c>p WatchPrice(42)', 'p>c !green *6');
      s.hl = undefined;
      s.step('Browsers cannot use it directly. So the usual design is: REST or GraphQL for the outside, gRPC between your own services.');
    }, { lang: 'proto', code: `service PriceService {
  rpc GetPrice (PriceRequest) returns (PriceReply);
  rpc WatchPrice (PriceRequest) returns (stream PriceReply);
}
message PriceRequest { int64 product_id = 1; }
message PriceReply   { double price = 1; }` }),
  ],

  webhooks: [
    scene('"Are we there yet?" or "I will call you"', 235, (s) => {
      s.node('y', 62, 70, 'Your shop', 'server', { tone: 'blue', w: 104, s: 'order: open' });
      s.node('p', 350, 70, 'Payment co.', 'card', { tone: 'violet', w: 112, s: 'waiting' });
      s.link('y-p');
      s.step('A customer pays with a bank transfer. It can take minutes or hours. How does your shop learn that the money arrived?');
      s.step('Polling: ask again and again. "Paid?" "No." "Paid?" "No." A thousand useless requests.', 'y>p paid?', 'p>y no !red', 'y>p paid?', 'p>y no !red', 'y>p paid?', 'p>y no !red');
      s.step('Webhook: you give them an address one time. "When something happens, call me here."', 'y>p url: /hooks/pay');
      s.set('p', 'green|paid!');
      s.step('The money arrives. NOW the payment company sends a POST to your address. One call, at the right moment.', 'p>y POST paid !green', { y: 'green|order: paid' }, 'y>p 200 !green');
      s.node('x', 210, 190, 'Attacker', 'user', { tone: 'red', w: 90 });
      s.link('x-y~');
      s.step('But your address is public! Somebody could send a false "paid". So check the signature: it is made with a secret that only you and the payment company know.', 'x>y POST paid !red', { y: 'red|bad signature' }, 'y>x 401 !red');
      s.set('y', 'amber|down for 1 min');
      s.set('x', 'hide');
      s.step('If your server is down, they try again later. So the same event can come twice. Save the event id and skip repeated ones.', 'p>y POST paid !red', { y: 'green|back again' }, 'p>y POST paid !green', 'y>p 200 !green');
    }),
  ],

  'openapi-docs': [
    scene('One file, many uses', 285, (s) => {
      s.node('f', 210, 140, 'openapi.yaml', 'file', { tone: 'amber', w: 124, s: 'the contract' });
      s.hl = [1, 2, 3, 4];
      s.step('One file describes your API: which paths exist, which parameters, which answers. People and programs can read it.');
      const add = (id: string, x: number, y: number, t: string, icon: 'book' | 'box' | 'search' | 'gear', sub: string) => {
        s.node(id, x, y, t, icon, { tone: 'green', w: 124, s: sub });
        s.link(`f>${id}`);
      };
      s.hl = [5, 6, 7, 8];
      add('d', 70, 50, 'Docs page', 'book', 'Swagger UI');
      s.step('From this file, Swagger UI makes a web page. You can read it and try each request with a button.', 'f>d');
      add('c', 350, 50, 'Client code', 'box', 'TypeScript, Java');
      s.step('A generator creates client code. The frontend team does not write the calls by hand, so there are no typing mistakes in field names.', 'f>c');
      add('m', 70, 235, 'Fake server', 'gear', 'mock');
      s.hl = [9, 10, 11, 12, 13];
      s.step('A mock server gives example answers. The frontend can start today, even if the backend is not ready.', 'f>m');
      add('t', 350, 235, 'Tests', 'search', 'contract check');
      s.step('Tests compare the real API with the file. If somebody removes a field, the build fails before a customer notices it.', 'f>t');
      s.hl = undefined;
      s.step('In Spring Boot, the library springdoc-openapi creates this file from your controllers. Then docs and code always match.');
    }, { lang: 'yaml', code: `openapi: 3.1.0
info: { title: Shop API, version: 1.0.0 }
paths:
  /orders/{id}:
    get:
      summary: Get one order
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
      responses:
        '200':
          description: The order
        '404':
          description: Not found` }),
  ],
};
