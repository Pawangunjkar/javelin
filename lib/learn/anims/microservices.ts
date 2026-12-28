import { scene, type Anim } from '../stage';

const yaml = (code: string) => ({ code, lang: 'yaml' });

export const microservices: Record<string, Anim[]> = {
  'monolith-vs-microservices': [
    scene('One bug, two very different days', 290, (s) => {
      s.zone('m', 14, 14, 180, 250, 'Monolith: one process', { tone: 'gray' });
      s.zone('n', 222, 14, 184, 250, 'Microservices', { tone: 'gray' });
      ['Orders', 'Search', 'Reports'].forEach((t, i) => {
        s.node(`a${i}`, 104, 74 + i * 74, t, 'gear', { w: 130, tone: 'blue' });
        s.node(`b${i}`, 314, 74 + i * 74, t, 'server', { w: 130, tone: 'blue' });
      });
      s.step('Left: one program with three modules. Right: the same three parts as separate programs.');
      s.step('The Reports part has a memory leak. It eats more and more RAM.', { a2: 'amber|memory 90%', b2: 'amber|memory 90%' });
      s.step('Left: all modules share one process. When the memory is full, EVERYTHING stops. No orders, no search.', { 'a0,a1,a2': 'down|stopped' });
      s.step('Right: only the Reports program dies. Customers can still search and order.', { b2: 'down|stopped', b0: 'green|works', b1: 'green|works' });
      s.step('The fix. Left: build, test and deploy the whole program again. Right: deploy only Reports.', { 'a0,a1,a2': 'amber|deploying', b2: 'amber|deploying' }, { 'a0,a1,a2': 'up|works', b2: 'up|works' });
      s.link('b0-b1', 'b1-b2');
      s.step('But look at the price on the right: calls between the parts now go over the network. They can be slow, or fail.', 'b0>b1 | b1>b2 !red');
    }),
  ],

  'service-boundaries': [
    scene('One word, three meanings', 285, (s) => {
      s.node('p', 210, 40, 'Product', 'box', { tone: 'amber', w: 116, s: '40 fields' });
      s.step('One big Product class for the whole company. Sales, warehouse and shipping all change it. Every change hurts somebody.');
      s.zone('z1', 6, 110, 130, 165, 'Catalog', { tone: 'blue' });
      s.zone('z2', 145, 110, 130, 165, 'Warehouse', { tone: 'green' });
      s.zone('z3', 284, 110, 130, 165, 'Shipping', { tone: 'violet' });
      s.step('Domain-Driven Design says: look at how people speak. The same word means different things in different departments.');
      const part = (id: string, x: number, y: number, t: string, tone: 'blue' | 'green' | 'violet') => s.cell(id, x, y, t, { w: 108, h: 26, tone });
      part('a1', 71, 160, 'name', 'blue');
      part('a2', 71, 194, 'photos', 'blue');
      part('a3', 71, 228, 'price', 'blue');
      s.step('For the catalog, a product is something nice to show: name, photos, price.', 'p>a1');
      part('b1', 210, 160, 'shelf', 'green');
      part('b2', 210, 194, 'stock', 'green');
      s.step('For the warehouse, it is a thing on a shelf: where is it, and how many?', 'p>b1');
      part('c1', 349, 160, 'weight', 'violet');
      part('c2', 349, 194, 'size', 'violet');
      s.step('For shipping, it is a parcel: weight and size. The price does not matter.', 'p>c1');
      s.set('p', 'hide');
      s.step('Each area gets its own small model. These areas are bounded contexts, and they are good borders for services.');
      s.cell('i1', 71, 260, 'id 42', { w: 70, h: 24, tone: 'amber' });
      s.cell('i2', 210, 260, 'id 42', { w: 70, h: 24, tone: 'amber' });
      s.cell('i3', 349, 260, 'id 42', { w: 70, h: 24, tone: 'amber' });
      s.step('They share only the id. With it, the services can talk about the same product.', 'i1>i2 | i2>i3');
    }),
  ],

  'api-gateway': [
    scene('One screen, one call', 265, (s) => {
      s.node('p', 46, 130, 'Phone', 'phone', { tone: 'blue' });
      s.node('u', 356, 42, 'Users', 'server', { w: 92 });
      s.node('o', 356, 130, 'Orders', 'server', { w: 92 });
      s.node('r', 356, 218, 'Ratings', 'server', { w: 92 });
      s.link('p-u', 'p-o', 'p-r');
      s.step('Without a gateway, the phone must know three addresses, log in three times, and wait for three slow mobile calls.', 'p>u | p>o | p>r', 'u>p !green | o>p !green | r>p !green');
      s.setAll(['p-u', 'p-o', 'p-r'], 'hide');
      s.node('g', 190, 130, 'Gateway', 'door', { tone: 'amber', w: 92 });
      s.link('p-g', 'g-u', 'g-o', 'g-r');
      s.step('With a gateway there is one door. The phone sends one request with its token.', 'p>g GET', { g: 'amber|token OK' });
      s.step('The gateway checks the token once. Then it calls the three services at the same time, inside the fast data center network.', 'g>u | g>o | g>r');
      s.step('It puts the three answers together and sends one small answer to the phone.', 'u>g !green | o>g !green | r>g !green', 'g>p all !green');
      s.set('r', 'down|crashed');
      s.step('Ratings is down? The gateway can still answer with users and orders, and leave the stars empty.', 'g>u | g>o | g>r', 'u>g !green | o>g !green', 'g>p 2 of 3 !green');
      s.set('r', { down: false, tone: 'green', t: 'Ratings v2', s: 'new address' });
      s.step('A service moves or gets split? You change one line in the gateway. The phone app does not notice.', 'p>g GET', 'g>r', 'r>g !green', 'g>p all !green');
    }),
  ],

  'service-discovery': [
    scene('Addresses change all the time', 275, (s) => {
      s.node('r', 210, 42, 'Registry', 'book', { tone: 'amber', w: 128, s: 'phone book' });
      s.node('o', 62, 180, 'Orders', 'server', { tone: 'blue', w: 88 });
      s.node('p1', 340, 130, 'Payment A', 'server', { w: 124, s: '10.0.0.7' });
      s.node('p2', 340, 230, 'Payment B', 'server', { w: 124, s: '10.0.0.9' });
      s.link('r-o', 'r-p1', 'o-p1', 'o-p2');
      s.step('In the cloud, servers start and stop all day, and each time they get a new IP address. You cannot write addresses into a config file.');
      s.step('So each service registers when it starts: "I am payment, at 10.0.0.7." And it repeats this every few seconds.', 'p1>r .7', 'p2>r .9', { r: 'amber|payment: .7, .9' });
      s.step('Orders asks the registry: "Where is payment?" It gets the current list.', 'o>r payment?', 'r>o .7 and .9 !green');
      s.step('Then it calls one of them directly.', 'o>p1 pay', 'p1>o OK !green');
      s.set('p1', 'down|no heartbeat');
      s.step('Payment A crashes. Its heartbeat stops, and the registry removes the address.', { r: 'amber|payment: .9' });
      s.step('The next question gives only the living one. Orders does not need any change.', 'o>r payment?', 'r>o .9 !green', 'o>p2 pay', 'p2>o OK !green');
      s.set('r', '|DNS + Service|Kubernetes');
      s.step('In Kubernetes this is built in: you call http://payment, and Kubernetes sends you to a healthy pod.');
    }),
  ],

  'sync-vs-async': [
    scene('Waiting or not waiting', 300, (s) => {
      s.text('t1', 210, 14, 'Synchronous: a phone call', { fs: 13, tone: 'gray' });
      s.node('o', 52, 66, 'Orders', 'server', { tone: 'blue', w: 84 });
      s.node('p', 210, 66, 'Payment', 'card', { w: 84 });
      s.node('m', 368, 66, 'Mail', 'mail', { w: 84 });
      s.link('o-p', 'p-m');
      s.step('The user clicks "Buy". Orders calls Payment and waits. Payment calls Mail and waits. The times add up.', 'o>p 200 ms', 'p>m 800 ms', 'm>p OK !green', 'p>o OK !green', { o: 'blue|1000 ms' });
      s.set('m', 'down|broken');
      s.step('Mail is broken? Then the whole order fails. A small service stops the most important one.', 'o>p', 'p>m !red', 'p>o 500 !red', { o: 'red|failed' });
      s.text('t2', 210, 150, 'Asynchronous: a message', { fs: 13, tone: 'gray' });
      s.node('o2', 52, 210, 'Orders', 'server', { tone: 'blue', w: 84 });
      s.node('q', 210, 210, 'Broker', 'queue', { tone: 'amber', w: 84 });
      s.node('m2', 368, 210, 'Mail', 'mail', { w: 84 });
      s.link('o2>q', 'q>m2');
      s.step('Now with a message: Orders says "order 7 is paid" to the broker and is finished immediately.', 'o2>q order 7', { o2: 'green|5 ms' });
      s.set('m2', 'down|broken');
      s.step('Mail is broken? The message waits in the broker. The user has already the confirmation.', { q: 'amber|1 waiting' });
      s.step('Mail is back and reads the message. The mail comes a bit later, but nothing is lost.', { m2: 'up|works' }, 'q>m2 order 7', { q: 'amber|empty' });
      s.step('Rule: do you need the answer NOW to continue? Then synchronous. If it can happen a bit later, use a message.');
    }),
  ],

  'rest-vs-grpc': [
    scene('The same data, two sizes', 270, (s) => {
      s.node('a', 60, 66, 'Orders', 'server', { tone: 'blue', w: 84 });
      s.node('b', 360, 66, 'Prices', 'server', { tone: 'violet', w: 84 });
      s.link('a-b');
      s.text('l', 210, 22, 'REST + JSON', { fs: 14, tone: 'amber' });
      s.cell('j', 210, 150, '{"productId":42,"price":19.99}', { w: 260, h: 34, tone: 'amber' });
      s.step('REST sends text. A person can read it. But each message repeats the field names: 30 bytes.', 'a>b GET', 'b>a JSON !green');
      s.step('One after another: request, answer, request, answer. (With HTTP/2, REST can also send several together.)', 'a>b GET', 'b>a JSON !green', 'a>b GET', 'b>a JSON !green');
      s.set('l', { t: 'gRPC + Protocol Buffers', tone: 'cyan' });
      s.cell('g', 116, 212, '08 2A 11 3D…', { w: 96, h: 34, tone: 'cyan' });
      s.step('gRPC sends numbers instead of names: field 1 = 42, field 2 = 19.99. Only 11 bytes for the same data.', 'a>b !cyan', 'b>a !cyan');
      s.step('Many calls share one connection at the same time.', 'a>b *6 !cyan | b>a *6 !green');
      s.step('But open the browser and look at the answer: JSON is clear. The binary data needs a special tool and the .proto file.', { j: 'green', g: 'red' });
      s.step('So most companies use both: REST for the outside world, gRPC between their own services when speed matters.');
    }),
  ],

  'kafka-and-rabbitmq': [
    scene('RabbitMQ: the message is gone after work', 235, (s) => {
      s.node('p', 48, 110, 'Orders', 'server', { tone: 'blue' });
      s.zone('q', 110, 72, 170, 76, 'Queue', { tone: 'amber' });
      s.node('a', 365, 55, 'Worker 1', 'gear', { w: 92 });
      s.node('b', 365, 170, 'Worker 2', 'gear', { w: 92 });
      s.step('RabbitMQ is a post office. Messages wait in a queue until a worker takes them.');
      const slot = (i: number) => 256 - i * 38;
      ['1', '2', '3', '4'].forEach((m, i) => s.cell(`m${m}`, slot(i), 118, m, { w: 32, h: 32, tone: 'amber' }));
      s.step('Orders sends four messages: 1, 2, 3, 4.', 'p>m4');
      s.set('m1', { x: 365, y: 108 });
      s.set('m2', { x: 365, y: 222, h: 24 });
      s.set('m3', { x: slot(0) });
      s.set('m4', { x: slot(1) });
      s.set('m1', { h: 24 });
      s.step('Two workers share the work. Each message goes to ONE of them.');
      s.step('The worker says "done" (ACK), and the message is deleted for ever.', { 'm1,m2': 'green' }, { 'm1,m2': 'hide' });
      s.step('Good for tasks: send a mail, make a PDF. You can route messages in smart ways, give priorities, and repeat failed ones.');
    }),
    scene('Kafka: a diary that many can read', 280, (s) => {
      s.zone('t', 20, 86, 380, 74, 'Topic "orders", partition 0: a log on disk', { tone: 'violet' });
      const x = (i: number) => 60 + i * 52;
      [1, 2, 3, 4].forEach((n, i) => s.cell(`e${i}`, x(i), 130, `o${n}`, { w: 44, h: 36, tone: 'violet' }));
      s.node('p', 370, 34, 'Orders', 'server', { tone: 'blue' });
      s.step('Kafka is a log, like a diary. New messages are written at the end and stay there, for example for 7 days.');
      s.cell('e4', x(4), 130, 'o5', { w: 44, h: 36, tone: 'violet' });
      s.step('Each message has a number: the offset. Order 5 gets the next place at the end.', 'p>e4');
      s.tag('m', x(4), 182, 'mail', { dir: 'up', tone: 'green' });
      s.tag('r', x(1), 182, 'reports', { dir: 'up', tone: 'amber' });
      s.step('Consumers read at their own speed. Each group remembers only its place, like a bookmark. Mail is at the end, reports is still at order 2.');
      s.step('Reading deletes nothing. So both see ALL messages.', { r: { x: x(2) } }, { r: { x: x(3) } }, { r: { x: x(4) }, m: { y: 210 } });
      s.tag('n', x(0), 182, 'fraud', { dir: 'up', tone: 'cyan' });
      s.step('A new service starts today. It can read the diary from the beginning!', { n: { x: x(1) } }, { n: { x: x(2) } });
      s.set('r', { x: x(0) });
      s.set('n', { x: x(3) });
      s.step('There was a bug in reports? Fix it, put the bookmark back to the start, and read everything again.', { r: { x: x(0), y: 182 } });
      s.step('For more speed, a topic has several partitions. The order is guaranteed only inside ONE partition. The same key (for example the customer id) always goes to the same partition.');
    }),
  ],

  'event-driven-architecture': [
    scene('Say what happened, and others react', 270, (s) => {
      s.node('o', 54, 130, 'Orders', 'cart', { tone: 'blue', w: 84 });
      s.node('b', 195, 130, 'Event bus', 'queue', { tone: 'amber', w: 96 });
      s.node('p', 356, 42, 'Payment', 'card', { w: 96 });
      s.node('w', 356, 130, 'Warehouse', 'truck', { w: 100 });
      s.link('o>b', 'b>p', 'b>w');
      s.step('A customer orders. Orders does not call anybody. It only says what happened: "OrderPlaced".', 'o>b placed', { b: 'amber|OrderPlaced' });
      s.step('Everybody who is interested gets the event. Payment takes the money, the warehouse reserves the goods, both at the same time.', 'b>p placed | b>w placed', { p: 'green|charging', w: 'green|reserving' });
      s.step('They also say what happened: "OrderPaid". Orders hears it and changes the status.', 'p>b paid', 'b>o paid !green', { o: 'green|PAID', b: 'amber|OrderPaid' });
      s.node('l', 356, 222, 'Points', 'user', { tone: 'cyan', w: 96 });
      s.link('b>l');
      s.step('Next month there is a new idea: bonus points. The new service just listens to the same event. Nobody changes the Orders code!');
      s.setAll(['p', 'w'], 'plain|');
      s.step('The next order: three services react, and Orders does not even know them. This is called loose coupling.', 'o>b placed', { b: 'amber|OrderPlaced' }, 'b>p placed | b>w placed | b>l placed', { 'p,w,l': 'green|done' });
      s.step('The price: there is no single place where you can read the whole process. You need good names, tracing and documentation.');
    }),
  ],

  'database-per-service': [
    scene('Do not open the neighbour\'s fridge', 290, (s) => {
      s.node('o', 90, 50, 'Orders', 'server', { tone: 'blue', w: 100 });
      s.node('u', 330, 50, 'Users', 'server', { tone: 'violet', w: 100 });
      s.node('d', 210, 200, 'Shared DB', 'db', { tone: 'amber', w: 124, s: 'orders + users' });
      s.link('o-d', 'u-d');
      s.step('Two services, one database. It looks practical: Orders can read the users table with a simple JOIN.', 'o>d JOIN', 'd>o !green');
      s.step('Then the Users team renames a column. Orders crashes, although nobody touched its code.', 'u>d rename', { d: 'red|name → full_name' }, 'o>d JOIN !red', { o: 'down|crashed' });
      s.set('d', 'hide');
      s.set('o', { down: false, tone: 'blue', s: '' });
      s.node('d1', 90, 200, 'Orders DB', 'db', { tone: 'blue', w: 116 });
      s.node('d2', 330, 200, 'Users DB', 'db', { tone: 'violet', w: 116 });
      s.link('o-d1', 'u-d2', 'o-u');
      s.step('So each service gets its own database. Nobody else may open it. The only way in is the API.');
      s.step('Orders needs a name? It asks the Users service.', 'o>u user 5?', 'u>o Asha !green', { o: 'green|Asha' });
      s.step('Or it keeps a small copy. When a name changes, Users sends an event, and Orders updates its copy. Then it works even if Users is down.', 'u>o NameChanged', { d1: 'green|+ names (copy)' });
      s.set('d2', '|MongoDB|Users DB');
      s.step('Another plus: each team can choose the database that fits. The price: no JOIN and no single transaction over both. For that we use sagas.');
    }),
  ],

  saga: [
    scene('Go forward, or undo step by step', 285, (s) => {
      s.node('c', 210, 40, 'Saga manager', 'gear', { tone: 'amber', w: 130, s: 'trip 7' });
      s.node('f', 70, 170, 'Flight', 'cloud', { w: 100, s: 'free' });
      s.node('h', 210, 170, 'Hotel', 'door', { w: 100, s: 'free' });
      s.node('m', 350, 170, 'Car', 'truck', { w: 100, s: 'free' });
      s.link('c-f', 'c-h', 'c-m');
      s.step('A trip has three bookings in three services, with three databases. One big transaction is not possible.');
      s.step('The saga goes step by step. Step 1: book the flight. It is saved immediately.', 'c>f book', { f: 'green|booked' }, 'f>c OK !green');
      s.step('Step 2: book the hotel.', 'c>h book', { h: 'green|booked' }, 'h>c OK !green');
      s.step('Step 3: the car. But there is no car left!', 'c>m book', { m: 'red|no car' }, 'm>c failed !red', { c: 'red|undo!' });
      s.step('Now the saga goes back. For each finished step there is an undo step, in the opposite order. First cancel the hotel…', 'c>h cancel !red', { h: 'gray|cancelled' }, 'h>c OK !green');
      s.step('…then cancel the flight.', 'c>f cancel !red', { f: 'gray|cancelled' }, 'f>c OK !green', { c: 'gray|trip cancelled' });
      s.step('Everything is clean again. The customer saw "booking…" for a moment. This is eventual consistency.');
      s.step('The saga manager saves its progress in a database. If it crashes in the middle, it continues at the right step after the restart.');
    }),
  ],

  cqrs: [
    scene('One side writes, the other side reads', 285, (s) => {
      s.node('a', 60, 80, 'Editor', 'user', { tone: 'blue', w: 84, s: 'writes' });
      s.node('r', 60, 215, 'Visitors', 'users', { tone: 'green', w: 84, s: '1000 x more' });
      s.node('w', 200, 80, 'Commands', 'gear', { tone: 'blue', w: 100, s: 'check the rules' });
      s.node('q', 200, 215, 'Queries', 'search', { tone: 'green', w: 100, s: 'only read' });
      s.node('d', 356, 80, 'Write DB', 'db', { tone: 'blue', w: 108, s: 'clean tables' });
      s.node('v', 356, 215, 'Read DB', 'db', { tone: 'green', w: 108, s: 'ready pages' });
      s.link('a>w', 'w>d', 'd>v~', 'q>v', 'r>q');
      s.step('CQRS cuts an app into two sides. Commands change data. Queries only read. Each side has its own model.');
      s.step('Write side: the editor changes a price. The rules are checked, and it is saved in clean, normalized tables.', 'a>w price 80', 'w>d UPDATE');
      s.step('An event tells the read side. It prepares the data in exactly the form that the page needs, with all JOINs already done.', 'd>v PriceChanged', { v: 'green|price 80' });
      s.step('Read side: thousands of visitors. Each query is one simple, fast read.', 'r>q *5', 'q>v *5', 'v>q *5 !green', 'q>r *5 !green');
      s.set('v', '|3 copies');
      s.step('Both sides grow separately: one write database, but three read copies. Or Elasticsearch for the search.');
      s.step('The price: the read side is a little behind, for example 100 ms. And there is more code. Use CQRS only where reading and writing are really different.');
    }),
  ],

  'event-sourcing': [
    scene('Save what happened, not only the result', 275, (s) => {
      s.node('b', 350, 60, 'Balance', 'card', { tone: 'green', w: 108, s: '?' });
      s.text('t', 130, 16, 'events (never changed, never deleted)', { fs: 12, tone: 'violet' });
      const events: Array<[string, number]> = [['Opened', 0], ['Deposited 100', 100], ['Withdrew 30', -30], ['Deposited 50', 50]];
      const y = (i: number) => 48 + i * 42;
      s.step('A normal bank table saves only the result: balance = 120. But how did we get there? The history is lost.');
      let sum = 0;
      events.forEach(([label, delta], i) => {
        sum += delta;
        s.cell(`e${i}`, 130, y(i), label, { w: 210, h: 34, tone: 'violet' });
        s.step(i === 0 ? 'Event sourcing saves each event. First: the account was opened.' : `${label}. We add an event at the end. The balance is calculated from the events: ${sum}.`, `e${i}>b ${delta >= 0 ? '+' : ''}${delta} !violet`, { b: `green|${sum}` });
      });
      s.step('What was the balance yesterday, before the last deposit? Just play the events until there: 0 + 100 − 30 = 70.', { e3: 'dim' }, { b: 'amber|70' });
      s.set('e3', 'show violet');
      s.set('b', 'green|120');
      s.cell('e4', 130, y(4), 'Corrected −50', { w: 210, h: 34, tone: 'red' });
      s.step('A mistake? You never change an old event. You add a new one that corrects it, like in accounting.', 'e4>b -50 !red', { b: 'green|70' });
      s.node('n', 350, 190, 'Snapshot', 'disk', { tone: 'cyan', w: 116, s: 'after 1000: 5200' });
      s.step('A million events? Save a snapshot from time to time, for example "after event 1000 the balance was 5200". Then play only the newer events.');
    }),
  ],

  'circuit-breaker': [
    scene('Closed, open, half-open', 270, (s) => {
      s.node('o', 58, 80, 'Orders', 'server', { tone: 'blue', w: 88 });
      s.node('b', 205, 80, 'Breaker', 'shield', { tone: 'green', w: 100, s: 'CLOSED' });
      s.node('p', 356, 80, 'Payment', 'card', { w: 100, s: 'works' });
      s.link('o-b', 'b-p');
      s.zone('z', 60, 160, 300, 70, 'Last 5 calls');
      for (let i = 0; i < 5; i += 1) s.dot(`c${i}`, 110 + i * 50, 202, '', { w: 28, h: 28, tone: 'gray' });
      s.step('It works like a fuse at home. CLOSED means: the current flows, all calls go through. The breaker counts the results.');
      const paint = (good: number) => { for (let i = 0; i < 5; i += 1) s.set(`c${i}`, i < good ? 'green' : 'red'); };
      paint(5);
      s.step('Everything works. Five calls, five times OK.', 'o>b', 'b>p', 'p>b !green', 'b>o !green');
      s.set('p', 'red|very slow');
      paint(2);
      s.step('Payment gets sick. Calls take 30 seconds and fail. Orders waits, and its threads are all blocked. Soon Orders would die too!', 'o>b', 'b>p !red', 'p>b !red', 'b>o !red', { o: 'amber|threads full' });
      s.step('Three of five calls failed: that is more than 50%. The fuse opens.', { b: 'red|OPEN' });
      s.step('OPEN: the breaker does not call Payment at all. Orders gets an answer immediately: "Please pay later." Payment has time to recover.', 'o>b', 'b>o fallback', { o: 'green|fast again' });
      s.set('b', 'amber|HALF-OPEN');
      s.set('p', 'plain|restarted');
      s.step('After 30 seconds, the breaker lets a few test calls through. HALF-OPEN.', 'o>b', 'b>p test', 'p>b OK !green');
      paint(5);
      s.step('The tests are good, so the breaker closes again. If they had failed, it would open for another 30 seconds.', { b: 'green|CLOSED', p: 'green|works' }, 'b>o !green');
    }),
  ],

  'retries-and-timeouts': [
    scene('Try again, but politely', 250, (s) => {
      s.node('a', 60, 70, 'Orders', 'server', { tone: 'blue', w: 88 });
      s.node('b', 356, 70, 'Stock', 'server', { w: 100, s: 'works' });
      s.link('a-b');
      s.text('t', 210, 140, 'time: 0.0 s', { fs: 15, tone: 'gray' });
      s.set('b', 'red|hangs');
      s.step('Orders asks Stock, but Stock hangs. Without a timeout, Orders waits… and waits. The thread is blocked.', 'a>b stock?', { a: 'red|waiting…' });
      s.set('t', { t: 'time: 0.5 s' });
      s.step('With a timeout of 0.5 seconds, Orders stops waiting. A short error is better than an endless wait.', { a: 'amber|timeout' });
      s.set('t', { t: 'time: 0.7 s' });
      s.step('Many errors are short, so try again. Wait a little first: 0.2 s.', 'a>b try 2', { a: 'amber|timeout' });
      s.set('t', { t: 'time: 1.6 s' });
      s.set('b', 'green|works');
      s.step('Then wait twice as long: 0.4 s. The third try works. This growing pause is called exponential backoff.', 'a>b try 3', 'b>a 12 left !green', { a: 'green|OK' });
      s.node('a2', 60, 200, '100 others', 'users', { tone: 'orange', w: 100 });
      s.link('a2-b');
      s.set('b', 'red|overloaded');
      s.set('t', 'hide');
      s.step('Danger: if hundreds of clients repeat at the same moment, they attack the sick service together. This is a retry storm.', 'a>b *5 !red | a2>b *8 !red');
      s.set('b', 'green|recovers');
      s.step('So: at most 2 or 3 retries, growing pauses, and a random part (jitter), so not all come together.', 'a>b', 'a2>b *2', 'a2>b *2');
      s.step('And repeat only what is safe to repeat: a GET, or a POST with an idempotency key.');
    }),
  ],

  'load-balancing': [
    scene('The client chooses the server itself', 270, (s) => {
      s.node('o', 60, 60, 'Orders', 'server', { tone: 'blue', w: 90 });
      s.node('l', 205, 60, 'Balancer', 'scale', { tone: 'amber', w: 92 });
      s.node('a', 352, 42, 'Stock 1', 'server', { w: 104 });
      s.node('b', 352, 130, 'Stock 2', 'server', { w: 104 });
      s.node('c', 352, 218, 'Stock 3', 'server', { w: 104 });
      s.link('o-l', 'l-a', 'l-b', 'l-c');
      s.step('Server-side balancing: every call goes through a balancer in the middle. Simple for the client, but one extra stop on the way.', 'o>l', 'l>a', 'o>l', 'l>b', 'o>l', 'l>c');
      s.setAll(['l'], 'hide');
      s.node('r', 60, 215, 'Registry', 'book', { tone: 'amber', w: 100, s: '3 addresses' });
      s.link('o-r', 'o-a', 'o-b', 'o-c');
      s.step('Client-side balancing: no box in the middle. Orders gets the list of addresses from the registry…', 'o>r stock?', 'r>o list !green', { o: 'blue|knows 1, 2, 3' });
      s.step('…and takes turns itself: 1, 2, 3. One network stop less.', 'o>a', 'o>b', 'o>c');
      s.set('b', 'down|crashed');
      s.step('Stock 2 dies. A call to it fails, so Orders tries the next one and takes 2 off its list.', 'o>b !red', 'o>c', { o: 'blue|knows 1, 3' });
      s.step('In Spring this is Spring Cloud LoadBalancer. In Kubernetes, a Service does the job for you, and a service mesh does it in a small proxy.');
    }),
  ],

  docker: [
    scene('From source code to a running container', 290, (s) => {
      s.node('f', 66, 50, 'Dockerfile', 'file', { tone: 'amber', w: 108, s: 'the recipe' });
      s.zone('i', 142, 12, 136, 206, 'Image (read only)', { tone: 'blue' });
      const layer = (id: string, y: number, t: string) => s.cell(id, 210, y, t, { w: 118, h: 32, tone: 'blue' });
      s.step('"It works on my computer" is an old problem. Docker packs the app together with everything it needs.');
      s.hl = 1;
      layer('l1', 190, 'Linux + Java');
      s.step('The recipe starts with a base: a small Linux with Java 25. This is the first layer.', 'f>l1');
      s.hl = [2, 3];
      layer('l2', 152, 'settings');
      s.step('Each line adds a thin layer: the work folder and a normal user (not root).', 'f>l2');
      s.hl = 4;
      layer('l3', 114, 'app.jar');
      s.step('Then your app. Together these layers are the image. It never changes.', 'f>l3');
      s.hl = 5;
      const box = (id: string, y: number, t: string) => s.node(id, 352, y, t, 'box', { tone: 'green', w: 112, s: 'running' });
      box('c1', 50, 'Container 1');
      s.step('docker run starts a container from the image. A container is a normal process, but closed in its own small world.', 'l3>c1');
      box('c2', 130, 'Container 2');
      box('c3', 210, 'Container 3');
      s.step('From one image you can start many containers, on your laptop or in the cloud. They are all the same. It takes only a moment.', 'l3>c2 | l3>c3');
      s.set('l3', { t: 'app.jar v2', tone: 'amber' });
      s.hl = 4;
      s.step('A new version? Only the last layer changes. The lower layers come from the cache, so building and downloading is fast.');
      s.set('c2', 'down|deleted');
      s.hl = undefined;
      s.step('Delete a container, and its files are gone. Data that must stay belongs in a volume or in a database.');
    }, { lang: 'docker', code: `FROM eclipse-temurin:25-jre
WORKDIR /app
USER 1000
COPY target/app.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]` }),
  ],

  kubernetes: [
    scene('You say what you want, Kubernetes does it', 300, (s) => {
      s.node('k', 210, 40, 'Kubernetes', 'gear', { tone: 'amber', w: 124, s: 'wanted: 3' });
      s.zone('n1', 14, 110, 186, 170, 'Machine 1', { tone: 'gray' });
      s.zone('n2', 220, 110, 186, 170, 'Machine 2', { tone: 'gray' });
      const pod = (id: string, x: number, y: number, t: string) => s.node(id, x, y, t, 'box', { tone: 'green', w: 80, s: 'v1' });
      s.hl = 4;
      s.step('You have many containers and several machines. You do not start containers by hand. You write a wish: "I want 3 copies of my app."');
      pod('a', 62, 170, 'Pod A');
      pod('b', 270, 170, 'Pod B');
      pod('c', 152, 170, 'Pod C');
      s.step('Kubernetes looks for free places and starts three pods. A pod is the smallest unit, usually one container.', 'k>a | k>b | k>c');
      s.set('b', 'down|crashed');
      s.step('Pod B crashes. Wanted: 3, running: 2. Kubernetes sees the difference…', { k: 'red|wanted 3, is 2' });
      s.set('b', 'hide');
      pod('d', 360, 170, 'Pod D');
      s.step('…and starts a new one. Nobody had to get up at night. This is called self-healing.', 'k>d', { k: 'amber|wanted: 3' });
      s.hl = 12;
      s.set('n1', { t: 'Machine 1 (v1 → v2)' });
      s.step('A new version? A rolling update: start one new pod, wait until it is ready, and then stop one old pod. One after another, without a break.', { a: 'amber|v2 starting' }, { a: 'green|v2' }, { c: 'amber|v2 starting' }, { c: 'green|v2' }, { d: 'amber|v2 starting' }, { d: 'green|v2' });
      s.set('n1', { t: 'Machine 1' });
      s.hl = 4;
      pod('e', 270, 242, 'Pod E');
      pod('f', 360, 242, 'Pod F');
      s.setAll(['e', 'f'], { s: 'v2' });
      s.step('Black Friday? Change 3 to 5. Or let the autoscaler do it when the CPU is busy.', { k: 'amber|wanted: 5' }, 'k>e | k>f');
    }, yaml(`apiVersion: apps/v1
kind: Deployment
spec:
  replicas: 3
  selector: { matchLabels: { app: shop } }
  template:
    metadata:
      labels: { app: shop }
    spec:
      containers:
        - name: shop
          image: registry.example.com/shop:1.0.0
          readinessProbe:
            httpGet: { path: /actuator/health/readiness, port: 8080 }`)),
  ],

  'service-mesh': [
    scene('A small helper next to every service', 285, (s) => {
      s.zone('z1', 14, 90, 150, 176, 'Pod: Orders', { tone: 'blue' });
      s.zone('z2', 256, 90, 150, 176, 'Pod: Payment', { tone: 'violet' });
      s.node('o', 89, 146, 'Orders', 'server', { tone: 'blue', w: 100 });
      s.node('p', 331, 146, 'Payment', 'server', { tone: 'violet', w: 100 });
      s.link('o-p');
      s.step('Every service needs the same things: retries, timeouts, encryption, metrics. Ten services in three languages means writing it many times.');
      s.set('o-p', 'hide');
      s.node('so', 89, 226, 'Proxy', 'shield', { tone: 'amber', w: 100 });
      s.node('sp', 331, 226, 'Proxy', 'shield', { tone: 'amber', w: 100 });
      s.link('o-so', 'so-sp', 'sp-p');
      s.step('A service mesh puts a small proxy next to each service. It is called a sidecar. All traffic goes through it.');
      s.step('Orders sends a normal call to its own proxy. The two proxies talk with encryption (mTLS). Payment gets a normal call. No code was changed.', 'o>so http', 'so>sp encrypted !green', 'sp>p http');
      s.step('The call fails? The proxy repeats it. The app does not even notice.', 'so>sp !red', 'so>sp try 2 !green', 'sp>p', 'p>sp !green', 'sp>so !green', 'so>o OK !green');
      s.node('c', 210, 40, 'Control plane', 'gear', { tone: 'green', w: 128, s: 'the rules' });
      s.link('c-so~', 'c-sp~');
      s.step('The control plane gives all proxies the rules: "Only Orders may call Payment." "Send 5% to the new version."', 'c>so rules | c>sp rules');
      s.step('And all proxies report what they see. So you get a map of all calls, times and errors, for free.', 'so>c data !cyan | sp>c data !cyan', { c: 'green|sees all calls' });
      s.step('The price: more parts, more memory, and some extra milliseconds. With five services you probably do not need it.');
    }),
  ],

  'distributed-tracing': [
    scene('One slow click: who is guilty?', 356, (s) => {
      s.node('g', 56, 76, 'Gateway', 'door', { w: 88, tone: 'blue' });
      s.node('o', 205, 76, 'Orders', 'server', { w: 88, tone: 'blue' });
      s.node('d', 360, 38, 'Stock', 'server', { w: 92, tone: 'blue' });
      s.node('p', 360, 114, 'Payment', 'server', { w: 92, tone: 'blue' });
      s.link('g-o', 'o-d', 'o-p');
      s.step('A customer says: "Buying takes 2 seconds." Four services are involved. Each has its own log. Where do you look?');
      s.step('The gateway gives the request an id: trace 7f3. Every service passes it on in a header.', 'g>o 7f3', 'o>d 7f3', 'o>p 7f3', { 'g,o,p,d': 'blue|7f3' });
      s.zone('z', 8, 158, 404, 190, 'Trace 7f3: time goes to the right (2000 ms)');
      const x0 = 24;
      const px = (ms: number) => (ms / 2000) * 372;
      const span = (id: string, row: number, from: number, to: number, t: string, tone: 'blue' | 'green' | 'red' | 'amber') =>
        s.cell(id, x0 + (px(from) + px(to)) / 2, 196 + row * 38, t, { w: px(to) - px(from), h: 28, tone });
      span('s0', 0, 0, 2000, 'Gateway 2000 ms', 'blue');
      s.step('Each service reports a span: when did my work start and end? Here is the gateway, with the complete time.');
      span('s1', 1, 60, 1960, 'Orders 1900 ms', 'blue');
      s.step('Inside it: Orders. It is busy or waiting for 1900 ms.');
      span('s2', 2, 100, 420, 'Stock', 'green');
      span('s3', 3, 440, 1920, 'Payment 1480 ms', 'amber');
      s.step('Orders calls Stock (320 ms), and then Payment (1480 ms). Now we see the shape: like a waterfall.');
      s.step('The long bar is the guilty one. Payment needs 1480 ms, and inside it we find a slow SQL query.', { s3: 'red', p: 'red|slow query' });
      s.step('And one more idea: Stock and Payment run one after the other. If they do not need each other, run them in parallel.', { s2: 'amber' });
      s.step('OpenTelemetry collects the spans, and tools like Jaeger, Zipkin or Grafana Tempo show them.');
    }),
  ],

  'logging-and-monitoring': [
    scene('From an alarm to the reason', 290, (s) => {
      s.node('a', 60, 45, 'Orders', 'server', { tone: 'blue', w: 92 });
      s.node('b', 60, 140, 'Payment', 'server', { tone: 'blue', w: 92 });
      s.node('c', 60, 235, 'Stock', 'server', { tone: 'blue', w: 92 });
      s.node('m', 222, 85, 'Metrics', 'chart', { tone: 'green', w: 112, s: 'Prometheus' });
      s.node('l', 222, 200, 'Logs', 'file', { tone: 'cyan', w: 112, s: 'Loki, Elastic' });
      s.node('u', 368, 140, 'On-call', 'user', { tone: 'amber', w: 84 });
      s.link('a-m', 'b-m', 'c-m', 'a-l', 'b-l', 'c-l', 'm-u', 'l-u');
      s.step('In a monolith you open one log file. Here there are many services with many copies. You need a central place.');
      s.step('Metrics are numbers over time: requests per second, errors, response time. They are small and cheap.', 'a>m 120/s | b>m 80/s | c>m 95/s');
      s.step('Logs are texts about single events. All services send them to one place, as JSON, with the trace id.', 'a>l | b>l | c>l');
      s.set('b', 'red|errors 12%');
      s.step('At 3 am, Payment starts to fail. The metric "errors" jumps from 0.1% to 12%.', 'b>m 12% !red', { m: 'red|errors > 5%' });
      s.step('A rule is watching: "errors over 5% for 5 minutes". It wakes up the person on duty.', 'm>u ALARM !red', { u: 'red|awake' });
      s.step('The metric says THAT something is wrong. The logs say WHY: "bank API: certificate expired".', 'u>l payment?', 'l>u expired !cyan', { u: 'amber|found it' });
      s.step('The person fixes it. The numbers go back to normal.', 'u>b new cert', { b: 'green|0.1%', m: 'green|normal' });
      s.step('Metrics: is something wrong? Traces: where? Logs: why? Together this is called observability.');
    }),
  ],
};
