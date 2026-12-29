import { scene, type Anim } from '../stage';

export const microservices: Record<string, Anim[]> = {
  'monolith-vs-microservices': [
    scene('The distributed monolith, in numbers', 280, (s) => {
      s.node('u', 45, 65, 'Click', 'user', { tone: 'blue', w: 74 });
      const names = ['Order', 'Customer', 'Price', 'Stock', 'Tax'];
      names.forEach((n, i) => s.node(`s${i}`, [140, 240, 340, 340, 240][i], [65, 65, 65, 190, 190][i], n, 'server', { s: '99.9%', w: 84 }));
      s.link('u>s0', 's0>s1', 's1>s2', 's2>s3', 's3>s4');
      s.text('t', 100, 190, '', { fs: 13 });
      s.step('One click runs through five services, one after the other. Each one is up for 99.9 percent of the time.', 'u>s0', 's0>s1', 's1>s2', 's2>s3', 's3>s4');
      s.step('Together it is 0.999 to the power of 5, so 99.5 percent. Five good services give over 3 hours of errors per month.', { t: { t: '99.5% = 3.6 h/month', tone: 'red' }, 's0,s1,s2,s3,s4': 'amber' });
      s.step('Latency adds up as well. And the slow one percent of each service hits nearly five percent of all clicks.', { t: { t: 'p99 adds up', tone: 'red' } }, 's3>s4 slow !red');
      s.step('To add one field, all five teams must change and release in the right order. That is a distributed monolith.', { 's0,s1,s2,s3,s4': 'red|release 1..5' });
      s.step('Merge what always changes together. Price and tax become one module, and customer data comes by events as a local copy.', { s4: 'hide', 's3-s4': 'hide', s2: 'green||Price + Tax', s1: 'gray|sends events', 's1-s2': 'hide' }, 's1>s0 events !violet *3');
      s.link('s0>s2');
      s.step('Now a click needs only three services, in parallel where possible. Test for a good split: a normal feature changes one service.', 's0>s2 !green | s0>s3 !green', { 's0,s3': 'green|independent', t: { t: 'one feature, one deploy', tone: 'green' } });
    }),
  ],

  'service-boundaries': [
    scene('One word, three meanings', 300, (s) => {
      s.node('big', 210, 60, 'Product', 'box', { s: '87 columns, 5 teams', tone: 'red', w: 150 });
      s.zone('z0', 10, 130, 126, 150, 'Catalog', { tone: 'blue', o: 0 });
      s.zone('z1', 147, 130, 126, 150, 'Warehouse', { tone: 'orange', o: 0 });
      s.zone('z2', 284, 130, 126, 150, 'Billing', { tone: 'violet', o: 0 });
      s.step('One shared product class. Marketing needs photos, the warehouse needs weight, and billing needs the tax class.');
      s.node('p0', 73, 205, 'Article', undefined, { s: 'title, photos', w: 108, tone: 'blue' });
      s.node('p1', 210, 205, 'Stock item', undefined, { s: 'weight, shelf', w: 108, tone: 'orange' });
      s.node('p2', 347, 205, 'Position', undefined, { s: 'price, tax', w: 108, tone: 'violet' });
      s.step('Ask the people of each team what a product is. When the answers differ, you found a border: a bounded context.', { 'z0,z1,z2': 'show' }, 'big>p0 | big>p1 | big>p2', { big: 'gray|only the id' });
      s.step('Each context has its own model. They share only the product id, and not a class or a table.');
      s.step('Second test: what must be correct at the same moment? Order total and order lines, yes. They are one aggregate, one transaction.', { p2: 'green|1 transaction' });
      s.step('Order and stock can differ for two seconds. So the border may go between them, and an event connects them.', 'p2>p1 OrderPaid !green');
      s.step('An old system with strange names? Put an anti-corruption layer in between. It translates, so the bad model does not enter yours.', { big: 'orange|old ERP' }, 'big>p1 KZ_ART_7 !red', { p1: 'orange|translator' });
      s.step('Third test: look at the Git history. Files that always change together belong to one service.', { 'p0,p1,p2': 'green' });
    }),
  ],

  'api-gateway': [
    scene('Token at the edge, rights in the service', 280, (s) => {
      s.node('u', 48, 70, 'Asha', 'user', { s: 'user 7', tone: 'blue', w: 78 });
      s.node('g', 170, 70, 'Gateway', 'door', { s: 'JWT ok?', tone: 'amber', w: 98 });
      s.node('o', 340, 70, 'Orders', 'server', { s: '-', tone: 'green', w: 116 });
      s.node('x', 60, 215, 'Pod inside', 'server', { s: 'hacked', tone: 'gray', w: 100 });
      s.link('u-g', 'g-o', 'x-o~');
      s.step('The gateway checks signature, issuer and expiry. Bad tokens never reach a service.', 'u>g JWT', { g: 'green|valid' }, 'g>o user 7 !green');
      s.step('Asha asks for order 99. The token is valid, but the order belongs to Ravi. The gateway cannot know this.', 'u>g GET /orders/99', 'g>o user 7', { o: 'red|returns it!' });
      s.step('This hole is called BOLA, number one in the OWASP API list. The service must ask: does this order belong to user 7?', { o: 'green|owner = 7 ?' }, 'o>g 404 !green');
      s.step('Many services trust a header like X-User-Id. A hacked pod inside the cluster can simply send this header.', { x: 'red' }, 'x>o X-User-Id: 1 !red', { o: 'red|admin?!' });
      s.step('So the service checks a signed token itself, or accepts only mTLS calls from the gateway. Inside is not safe.', 'x>o !red', 'o>x 401 !green', { o: 'green|verifies JWT' });
      s.step('Best: the gateway changes the outside token into a small internal one, only for this service and 5 minutes long.', { g: 'amber|token exchange' }, 'g>o aud = orders !violet');
    }),
  ],

  'service-discovery': [
    scene('Three seconds of errors at every deploy', 300, (s) => {
      s.node('k', 210, 50, 'Kubernetes', 'gear', { s: 'EndpointSlice: A, B', tone: 'violet', w: 138 });
      s.node('c', 60, 170, 'Client pod', 'server', { s: 'knows A, B', tone: 'blue', w: 104 });
      s.node('a', 345, 130, 'Pod A', 'server', { s: 'ready', tone: 'green', w: 100 });
      s.node('b', 345, 240, 'Pod B', 'server', { s: 'ready', tone: 'green', w: 100 });
      s.link('k-c', 'c-a', 'c-b', 'k-a~');
      s.step('The client side has a list of healthy pods. kube-proxy or a library keeps it up to date.', 'c>a | c>b');
      s.step('A deploy starts and pod A gets the stop signal. At the same time, and not before, the list update starts to travel.', 'k>a SIGTERM !red | k>c remove A !amber', { a: 'red|exits at once' });
      s.step('Pod A is gone, but the client still knows it. For one to three seconds, requests get connection refused.', 'c>a !red *4', { c: 'red|errors' });
      s.step('Fix: a preStop hook waits 5 to 10 seconds. The pod still answers, while the news travels.', { a: 'amber|preStop: 10 s', c: 'blue|knows A, B' }, 'k>c remove A !amber', 'c>a last ones !green', { c: '|knows B', k: '|EndpointSlice: B' });
      s.step('Then graceful shutdown: no new requests, finish the open ones, exit. No error at all.', { a: 'gray|finished' }, 'c>b !green *4');
      s.step('DNS has the same problem in a bigger form. The JVM can cache addresses, so set the TTL to a few seconds and limit the connection age.', { c: 'amber|DNS cache' });
    }),
  ],

  'sync-vs-async': [
    scene('One slow service blocks three others', 300, (s) => {
      s.node('w', 50, 70, 'Web', 'laptop', { tone: 'blue' });
      s.node('o', 165, 70, 'Orders', 'server', { s: 'threads 20/200', load: 10, tone: 'green', w: 108 });
      s.node('p', 345, 40, 'Payment', 'server', { s: '50 ms', tone: 'green', w: 96 });
      s.node('m', 345, 130, 'Mail', 'mail', { s: '50 ms', tone: 'green', w: 96 });
      s.node('q', 165, 230, 'Topic', 'queue', { s: 'OrderPlaced', tone: 'violet', w: 108, o: 0 });
      s.link('w>o', 'o>p', 'o>m');
      s.step('Little\'s law: 200 requests per second times 0.1 seconds means 20 busy threads. All is fine.', 'w>o *5', 'o>p *3 | o>m *3');
      s.step('The mail service becomes slow: 5 seconds. Now 200 times 5 is 1,000 threads. You have only 200.', { m: 'red|5000 ms' }, { o: { tone: 'red', load: 100, s: 'threads 200/200' } }, 'w>o !red *6');
      s.step('Orders is down, although only an e-mail is slow. This is temporal coupling: both must work in the same moment.', { w: 'red' });
      s.link('o>q', 'q>m');
      s.step('Ask: does the user need this answer now? Payment, yes. The e-mail, no. So the order is saved with an event.', { q: 'show', 'o-m': 'hide', o: { tone: 'green', load: 6, s: 'threads 11/200' }, w: 'blue' }, 'w>o', 'o>p !green', 'o>q event');
      s.step('The mail service reads at its own speed. If it is down for an hour, the topic waits. No order is lost.', { m: 'red|down' }, 'o>q *5', { q: '|lag 800' }, { m: 'green|catches up' }, 'q>m *8', { q: '|lag 0' });
      s.step('The price: the user sees a state in between, errors come later, and you must watch the lag. Do not use async where you wait for the reply anyway.');
    }),
  ],

  'rest-vs-grpc': [
    scene('One gRPC connection, one busy pod', 290, (s) => {
      s.node('c', 55, 145, 'Client', 'server', { s: '1 connection', tone: 'blue', w: 96 });
      s.node('l', 190, 145, 'Service (L4)', 'scale', { s: 'ClusterIP', tone: 'amber', w: 110 });
      [50, 145, 240].forEach((y, i) => s.node(`p${i}`, 350, y, `Pod ${i + 1}`, 'server', { s: '0 req/s', load: 2, tone: 'green', w: 96 }));
      s.link('c-l', 'l-p0', 'l-p1', 'l-p2');
      s.step('With HTTP/1.1, a client opens many connections. The L4 service spreads them, so all pods get work.', 'c>l *6', 'l>p0 *2 | l>p1 *2 | l>p2 *2', { 'p0,p1,p2': { s: '300 req/s', load: 33 } });
      s.step('gRPC opens one HTTP/2 connection and keeps it. The L4 service chooses a pod only once, at the start.', 'c>l gRPC', 'l>p0 *6', { p0: { s: '900 req/s', load: 95, tone: 'red' }, 'p1,p2': { s: '0 req/s', load: 2 } });
      s.step('The autoscaler adds pods, but the new ones get nothing. The graph shows one hot pod and many bored ones.');
      s.step('Fix one: a headless service gives all pod addresses, and the client balances every call itself.', { l: 'green|headless DNS' }, 'l>c 3 addresses !violet', 'c>p0 | c>p1 | c>p2', { 'p0,p1,p2': { s: '300 req/s', load: 33, tone: 'green' } });
      s.step('Fix two: an L7 proxy like Envoy understands HTTP/2 and sends each call to another pod.', { l: 'green|Envoy, L7' }, 'c>l *6', 'l>p0 *2 | l>p1 *2 | l>p2 *2');
      s.step('And let the server close old connections after some minutes, so that clients find new pods.');
    }),
  ],

  'kafka-and-rabbitmq': [
    scene('A leader dies: when is a message lost?', 310, (s) => {
      s.node('p', 48, 150, 'Producer', 'server', { s: 'acks=1', tone: 'blue', w: 82 });
      s.node('b1', 210, 50, 'Broker 1', 'db', { s: 'leader: 1 2 3', tone: 'amber', w: 120 });
      s.node('b2', 210, 150, 'Broker 2', 'db', { s: 'copy: 1 2 3', w: 120 });
      s.node('b3', 210, 250, 'Broker 3', 'db', { s: 'copy: 1 2 3', w: 120 });
      s.node('c', 365, 150, 'Consumer', 'server', { s: 'sees 1 2 3', tone: 'green', w: 88 });
      s.link('p>b1', 'b1>b2~', 'b1-b3~', 'b1>c');
      s.step('Three copies of one partition. Producers write to the leader, and the followers copy from it.');
      s.step('With acks=1, the leader confirms message 4 before anybody has copied it.', 'p>b1 4', { b1: '|leader: 1 2 3 4' }, 'b1>p ok !green');
      s.step('The leader dies in this moment. Broker 2 becomes the leader and does not know message 4. It is lost, but the producer got an OK.', { b1: 'down|dead' }, { b2: 'amber|leader: 1 2 3' });
      s.step('With acks=all, the leader waits for all replicas that are in sync. Now one dead broker cannot lose anything.', { b1: 'plain|leader: 1 2 3', b2: 'plain|copy: 1 2 3', p: '|acks=all' }, { b1: { down: false, tone: 'amber' } }, 'p>b1 4', 'b1>b2 4 !violet | b1>b3 4 !violet', { b1: '|leader: 1 2 3 4', 'b2,b3': '|copy: 1 2 3 4' }, 'b1>p ok !green');
      s.step('But "all" means all in sync. If both followers are out, the leader alone is "all". So set min.insync.replicas to 2.', { 'b2,b3': 'red|out of sync' }, 'p>b1 5', 'b1>p NotEnoughReplicas !red');
      s.step('Consumers see only messages that are on all in-sync copies. This limit is the high watermark, and it is why nobody reads a message that disappears later.', { 'b2,b3': 'green|copy: 1 2 3 4', c: 'green|sees 1 2 3 4' }, 'b1>c 4 !green');
    }),
  ],

  'event-driven-architecture': [
    scene('Who knows that the order is stuck?', 300, (s) => {
      s.node('o', 60, 60, 'Orders', 'cart', { tone: 'blue', w: 90 });
      s.node('p', 210, 60, 'Payment', 'card', { tone: 'green', w: 90 });
      s.node('s', 360, 60, 'Stock', 'box', { tone: 'green', w: 90 });
      s.node('d', 360, 235, 'Shipping', 'truck', { tone: 'green', w: 90 });
      s.node('w', 180, 235, 'Workflow', 'gear', { s: 'order 42', tone: 'violet', w: 118, o: 0 });
      s.link('o>p', 'p>s', 's>d');
      s.step('Choreography: each service reacts to the event of the one before. No one is in charge, and it is easy to start.', 'o>p OrderPlaced', 'p>s Paid', 's>d Reserved');
      s.step('A new step goes in without changing the others. That is the strong side: publishers do not know their readers.');
      s.step('Now stock is silent. No event, no error. The customer calls, and four teams look into four logs.', 'o>p', 'p>s Paid', { s: 'red|silent' });
      s.link('w-o', 'w-p', 'w-s', 'w-d');
      s.step('Orchestration: one workflow sends commands and saves the state after each answer.', { w: 'show', 'o-p,p-s,s-d': 'hide', s: 'green' }, 'o>w start', 'w>p charge', 'p>w ok !green', 'w>s reserve');
      s.step('It has a timer. After 30 seconds without an answer, it repeats, or it starts the way back. And one query shows all stuck orders.', { w: 'amber|step 2, waits 30 s' }, 'w>s reserve !amber', 's>w ok !green', 'w>d ship !green', { w: 'green|done' });
      s.step('Rule: orchestrate inside one business process, use events between different areas like analytics or mail.');
    }),
  ],

  'database-per-service': [
    scene('A join over two databases', 300, (s) => {
      s.node('o', 65, 60, 'Orders', 'server', { tone: 'blue', w: 90 });
      s.node('od', 65, 210, 'Orders DB', 'db', { s: '50 orders', tone: 'blue', w: 110 });
      s.node('c', 350, 60, 'Customers', 'server', { tone: 'green', w: 100 });
      s.node('cd', 350, 210, 'Cust. DB', 'db', { tone: 'green', w: 100 });
      s.link('o-od', 'o-c', 'c-cd');
      s.step('The list shows orders with customer names. The two tables are in two databases, so a SQL join is not possible.');
      s.step('Naive: load 50 orders, then call the other service 50 times. This is N+1 over the network: one second or more.', 'od>o 50', 'o>c !red *10', { o: 'red|50 calls' });
      s.step('Better: one bulk call with all ids. Good for pages, but both services must be up.', { o: 'blue' }, 'o>c 50 ids', 'c>o 50 names !green');
      s.link('c>od~');
      s.step('Or keep a small copy. Customers sends an event for each change, and Orders stores only id and name.', 'c>od NameChanged !violet', { od: 'blue|orders + names' });
      s.step('Now it is a local join again: 2 milliseconds, and it works when Customers is down. The name can be some seconds old.', 'od>o join !green', { c: 'down|down' }, { o: 'green|still works' });
      s.step('Never do this: Orders reads the customer table directly. Then no column can change without breaking someone.', { c: 'up' }, 'cd>o SELECT !red', { cd: 'red|hidden coupling' });
      s.step('For reports over everything, stream the changes of all services into a warehouse. Reports do not belong on live databases.', { cd: 'green' }, 'cd>c !violet | od>o !violet');
    }),
  ],

  saga: [
    scene('A saga with a pivot, and a lost isolation', 310, (s) => {
      const st: Array<[string, number, string, string]> = [['a', 60, 'Reserve stock', 'undo: release'], ['b', 160, 'Reserve credit', 'undo: free'], ['c', 265, 'Charge card', 'pivot'], ['d', 365, 'Ship', 'retry only']];
      st.forEach(([id, x, t, sub]) => s.node(id, x, 145, t, undefined, { s: sub, w: 94, h: 52, ...(id === 'c' ? { tone: 'amber' } : {}) }));
      s.link('a>b', 'b>c', 'c>d');
      s.table('t', 85, 225, [70, 90, 90], ['saga', 'step', 'state'], [['42', '-', 'STARTED']], { name: 'saga state (own table)' });
      s.node('x', 60, 45, 'Other user', 'user', { s: 'sees stock 0', w: 104, tone: 'blue', o: 0 });
      s.step('The order of the steps is the design. First all steps that can be undone, then the one that decides, then steps that only need patience.');
      s.step('Each step is a local transaction. After each one, the state is saved, so a crash can continue here.', { a: 'green' }, 'a>b', { b: 'green', t0: { c: ['42', '2 credit', 'RUNNING'] } });
      s.step('The card is refused. The saga goes backwards: free the credit, release the stock. Compensation is a new action, not a rollback.', 'b>c', { c: 'red|refused' }, 'c>b undo !red', { b: 'gray|freed' }, 'b>a undo !red', { a: 'gray|released', t0: { c: ['42', '1 stock', 'UNDOING'], tone: 'red' } });
      s.step('But for two seconds the stock was reserved. Another user saw "sold out" and left. Sagas have no isolation.', { x: 'show' }, 'a>x 0 left !red');
      s.step('Countermeasure: a visible PENDING state. The shop shows "reserved, maybe free soon", and nobody makes decisions on it.', { x: 'green|sees: pending', a: 'amber|PENDING' });
      s.step('After the pivot there is no way back. Shipping fails? Then repeat until it works, or a person helps. Do not refund by automatic.', { 'a,b,c': 'green', x: 'hide', t0: { c: ['42', '4 ship', 'RETRY 3'], tone: 'amber' }, d: 'amber|retry 3' }, 'c>d again', { d: 'green|sent' });
    }),
  ],

  cqrs: [
    scene('The projection that is 2 seconds late', 300, (s) => {
      s.node('u', 48, 145, 'User', 'user', { tone: 'blue', w: 74 });
      s.node('w', 185, 60, 'Write model', 'db', { s: 'order 42: v3', tone: 'amber', w: 116 });
      s.node('e', 355, 60, 'Changes', 'queue', { s: 'in commit order', tone: 'violet', w: 110 });
      s.node('p', 355, 235, 'Projector', 'gear', { s: 'position 811', w: 110 });
      s.node('r', 185, 235, 'Read model', 'search', { s: 'order 42: v3', tone: 'green', w: 116 });
      s.link('u>w', 'w>e', 'e>p', 'p>r', 'r>u');
      s.step('Writes go to a normalised model with rules. Reads come from a flat copy, made for one screen.', 'u>w', 'r>u !green');
      s.step('The user changes the order. The write model is at version 4 at once. The read model still has version 3.', 'u>w change !red', { w: '|order 42: v4' }, 'w>u v4 !green', 'r>u v3 !red', { r: 'red|order 42: v3' });
      s.step('The answer of the write contains the version. The next read asks for at least version 4, and waits or reads the write model.', 'u>r min v4', 'w>e', 'e>p v4', 'p>r v4 !green', { r: 'green|order 42: v4', p: '|position 812' }, 'r>u v4 !green');
      s.step('The projector saves its position in the same transaction as the rows. After a crash it continues exactly there.', { p: 'down|crashed' }, { p: 'up|position 812' });
      s.step('A new screen? Build a second projection next to the first one, from position zero. When it has caught up, switch over.', 'e>p from 0 !violet *6', { r: 'green|table v2' });
      s.step('Start small: a materialised view or a read replica is already CQRS. Two databases are the last step, not the first.');
    }),
  ],

  'event-sourcing': [
    scene('Append with a version, and snapshots', 310, (s) => {
      s.arr('e', ['+100', '-30', '+50', '-20', '', ''], 70, { size: 54, gap: 8 });
      s.node('a', 80, 190, 'Request A', 'user', { s: 'read v4', tone: 'blue', w: 100 });
      s.node('b', 80, 270, 'Request B', 'user', { s: 'read v4', tone: 'orange', w: 100 });
      s.node('st', 320, 225, 'Balance', 'card', { s: '100', tone: 'green', w: 120 });
      s.link('a-st', 'b-st');
      s.step('The account is not a number. It is a list of facts. The balance is calculated: 100, minus 30, plus 50, minus 20, is 100.', { 'e0,e1,e2,e3': 'green' });
      s.step('Two requests take out 80 at the same time. Both read four events, and both see a balance of 100.', 'st>a 100 | st>b 100');
      s.step('A appends event 5 with the condition: only if the last version is 4. It works.', 'a>e4 -80, v5 !green', { e4: { t: '-80', tone: 'amber' }, st: '|20', a: 'green|saved' });
      s.step('B tries version 5 too. The unique key on stream and version refuses it. B reads again, sees 20, and must say no.', 'b>e4 -80, v5 !red', { b: 'red|conflict' }, { b: 'gray|balance too low' });
      s.step('After 10,000 events, loading is slow. A snapshot every 100 events saves the state, and you read only what comes after it.', { e3: { t: 'S 100', tone: 'violet' }, 'e0,e1,e2': 'dim' });
      s.step('Events live forever, but classes change. An upcaster turns an old event into the new form while reading. Nobody edits the past.', { 'e0,e1,e2': 'show', e0: { t: '+100', tone: 'cyan' } });
      s.step('Personal data must be deletable. Encrypt it with a key per person, and delete the key. This is called crypto-shredding.', { e0: { t: '***', tone: 'red' } });
    }),
  ],

  'circuit-breaker': [
    scene('Window, threshold, half-open', 310, (s) => {
      s.node('o', 60, 65, 'Orders', 'server', { s: '40 threads', tone: 'blue', w: 100 });
      s.node('b', 205, 65, 'CLOSED', 'shield', { s: 'failures 0%', tone: 'green', w: 112 });
      s.node('p', 355, 65, 'Prices', 'server', { s: '40 ms', tone: 'green', w: 96 });
      s.link('o>b', 'b>p');
      s.arr('w', Array(10).fill('ok'), 175, { size: 34, gap: 4, idx: false, tone: 'green' });
      s.text('t', 210, 215, 'last 10 calls', { fs: 12 });
      s.node('f', 205, 268, 'Fallback', 'cache', { s: 'last known price', tone: 'gray', w: 136 });
      s.step('The breaker counts the last calls in a sliding window. Closed means that all calls go through.', 'o>b *4', 'b>p *4');
      s.step('Prices gets slow. No errors yet, only 5 seconds per call. Count slow calls too, otherwise the breaker never sees it.', { p: 'red|5000 ms' }, 'b>p *3', { 'w5,w6,w7': { t: 'slow', tone: 'amber' }, o: 'amber|threads fill up' });
      s.step('More than half of the last calls are bad. The breaker opens, and calls fail in one microsecond, not in 5 seconds.', { 'w4,w8,w9': { t: 'slow', tone: 'red' }, b: 'red|60% bad|OPEN' }, 'o>b *4', { o: 'blue|threads free' });
      s.step('Now the fallback answers: the last known price, clearly marked as old. For a payment there is no good fallback, so say no.', { f: 'green' }, 'b>f *3', 'f>o old price !amber');
      s.step('After 30 seconds, half-open. Only 5 test calls may pass, so the weak service is not hit by everything at once.', { b: 'amber|5 test calls|HALF OPEN', p: 'green|45 ms' }, 'b>p test *3', 'p>b ok !green *3');
      s.step('The tests are good, so it closes. One breaker per target, please. A shared one would block healthy services as well.', { b: 'green|failures 0%|CLOSED', w4: { t: 'ok', tone: 'green' }, 'w5,w6,w7,w8,w9': { t: 'ok', tone: 'green' }, f: 'gray' }, 'o>b *3', 'b>p *3');
    }),
  ],

  'retries-and-timeouts': [
    scene('27 calls for one click', 300, (s) => {
      s.node('u', 45, 60, 'Click', 'user', { s: '1', tone: 'blue', w: 70 });
      s.node('a', 145, 60, 'Gateway', 'door', { s: '3 tries', w: 86 });
      s.node('b', 255, 60, 'Orders', 'server', { s: '3 tries', w: 86 });
      s.node('c', 365, 60, 'Prices', 'server', { s: 'ok', load: 60, tone: 'green', w: 86 });
      s.link('u>a', 'a>b', 'b>c');
      s.arr('t', ['', '', '', '', '', '', '', ''], 180, { size: 40, gap: 6, idx: false });
      s.text('x', 210, 235, 'load on Prices', { fs: 13 });
      s.step('Prices has a short problem of two seconds. That happens every day, and one retry would solve it.', 'u>a', 'a>b', 'b>c', { c: { s: 'error', tone: 'red' } });
      s.step('But every level tries 3 times. One click makes 3 times 3 calls, and with a third level it is 27.', 'a>b *3', 'b>c !red *9', { c: { load: 100, s: '9 to 27 calls' } });
      s.step('So the retries hold the service down, long after the first problem is gone. This is a retry storm, a metastable failure.', { 't0,t1,t2,t3,t4,t5,t6,t7': { t: '9x', tone: 'red' }, x: { t: 'load stays at 9x', tone: 'red' } });
      s.step('Rule one: retry on one level only, near the failing call.', { a: '|no retry', b: 'green|2 tries' });
      s.step('Rule two: a retry budget. Retries may be at most 10 percent of the calls. In a real outage they stop by themselves.', { 't0,t1,t2,t3,t4,t5,t6,t7': { t: '1.1x', tone: 'green' }, x: { t: 'budget: max 1.1x', tone: 'green' }, c: { load: 66, s: 'recovers', tone: 'amber' } });
      s.step('Rule three: jitter. Without it, all clients come back in the same moment.', { 't1,t4,t6': { t: '.', tone: 'plain' }, c: { load: 60, s: 'ok', tone: 'green' } });
      s.step('Rule four: the timeout comes from the p99.9 of the target, plus a little. And the inner timeout is always shorter than the outer one.', { a: '|timeout 1000', b: '|timeout 300' });
    }),
  ],

  'load-balancing': [
    scene('Zones, and what they cost', 310, (s) => {
      s.zone('za', 10, 18, 192, 270, 'Zone A', { tone: 'blue' });
      s.zone('zb', 218, 18, 192, 270, 'Zone B', { tone: 'violet' });
      s.node('ca', 105, 75, 'Orders A', 'server', { s: '600 req/s', tone: 'blue', w: 100 });
      s.node('cb', 315, 75, 'Orders B', 'server', { s: '600 req/s', tone: 'violet', w: 100 });
      s.node('a1', 60, 210, 'Stock 1', 'server', { s: '300', load: 45, tone: 'green', w: 82 });
      s.node('a2', 152, 210, 'Stock 2', 'server', { s: '300', load: 45, tone: 'green', w: 82 });
      s.node('b1', 268, 210, 'Stock 3', 'server', { s: '300', load: 45, tone: 'green', w: 82 });
      s.node('b2', 360, 210, 'Stock 4', 'server', { s: '300', load: 45, tone: 'green', w: 82 });
      s.link('ca-a1', 'ca-a2', 'cb-b1', 'cb-b2', 'ca-b1~', 'cb-a2~');
      s.step('Each caller has a balancer inside, in a library or a sidecar. There is no box in the middle.', 'ca>a1 | cb>b2');
      s.step('Random choice sends half of the calls to the other zone. This adds up to 1 or 2 milliseconds and costs money per gigabyte.', 'ca>b1 !red *3 | cb>a2 !red *3');
      s.step('Zone-aware routing: stay in your own zone while it has enough healthy pods.', { 'ca-b1,cb-a2': 'hide' }, 'ca>a1 !green *2 | ca>a2 !green *2 | cb>b1 !green *2 | cb>b2 !green *2');
      s.step('The trap: pods are not equal over the zones. One of two pods in zone A dies, and the other one gets 600 and falls.', { a1: 'down|dead', a2: { s: '600', load: 98, tone: 'red' } }, 'ca>a2 !red *5');
      s.step('Good balancers calculate it: below about 70 percent healthy pods, a part of the traffic may leave the zone.', { 'ca-b1': 'show', a2: { s: '400', load: 62, tone: 'amber' }, 'b1,b2': { s: '400', load: 62 } }, 'ca>a2 *2 | ca>b1 *1');
      s.step('So spread pods equally with topology rules, and plan that one full zone can fail.', { a1: 'up|300', 'a2,b1,b2': { s: '300', load: 45, tone: 'green' }, 'ca-b1': 'hide' });
    }),
  ],

  docker: [
    scene('Memory limit and the JVM: exit code 137', 310, (s) => {
      s.zone('box', 40, 30, 340, 120, 'cgroup: memory limit 1024 MB', { tone: 'cyan' });
      s.cell('h', 145, 100, 'heap 256', { w: 170, h: 46, tone: 'green' });
      s.cell('m', 265, 100, 'meta', { w: 60, h: 46, tone: 'blue' });
      s.cell('t', 325, 100, 'stacks', { w: 54, h: 46, tone: 'violet', fs: 11 });
      s.node('k', 80, 230, 'Kernel', 'cpu', { s: 'watches limit', tone: 'gray', w: 108 });
      s.node('j', 300, 230, 'JVM flags', 'gear', { s: 'default: 25% heap', tone: 'amber', w: 160 });
      s.step('A container is a normal process with namespaces and cgroups. The kernel limits its memory, here to 1 gigabyte.');
      s.step('The JVM sees this limit, but uses only 25 percent of it for the heap by default. You pay for one gigabyte and use a quarter.', { h: 'amber' });
      s.step('Somebody sets the heap to 100 percent. But a JVM needs more than heap: metaspace, thread stacks, code cache and direct buffers.', { j: 'red|-Xmx1024m', h: { t: 'heap 1024', tone: 'red', w: 240, x: 180 }, m: { x: 332 }, t: { x: 391 } });
      s.step('The sum is over the limit. The kernel kills the process with signal 9. Exit code 137, no Java error, no heap dump.', 'k>h SIGKILL !red', { 'h,m,t': 'red', k: 'red|OOMKilled' });
      s.step('Use 70 to 75 percent for the heap, and leave the rest. Then a real leak gives a Java OutOfMemoryError with a dump.', { j: 'green|MaxRAMPercentage=75', h: { t: 'heap 768', tone: 'green', w: 190, x: 155 }, m: { tone: 'blue', x: 283 }, t: { tone: 'violet', x: 343 }, k: 'gray|watches limit' });
      s.step('CPU limits are different. They do not kill, they pause. With 1 CPU, GC and JIT use up the quota in 20 milliseconds, and the app freezes for the other 80.', { k: 'amber|CPU throttling' });
      s.step('And PID 1 must get the stop signal. With a shell as entry point, Java never hears SIGTERM and is killed after 30 seconds.', 'k>j SIGTERM !amber', { j: 'green|exec java ...' });
    }),
  ],

  kubernetes: [
    scene('A rolling update without one error', 320, (s) => {
      s.node('d', 80, 50, 'Deployment', 'gear', { s: 'surge 1, unavail. 0', tone: 'violet', w: 140 });
      s.node('svc', 320, 50, 'Service', 'scale', { s: 'only ready pods', tone: 'amber', w: 126 });
      const x = [60, 160, 260, 360];
      ['v1', 'v1', 'v1', 'v2'].forEach((v, i) => s.node(`p${i}`, x[i], 185, `Pod ${v}`, 'server', { s: i === 3 ? 'starting' : 'ready', tone: i === 3 ? 'gray' : 'blue', w: 88, o: i === 3 ? 0 : 1 }));
      s.link('svc-p0', 'svc-p1', 'svc-p2');
      s.text('t', 210, 280, 'old and new run together', { fs: 13.5 });
      s.step('Three pods with version 1. The rule: one more pod is allowed, but never one less.', 'svc>p0 | svc>p1 | svc>p2');
      s.step('A new pod starts. It gets no traffic until its readiness probe is OK. A startup probe gives the JVM the time it needs.', { p3: 'show' }, 'd>p3 create');
      s.link('svc-p3');
      s.step('Now it is ready. The service adds it, and only then one old pod gets the stop signal.', { p3: 'green|ready' }, 'svc>p3 !green', 'd>p0 SIGTERM !red', { p0: 'amber|draining' });
      s.step('The new version is broken and never gets ready. The rollout stops by itself. Users still have the three old pods.', { p0: 'blue|ready', p3: 'red|not ready' }, { t: { t: 'progress deadline exceeded', tone: 'red' } });
      s.step('For minutes, both versions run and use the same database. So a migration must fit to both of them. First add, later remove.', { p3: 'green|ready', t: { t: 'schema must fit v1 AND v2', tone: 'amber' } });
      s.step('A node is updated and all its pods must go. A PodDisruptionBudget says: at least two must stay. Kubernetes waits.', { t: { t: 'PDB: minAvailable 2', tone: 'green' }, p1: 'gray|evicted' });
      s.step('Requests decide on which node a pod fits. Limits decide when it is stopped. No request for memory means: first one to be killed.', { t: { t: 'requests = place, limits = stop', tone: 'plain' }, p1: 'blue|ready' });
    }),
  ],

  'service-mesh': [
    scene('Who is calling? mTLS without code', 312, (s) => {
      s.node('a', 60, 75, 'Orders', 'server', { tone: 'blue', w: 86 });
      s.node('pa', 60, 185, 'Proxy', 'shield', { s: 'cert: orders', tone: 'cyan', w: 100 });
      s.node('pb', 340, 185, 'Proxy', 'shield', { s: 'cert: payment', tone: 'cyan', w: 104 });
      s.node('b', 340, 75, 'Payment', 'server', { tone: 'green', w: 86 });
      s.node('cp', 200, 50, 'Control plane', 'gear', { s: 'rules, certs', tone: 'violet', w: 124 });
      s.node('x', 200, 268, 'Hacked pod', 'user', { s: 'cert: blog', tone: 'gray', w: 104 });
      s.link('a-pa', 'pa-pb', 'pb-b', 'x-pb~');
      s.step('Each pod gets a proxy next to it. The app sends plain HTTP, and the proxies speak mutual TLS with each other.', 'a>pa HTTP', 'pa>pb mTLS !cyan', 'pb>b HTTP');
      s.step('The certificate says who the caller is: the service account, not an IP address. It lives one day and is changed automatically.', 'cp>pa cert !violet | cp>pb cert !violet');
      s.step('A rule: only Orders may call POST /charge. The hacked blog pod has a valid certificate, but the wrong name.', { x: 'red' }, 'x>pb POST /charge !red', 'pb>x 403 !green');
      s.step('A canary: 5 percent of the calls go to version 2. This is a rule in the proxy, no deploy and no code.', 'cp>pa 95 / 5 !violet', 'a>pa *4', 'pa>pb *4');
      s.step('The control plane is down? The proxies keep their last rules and certificates, and traffic goes on.', { cp: 'down|down' }, 'a>pa', 'pa>pb !cyan', 'pb>b');
      s.step('The cost: two proxies per call, one to three milliseconds in the p99, and 50 megabytes or more per pod. Ambient mode uses one proxy per node instead.', { cp: 'up|rules, certs', 'pa,pb': 'amber|+1 ms, 50 MB' });
    }),
  ],

  'distributed-tracing': [
    scene('Read a trace like an X-ray', 320, (s) => {
      const bar = (id: string, x: number, w: number, y: number, t: string, tone: 'blue' | 'green' | 'violet' | 'amber' | 'red', o = 1) => s.cell(id, x + w / 2, y, t, { w, h: 30, tone, o });
      bar('g', 20, 380, 45, 'gateway 1200 ms', 'blue');
      bar('o', 40, 345, 90, 'orders 1100 ms', 'green');
      bar('q0', 60, 38, 135, 'sql', 'violet'); bar('q1', 102, 38, 135, 'sql', 'violet'); bar('q2', 144, 38, 135, 'sql', 'violet'); bar('q3', 186, 38, 135, 'sql', 'violet');
      bar('p', 300, 80, 135, 'price', 'amber');
      s.text('gap', 262, 135, '?', { fs: 20, tone: 'red' });
      s.node('c', 90, 245, 'Collector', 'search', { s: 'all spans, 30 s', tone: 'cyan', w: 128 });
      s.node('st', 310, 245, 'Storage', 'disk', { s: '-', tone: 'gray', w: 140 });
      s.link('c>st');
      s.step('Every bar is a span. Same trace id everywhere, and each span knows its parent. The header traceparent carries both.');
      s.step('First pattern: many short equal bars in a row. This is N+1. Forty queries and not one.', { 'q0,q1,q2,q3': 'red' });
      s.step('Second pattern: a gap. The parent works, but no child does. It waits for a connection, a lock or garbage collection.', { 'q0,q1,q2,q3': 'violet', gap: { t: '???', fs: 20 } });
      s.step('Third pattern: calls one after the other that do not need each other. Run them in parallel.', { p: 'red' });
      s.step('Storing everything is too expensive. Head sampling throws the dice at the start, so it misses the rare slow request.', { p: 'amber', st: 'red|1% by chance' }, 'c>st *1');
      s.step('Tail sampling decides at the end: keep all errors, everything over one second, and 1 percent of the rest.', { st: 'green|errors + slow + 1%' }, 'c>st !green *5');
      s.step('For that, all spans of a trace must reach the same collector. So balance by trace id. And give the context to threads and Kafka headers, or the trace breaks.', { c: 'cyan|hash(trace id)' });
    }),
  ],

  'logging-and-monitoring': [
    scene('Alert on the error budget, not on CPU', 320, (s) => {
      s.node('u', 60, 60, 'Users', 'users', { s: '1M req / day', tone: 'blue', w: 108 });
      s.node('a', 210, 60, 'Service', 'server', { s: 'SLO 99.9%', tone: 'green', w: 104 });
      s.node('b', 355, 60, 'On-call', 'bell', { s: 'sleeps', tone: 'gray', w: 92 });
      s.link('u>a', 'a-b');
      s.arr('m', ['', '', '', '', '', '', '', '', '', ''], 165, { size: 34, gap: 4, idx: false, tone: 'green' });
      s.text('t', 210, 205, 'error budget: 43 min / month', { fs: 13.5 });
      s.node('l', 100, 270, 'user_id label', 'chart', { s: '1M time series', tone: 'gray', w: 136 });
      s.node('ex', 310, 270, 'Exemplar', 'eye', { s: 'metric to trace', tone: 'gray', w: 136 });
      s.step('The goal is 99.9 percent. So 0.1 percent may fail. That is the budget: 43 minutes per month, or 30,000 requests.');
      s.step('CPU is at 95 percent, and the old alarm rings at 3 at night. But no user has a problem. Such alarms teach people to ignore alarms.', { b: 'red|CPU 95%!' });
      s.step('Burn rate: how fast do we use the budget? At a rate of 14, two percent of the month is gone in one hour. That is worth a call.', { b: 'gray|sleeps', a: 'red|1.4% errors' }, { 'm9,m8': 'red' }, 'a>b burn 14x !red', { b: 'amber|awake' });
      s.step('A slow leak with rate 1 only makes a ticket for the morning. Use two windows, so the alarm also stops quickly.', { a: 'amber|0.1% errors', b: 'gray|ticket' }, { m7: 'amber' });
      s.step('Never put a user id into a metric label. Every value is a new time series, and Prometheus runs out of memory.', { l: 'red' });
      s.step('Such details belong into logs and traces. An exemplar connects a slow point in the graph with one real trace.', { l: 'gray|not here', ex: 'green' });
      s.step('Metric says that something is wrong, the trace says where, the log says why. All three need the same trace id.', { 'm7,m8,m9': 'green', a: 'green|SLO 99.9%', ex: 'green|same trace id' });
    }),
  ],
};
