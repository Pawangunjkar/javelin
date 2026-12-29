import { scene, type Anim } from '../stage';

export const apis: Record<string, Anim[]> = {
  'what-is-an-api': [
    scene('A small change that breaks clients', 280, (s) => {
      s.node('a', 60, 55, 'Android 3.1', 'phone', { s: 'strict parser', tone: 'blue', w: 104 });
      s.node('b', 60, 145, 'Partner', 'server', { s: 'enum switch', tone: 'blue', w: 104 });
      s.node('c', 60, 235, 'Web', 'laptop', { s: 'tolerant', tone: 'blue', w: 104 });
      s.node('api', 330, 145, 'Orders API', 'server', { s: 'status: NEW, PAID', tone: 'amber', w: 140 });
      s.link('a-api', 'b-api', 'c-api');
      s.step('An API is a contract. The code behind it can change every day, but what clients can see may not.', 'api>a PAID !green | api>b PAID !green | api>c PAID !green');
      s.step('You add a new status, HELD. It looks harmless, because you only added something.', { api: '|status: + HELD' }, 'api>a HELD | api>b HELD | api>c HELD');
      s.step('The Android app crashes, because its enum does not know the value. The partner runs into the default case and ships the order.', { a: 'red|crash', b: 'red|ships it!', c: 'green|shows "unknown"' });
      s.step('So a new enum value in an answer is a breaking change, if you never said that the list can grow.');
      s.step('Everything visible becomes part of the contract: field order, error texts, even the speed. This is Hyrum\'s law.', { api: 'red|all is contract' });
      s.step('Protect yourself: a contract test per consumer runs in your pipeline and fails before the deploy.', { api: 'green|contract tests' }, 'a>api expects | b>api expects | c>api expects', { 'a,b,c': 'green|verified' });
    }),
  ],

  rest: [
    scene('Two users edit the same order', 270, (s) => {
      s.node('a', 55, 65, 'Asha', 'user', { s: 'has v7', tone: 'blue', w: 86 });
      s.node('b', 55, 205, 'Ravi', 'user', { s: 'has v7', tone: 'violet', w: 86 });
      s.node('api', 330, 135, 'Order 42', 'file', { s: 'ETag v7, qty 1', tone: 'amber', w: 132 });
      s.link('a-api', 'b-api');
      s.step('Asha and Ravi both load order 42. The answer has an ETag, a version of the resource.', 'api>a v7 | api>b v7');
      s.step('Asha saves quantity 3. Ravi saves a new address, and the old quantity 1 goes with it.', 'a>api PUT qty 3', { api: '|ETag v8, qty 3' }, 'b>api PUT qty 1 !red', { api: 'red|ETag v9, qty 1' });
      s.step('Asha\'s change is gone, and nobody got an error. This is the lost update.', { a: 'red|change lost' });
      s.step('Now with a condition. If-Match v7 means: only save when it is still version 7.', { api: 'amber|ETag v7, qty 1', a: 'blue|has v7' }, 'a>api PUT If-Match v7 !green', { api: 'green|ETag v8, qty 3' });
      s.step('Ravi sends If-Match v7 too, but the order is at version 8. The server answers 412, precondition failed.', 'b>api PUT If-Match v7', 'api>b 412 !red');
      s.step('Ravi loads version 8, sees the new quantity and saves again. Nothing is lost.', 'api>b v8', 'b>api PUT If-Match v8 !green', { api: 'green|ETag v9, both' });
      s.step('The same ETag saves traffic on reads: If-None-Match gives a 304 without a body.', 'a>api GET v9?', 'api>a 304 !green');
    }),
  ],

  'http-methods': [
    scene('A lost answer: which method may repeat?', 290, (s) => {
      s.node('c', 50, 145, 'Client', 'laptop', { tone: 'blue' });
      s.node('p', 170, 145, 'Proxy', 'router', { s: 'may retry', tone: 'amber', w: 90 });
      s.node('s', 340, 145, 'Server', 'server', { s: 'stock = 10', tone: 'green', w: 118 });
      s.link('c-p', 'p-s');
      s.text('t', 210, 255, 'PUT: set the value', { fs: 14 });
      s.step('PUT sets the stock to 7. The server does it, but the answer gets lost on the way.', 'c>p PUT 7', 'p>s PUT 7', { s: '|stock = 7' }, 's>p 200 !red');
      s.step('The proxy sends it again. The stock is 7 again. PUT is idempotent, so a retry is safe.', 'p>s PUT 7', { s: '|stock = 7' }, 's>p 200 !green', 'p>c 200 !green');
      s.step('Now POST: sell 3 pieces. The answer gets lost too.', { t: { t: 'POST: do something' } }, 'c>p POST sell 3', 'p>s POST sell 3', { s: '|stock = 4' }, 's>p 201 !red');
      s.step('If somebody retries it, 3 more pieces are sold. That is why proxies do not repeat a POST by default.', 'p>s POST sell 3 !red', { s: 'red|stock = 1' });
      s.step('PATCH depends on the body. "Set price to 5" can repeat, "add 1" cannot. The method alone does not tell you.', { t: { t: 'PATCH: it depends', tone: 'amber' } });
      s.step('Safe means that nothing changes. A GET link that deletes something will be called by link scanners and prefetching browsers.', { t: { t: 'GET /delete?id=5 : never', tone: 'red' } }, 'c>p prefetch !red', 'p>s GET !red', { s: 'red|item 5 deleted' });
    }),
  ],

  'status-codes': [
    scene('The status code steers the retry', 300, (s) => {
      s.node('c', 60, 150, 'Client', 'laptop', { s: 'retry logic', tone: 'blue', w: 96 });
      const rows: Array<[string, string, string]> = [['400', '400 / 422', 'fix the request'], ['401', '401', 'new token, once'], ['409', '409 / 412', 'read, then again'], ['429', '429 / 503', 'wait Retry-After'], ['500', '500 / 504', 'only if idempotent']];
      rows.forEach(([id, t, sub], i) => s.node(`n${id}`, 320, 32 + i * 58, t, undefined, { s: sub, w: 160, h: 46 }));
      s.link(...rows.map(([id]) => `c-n${id}`));
      s.step('Machines read the code, not your text. The code tells the client what to do next.');
      s.step('A 400 or 422 will be wrong again tomorrow. Repeating it is only load. The client must change the request.', 'n400>c !red', { n400: 'red' });
      s.step('401 means: I do not know you. Refresh the token and try once. 403 means: I know you, but no. A new token does not help.', 'n401>c', { n401: 'amber' });
      s.step('409 and 412 say that the state is different. Read the new state, decide, and send a new request.', 'n409>c', { n409: 'amber' });
      s.step('429 and 503 are the good ones for a retry. The server says how long to wait, and nothing was done.', 'n429>c !green', { n429: 'green' });
      s.step('500 and 504 are dangerous, because the work may be done. Repeat only an idempotent request, or one with an idempotency key.', 'n500>c !red', { n500: 'red' });
      s.step('The worst answer is 200 with an error in the body. Monitoring is green, caches store it, and no retry works.', { c: 'red|200 + "error"' });
    }),
  ],

  'request-and-response': [
    scene('One request inside Spring Boot', 310, (s) => {
      const n: Array<[string, number, number, string, string]> = [['t', 65, 50, 'Tomcat', 'gives a thread'], ['f', 210, 50, 'Filter chain', 'security'], ['d', 350, 50, 'Dispatcher', 'finds handler'], ['m', 350, 155, 'Converter', 'JSON to object'], ['i', 350, 260, 'Controller', 'your code'], ['db', 210, 260, 'Hikari pool', '10 connections'], ['r', 65, 260, 'Response', 'object to JSON']];
      n.forEach(([id, x, y, t, sub]) => s.node(id, x, y, t, undefined, { s: sub, w: 116, h: 48 }));
      s.link('t>f', 'f>d', 'd>m', 'm>i', 'i>db', 'i>r~');
      s.step('A socket is ready, and Tomcat takes a thread from the pool, 200 by default. With virtual threads it creates a new cheap one.', { t: 'amber' });
      s.step('Security runs in the filter chain, before Spring MVC. An exception here never reaches your ControllerAdvice.', 't>f', { f: 'amber' });
      s.step('The dispatcher finds the method. Then the converter reads the body and Jackson makes an object. A broken JSON becomes a 400 here.', 'f>d', { d: 'amber' }, 'd>m', { m: 'amber' });
      s.step('Validation runs, then your code. It takes one of only 10 database connections. Here most requests wait.', 'm>i', { i: 'amber' }, 'i>db', { db: 'red|wait up to 30 s' });
      s.step('With open-in-view, which is on by default, the connection can stay in use until the JSON is written. Switch it off.', { i: 'red|holds connection' });
      s.step('Jackson writes the object. A lazy list of an entity starts one more query per row here, after your code is finished.', 'i>r', { r: 'red|N+1 queries' });
      s.step('So the time of a request is: wait for a thread, wait for a connection, query, serialise. Measure all four.', { 't,f,d,m,i,db,r': 'green' });
    }),
  ],

  headers: [
    scene('One missing Vary header', 260, (s) => {
      s.node('a', 55, 65, 'Browser EN', 'laptop', { s: 'en, gzip', tone: 'blue', w: 100 });
      s.node('b', 55, 195, 'Browser DE', 'laptop', { s: 'de, br', tone: 'violet', w: 100 });
      s.node('c', 210, 130, 'CDN', 'cache', { s: 'empty', tone: 'amber', w: 110 });
      s.node('o', 355, 130, 'Origin', 'server', { w: 90 });
      s.link('a-c', 'b-c', 'c-o');
      s.step('The server chooses language and compression from the headers of the request.', 'a>c GET /home', 'c>o GET /home', 'o>c English !green', { c: '|/home = English' }, 'c>a English !green');
      s.step('The CDN key is only the path. The German browser asks for the same path and gets the English page.', 'b>c GET /home', 'c>b English !red', { b: 'red|wrong language' });
      s.step('Vary: Accept-Language tells every cache that this header is part of the key.', { c: 'green|/home+en, /home+de', b: 'violet|de, br' }, 'c>o', 'o>c Vary !green', 'c>b German !green');
      s.step('Too much is bad as well. Vary: User-Agent makes thousands of copies, and the hit ratio goes to zero.', { c: 'red|9,000 copies' });
      s.step('Vary: Origin is needed for CORS with several allowed origins. Without it, one site gets the permission of another one.', { c: 'amber|/home + origin' });
      s.step('Headers also have limits. Tomcat and Nginx refuse more than about 8 kilobytes, so big JWTs with many roles fail suddenly.', 'a>c 9 KB token !red', 'c>a 400 / 431 !red');
    }),
  ],

  json: [
    scene('The number that JavaScript cannot hold', 260, (s) => {
      s.node('j', 60, 130, 'Java', 'server', { s: 'long', tone: 'orange', w: 84 });
      s.node('w', 210, 130, 'JSON', 'file', { s: 'id: number', tone: 'amber', w: 104 });
      s.node('b', 355, 130, 'Browser', 'laptop', { s: 'double', tone: 'blue', w: 94 });
      s.link('j>w', 'w>b');
      s.text('x', 210, 40, '9007199254740993', { fs: 17 });
      s.text('y', 210, 225, '', { fs: 15 });
      s.step('A Snowflake id is a 64-bit long. In Java this number is exact, and in the JSON text too.', 'j>w', 'w>b');
      s.step('JavaScript has only doubles. Above 2 to the power of 53 not every integer exists. The last digit changes, with no error.', { b: 'red|...992', y: { t: '9007199254740992', tone: 'red' } });
      s.step('The user clicks, and the browser asks for the wrong order. Send large ids as strings.', { w: 'green|id: "string"', b: 'green|exact text', y: { t: '"9007199254740993"', tone: 'green' } });
      s.step('Money has the same problem. Send minor units as an integer, 1999 cents, or a decimal string, and always the currency.', { x: { t: '19.99 EUR' }, y: { t: '{ minor: 1999, currency: "EUR" }', tone: 'green', fs: 13 } });
      s.step('Null and missing are different. In a PATCH, null means delete the field, and missing means do not touch it.', { x: { t: '{ phone: null }' }, y: { t: 'delete the phone', tone: 'red' } });
      s.step('A Java record cannot see this difference, both are null. Use JsonNullable or read a JsonNode.', { j: 'red|both null', x: { t: '{ }' }, y: { t: 'do not touch the phone', tone: 'green' } });
    }),
  ],

  'endpoints-and-resources': [
    scene('An export that takes 4 minutes', 290, (s) => {
      s.node('c', 55, 70, 'Client', 'laptop', { tone: 'blue' });
      s.node('a', 210, 70, 'API', 'server', { w: 100 });
      s.node('w', 355, 70, 'Worker', 'gear', { s: 'idle', tone: 'violet', w: 92 });
      s.node('j', 210, 220, 'Job 17', 'file', { s: '-', tone: 'amber', w: 130 });
      s.node('f', 355, 220, 'Storage', 'disk', { w: 92 });
      s.link('c-a', 'a-w', 'a-j', 'w-j', 'w-f', 'c-f~');
      s.step('A big export runs for 4 minutes. If the request waits, every proxy on the way cuts it off after 60 seconds.', 'c>a POST /exports', { a: 'red|waiting' }, 'a>c 504 !red');
      s.step('Make the job a resource. The API saves it, puts it into a queue and answers at once: 202 with a Location.', 'c>a POST /exports', { a: 'green|3 ms', j: '|PENDING' }, 'a>w job 17', 'a>c 202 /exports/17 !green');
      s.step('The client asks for the job. The answer has the state, and Retry-After says when to ask again.', { w: '|working', j: '|RUNNING 40%' }, 'c>a GET /exports/17', 'a>c 40%, 10 s');
      s.step('The worker writes the file to object storage and finishes the job.', 'w>f file !violet *4', 'w>j DONE !green', { j: 'green|DONE', w: '|idle' });
      s.step('Now the job contains a signed link that works for 5 minutes. The big file never goes through your API.', 'c>a GET /exports/17', 'a>c link !green', 'c>f GET', 'f>c !violet *5');
      s.step('Because the job is a resource, cancel, retry and history are free: DELETE, POST and a list.', { j: 'green|DELETE = cancel' });
    }),
  ],

  'query-and-path-params': [
    scene('A free filter from the internet', 270, (s) => {
      s.node('c', 60, 70, 'Client', 'laptop', { s: 'sort=?', tone: 'blue', w: 100 });
      s.node('a', 210, 70, 'API', 'server', { s: 'builds SQL', w: 104 });
      s.node('d', 355, 70, 'Postgres', 'db', { s: '80M rows', load: 15, tone: 'violet', w: 96 });
      s.link('c-a', 'a-d');
      s.text('q', 210, 165, 'ORDER BY created_at LIMIT 50', { fs: 14 });
      s.text('t', 210, 215, 'index: 1 ms', { fs: 14, tone: 'green' });
      s.step('Clients may sort and filter as they like. By creation date there is an index, so it is fast.', 'c>a created_at', 'a>d !green');
      s.step('Somebody sorts by comment. No index, so 80 million rows are sorted, for one page of 50.', 'c>a comment', 'a>d !red', { d: { load: 100, tone: 'red' }, q: { t: 'ORDER BY comment LIMIT 50' }, t: { t: 'full sort: 90 s', tone: 'red' } });
      s.step('Worse: a column name cannot be a bind parameter. If you join strings here, it is SQL injection.', 'c>a (SELECT ...) !red', { a: 'red|string concat', q: { t: 'ORDER BY (SELECT ...)', tone: 'red' }, t: { t: 'injection', tone: 'red' } });
      s.step('Use a map of allowed names. The client name points to a real column, and each allowed one has an index.', { a: 'green|allow-list', d: { load: 12, tone: 'violet' }, q: { t: 'newest -> created_at DESC, id', tone: 'green' }, t: { t: 'unknown name: 400', tone: 'green' } });
      s.step('Set hard limits as well: page size at most 100, at most 50 ids in a list, and a statement timeout in the database.', { t: { t: 'limit <= 100, timeout 2 s', tone: 'green' } });
      s.step('And keep secrets and personal data out of the URL. URLs are in access logs, in the browser history and in the Referer header.', { q: { t: '/reset?token=...', tone: 'red' }, t: { t: 'visible in 5 log files', tone: 'red' } });
    }),
  ],

  'api-keys': [
    scene('Store, check and rotate a key', 280, (s) => {
      s.node('c', 60, 70, 'Partner', 'server', { s: 'old key', tone: 'blue', w: 100 });
      s.node('a', 210, 70, 'API', 'door', { w: 90 });
      s.table('k', 110, 165, [76, 90, 84], ['prefix', 'hash', 'state'], [['live_a1', 'sha256 9f..', 'active'], ['', '', '']], { name: 'api_key' });
      s.node('l', 355, 70, 'Git leak', 'search', { tone: 'gray', w: 92 });
      s.link('c-a', 'a-k0');
      s.step('The key is random, 32 bytes, and has a readable prefix. The table stores only the prefix and a hash, never the key.', 'c>a live_a1_x9...');
      s.step('The check: find the row by prefix, hash the rest, compare in constant time.', 'a>k0 find', 'k0>a hash !green', { a: 'green|1 ms' });
      s.step('SHA-256 is enough here. Bcrypt is for weak passwords of people, and it would cost 100 milliseconds on every request.');
      s.step('Rotation without downtime: create a second key, and both work for a while.', { k1: { c: ['live_b7', 'sha256 c2..', 'active'], tone: 'green' } }, 'c>a old | c>a new !green', { c: 'green|new key' });
      s.step('Last used tells you when nobody needs the old key any more. Then revoke it.', { k0: { c: ['live_a1', 'sha256 9f..', 'revoked'], tone: 'red' } });
      s.step('Someone pushes a key to GitHub. Because of the fixed prefix, scanners find it in seconds, and you can revoke it automatically.', { l: 'red|live_b7' }, 'l>a report !red', { k1: { c: ['live_b7', 'sha256 c2..', 'revoked'], tone: 'red' } });
      s.step('A key says which app calls, not which user. For users you need OAuth, and for high risk use mTLS or signed requests.');
    }),
  ],

  'oauth-and-jwt': [
    scene('A stolen refresh token is detected', 300, (s) => {
      s.node('u', 60, 70, 'App', 'phone', { s: 'RT1', tone: 'blue', w: 92 });
      s.node('x', 60, 230, 'Thief', 'user', { s: '-', tone: 'gray', w: 92 });
      s.node('as', 215, 150, 'Auth server', 'lock', { s: 'family: RT1', tone: 'amber', w: 130 });
      s.node('api', 360, 150, 'API', 'server', { s: 'checks JWT', tone: 'green', w: 92 });
      s.link('u-as', 'x-as', 'as-api~');
      s.step('The access token lives 10 minutes, the refresh token 30 days. So the refresh token is what a thief wants.', 'as>u AT + RT1 !green');
      s.step('Rotation: every refresh token works only once. The app uses RT1 and gets RT2.', 'u>as RT1', 'as>u AT + RT2 !green', { u: '|RT2', as: '|family: RT1, RT2' });
      s.step('A thief has copied RT1 earlier, and now tries it.', { x: 'red|has RT1' }, 'x>as RT1 !red');
      s.step('RT1 was already used. The server cannot know who is the real one, so it ends the whole family.', { as: 'red|family revoked' }, 'as>x 400 !red');
      s.step('The user must log in again. That is a small price. Without rotation the thief would stay for 30 days.', { u: 'amber|login again' });
      s.step('The API never asks the auth server. It loads the public keys once and checks the signature itself, in about 50 microseconds.', 'as>api public keys !violet', { api: 'green|JWKS cached' });
      s.step('That is also the weak point: a JWT cannot be taken back. Keep it short, or check a small list of revoked sessions.', { api: 'amber|valid 10 min more' });
    }),
  ],

  'rate-limiting': [
    scene('A client that behaves well under 429', 250, (s) => {
      s.node('c', 60, 70, 'Client', 'server', { s: '50 workers', tone: 'blue', w: 100 });
      s.node('a', 345, 70, 'Partner API', 'door', { s: 'limit 10/s', tone: 'amber', w: 116 });
      s.link('c-a');
      s.arr('w', ['0s', '1s', '2s', '3s', '4s', '5s', '6s'], 175, { size: 46, gap: 6, idx: false });
      s.step('Now you are the client. The partner allows 10 calls per second, and you have 50 workers.', 'c>a *8', 'a>c 429 !red *4', { w0: 'red' });
      s.step('All workers got a 429 at the same time and wait one second. Then all come back together. And again. And again.', { 'w1,w2': 'red' }, 'c>a *8', 'a>c 429 !red *4');
      s.step('Exponential backoff with full jitter: wait a random time between zero and the limit. The calls spread out.', { w3: 'amber', w4: 'amber' }, 'c>a *3', 'a>c 200 !green *3');
      s.step('Better: do not cause the 429. Read RateLimit headers, and put a limiter into the client, shared by all workers.', { c: 'green|limiter 9/s', 'w5,w6': 'green' }, 'c>a *5', 'a>c 200 !green *5');
      s.step('And give each kind of work its own share, so the nightly import cannot take the calls that the checkout needs.', { c: 'green|6 live, 3 batch' });
    }),
  ],

  pagination: [
    scene('OFFSET skips a row, a cursor does not', 330, (s) => {
      const ids = [109, 108, 107, 106, 105, 104];
      s.table('t', 30, 40, [60, 80], ['id', 'time'], ids.map((i) => [i, `10:0${i - 100}`]), { name: 'orders, newest first' });
      s.node('c', 320, 70, 'Client', 'laptop', { s: 'page size 3', tone: 'blue', w: 110 });
      s.text('q', 300, 150, 'LIMIT 3 OFFSET 0', { fs: 13.5 });
      s.text('r', 300, 190, '', { fs: 13.5, tone: 'amber' });
      s.step('Page 1 with OFFSET 0 gives the orders 109, 108 and 107.', { 't0,t1,t2': 'green' }, 't1>c 3 rows !green');
      s.step('Before page 2, the client deletes order 108. All rows below move up by one.', { t1: 'red', r: { t: '108 deleted' } }, { t1: 'dim' });
      s.step('Page 2 is OFFSET 3. The new rows 1 to 3 are 109, 107 and 106. So it starts at 105. Nobody ever sees order 106.', { q: { t: 'LIMIT 3 OFFSET 3' }, 't0,t2': 'plain', t3: 'red', 't4,t5': 'green', r: { t: '106 is skipped', tone: 'red' } });
      s.step('And the database reads all skipped rows. OFFSET one million means reading one million rows to throw them away.', { r: { t: 'offset 1M = 2 seconds', tone: 'red' } });
      s.step('Keyset pagination remembers the last row: give me rows smaller than 107. It does not matter what changed above.', { q: { t: 'WHERE (time, id) < (10:07, 107)', tone: 'green', fs: 12.5 }, t3: 'green', t4: 'green', t5: 'green', r: { t: '106, 105, 104', tone: 'green' } }, 't4>c 3 rows !green');
      s.step('The id is in the key, because two rows can have the same time. With an index on both, every page costs the same.', { r: { t: 'page 1 or 10,000: 1 ms', tone: 'green' } });
      s.step('Send the position as an opaque cursor. You lose jumping to page 57 and the exact total, and most screens do not need them.', { q: { t: '?cursor=eyJ0IjoiMTA6MDQi', tone: 'cyan' } });
    }),
  ],

  versioning: [
    scene('Rename a field while clients are live', 280, (s) => {
      s.node('o', 60, 65, 'Old client', 'phone', { s: 'reads name', tone: 'blue', w: 104 });
      s.node('n', 60, 205, 'New client', 'phone', { s: 'reads fullName', tone: 'green', w: 116 });
      s.node('a', 215, 135, 'API', 'server', { s: 'sends name', tone: 'amber', w: 128 });
      s.node('d', 360, 135, 'Table', 'db', { s: 'name', tone: 'violet', w: 92 });
      s.link('o-a', 'n-a', 'a-d');
      s.step('The field name should become fullName. A simple rename breaks every old client in the same second.', 'a>o fullName !red', { o: 'red|name is null' });
      s.step('Expand: send both fields for a time. Old clients read the old one, new clients read the new one.', { a: '|name + fullName', o: 'blue|reads name' }, 'a>o both !green', 'a>n both !green');
      s.step('In the other direction: accept both. If a client sends only the old one, copy the value.', 'o>a name', 'n>a fullName', 'a>d save');
      s.step('Measure. Log which client still uses the old field, and send the headers Deprecation and Sunset to them.', { o: 'amber|3% of calls' }, 'a>o Sunset: 1 June !amber');
      s.step('Contract: when the usage is zero, remove the old field. This is expand and contract, and it needs no version 2.', { o: 'gray|updated', a: 'green|sends fullName' }, 'a>n !green');
      s.step('A new version is only for a new model. Then translate at the border, so that inside you have only one code path.', { a: '|v1 mapper, v2', o: 'blue|v1' }, 'o>a v1', 'n>a v2', 'a>d one model');
    }),
  ],

  idempotency: [
    scene('Two equal requests in the same millisecond', 300, (s) => {
      s.node('a', 60, 60, 'Pod 1', 'server', { s: 'key K9', tone: 'blue', w: 92 });
      s.node('b', 60, 200, 'Pod 2', 'server', { s: 'key K9', tone: 'orange', w: 92 });
      s.table('k', 175, 95, [56, 90, 74], ['key', 'state', 'answer'], [['', '', '']], { name: 'idempotency_key' });
      s.node('p', 285, 230, 'Payment', 'card', { s: '0 charges', tone: 'violet', w: 110 });
      s.link('a-k0', 'b-k0', 'a-p', 'b-p');
      s.step('A user taps twice, and the two requests land on two pods. Both ask: does the key K9 exist? Both see nothing.', 'a>k0 SELECT | b>k0 SELECT', 'k0>a none | k0>b none');
      s.step('Both charge the card. The check was there, but there was time between the check and the write.', 'a>p charge !red | b>p charge !red', { p: 'red|2 charges' });
      s.step('Again, with INSERT first. The primary key lets only one row in. Pod 1 wins.', { p: 'violet|0 charges' }, 'a>k0 INSERT !green', { k0: { c: ['K9', 'STARTED', '-'], tone: 'amber' }, a: 'green|winner' }, 'b>k0 INSERT !red', { b: 'red|0 rows' });
      s.step('Pod 2 sees STARTED. It answers 409 with Retry-After, or it waits a short time for the result.', 'k0>b STARTED !amber', { b: 'amber|409' });
      s.step('Pod 1 charges once and saves the full answer.', 'a>p charge !green', { p: 'green|1 charge' }, 'a>k0 DONE !green', { k0: { c: ['K9', 'DONE', '201'], tone: 'green' } });
      s.step('The retry gets the stored 201, the same status and the same body. The client cannot see a difference.', 'k0>b 201 !green', { b: 'green|same answer' });
    }),
  ],

  cors: [
    scene('CORS protects the reader, not the server', 290, (s) => {
      s.node('p', 60, 70, 'evil.com', 'globe', { s: 'in your browser', tone: 'red', w: 110 });
      s.node('b', 210, 145, 'Browser', 'laptop', { s: 'has bank cookie', tone: 'blue', w: 118 });
      s.node('a', 355, 145, 'bank API', 'server', { s: 'balance 500', tone: 'green', w: 100 });
      s.node('c', 60, 230, 'curl', 'gear', { s: 'no browser', tone: 'gray', w: 96 });
      s.link('p-b', 'b-a', 'c-a~');
      s.step('A bad page runs in your browser and calls the bank API. This is a simple POST, so the browser really sends it.', 'p>b fetch POST', 'b>a POST !red', { a: 'red|balance 400' });
      s.step('Only the answer is hidden from the page. The damage is already done. CORS does not stop CSRF.', 'a>b 200', 'b>p blocked !amber');
      s.step('SameSite cookies stop it. Lax or Strict means the cookie does not travel with a POST from another site.', { b: '|SameSite=Lax', a: 'green|balance 500' }, 'b>a no cookie', 'a>b 401 !green');
      s.step('With a JSON body or an own header, the browser asks first with OPTIONS. The server must allow origin, method and header.', 'b>a OPTIONS', 'a>b allow? no !red', { p: 'red|request not sent' });
      s.step('The classic hole: the server copies every Origin into the answer and allows credentials. Then any site can read your account.', 'a>b any origin !red', 'b>p balance! !red', { a: 'red|reflects Origin' });
      s.step('And curl does not care at all. CORS is a rule for browsers. Your API still needs real authentication.', 'c>a GET', 'a>c 401 !green', { a: 'green|allow-list + auth' });
    }),
  ],

  graphql: [
    scene('N+1 in resolvers, and the DataLoader', 290, (s) => {
      s.node('c', 55, 70, 'Client', 'phone', { s: '1 query', tone: 'blue', w: 84 });
      s.node('g', 200, 70, 'GraphQL', 'network', { s: 'resolvers', tone: 'violet', w: 110 });
      s.node('d', 350, 70, 'Postgres', 'db', { s: '0 queries', tone: 'amber', w: 108 });
      s.link('c>g', 'g>d');
      s.arr('o', ['o1', 'o2', 'o3', 'o4', 'o5'], 170, { size: 42, gap: 8, idx: false });
      s.text('t', 210, 240, '', { fs: 13.5 });
      s.step('The client wants 5 orders, each one with its customer. One request, one round trip.', 'c>g orders { customer }');
      s.step('The orders resolver runs one query. Then the customer resolver runs once per order. That is 1 plus 5 queries.', 'g>d orders', { d: '|1 query' }, 'g>d !red *5', { d: 'red|6 queries', 'o0,o1,o2,o3,o4': 'red', t: { t: '100 orders = 101 queries', tone: 'red' } });
      s.step('A DataLoader does not run at once. It collects all keys of one level first.', { 'o0,o1,o2,o3,o4': 'amber', d: 'amber|1 query', t: { t: 'keys: 7, 3, 7, 9, 3', tone: 'amber' } });
      s.step('Then one query with IN, and each order gets its customer. Double keys are asked only once.', 'g>d IN (7,3,9) !green', { d: 'green|2 queries', 'o0,o1,o2,o3,o4': 'green', t: { t: '1 + 1 queries', tone: 'green' } });
      s.step('It must live for one request only. A shared loader would show the data of one user to another one.', { g: '|loader per request' });
      s.step('Clients write the queries, so they can also write a bad one: friends of friends of friends. Limit depth and cost before it runs.', 'c>g depth 12 !red', 'g>c refused !red', { t: { t: 'cost 40,000 > 1,000', tone: 'red' } });
      s.step('For your own apps, use persisted queries. The server accepts only known queries by their hash, and GET makes them cacheable.', 'c>g hash 8f2a !green', { t: { t: 'allow-list of queries', tone: 'green' } });
    }),
  ],

  grpc: [
    scene('Deadlines and streams on one connection', 280, (s) => {
      s.node('a', 60, 75, 'Checkout', 'server', { s: 'deadline 500 ms', tone: 'blue', w: 116 });
      s.node('b', 210, 75, 'Orders', 'server', { s: '-', tone: 'amber', w: 110 });
      s.node('c', 355, 75, 'Stock', 'server', { s: '-', tone: 'green', w: 104 });
      s.link('a-b', 'b-c');
      s.zone('z', 30, 150, 360, 100, 'one HTTP/2 connection', { tone: 'cyan' });
      ['s1', 's3', 's5'].forEach((t, i) => s.cell(t, 90 + i * 120, 205, `stream ${t.slice(1)}`, { w: 100, h: 34, tone: 'blue' }));
      s.step('All calls share one TCP connection. Each call is a stream with its own number, so a slow one does not block the others.', 'a>b *4', { s1: 'red' }, 'b>a !green *2');
      s.step('On the TCP level it still blocks: one lost packet stops all streams for a moment. HTTP/3 solves this.', { 's1,s3,s5': 'red' }, { 's1,s3,s5': 'blue' });
      s.step('The caller sets a deadline. After 200 milliseconds in Orders, only 300 are left, and gRPC sends this on to Stock.', 'a>b 500 ms', { b: '|200 ms work' }, 'b>c 300 ms', { c: '|deadline 300 ms' });
      s.step('The time is over. All three stop, because the cancel signal travels down. Nobody works for a client that is gone.', { a: 'red|DEADLINE_EXCEEDED' }, 'a>b cancel !red', 'b>c cancel !red', { 'b,c': 'gray|cancelled' });
      s.step('Without a deadline, a gRPC call waits forever. It is not set by default, so this is the first thing to check in a review.', { a: 'red|no deadline' });
      s.step('In a stream, the receiver gives permission for more bytes. This flow control is real backpressure, if your code respects isReady.', { c: 'green|window 64 KB', b: 'amber|waits', a: 'blue|sender' }, 'c>b +32 KB !cyan', 'b>c data *4');
    }),
  ],

  webhooks: [
    scene('Receive fast, verify, work later', 290, (s) => {
      s.node('p', 60, 75, 'Provider', 'cloud', { s: 'timeout 10 s', tone: 'violet', w: 104 });
      s.node('h', 210, 75, 'Endpoint', 'door', { s: '-', tone: 'blue', w: 110 });
      s.node('q', 210, 220, 'Inbox table', 'db', { s: 'event_id UNIQUE', tone: 'amber', w: 122 });
      s.node('w', 355, 220, 'Worker', 'gear', { tone: 'green', w: 90 });
      s.node('x', 355, 75, 'Attacker', 'user', { tone: 'gray', w: 90 });
      s.link('p-h', 'x-h', 'h>q', 'q>w');
      s.step('The endpoint does all the work before it answers: 12 seconds. The provider gives up and sends the event again.', 'p>h evt 5', { h: 'red|working 12 s' }, 'p>h evt 5 again !red');
      s.step('Better: check the signature, insert the raw event and answer 200. That takes 5 milliseconds.', { h: 'green|5 ms' }, 'p>h evt 5', 'h>q INSERT !green', 'h>p 200 !green');
      s.step('A second delivery hits the unique event id. Answer 200 again, because for the provider it is done.', 'p>h evt 5 again', 'h>q conflict !amber', 'h>p 200 !green');
      s.step('Anyone can call this URL. The signature is an HMAC over the raw bytes and the time. Parse the JSON only after the check.', { x: 'red' }, 'x>h fake: paid! !red', 'h>x 401 !red');
      s.step('The time in the signature stops replays. An old, real event with a valid signature is refused after 5 minutes.', 'x>h old copy !red', 'h>x 401 !red');
      s.step('Events come in the wrong order. "Shipped" can arrive before "paid". So the worker asks the provider API for the current state.', 'q>w shipped', 'w>p GET order !green', { w: 'green|true state' });
      s.step('And some never arrive. A small job compares both sides every night.', { q: 'green|reconciled' });
    }),
  ],

  'openapi-docs': [
    scene('The spec as a gate in the pipeline', 280, (s) => {
      s.node('sp', 60, 70, 'openapi.yaml', 'file', { s: 'reviewed first', tone: 'amber', w: 116 });
      s.node('g', 210, 70, 'Generator', 'gear', { s: 'in the build', w: 108 });
      s.node('sv', 355, 35, 'Server', 'server', { s: 'interface', tone: 'green', w: 92 });
      s.node('cl', 355, 120, 'Clients', 'laptop', { s: 'Java, TS', tone: 'blue', w: 92 });
      s.node('ci', 60, 215, 'CI: diff', 'search', { s: 'old vs new', tone: 'violet', w: 104 });
      s.node('pr', 230, 215, 'Pull request', 'file', { s: '-', w: 122 });
      s.link('sp>g', 'g>sv', 'g>cl', 'sp>ci', 'ci>pr');
      s.step('Design first: the team discusses the YAML before anybody writes code. A change costs a minute here, not a week.');
      s.step('The generator creates a Java interface for the server and a client for each consumer. If the code does not fit, it does not compile.', 'sp>g', 'g>sv !green | g>cl !green');
      s.step('A developer makes a field required in the request. In the code review it looks harmless.', { sp: 'red|+ required: vat' }, 'sp>ci');
      s.step('The diff tool knows that this breaks old clients. The pull request is red, before any client is.', 'ci>pr breaking !red', { pr: 'red|1 breaking change' });
      s.step('They make it optional with a default. Now it is compatible and can be merged.', { sp: 'amber|vat optional' }, 'sp>ci', 'ci>pr ok !green', { pr: 'green|compatible' });
      s.step('One more check: does the running server really do what the spec says? A tool like Schemathesis sends strange inputs that fit the spec.', 'ci>sv odd inputs !violet *5', { sv: 'red|500 on emoji' });
      s.step('Code first is fine for one team. But then save the generated spec in Git, so that the diff can still protect you.', { sv: 'green|interface' });
    }),
  ],
};
