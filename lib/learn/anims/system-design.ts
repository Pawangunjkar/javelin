import { scene, type Anim, type Tone } from '../stage';

const ringPoint = (deg: number, r = 108, cx = 210, cy = 150): [number, number] => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
};

export const systemDesign: Record<string, Anim[]> = {
  'vertical-vs-horizontal-scaling': [
    scene('Bigger machine, or more machines?', 260, (s) => {
      s.node('u', 45, 130, 'Users', 'users');
      s.node('big', 210, 130, 'Server', 'server', { s: '2 CPU', load: 20 });
      s.link('u>big');
      s.step('Your shop runs on one small server. A few users come and it is relaxed.', 'u>big *3', { big: { load: 30 } });
      s.step('A sale starts. Many users come at once and the server is almost full. Pages become slow.', 'u>big *9', {
        big: { load: 97, tone: 'red', s: 'CPU 97%' },
      });
      s.step('Vertical scaling (scale up): replace it with a bigger machine. No code change needed, and the load goes down.', {
        big: { w: 128, h: 104, s: '32 CPU', tone: 'green', load: 35 },
      }, 'u>big *9');
      s.step('But it is still one machine. If it crashes, the whole shop is closed. And there is a biggest machine you can buy.', { big: 'down|crashed' }, 'u>big !red *3');
      s.set('big', 'hide');
      s.node('lb', 160, 130, 'Balancer', 'scale', { tone: 'amber' });
      for (const [i, y] of [48, 130, 212].entries()) {
        s.node(`s${i}`, 335, y, `Server ${i + 1}`, 'server', { s: '2 CPU', load: 10 });
      }
      s.link('u>lb', 'lb>s0', 'lb>s1', 'lb>s2');
      s.step('Horizontal scaling (scale out): keep small servers, but use many. A load balancer shares the work between them.', 'u>lb *6', 'lb>s0 *2 | lb>s1 *2 | lb>s2 *2', {
        's0,s1,s2': { load: 40, tone: 'green' },
      });
      s.step('One server crashes. The other two take its work, and users notice nothing.', { s1: 'down|crashed' }, 'u>lb *4', 'lb>s0 *2 | lb>s2 *2', { 's0,s2': { load: 60 } });
      s.step('More traffic next month? Just add another small server. This can continue almost without limit.', { s1: 'up|2 CPU' }, 'u>lb *9', 'lb>s0 *3 | lb>s1 *3 | lb>s2 *3', { 's0,s1,s2': { load: 55 } });
    }),
  ],

  'load-balancing': [
    scene('Round robin with a health check', 270, (s) => {
      s.node('u', 45, 135, 'Users', 'users');
      s.node('lb', 165, 135, 'Balancer', 'scale', { tone: 'amber' });
      [50, 135, 220].forEach((y, i) => s.node(`s${i}`, 335, y, `Server ${i + 1}`, 'server', { s: '0 requests' }));
      s.link('u>lb', 'lb>s0', 'lb>s1', 'lb>s2');
      s.step('Users know only one address: the load balancer. They never talk to a server directly.');
      s.step('Round robin means "take turns". Request 1 goes to server 1.', 'u>lb R1', 'lb>s0 R1', { s0: 'blue|1 request' });
      s.step('Request 2 goes to server 2, and request 3 goes to server 3.', 'u>lb R2', 'lb>s1 R2 | u>lb R3', 'lb>s2 R3', { 's1,s2': 'blue|1 request' });
      s.step('Request 4 starts again from server 1. Every server gets an equal share.', 'u>lb R4', 'lb>s0 R4', { s0: '|2 requests' });
      s.step('Every few seconds the balancer asks each server: "Are you healthy?" This is a health check.', 'lb>s0 ping !cyan | lb>s1 ping !cyan | lb>s2 ping !cyan', 's0>lb OK !green | s2>lb OK !green', { s1: 'down|no answer' });
      s.step('Server 2 did not answer, so the balancer stops sending it work. Requests go only to 1 and 3.', { 'lb-s1': 'red' }, 'u>lb R5 | u>lb R6', 'lb>s2 R5 | lb>s0 R6');
      s.step('Server 2 is back and answers the health check. It joins the rotation again.', { s1: 'up|healthy' }, 's1>lb OK !green', 'u>lb R7', 'lb>s1 R7');
    }),
    scene('Least connections: send work to the least busy server', 250, (s) => {
      s.node('u', 45, 125, 'Users', 'users');
      s.node('lb', 165, 125, 'Balancer', 'scale', { tone: 'amber' });
      s.node('s0', 335, 45, 'Server 1', 'server', { s: '8 open', load: 90, tone: 'red' });
      s.node('s1', 335, 125, 'Server 2', 'server', { s: '2 open', load: 25, tone: 'green' });
      s.node('s2', 335, 205, 'Server 3', 'server', { s: '5 open', load: 55 });
      s.link('u>lb', 'lb>s0', 'lb>s1', 'lb>s2');
      s.step('Server 1 got a few heavy reports and has 8 open connections. Round robin would still give it more work.');
      s.step('Least connections looks at the open connections and picks the smallest number: server 2.', 'u>lb NEW', 'lb>s1 NEW', { s1: { s: '3 open', load: 35 } });
      s.step('The next request also goes to server 2, because 3 is still the smallest.', 'u>lb NEW', 'lb>s1 NEW', { s1: { s: '4 open', load: 45 } });
      s.step('Meanwhile server 1 finishes its heavy work and becomes free again.', { s0: { s: '3 open', load: 35, tone: 'green' } }, 'u>lb NEW', 'lb>s0 NEW', { s0: { s: '4 open', load: 42 } });
    }),
  ],

  caching: [
    scene('Cache-aside: miss first, then hit', 250, (s) => {
      s.node('u', 45, 125, 'User', 'user');
      s.node('app', 165, 125, 'App', 'server', { tone: 'blue' });
      s.node('c', 330, 50, 'Cache', 'cache', { s: 'empty', tone: 'amber', w: 120 });
      s.node('d', 330, 200, 'Database', 'db', { s: '100 ms', tone: 'violet', w: 120 });
      s.link('u-app', 'app-c', 'app-d');
      s.step('The app reads product 42. The cache is fast memory (about 1 ms). The database is slower (about 100 ms).');
      s.step('First request: the app looks in the cache. It is empty, so this is a cache MISS.', 'u>app GET 42', 'app>c get 42', 'c>app MISS !red');
      s.step('So the app goes to the database and waits for the slow answer.', 'app>d SELECT', 'd>app row 42 !violet');
      s.step('Before answering, the app saves a copy in the cache with an expiry time (TTL) of 60 seconds.', 'app>c set 42 !green', { c: 'green|42 = Phone, 60s' }, 'app>u 101 ms !green');
      s.step('Second request: now the cache has it. This is a cache HIT. The database does no work at all.', 'u>app GET 42', 'app>c get 42', 'c>app HIT !green', 'app>u 1 ms !green');
      s.step('A thousand users ask for the same product. The cache answers all of them and the database stays calm.', 'u>app *8', 'app>c *8 | c>app !green *8', 'app>u !green *8');
      s.step('The price changes. The app updates the database and deletes the cached copy, so nobody sees the old price.', 'app>d UPDATE !red', 'app>c delete 42 !red', { c: 'amber|empty' });
      s.step('The next read is a miss again, and it brings the fresh price into the cache.', 'app>c get 42', 'app>d SELECT', 'd>app new price !violet', 'app>c set 42 !green', { c: 'green|42 = new price' });
    }),
  ],

  cdn: [
    scene('A user in Mumbai, a server in New York', 270, (s) => {
      s.zone('z1', 8, 18, 262, 244, 'India', { tone: 'cyan' });
      s.zone('z2', 292, 18, 120, 244, 'USA', { tone: 'violet' });
      s.node('u1', 60, 80, 'Asha', 'user');
      s.node('u2', 60, 200, 'Ravi', 'user');
      s.node('e', 205, 140, 'CDN Mumbai', 'cloud', { s: 'empty', tone: 'amber' });
      s.node('o', 352, 140, 'Origin', 'server', { s: 'New York', tone: 'violet' });
      s.link('u1-e', 'u2-e', 'e-o');
      s.step('The real server (the origin) is in New York. A trip from India and back takes about 200 ms, for every image.');
      s.step('With a CDN, Asha asks the nearest edge server in Mumbai. It does not have the image yet.', 'u1>e logo.png', { e: 'red|MISS' });
      s.step('Only this first time, the edge goes to New York, gets the image and keeps a copy.', 'e>o logo.png', 'o>e image !violet', { e: 'green|has logo.png' }, 'e>u1 220 ms !amber');
      s.step('Ravi asks for the same image. It is already in Mumbai, so it arrives in about 15 ms.', 'u2>e logo.png', 'e>u2 15 ms !green');
      s.step('Thousands of Indian users are served from Mumbai. The origin server in New York does nothing.', 'u1>e *6 | u2>e *6', 'e>u1 !green *6 | e>u2 !green *6');
      s.step('A new version? Give the file a new name, like logo.v2.png. The edge does not have it, so it fetches the fresh one.', 'u1>e logo.v2.png', 'e>o logo.v2.png', 'o>e new image !violet', { e: 'green|has v1, v2' }, 'e>u1 v2 !green');
    }),
  ],

  'database-sharding': [
    scene('Split one huge table by user id', 290, (s) => {
      s.node('app', 60, 145, 'App', 'server', { tone: 'blue' });
      s.node('db', 320, 145, 'One DB', 'db', { s: '900M rows', load: 97, tone: 'red', w: 110 });
      s.link('app>db');
      s.step('One database holds all 900 million users. The disk is full and every write waits in line.', 'app>db *8');
      s.set('db', 'hide');
      s.node('r', 180, 145, 'Router', 'gear', { s: 'id % 3', tone: 'amber' });
      [55, 145, 235].forEach((y, i) => s.node(`s${i}`, 335, y, `Shard ${i}`, 'db', { s: '300M rows', load: 33, tone: (['blue', 'green', 'violet'] as Tone[])[i], w: 106 }));
      s.link('app>r', 'r>s0', 'r>s1', 'r>s2');
      s.step('Sharding: split the rows over 3 databases. Each shard has the same tables but different users.');
      s.step('The shard key decides where a user lives. User 7: 7 % 3 = 1, so user 7 is always in shard 1.', 'app>r user 7', 'r>s1 user 7');
      s.step('User 9: 9 % 3 = 0, so shard 0. User 5: 5 % 3 = 2, so shard 2.', 'app>r user 9 | app>r user 5', 'r>s0 user 9 | r>s2 user 5');
      s.step('Now three databases work at the same time. Total write power is three times higher.', 'app>r *9', 'r>s0 *3 | r>s1 *3 | r>s2 *3');
      s.step('The hard part: "count all users" has no user id. The router must ask every shard and add up the answers.', 'app>r COUNT(*)', 'r>s0 COUNT !red | r>s1 COUNT !red | r>s2 COUNT !red', 's0>r 300M !green | s1>r 300M !green | s2>r 300M !green', 'r>app 900M !green');
      s.step('Another danger is a hot shard. If one celebrity lives in shard 1, that shard gets most of the traffic.', { s1: { load: 98, tone: 'red', s: 'hot shard' } }, 'app>r *8', 'r>s1 *8');
    }),
  ],

  replication: [
    scene('One leader writes, followers copy and read', 280, (s) => {
      s.node('app', 55, 140, 'App', 'server', { tone: 'blue' });
      s.node('l', 210, 60, 'Leader', 'db', { s: 'price = 100', tone: 'amber', w: 104 });
      s.node('f1', 335, 140, 'Follower 1', 'db', { s: 'price = 100', w: 104 });
      s.node('f2', 210, 225, 'Follower 2', 'db', { s: 'price = 100', w: 104 });
      s.link('app-l', 'app-f1', 'app-f2', 'l>f1~', 'l>f2~');
      s.step('Three databases hold the same data. One is the leader (primary), the others are followers (replicas).');
      s.step('All writes go to the leader only. So there is one clear order of changes.', 'app>l price = 80 !red', { l: '|price = 80' });
      s.step('The leader sends every change to the followers. This copying is replication.', 'l>f1 80 !violet | l>f2 80 !violet', { 'f1,f2': '|price = 80' });
      s.step('Reads can go to any follower. Most apps read much more than they write, so this gives a lot of extra power.', 'app>f1 read *3 | app>f2 read *3', 'f1>app 80 !green | f2>app 80 !green');
      s.step('Replication lag: the leader has 70 now, but follower 2 did not get it yet. A read there returns the old price for a moment.', 'app>l price = 70 !red', { l: '|price = 70' }, 'l>f1 70 !violet', { f1: '|price = 70' }, 'app>f2 read', 'f2>app 80 (old) !red');
      s.step('The leader crashes. No data is lost, because follower 1 has a full copy.', 'l>f2 70 !violet', { f2: '|price = 70' }, { l: 'down|crashed' });
      s.step('Failover: follower 1 is promoted and becomes the new leader. Writes continue.', { f1: 'amber||New leader' }, 'app>f1 price = 60 !red', { f1: '|price = 60' }, 'f1>f2 60 !violet', { f2: '|price = 60' });
    }),
  ],

  'cap-theorem': [
    scene('The network between two copies breaks', 270, (s) => {
      s.node('u1', 45, 60, 'User A', 'user');
      s.node('u2', 375, 60, 'User B', 'user');
      s.node('n1', 110, 170, 'Node 1', 'db', { s: 'balance 100', w: 108, tone: 'blue' });
      s.node('n2', 310, 170, 'Node 2', 'db', { s: 'balance 100', w: 108, tone: 'blue' });
      s.link('u1-n1', 'u2-n2', 'n1-n2');
      s.step('Two nodes keep the same bank balance. Normally they stay in sync over the network.', 'n1>n2 sync !violet', 'n2>n1 sync !violet');
      s.step('Now the cable between them breaks. This is a network partition, the P in CAP. In real networks it will happen some day.', { 'n1-n2': 'red' }, { 'n1-n2': 'hide' });
      s.text('x', 210, 170, 'no network', { tone: 'red', fs: 12 });
      s.step('User A takes out 100 from node 1. Node 1 cannot tell node 2 about it.', 'u1>n1 -100 !red', { n1: 'blue|balance 0' });
      s.step('User B asks node 2 for the balance. Node 2 must choose. It cannot have both.', 'u2>n2 balance?', { n2: 'amber|what now?' });
      s.step('Choice CP (consistency): refuse. "I am not sure, try later." The answer is never wrong, but the service is down for user B.', { n2: 'red|refuses' }, 'n2>u2 ERROR !red');
      s.step('Choice AP (availability): answer with what it knows, 100. The service is up, but the answer is old.', { n2: 'green|balance 100' }, 'n2>u2 100 (old) !amber');
      s.set('x', 'hide');
      s.step('When the network is back, both nodes sync again. CAP is only about what you do during the break.', { 'n1-n2': 'show blue' }, 'n1>n2 balance 0 !violet', { 'n1,n2': 'blue|balance 0' });
    }),
  ],

  'consistency-models': [
    scene('Strong and eventual consistency', 290, (s) => {
      s.text('t', 210, 16, 'STRONG: wait until every copy has it', { fs: 13, tone: 'blue' });
      s.node('w', 50, 90, 'Writer', 'user');
      s.node('a', 180, 90, 'Copy A', 'db', { s: 'likes 10' });
      s.node('b', 180, 220, 'Copy B', 'db', { s: 'likes 10' });
      s.node('r', 350, 155, 'Reader', 'user');
      s.link('w-a', 'a-b', 'a-r', 'b-r');
      s.step('A post has 10 likes, stored in two copies. The writer adds one like.', 'w>a like +1 !amber', { a: 'amber|likes 11' });
      s.step('Strong consistency: copy A first updates copy B and waits for its OK.', 'a>b 11 !violet', { b: 'green|likes 11' }, 'b>a OK !green');
      s.step('Only now the writer hears "done". Any reader, on any copy, sees 11. Correct, but the write was slower.', 'a>w done !green', { a: 'green' }, 'b>r 11 !green');
      s.set('t', { t: 'EVENTUAL: answer now, copy later', tone: 'orange' });
      s.setAll(['a', 'b'], 'plain|likes 11');
      s.step('Eventual consistency: copy A says "done" immediately and copies to B in the background.', 'w>a like +1 !amber', { a: 'green|likes 12' }, 'a>w done !green');
      s.step('For a short time copy B is behind. This reader still sees 11.', 'b>r 11 (old) !red', { b: 'red' });
      s.step('A moment later the change arrives. Now all copies agree again: "eventually" consistent.', 'a>b 12 !violet', { b: 'green|likes 12' }, 'b>r 12 !green');
    }),
  ],

  'consistent-hashing': [
    scene('Why the simple way fails: hash % N', 230, (s) => {
      const keys = [3, 4, 7, 8, 10, 11];
      s.text('f', 210, 16, 'server = key % 3', { fs: 14, tone: 'amber' });
      const tones: Tone[] = ['blue', 'green', 'violet', 'orange'];
      const xs = [60, 160, 260, 360];
      for (let i = 0; i < 3; i += 1) s.node(`s${i}`, xs[i], 185, `Server ${i}`, 'server', { tone: tones[i] });
      const slot = (n: number) => {
        const used = [0, 0, 0, 0];
        return keys.map((k) => {
          const srv = k % n;
          used[srv] += 1;
          return { x: xs[srv] - 20 + ((used[srv] - 1) % 2) * 40, y: 132 - Math.floor((used[srv] - 1) / 2) * 38, srv };
        });
      };
      const before = slot(3);
      keys.forEach((k, i) => s.cell(`k${i}`, 60 + i * 60, 55, String(k), { w: 34, h: 32 }));
      s.step('We have 6 cached keys and 3 cache servers. The simple rule: divide the key by 3 and use the remainder.');
      keys.forEach((_, i) => s.set(`k${i}`, { x: before[i].x, y: before[i].y, tone: tones[before[i].srv] }));
      s.step('Each key goes to its server. 7 % 3 = 1, so key 7 is on server 1. Works well.');
      const after = slot(4);
      s.set('f', { t: 'server = key % 4' });
      s.node('s3', xs[3], 185, 'Server 3', 'server', { tone: 'orange' });
      keys.forEach((_, i) => s.set(`k${i}`, { x: after[i].x, y: after[i].y, tone: tones[after[i].srv] }));
      const movedCount = keys.filter((k) => k % 3 !== k % 4).length;
      s.step(`We add one server, so the rule becomes key % 4. Look: ${movedCount} of ${keys.length} keys must move! The cache is suddenly almost empty and the database gets all the traffic.`);
    }),
    scene('The hash ring: only a few keys move', 310, (s) => {
      const servers: Array<[string, number, Tone]> = [['A', 20, 'blue'], ['B', 140, 'green'], ['C', 260, 'violet']];
      const keys = [45, 82, 108, 172, 192, 237, 289, 331];
      const owner = (deg: number, list: Array<[string, number, Tone]>) =>
        [...list].sort((a, b) => a[1] - b[1]).find(([, d]) => d >= deg) ?? [...list].sort((a, b) => a[1] - b[1])[0];
      for (let d = 0; d < 360; d += 12) {
        const [x, y] = ringPoint(d);
        s.dot(`r${d}`, x, y, '', { w: 4, h: 4, tone: 'gray' });
      }
      for (const [name, deg, tone] of servers) {
        const [x, y] = ringPoint(deg);
        s.dot(name, x, y, name, { w: 42, h: 42, tone });
      }
      s.step('Put the servers on a circle (the hash ring). The position comes from the hash of the server name.');
      keys.forEach((deg, i) => {
        const [x, y] = ringPoint(deg);
        s.dot(`k${i}`, x, y, String(i + 1), { w: 24, h: 24 });
      });
      s.step('Now put the keys on the same circle, using the same hash function.');
      keys.forEach((deg, i) => s.set(`k${i}`, { tone: owner(deg, servers)[2] }));
      s.step('Rule: from the key, walk clockwise. The first server you meet owns the key. Each key takes the colour of its owner.');
      const withD: Array<[string, number, Tone]> = [...servers, ['D', 215, 'orange']];
      const moved = keys.filter((deg) => owner(deg, servers)[0] !== owner(deg, withD)[0]);
      const [dx, dy] = ringPoint(215);
      s.dot('D', dx, dy, 'D', { w: 42, h: 42, tone: 'orange' });
      s.step('Add server D between B and C.');
      keys.forEach((deg, i) => s.set(`k${i}`, { tone: owner(deg, withD)[2] }));
      s.step(`Only the keys between B and D change owner: ${moved.length} of ${keys.length} keys. All other keys stay where they are.`);
      const noA = withD.filter(([n]) => n !== 'A');
      s.set('A', 'hide');
      keys.forEach((deg, i) => s.set(`k${i}`, { tone: owner(deg, noA)[2] }));
      s.step('Server A dies. Its keys go to the next server clockwise, B. The other servers feel nothing.');
      const [vx, vy] = ringPoint(310, 108);
      s.dot('B2', vx, vy, 'B', { w: 32, h: 32, tone: 'green' });
      const [cx, cy] = ringPoint(63, 108);
      s.dot('C2', cx, cy, 'C', { w: 32, h: 32, tone: 'violet' });
      const virtual: Array<[string, number, Tone]> = [...noA, ['B2', 310, 'green'], ['C2', 63, 'violet']];
      keys.forEach((deg, i) => s.set(`k${i}`, { tone: owner(deg, virtual)[2] }));
      s.step('Real systems put each server on the ring many times (virtual nodes). Then the keys spread more evenly.');
    }),
  ],

  'message-queues': [
    scene('A queue between a fast and a slow service', 280, (s) => {
      s.node('u', 45, 70, 'User', 'user');
      s.node('o', 150, 70, 'Orders', 'server', { tone: 'blue' });
      s.zone('q', 16, 150, 270, 76, 'Queue');
      s.node('e', 360, 70, 'Email', 'mail', { s: '1 per second', w: 96 });
      s.link('u-o');
      s.step('Without a queue the user must wait until the slow email service is finished. If email is down, the order fails.', 'u>o order', 'o>e send', { e: 'red' }, 'e>o slow... !red', 'o>u 5 s !red');
      s.set('e', { tone: 'violet', y: 188 });
      for (let i = 0; i < 4; i += 1) s.cell(`m${i}`, 262 - i * 50, 194, `M${i + 1}`, { tone: 'amber', w: 40, h: 34, o: 0 });
      s.step('With a queue, the order service only drops a message into the queue and answers the user immediately.', 'u>o order', 'o>q M1', { m0: 'show' }, 'o>u 50 ms !green');
      s.step('Many orders come at once. The messages wait safely in line. Nothing is lost and nobody waits.', 'u>o *5', 'o>q M2 | o>q M3 | o>q M4', { 'm1,m2,m3': 'show' }, 'o>u !green *5');
      s.step('The email service takes one message at a time, at its own speed. First in, first out.', 'm0>e M1 !violet', { m0: 'hide', m1: { x: 262 }, m2: { x: 212 }, m3: { x: 162 } });
      s.step('After the work is finished it sends an ACK, "done". Only then the queue deletes the message.', 'm1>e M2 !violet', 'e>q ACK !green', { m1: 'hide', m2: { x: 262 }, m3: { x: 212 } });
      s.step('The email service crashes in the middle of M3. There is no ACK, so the message stays in the queue.', 'm2>e M3 !violet', { e: 'down|crashed' });
      s.step('It restarts and gets M3 again. This is "at least once" delivery, so the consumer must handle duplicates.', { e: 'up|back online' }, 'm2>e M3 !violet', 'e>q ACK !green', { m2: 'hide', m3: { x: 262 } });
      s.node('e2', 360, 70, 'Email 2', 'mail', { tone: 'violet', w: 96 });
      s.step('Queue growing too long? Start a second consumer. They share the messages.', 'm3>e2 M4 !violet', { m3: 'hide' });
    }),
  ],

  'rate-limiting': [
    scene('Token bucket: 1 request costs 1 token', 290, (s) => {
      s.node('u', 48, 195, 'Client', 'laptop');
      s.zone('b', 140, 28, 140, 100, 'Bucket (max 4)');
      const pos: Array<[number, number]> = [[172, 62], [210, 62], [248, 62], [210, 100]];
      pos.forEach(([x, y], i) => s.dot(`t${i}`, x, y, '1', { w: 28, h: 28, tone: 'amber' }));
      s.node('g', 210, 195, 'Limiter', 'shield', { tone: 'blue' });
      s.node('a', 365, 195, 'API', 'server', { tone: 'green' });
      s.link('u>g', 'g>a', 'b>g~');
      s.step('The bucket holds 4 tokens. Every request must pay one token to pass.');
      const pay = (i: number) => ({ [`t${i}`]: 'hide' });
      s.step('One request: one token is taken, and the request goes to the API.', 'u>g GET', 't3>g', pay(3), 'g>a GET', 'a>g 200 !green', 'g>u 200 !green');
      s.step('A small burst of 3 requests is fine. There are 3 tokens left, so all pass.', 'u>g GET *3', 't2>g | t1>g | t0>g', { ...pay(2), ...pay(1), ...pay(0) }, 'g>a GET *3');
      s.step('The bucket is empty. The next requests are rejected with 429 Too Many Requests. The API is protected.', 'u>g GET *3', { g: 'red|no tokens' }, 'g>u 429 !red');
      s.step('Tokens come back at a fixed speed, for example 1 per second.', { t0: 'show' }, { t1: 'show' }, { g: 'blue|' });
      s.step('So the client waits a little (the Retry-After header tells how long) and can continue.', 'u>g GET', 't1>g', pay(1), 'g>a GET', 'a>g 200 !green', 'g>u 200 !green');
    }),
  ],

  'api-gateway': [
    scene('One door in front of many services', 280, (s) => {
      s.node('c', 45, 140, 'App', 'phone');
      s.node('g', 175, 140, 'Gateway', 'door', { tone: 'amber', w: 92 });
      s.node('u', 345, 50, 'Users', 'user', { tone: 'blue' });
      s.node('o', 345, 140, 'Orders', 'cart', { tone: 'green' });
      s.node('p', 345, 230, 'Payments', 'card', { tone: 'violet' });
      s.link('c>g', 'g>u', 'g>o', 'g>p');
      s.step('The mobile app knows one address only: the API gateway. The services behind it are hidden.');
      s.step('Check 1, login: a request without a valid token stops at the door. The services never see it.', 'c>g no token !red', { g: 'red|401' }, 'g>c 401 !red');
      s.step('With a valid token the gateway looks at the path. /orders goes to the order service.', { g: 'amber|token OK' }, 'c>g /orders', 'g>o /orders', 'o>g data !green', 'g>c 200 !green');
      s.step('Same door, other path: /payments goes to the payment service.', { g: 'amber|routing' }, 'c>g /payments', 'g>p /payments', 'p>g data !green', 'g>c 200 !green');
      s.step('Combine: the home screen needs data from three services. The app sends one request, the gateway asks all three.', { g: 'amber|combining' }, 'c>g /home', 'g>u | g>o | g>p', 'u>g !green | o>g !green | p>g !green', 'g>c one answer !green');
      s.step('Check 2, rate limit: too many calls from one client are stopped here too, in one place for all services.', 'c>g !red *9', { g: 'red|429' }, 'g>c 429 !red');
    }),
  ],

  'monolith-vs-microservices': [
    scene('One big app, or many small ones', 290, (s) => {
      s.zone('m', 30, 34, 360, 110, 'Monolith: one program, one deploy', { tone: 'blue' });
      const names: Array<[string, string, 'user' | 'cart' | 'card' | 'mail']> = [['u', 'Users', 'user'], ['o', 'Orders', 'cart'], ['p', 'Payment', 'card'], ['e', 'Email', 'mail']];
      names.forEach(([id, name, icon], i) => s.node(id, 78 + i * 88, 92, name, icon, { w: 74 }));
      s.node('d', 210, 235, 'One database', 'db', { tone: 'violet' });
      s.link('m-d');
      s.step('In a monolith all modules live in one program and share one database. Calls between them are simple method calls: very fast.', 'o>p call', 'p>e call', 'm>d save !violet');
      s.step('Problem: a memory leak in Email brings down the whole program, also Orders and Payment.', { e: 'down' }, { 'u,o,p': 'down' });
      s.step('Problem: only Payment is busy, but you must copy the complete program to scale it.', { 'u,o,p,e': 'up' }, { p: { tone: 'red', load: 95 } });
      s.set('m', { t: 'Microservices: each one deploys alone', tone: 'green' });
      s.setAll(['u', 'o', 'e'], { tone: 'plain' });
      s.set('p', { tone: 'plain', load: undefined });
      s.set('d', 'hide');
      names.forEach(([id], i) => s.node(`${id}d`, 78 + i * 88, 215, 'DB', 'db', { tone: 'violet', w: 62 }));
      s.link('u-ud', 'o-od', 'p-pd', 'e-ed');
      s.step('Microservices: every module becomes its own program with its own database.');
      s.step('Email crashes again. Orders and payments continue. The email is simply sent later.', { e: 'down' }, 'o>p pay', 'p>pd !violet', 'p>o OK !green');
      s.step('The price you pay: a fast method call is now a network call. It can be slow, or it can fail.', { e: 'plain' }, { e: { down: false } }, 'o>p HTTP', { p: 'red' }, 'p>o timeout !red');
    }),
  ],

  'sql-vs-nosql': [
    scene('The same order in two worlds', 320, (s) => {
      s.text('l', 210, 14, 'SQL: data in linked tables', { fs: 13, tone: 'blue' });
      s.table('u', 20, 50, [40, 80], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi']], { name: 'users' });
      s.table('o', 200, 50, [50, 65, 85], ['id', 'user_id', 'total'], [[101, 1, '900'], [102, 2, '450'], [103, 1, '120']], { name: 'orders' });
      s.step('SQL: users in one table, orders in another. Every row has the same columns. The user id links them.');
      s.step('To show the orders of Asha, the database joins the two tables on the id.', { u0: 'green', 'o0,o2': 'green' });
      s.step('If one step fails, a transaction undoes everything. Good for money and orders.', { 'u0,o0,o2': 'plain' });
      s.text('n', 210, 178, 'NoSQL (document): everything in one place', { fs: 13, tone: 'orange' });
      s.node('d1', 110, 245, '{ Asha }', 'file', { s: 'orders: [101, 103]', w: 160, h: 72, tone: 'amber' });
      s.node('d2', 310, 245, '{ Ravi }', 'file', { s: 'orders: [102], vip: true', w: 170, h: 72, tone: 'amber' });
      s.step('A document database keeps a user with all their orders in one document. One read brings everything: no join.', { d1: 'green' });
      s.step('Documents can have different fields. Ravi has "vip", Asha does not. No table change needed.', { d1: 'amber', d2: 'green' });
      s.step('Documents split easily over many servers. The cost: the same data is often stored twice, and joins are your job.', { d2: 'amber' });
    }),
  ],

  indexing: [
    scene('Full scan against an index', 330, (s) => {
      const rows: Array<[number, string]> = [[1, 'Zoya'], [2, 'Amit'], [3, 'Priya'], [4, 'Karan'], [5, 'Meena'], [6, 'Dev'], [7, 'Tara']];
      s.table('t', 24, 44, [40, 90], ['id', 'name'], rows, { name: 'users (on disk)' });
      s.text('q', 300, 22, "WHERE name = 'Karan'", { fs: 13, tone: 'amber' });
      s.step("No index: the rows are not sorted by name. To find 'Karan', the database must look at every row.");
      s.step('Row 1, row 2, row 3… it even has to continue after the match, because there could be a second Karan.', { t0: 'red' }, { t1: 'red' }, { t2: 'red' }, { t3: 'green' }, { 't4,t5,t6': 'red' });
      s.setAll(rows.map((_, i) => `t${i}`), 'plain');
      s.node('r', 215, 75, 'K … P', undefined, { tone: 'blue' });
      s.node('a', 345, 75, 'Amit, Dev', undefined, { w: 118 });
      s.node('b', 345, 164, 'Karan, Meena', undefined, { w: 118 });
      s.node('c', 345, 250, 'Priya, Tara, Zoya', undefined, { w: 134 });
      s.link('r>a', 'r>b', 'r>c');
      s.step('CREATE INDEX builds a small sorted tree (a B+ tree) next to the table. It holds only names and row addresses.');
      s.step("Start at the top. 'Karan' is between K and P, so go to the middle page.", { r: 'amber' }, 'r>b Karan?', { b: 'green' });
      s.step('The index says: Karan is row 4. Jump directly to it. 3 small reads instead of 7, and with a million rows still only 3 or 4.', 'b>t3 row 4 !green', { t3: 'green' });
      s.step('The cost: every INSERT must update the table and also the index. So index only the columns you search by.', { t3: 'plain', 'r,b': 'plain' }, { t6: { c: ['8', 'Lata'], tone: 'amber' } }, 't6>b + Lata', { b: { t: 'Karan, Lata…', tone: 'amber' } });
    }),
  ],

  'forward-and-reverse-proxy': [
    scene('Forward proxy hides the clients', 230, (s) => {
      s.zone('z', 8, 14, 230, 206, 'Office', { tone: 'cyan' });
      s.node('a', 60, 75, 'Asha', 'laptop');
      s.node('b', 60, 165, 'Ravi', 'laptop');
      s.node('p', 185, 120, 'Proxy', 'shield', { tone: 'amber' });
      s.node('w', 355, 120, 'Website', 'globe', { tone: 'violet' });
      s.link('a>p', 'b>p', 'p>w');
      s.step('A forward proxy stands in front of the clients, for example in an office.');
      s.step('Asha opens a website. The request goes to the proxy first, and the proxy asks the website.', 'a>p GET site', 'p>w GET site', 'w>p page !green', 'p>a page !green');
      s.step('The website sees only the address of the proxy. It does not know Asha or Ravi.', { w: 'violet|sees: Proxy' }, 'b>p GET site', 'p>w GET site');
      s.step('The proxy can also block sites. This request never leaves the office.', 'b>p GET games', { p: 'red|blocked' }, 'p>b 403 !red');
    }),
    scene('Reverse proxy hides the servers', 230, (s) => {
      s.node('u', 50, 115, 'Users', 'users');
      s.zone('z', 128, 14, 284, 206, 'Your company', { tone: 'violet' });
      s.node('p', 195, 115, 'Nginx', 'shield', { tone: 'amber' });
      s.node('a', 345, 65, 'App 1', 'server');
      s.node('b', 345, 165, 'App 2', 'server');
      s.link('u>p', 'p>a', 'p>b');
      s.step('A reverse proxy stands in front of the servers. Nginx is a common one.');
      s.step('Users call shop.com and reach Nginx. It opens the HTTPS encryption and passes the request to an app server.', 'u>p HTTPS', 'p>a HTTP', 'a>p page !green', 'p>u page !green');
      s.step('The user sees only Nginx. You can add, move or restart app servers and nobody notices.', { a: 'down' }, 'u>p HTTPS', 'p>b HTTP', 'b>p page !green', 'p>u page !green');
      s.step('It can also keep images in its own cache, so the app servers have less work.', { p: 'green|cached' }, 'u>p logo.png', 'p>u logo.png !green');
    }),
  ],

  'heartbeats-and-health-checks': [
    scene('"I am alive" every few seconds', 270, (s) => {
      s.node('m', 210, 55, 'Monitor', 'eye', { tone: 'amber', w: 96 });
      s.node('a', 70, 190, 'Node A', 'server', { s: 'seen 0 s ago', tone: 'green', w: 100 });
      s.node('b', 210, 190, 'Node B', 'server', { s: 'seen 0 s ago', tone: 'green', w: 100 });
      s.node('c', 350, 190, 'Node C', 'server', { s: 'seen 0 s ago', tone: 'green', w: 100 });
      s.link('a-m', 'b-m', 'c-m');
      s.step('Heartbeat: every 5 seconds each node sends a tiny message, "I am alive".', 'a>m alive !green | b>m alive !green | c>m alive !green');
      s.step('Node B freezes. Its heartbeat does not come. One missed beat can be only a slow network, so the monitor waits.', { b: 'orange|seen 5 s ago' }, 'a>m alive !green | c>m alive !green');
      s.step('A second beat is missing, then a third.', { b: 'orange|seen 10 s ago' }, 'a>m alive !green | c>m alive !green', { b: 'red|seen 15 s ago' });
      s.step('After 3 missed beats the monitor decides: node B is dead. Its work moves to A and C.', { b: 'down|dead' }, 'm>a take work | m>c take work');
      s.step('Health check is the other direction: the monitor asks each node, for example GET /health.', 'm>a /health !cyan | m>c /health !cyan', 'a>m 200 !green', 'c>m 503 !red', { c: 'orange|DB lost' });
      s.step('Node C is running, but it lost its database, so it answers 503. It gets no traffic until it is ready again.', { 'c-m': 'red' });
    }),
  ],

  idempotency: [
    scene('The user clicks Pay twice', 290, (s) => {
      s.node('u', 48, 90, 'User', 'phone');
      s.node('p', 205, 90, 'Payments', 'card', { tone: 'blue', w: 96 });
      s.node('b', 365, 90, 'Bank', 'db', { s: '1000', tone: 'green', w: 80 });
      s.link('u-p', 'p-b');
      s.step('The user pays 100. The money is taken, but the answer gets lost on the way back.', 'u>p pay 100', 'p>b -100', { b: '|900' }, 'p>u OK... lost !red');
      s.step('The app does not know what happened, so it tries again. The user pays twice!', { u: 'red|timeout' }, 'u>p pay 100', 'p>b -100 !red', { b: 'red|800' });
      s.set('b', 'green|1000');
      s.set('u', 'plain|');
      s.node('k', 205, 225, 'Key store', 'key', { s: 'empty', tone: 'amber', w: 150 });
      s.link('p-k');
      s.step('The fix: the app creates a unique key for this payment and sends the same key with every retry.', { u: 'blue|key = K7' });
      s.step('First try: the server has never seen K7. It takes the money and saves the key with the result.', 'u>p pay, K7', 'p>k seen K7?', 'k>p no !green', 'p>b -100', { b: '|900' }, 'p>k save K7', { k: 'green|K7 = paid' }, 'p>u OK... lost !red');
      s.step('Retry with the same key: K7 is already there. The server returns the saved result and does not touch the money.', 'u>p pay, K7', 'p>k seen K7?', 'k>p yes: paid !green', 'p>u OK !green', { u: 'green|paid once' });
    }),
  ],

  'bloom-filters': [
    scene('"Definitely not" or "maybe"', 280, (s) => {
      s.node('w', 210, 40, 'add "asha"', undefined, { tone: 'amber', w: 130 });
      s.arr('b', Array.from({ length: 12 }, () => 0), 180, { size: 28, gap: 5 });
      const word = (label: string, tone: Tone) => s.set('w', { t: label, tone });
      s.step('A Bloom filter is a row of bits, all 0 at the start. It never stores the names themselves, so it is tiny.');
      const on = (i: number) => ({ [`b${i}`]: { t: '1', tone: 'green' as Tone } });
      s.step('Add "asha": three hash functions give three positions: 1, 4 and 9. Set these bits to 1.', 'w>b1 h1 | w>b4 h2 | w>b9 h3', { ...on(1), ...on(4), ...on(9) });
      word('add "ravi"', 'amber');
      s.step('Add "ravi": positions 4, 6 and 11. Bit 4 is already 1, and that is fine.', 'w>b4 h1 | w>b6 h2 | w>b11 h3', { ...on(6), ...on(11) });
      word('has "tara"?', 'cyan');
      s.step('Is "tara" in the set? Check positions 1, 7 and 9. Bit 7 is 0, so "tara" was definitely never added. No database call needed.', 'w>b1 !cyan | w>b7 !cyan | w>b9 !cyan', { b7: 'red' }, { w: { t: 'tara: NO, for sure', tone: 'green', w: 160 } });
      s.set('b7', 'plain');
      word('has "asha"?', 'cyan');
      s.step('Is "asha" in the set? Bits 1, 4 and 9 are all 1. The answer is "maybe yes". Now check the real database.', 'w>b1 !cyan | w>b4 !cyan | w>b9 !cyan', { w: { t: 'asha: maybe', tone: 'amber' } });
      word('has "dev"?', 'cyan');
      s.step('"dev" was never added. But its bits 1, 6 and 11 were set by other names. The filter says "maybe": a false positive.', 'w>b1 !cyan | w>b6 !cyan | w>b11 !cyan', { w: { t: 'dev: maybe (wrong!)', tone: 'red', w: 170 } });
    }),
  ],

  'distributed-transactions': [
    scene('Two-phase commit: everybody votes first', 280, (s) => {
      s.node('c', 80, 140, 'Coordinator', 'gear', { tone: 'amber' });
      s.node('o', 320, 50, 'Orders DB', 'db', { s: 'waiting', w: 110 });
      s.node('p', 320, 140, 'Payment DB', 'db', { s: 'waiting', w: 110 });
      s.node('i', 320, 230, 'Stock DB', 'db', { s: 'waiting', w: 110 });
      s.link('c-o', 'c-p', 'c-i');
      s.step('One purchase must change three databases. All three must succeed, or none of them.');
      s.step('Phase 1, prepare: the coordinator asks everybody, "Can you do it?" They lock the rows and vote.', 'c>o ready? | c>p ready? | c>i ready?', { 'o,p,i': 'amber|rows locked' }, 'o>c YES !green | p>c YES !green | i>c YES !green');
      s.step('Phase 2, commit: all said yes, so the coordinator tells everybody to save.', 'c>o COMMIT !green | c>p COMMIT !green | c>i COMMIT !green', { 'o,p,i': 'green|saved' });
      s.setAll(['o', 'p', 'i'], 'plain|waiting');
      s.step('Next purchase: the stock database votes NO, the item is sold out. So everybody must undo.', 'c>o ready? | c>p ready? | c>i ready?', 'o>c YES !green | p>c YES !green | i>c NO !red', 'c>o ROLLBACK !red | c>p ROLLBACK !red | c>i ROLLBACK !red', { 'o,p,i': 'plain|nothing changed' });
      s.step('The weak point: if the coordinator crashes after the vote, all databases keep their rows locked and wait. That is why microservices often use a Saga.', 'c>o ready? | c>p ready? | c>i ready?', { 'o,p,i': 'amber|rows locked' }, { c: 'down|crashed' }, { 'o,p,i': 'red|still locked' });
    }),
  ],
};
