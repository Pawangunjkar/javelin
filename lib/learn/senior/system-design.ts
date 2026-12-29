import { scene, type Anim } from '../stage';

const ring = (deg: number, r = 100, cx = 135, cy = 140): [number, number] => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
};

export const systemDesign: Record<string, Anim[]> = {
  'vertical-vs-horizontal-scaling': [
    scene('Scaling out until the database says no', 300, (s) => {
      s.node('lb', 45, 130, 'LB', 'scale', { tone: 'amber' });
      [40, 130, 220].forEach((y, i) => s.node(`a${i}`, 165, y, `${['Pods 1-4', 'Pods 5-8', 'Pods 9-12'][i]}`, 'server', { s: 'pool 50 each', load: 40, o: i ? 0 : 1, w: 100 }));
      s.node('db', 345, 130, 'Postgres', 'db', { s: '200 / 500 conn', load: 40, tone: 'violet', w: 120 });
      s.link('lb>a0', 'a0>db');
      s.step('Four pods, each with a pool of 50 connections. The database sees 200 connections, and the limit is 500.', 'lb>a0 *4', 'a0>db *4');
      s.link('lb>a1', 'a1>db');
      s.step('Traffic doubles, so the autoscaler doubles the pods. Throughput doubles too. So far it is linear.', { a1: 'show' }, 'lb>a0 *3 | lb>a1 *3', 'a0>db *3 | a1>db *3', { db: { s: '400 / 500 conn', load: 78, tone: 'amber' } });
      s.link('lb>a2', 'a2>db');
      s.step('The next scale-out needs 600 connections. The database refuses 100 of them, and all pods get slower.', { a2: 'show' }, 'a0>db *3 | a1>db *3 | a2>db !red *3', { db: { s: 'too many clients', load: 100, tone: 'red' }, a2: 'red|timeouts' });
      s.step('This is the real law of scaling: the shared part decides. More app servers only move the queue to the database.', { 'a0,a1': { tone: 'amber', s: 'waiting' } });
      s.node('pg', 318, 250, 'PgBouncer', 'router', { s: '600 in, 60 out', tone: 'green', w: 116 });
      s.link('a0>pg', 'a1>pg', 'a2>pg', 'pg>db');
      s.step('Fix one: a transaction pooler. Six hundred client connections share about 60 real ones, because each is busy only for milliseconds.', { 'a0-db,a1-db,a2-db': 'hide' }, 'a0>pg *3 | a1>pg *3 | a2>pg *3', 'pg>db *2', { db: { s: '60 busy conn', load: 55, tone: 'green' }, 'a0,a1,a2': { tone: 'green', s: 'pool 50 each' } });
      s.step('Fix two: remove work from the shared part with caching, read replicas and batching. Sharding is the last step, not the first.');
    }),
  ],

  'load-balancing': [
    scene('Herding, and the power of two choices', 300, (s) => {
      s.node('l1', 55, 90, 'LB 1', 'scale', { tone: 'amber', s: 'old numbers' , w: 90 });
      s.node('l2', 55, 210, 'LB 2', 'scale', { tone: 'amber', s: 'old numbers', w: 90 });
      const y = [40, 113, 186, 259];
      [12, 9, 2, 11].forEach((n, i) => s.node(`s${i}`, 335, y[i], `Server ${i + 1}`, 'server', { s: `${n} in flight`, load: n * 6, w: 110 }));
      s.link('l1-s0~', 'l1-s1~', 'l1-s2~', 'l1-s3~', 'l2-s0~', 'l2-s1~', 'l2-s2~', 'l2-s3~');
      s.step('Several balancers share the servers. Each one has load numbers that are some hundred milliseconds old.');
      s.step('Everybody picks the least loaded server. In the old numbers that is server 3, for all of them, at the same moment.', 'l1>s2 *6 | l2>s2 *6', { s2: { s: '26 in flight', load: 100, tone: 'red' } });
      s.step('This is herding. The best server becomes the worst one, and in the next round everybody jumps to another one.', 'l1>s1 *5 | l2>s1 *5', { s1: { s: '24 in flight', load: 96, tone: 'red' }, s2: { s: '14 in flight', load: 60, tone: 'plain' } });
      s.step('Power of two choices: pick two servers at random, and send the request to the better one of the two.', { 'l1-s0,l1-s2': 'amber', s1: { s: '11 in flight', load: 55, tone: 'plain' }, s2: { s: '9 in flight', load: 45 } }, 'l1>s2 P2C !green');
      s.step('The other balancer gets two other servers. The choices spread, although the numbers are old.', { 'l2-s1,l2-s3': 'cyan' }, 'l2>s1 P2C !green', 'l1>s0 !green | l2>s3 !green | l1>s2 !green', { 's0,s1,s2,s3': { load: 52, tone: 'green', s: '10 in flight' } });
      s.step('A new server starts with a cold JVM and empty caches. Slow start gives it a small weight first and raises it over 30 seconds.', { s3: { s: 'weight 10%', load: 85, tone: 'amber' } }, 'l1>s3', { s3: { s: 'weight 100%', load: 50, tone: 'green' } });
      s.step('Before a deploy, the server is drained: no new requests, but open ones may finish. Without draining, every deploy creates some 502 errors.', { s0: { tone: 'gray', s: 'draining 3', load: 15 } }, 's0>l1 last answers !green *3');
    }),
  ],

  caching: [
    scene('The race that keeps old data in the cache', 270, (s) => {
      s.node('r', 60, 60, 'Reader', 'server', { s: 'thread A', tone: 'blue', w: 90 });
      s.node('w', 60, 210, 'Writer', 'server', { s: 'thread B', tone: 'orange', w: 90 });
      s.node('c', 330, 60, 'Redis', 'cache', { s: 'empty', tone: 'amber', w: 120 });
      s.node('d', 330, 210, 'Postgres', 'db', { s: 'price = 100', tone: 'violet', w: 120 });
      s.link('r-c', 'r-d', 'w-c', 'w-d');
      s.step('Cache-aside looks safe: write to the database, then delete the key. But look at two threads at the same time.');
      s.step('Thread A has a cache miss and reads 100 from the database. Then it pauses, for example for garbage collection.', 'r>c GET', 'c>r miss !red', 'd>r 100 !violet', { r: 'amber|has 100, paused' });
      s.step('Now thread B writes 80 and deletes the key. That is correct, but there is nothing to delete yet.', 'w>d 80 !red', { d: '|price = 80' }, 'w>c DEL !red');
      s.step('Thread A wakes up and stores its old 100. The cache is now wrong until the TTL ends, and nobody will correct it.', 'r>c SET 100 !red', { c: 'red|100, stale', r: 'blue|thread A' });
      s.step('Fix: store a version, and let a small Lua script accept only newer ones. Version 7 cannot overwrite version 8.', 'w>c v8 = 80 !green', { c: 'green|80, v8' }, 'r>c v7 = 100 !red', 'c>r refused !red');
      s.step('Or let the change log do it: Debezium reads the WAL and deletes the key after each commit. A short TTL is the safety net.', 'd>c invalidate !green', { c: 'amber|empty' });
    }),
    scene('Stampede: one key expires, the database dies', 250, (s) => {
      s.node('a', 60, 125, '40 pods', 'server', { s: '20k req/s', tone: 'blue', w: 94 });
      s.node('c', 205, 50, 'Redis', 'cache', { s: 'hot key, 1 s left', tone: 'amber', w: 120 });
      s.node('d', 340, 195, 'Postgres', 'db', { s: 'query = 300 ms', load: 15, tone: 'violet', w: 120 });
      s.link('a-c', 'a-d');
      s.step('One very hot key serves 20,000 requests per second. Behind it is a heavy query of 300 milliseconds.', 'a>c *8');
      s.step('The key expires. In the 300 milliseconds until the first query is done, 6,000 requests miss and all run the same query.', { c: 'red|expired' }, 'a>d !red *12', { d: { load: 100, tone: 'red', s: '6000 x same query' } });
      s.step('Single flight: only one caller per pod loads the value, all others wait for the same future. Now it is 40 queries, not 6,000.', { a: 'blue|1 loader per pod' }, 'a>d *3', { d: { load: 40, tone: 'amber', s: '40 queries' } });
      s.step('A short lock in Redis reduces 40 to 1. The others get the stale value for a moment, instead of waiting.', 'a>c SET NX lock', 'a>d 1 query !green', { d: { load: 15, tone: 'green', s: '1 query' }, c: 'amber|stale is OK' });
      s.step('Best for hot keys: refresh before expiry. Caffeine calls this refreshAfterWrite. Users never see the miss.', 'd>a 300 ms !violet', 'a>c SET, TTL + jitter !green', { c: 'green|fresh' });
    }),
  ],

  cdn: [
    scene('Origin shield, and serving stale on purpose', 290, (s) => {
      s.node('e1', 60, 50, 'Edge BOM', 'cloud', { tone: 'cyan', w: 92 });
      s.node('e2', 60, 145, 'Edge FRA', 'cloud', { tone: 'cyan', w: 92 });
      s.node('e3', 60, 240, 'Edge SYD', 'cloud', { tone: 'cyan', w: 92 });
      s.node('sh', 220, 145, 'Shield', 'cache', { s: 'one big cache', tone: 'amber', w: 104 });
      s.node('o', 362, 145, 'Origin', 'server', { s: 'your cost', tone: 'violet', w: 92 });
      s.link('e1-sh', 'e2-sh', 'e3-sh', 'sh-o');
      s.step('A big CDN has hundreds of edge locations, and every one has its own cache. A new file means hundreds of misses.');
      s.step('A shield is a second cache level. All edges ask the shield, and only one request goes to your origin.', 'e1>sh app.js | e2>sh app.js | e3>sh app.js', 'sh>o 1 request', 'o>sh !violet', 'sh>e1 !green | sh>e2 !green | sh>e3 !green');
      s.step('The cache key decides everything. With all query parameters in the key, the parameter utm_source creates a new copy for every campaign.', 'e1>sh ?utm=a !red | e2>sh ?utm=b !red | e3>sh ?utm=c !red', 'sh>o !red *5', { o: { tone: 'red', s: 'hit ratio 40%' } });
      s.step('So normalize the key: keep only parameters that change the content, and never vary on the whole User-Agent.', { o: { tone: 'violet', s: 'hit ratio 97%' } });
      s.step('Stale-while-revalidate: the edge answers at once with the old copy, and refreshes it in the background.', { e2: 'amber|stale, 10 s old' }, 'e2>sh refresh', 'sh>e2 304 !green', { e2: 'green|fresh' });
      s.step('Stale-if-error: the origin is down, but the edge still serves the last good copy. For users nothing happened.', { o: 'down|503' }, 'sh>o !red *2', { 'e1,e2,e3': 'amber|serves stale' });
    }),
  ],

  'database-sharding': [
    scene('Move a shard bucket without downtime', 310, (s) => {
      s.node('app', 60, 60, 'App', 'server', { tone: 'blue' });
      s.node('m', 205, 60, 'Bucket map', 'book', { s: '1024 buckets', tone: 'amber', w: 116 });
      s.node('a', 110, 235, 'Shard A', 'db', { s: 'buckets 0-511', load: 92, tone: 'red', w: 120 });
      s.node('b', 320, 235, 'Shard B', 'db', { s: 'buckets 512-1023', load: 45, tone: 'green', w: 128 });
      s.link('app-m', 'm-a', 'm-b', 'a>b~');
      s.step('Never use the hash modulo the number of servers: 4 servers to 5 moves 80 percent of the rows.');
      s.step('Use many logical buckets. A key always belongs to the same bucket, and only a small map says where the bucket lives.', 'app>m user 7', 'm>a bucket 301');
      s.step('Shard A is hot. We move bucket 301. Step 1: copy a snapshot, while A still serves all reads and writes.', 'a>b snapshot !violet *5', { b: '|copying 301' });
      s.step('Step 2: catch up from the write-ahead log, until the delay is only some milliseconds.', 'app>m write', 'm>a write', 'a>b WAL !violet *3', { b: '|301 lag 20 ms' });
      s.step('Step 3: the cutover. Block writes for this one bucket, wait for the last log record, and change the map in one step.', { a: 'amber|301 read-only' }, 'a>b last LSN !violet', { m: 'green|301 lives in B', a: { tone: 'green', s: '511 buckets', load: 60 }, b: { s: '513 buckets', load: 60 } });
      s.step('A pod with an old map asks shard A. A must refuse with the new version, so the pod reloads the map. Without this check, data is lost.', 'app>a old map !red', 'a>app moved, v18 !amber', 'app>b !green');
    }),
    scene('Why scatter-gather gets slow', 230, (s) => {
      s.node('r', 60, 115, 'Router', 'gear', { s: 'waits for all', tone: 'amber', w: 100 });
      for (let i = 0; i < 10; i += 1) s.cell(`c${i}`, 190 + (i % 5) * 48, 85 + Math.floor(i / 5) * 60, `S${i + 1}`, { tone: 'blue' });
      s.text('p', 286, 200, 'each shard: 99% under 10 ms', { fs: 12.5 });
      s.step('One shard answers 99 percent of its queries in 10 milliseconds. Only 1 percent is slow, for example one second.');
      s.step('A query without the shard key must ask all shards, and wait for the slowest one.', 'r>c0 | r>c2 | r>c4 | r>c5 | r>c7 | r>c9', { 'c0,c1,c2,c3,c4,c5,c6,c8,c9': 'green', c7: 'red' });
      s.step('With 10 shards, 1 minus 0.99 to the power of 10 is about 10 percent. So every tenth query is slow.', { p: { t: '10 shards: 10% slow' } });
      s.step('With 100 shards it is 63 percent. The rare case of one shard became the normal case of the system.', { p: { t: '100 shards: 63% slow', tone: 'red' } });
      s.step('So choose the shard key from the most frequent query, and send the others to a search index or a second table.');
    }),
  ],

  replication: [
    scene('Split brain, and how an epoch stops it', 300, (s) => {
      s.node('app', 55, 150, 'App', 'server', { tone: 'blue' });
      s.node('a', 210, 60, 'Node A', 'db', { s: 'leader, epoch 7', tone: 'amber', w: 124 });
      s.node('b', 210, 240, 'Node B', 'db', { s: 'follower', w: 124 });
      s.node('c', 355, 150, 'Consensus', 'network', { s: 'etcd, epoch 7', tone: 'violet', w: 112 });
      s.link('app-a', 'app-b', 'a>b~', 'a-c', 'b-c');
      s.step('Node A is the leader. It holds a lease in etcd and must renew it every few seconds.', 'a>c renew !violet', 'app>a write', 'a>b WAL !violet');
      s.step('Asynchronous replication: A confirms before B has the record. If A dies now, the last writes are lost. That loss is your RPO.', 'app>a write', 'a>app OK !green', { a: 'red|2 writes ahead' });
      s.step('The network of A breaks, but A itself still runs. The lease ends, and B becomes the leader with epoch 8.', { 'a-c': 'red' }, 'b>c epoch 8? !violet', 'c>b yes !green', { b: 'amber|leader, epoch 8', c: '|epoch 8' });
      s.step('Now two nodes believe that they are the leader. Clients with an old connection still write to A. This is split brain.', 'app>a write !red | app>b write', { a: 'red|leader, epoch 7' });
      s.step('Fencing: A must stop writing when it cannot renew its lease, and everybody refuses messages with an old epoch.', 'a>b epoch 7 !red', 'b>a refused, 8 !amber', { a: 'gray|fenced' });
      s.step('When A comes back, it has two writes that nobody else has. pg_rewind throws them away, and A follows B.', 'b>a WAL !violet *3', { a: 'plain|follower, epoch 8', 'a-c': 'gray' });
      s.step('Quorum commit avoids the loss: wait until one of two followers has the record. The price is one network round trip per commit.');
    }),
  ],

  'cap-theorem': [
    scene('Five nodes, one broken network: who may write?', 290, (s) => {
      s.zone('z1', 10, 20, 235, 190, 'Side 1', { tone: 'green', o: 0 });
      s.zone('z2', 262, 20, 148, 190, 'Side 2', { tone: 'red', o: 0 });
      const p: Array<[number, number]> = [[70, 75], [185, 75], [128, 165], [336, 75], [336, 165]];
      p.forEach(([x, y], i) => s.node(`n${i}`, x, y, `N${i + 1}`, 'db', { s: i ? 'follower' : 'leader', tone: i ? 'blue' : 'amber', w: 82 }));
      s.link('n0-n1', 'n0-n2', 'n0-n3', 'n0-n4');
      s.text('t', 210, 245, 'majority of 5 = 3', { fs: 14 });
      s.step('A Raft cluster of five. A write counts only when a majority has it: three of five.', 'n0>n1 x=1 | n0>n2 x=1 | n0>n3 x=1 | n0>n4 x=1', 'n1>n0 ok !green | n2>n0 ok !green');
      s.step('The network splits into three and two nodes. No node crashed, they only cannot hear each other.', { 'n0-n3,n0-n4': 'red', z1: 'show', z2: 'show' }, { 'n0-n3,n0-n4': 'hide' });
      s.step('Side 1 has three nodes. It is a majority, so it keeps working. This side stays consistent and available.', 'n0>n1 x=2 | n0>n2 x=2', 'n1>n0 ok !green | n2>n0 ok !green', { t: { t: 'side 1: 3 of 5, writes OK', tone: 'green' } });
      s.step('Side 2 starts elections again and again, but two votes are never enough. It refuses writes. That is the C in CP.', { 'n3,n4': 'red|no quorum' }, 'n3>n4 vote? !red', { t: { t: 'side 2: 2 of 5, refuses', tone: 'red' } });
      s.step('Reads are the trap: a follower on side 2 can still answer, with old data. Linearizable reads must ask the quorum too.', { n4: 'amber|x=1, old', t: { t: 'stale read possible', tone: 'amber' } });
      s.step('The bigger daily question is PACELC: else, without a partition, do you pay latency for consistency? A quorum over regions costs 60 milliseconds or more.', { z1: 'hide', z2: 'hide', 'n0-n3,n0-n4': 'gray show', 'n3,n4': 'blue|follower' }, 'n0>n3 log !violet | n0>n4 log !violet', { t: { t: 'PACELC: latency or consistency', tone: 'plain' } });
    }),
  ],

  'consistency-models': [
    scene('Read your own writes, with a log position', 280, (s) => {
      s.node('u', 50, 140, 'Client', 'laptop', { s: 'token: none', tone: 'blue', w: 92 });
      s.node('api', 180, 140, 'API', 'server', { w: 74 });
      s.node('l', 335, 55, 'Leader', 'db', { s: 'LSN 900', tone: 'amber', w: 104 });
      s.node('f', 335, 225, 'Replica', 'db', { s: 'LSN 900', w: 104 });
      s.link('u-api', 'api-l', 'api-f', 'l>f~');
      s.step('Reads go to the replica, writes go to the leader. The LSN is the position in the write-ahead log.');
      s.step('The client changes the address. The leader commits it at position 905. The replica is still at 900.', 'u>api PUT', 'api>l UPDATE !red', { l: '|LSN 905' }, 'l>api 905 !green', 'api>u 200 !green');
      s.step('The page reloads and reads from the replica. The user sees the old address and thinks the save did not work.', 'u>api GET', 'api>f SELECT', 'f>u old address !red', { f: 'red|LSN 900' });
      s.step('Read-your-writes: give the client a token with the position of its last write.', 'l>api 905 !green', 'api>u token 905 !green', { u: 'green|token: 905' });
      s.step('The next read brings the token. The replica is behind, so the API waits some milliseconds, or it asks the leader.', 'u>api GET + 905', 'api>f 905?', { f: 'amber|900, waits' }, 'l>f WAL !violet', { f: 'green|LSN 905' }, 'f>u new address !green');
      s.step('This is much cheaper than linearizable reads for everybody. Only the one client that wrote has to wait.');
      s.step('Monotonic reads need the same trick: remember the newest position the client has seen, so time never runs backwards.', { u: 'green|seen: 905' });
    }),
  ],

  'consistent-hashing': [
    scene('Virtual nodes, and a node that fails', 300, (s) => {
      s.zone('zr', 35, 40, 200, 200, '', { tone: 'gray' });
      const own = ['A', 'B', 'C', 'A', 'C', 'B', 'A', 'B', 'C', 'A', 'C', 'B'];
      const tone = { A: 'blue', B: 'green', C: 'violet' } as const;
      own.forEach((n, i) => s.dot(`v${i}`, ...ring(i * 30), n, { w: 32, h: 32, tone: tone[n as 'A'] }));
      s.node('a', 340, 60, 'A', 'server', { s: '33% of keys', load: 33, tone: 'blue', w: 112 });
      s.node('b', 340, 140, 'B', 'server', { s: '33% of keys', load: 33, tone: 'green', w: 112 });
      s.node('c', 340, 220, 'C', 'server', { s: '33% of keys', load: 33, tone: 'violet', w: 112 });
      s.step('Each server has many places on the ring, its virtual nodes. Here are 4 each, in production it is 100 to 200.');
      s.step('With one place per server, the parts would be very different. With 100 places, the difference is only about 10 percent.');
      s.step('Server B dies. Its places disappear, and each key goes to the next place in clock direction.', { b: 'down|crashed', 'v1,v5,v7,v11': 'dim' });
      s.step('Because its places were mixed, the load of B splits over A and C. Without virtual nodes, one neighbour would get everything and fall too.', { a: { s: '50% of keys', load: 50 }, c: { s: '50% of keys', load: 50 } });
      s.step('But hashing balances keys, not traffic. One very hot key still kills one server.', { a: { s: 'hot key', load: 100, tone: 'red' } });
      s.step('Bounded loads: no server may have more than 1.25 times the average. Extra requests walk on to the next server.', { a: { s: 'limit 1.25x', load: 62, tone: 'amber' }, c: { s: 'takes the rest', load: 62 } });
      s.step('For a fixed, numbered list of servers, jump hash needs no memory at all. But you can only add or remove at the end.');
    }),
  ],

  'message-queues': [
    scene('Lag, a poison message and a rebalance', 310, (s) => {
      s.node('p', 48, 130, 'Orders', 'cart', { tone: 'blue' });
      ['P0', 'P1', 'P2'].forEach((t, i) => {
        s.node(t, 180, 45 + i * 85, `Partition ${i}`, 'queue', { s: 'lag 0', w: 104 });
        s.node(`c${i}`, 345, 45 + i * 85, `Consumer ${i + 1}`, 'server', { s: `reads P${i}`, tone: 'green', w: 108 });
        s.link(`p>${t}`, `${t}>c${i}`);
      });
      s.step('The key of the message decides the partition. Order is safe only inside one partition.', 'p>P0 key 7 | p>P1 key 3 | p>P2 key 5', 'P0>c0 | P1>c1 | P2>c2');
      s.step('Consumer 2 gets a message that it cannot read. It throws, does not commit, and reads the same message again. Forever.', 'P1>c1 bad !red', 'c1>P1 retry !red', 'P1>c1 bad !red', { c1: 'red|stuck at 512', P1: 'red|lag 80,000' });
      s.node('d', 345, 287, 'orders.DLT', undefined, { h: 34, w: 108, tone: 'orange' });
      s.step('So limit the retries. After three tries with a pause, the message goes to a dead letter topic, and the partition moves on.', 'c1>d bad !orange', { c1: 'green|reads P1' }, 'P1>c1 *6', { P1: 'plain|lag 0' });
      s.step('Processing is slow: more than max.poll.interval, five minutes. The group thinks consumer 3 is dead and starts a rebalance.', { c2: 'amber|9 min batch', P2: 'amber|lag 9,000' }, { c2: 'red|kicked out' });
      s.step('Consumer 1 takes partition 2 and starts at the last commit. The whole batch is processed twice.', { 'P2-c2': 'hide' }, 'P2>c0 same batch !red *4', { c0: 'amber|P0 + P2' });
      s.step('So at-least-once is the normal case. Make the handler idempotent, keep batches small, and alert on lag in seconds, not in messages.', { P2: 'plain|lag 0', c0: 'green|P0 + P2' });
    }),
  ],

  'rate-limiting': [
    scene('One limit, many gateways, one race', 290, (s) => {
      s.node('u', 48, 145, 'Client', 'laptop', { s: 'limit 100', tone: 'blue', w: 84 });
      s.node('g1', 185, 60, 'Gateway 1', 'door', { w: 98 });
      s.node('g2', 185, 230, 'Gateway 2', 'door', { w: 98 });
      s.node('r', 345, 145, 'Redis', 'cache', { s: 'count = 99', tone: 'amber', w: 116 });
      s.link('u-g1', 'u-g2', 'g1-r', 'g2-r');
      s.step('The limit is 100 per minute, over all gateways. So the counter is in Redis. It is at 99 now.');
      s.step('Two requests arrive together. Both gateways read 99, and both think: one more is fine.', 'u>g1 | u>g2', 'g1>r GET | g2>r GET', 'r>g1 99 !green | r>g2 99 !green');
      s.step('Both allow and both write 100. We let 101 requests through. With 50 gateways it is much worse.', 'g1>r SET 100 !red | g2>r SET 100 !red', { r: 'red|count = 100' });
      s.step('Check and change must be one step. A Lua script runs alone inside Redis, so nobody can come in between.', { r: 'amber|count = 99' }, 'g1>r EVAL', { r: 'green|count = 100' }, 'r>g1 allow !green', 'g2>r EVAL', 'r>g2 429 !red');
      s.step('Token bucket in one hash: tokens and time of the last request. The script refills by the passed time. No timer job is needed.', { r: 'green|tokens, last_ms' });
      s.step('At very high traffic, each gateway takes a small packet of tokens, for example 10, and counts locally. You trade exactness for speed.', 'r>g1 10 tokens !green | r>g2 10 tokens !green', 'u>g1 *5 | u>g2 *5');
      s.step('Redis is down: fail open or fail closed? For normal traffic open, with a local limit. For login and payment, closed.', { r: 'down|down', 'g1,g2': 'amber|local limit' });
    }),
  ],

  'api-gateway': [
    scene('One deadline for the whole call tree', 300, (s) => {
      s.node('u', 45, 150, 'App', 'phone', { s: '1000 ms', tone: 'blue', w: 74 });
      s.node('g', 160, 150, 'Gateway', 'door', { s: '1000 ms left', tone: 'amber', w: 98 });
      s.node('o', 335, 50, 'Orders', 'server', { s: 'p99 120 ms', w: 108 });
      s.node('p', 335, 150, 'Prices', 'server', { s: 'p99 200 ms', w: 108 });
      s.node('r', 335, 250, 'Reviews', 'server', { s: 'p99 3000 ms', w: 108 });
      s.link('u-g', 'g-o', 'g-p', 'g-r');
      s.step('The start page needs three services. The gateway calls them in parallel and builds one answer.', 'u>g GET /home', 'g>o | g>p | g>r');
      s.step('Orders and prices are quick. Reviews has a bad day. With a default timeout of 30 seconds, the whole page waits.', 'o>g !green | p>g !green', { r: 'red|still working', g: 'red|threads blocked' });
      s.step('Better: a time budget. The gateway sends the deadline with every call, and each service stops when the time is over.', { g: 'amber|budget 800 ms' }, 'g>o 800 | g>p 800 | g>r 800', 'o>g !green | p>g !green');
      s.step('After 800 milliseconds the gateway answers without reviews. A partial page is better than an error page.', { r: 'gray|cancelled' }, 'g>u OK !green');
      s.step('Retries multiply. Three tries in the app, three in the gateway and three in the service are 27 calls for one click.', 'u>g !red *3', 'g>r !red *9', { r: { tone: 'red', s: '27 calls' } });
      s.step('So retry at one level only, with a retry budget of about 10 percent, and only for idempotent calls.', { r: 'plain|p99 3000 ms' });
      s.step('Keep business rules out of the gateway. It does login, limits, routing and tracing. Otherwise it becomes the new monolith that all teams must change.', { g: 'green|thin' });
    }),
  ],

  'monolith-vs-microservices': [
    scene('Take one service out, without a big bang', 310, (s) => {
      s.node('f', 60, 60, 'Facade', 'door', { s: '100% monolith', tone: 'amber', w: 108 });
      s.node('m', 225, 60, 'Monolith', 'server', { tone: 'blue', w: 96 });
      s.node('md', 225, 240, 'Old DB', 'db', { s: 'invoices', tone: 'blue', w: 96 });
      s.link('f>m', 'm>md');
      s.step('First put a facade in front. It sends everything to the monolith, but now you can change the route without the clients.', 'f>m *4', 'm>md *4');
      s.node('n', 360, 60, 'Billing', 'server', { tone: 'green', w: 92 });
      s.node('nd', 360, 240, 'New DB', 'db', { s: 'empty', tone: 'green', w: 92 });
      s.link('n>nd', 'md>nd~');
      s.step('The new service gets its own database. Change data capture copies the old rows and all new changes.', 'md>nd CDC !violet *5', { nd: '|in sync' });
      s.step('Shadow traffic: both calculate, only the old answer counts. You compare the results until the differences are zero.', 'f>m', 'm>n copy !cyan *3', { n: 'green|0.2% differ' }, { n: 'green|0% differ' });
      s.step('Now the reads move, then the writes for 1 percent of the customers, then 10, then all. One click brings you back.', { f: '|10% billing' }, 'f>m *5', 'm>n | m>n');
      s.step('The dangerous moment: who owns the data? Only one side may write. So the direction of the copy turns around at the switch.', { f: '|100% billing', 'md-nd': 'hide' }, 'm>n *4', 'n>nd *4', 'nd>md CDC back !violet *2');
      s.step('At last, delete the old code and the old tables. Many teams stop before this step and then pay for two systems.', { md: 'gray|no invoices' });
      s.step('If you must always deploy both together, you built a distributed monolith. Then the border is wrong, and merging back is a good decision.');
    }),
  ],

  'sql-vs-nosql': [
    scene('Inside an LSM tree: why Cassandra writes so fast', 320, (s) => {
      s.node('w', 55, 55, 'Write', 'file', { s: 'k7 = 5', tone: 'blue', w: 82 });
      s.node('log', 190, 55, 'Commit log', 'disk', { s: 'append only', tone: 'gray', w: 104 });
      s.node('mem', 340, 55, 'Memtable', 'cpu', { s: 'sorted, in RAM', tone: 'amber', w: 116 });
      s.link('w>log', 'log>mem');
      s.step('A write goes to the end of a log and into a sorted table in memory. No page is read from disk. That is why writes are fast.', 'w>log', 'log>mem', { mem: '|k7 = 5' });
      const l = (id: string, x: number, y: number, t: string, tone: 'cyan' | 'violet', w = 116) => s.cell(id, x, y, t, { tone, w, h: 34 });
      l('s1', 340, 150, 'k2 k7=5 k9', 'cyan');
      s.step('When the memory table is full, it is written to disk as one sorted file, an SSTable. This file never changes again.', 'mem>s1 flush !violet', { mem: '|empty' });
      l('s2', 210, 150, 'k1 k7=6', 'cyan'); l('s3', 80, 150, 'k7=8 k8', 'cyan');
      s.step('Changes and deletes are only new records in new files. A delete is a tombstone. So one key can be in many files.', { 's1,s2,s3': 'cyan' });
      s.node('r', 60, 240, 'Read k7', 'search', { tone: 'orange', w: 84 });
      s.step('Now the read must look into all files and take the newest value. This is read amplification.', 'r>s3 | r>s2 | r>s1', { 's1,s2,s3': 'amber' });
      s.step('A bloom filter per file says: surely not here. So most files are skipped without touching the disk.', { s1: 'gray', s2: 'gray', s3: 'green' }, 'r>s3 !green');
      l('b', 270, 250, 'k1 k2 k7=8 k8 k9', 'violet', 190);
      s.step('Compaction merges files in the background and drops old values. It costs disk and CPU, just when your traffic is high.', 's3>b !violet | s2>b !violet | s1>b !violet', { 's1,s2,s3': 'hide' });
      s.step('A B+ tree is the opposite: it changes pages in place. Reads need 3 or 4 pages, but random writes and page splits cost more.');
    }),
  ],

  indexing: [
    scene('What a composite index can and cannot do', 330, (s) => {
      s.node('root', 210, 40, 'Root page', undefined, { s: 'status, created', w: 130, tone: 'amber' });
      s.node('i1', 105, 115, 'NEW ...', undefined, { w: 100 });
      s.node('i2', 315, 115, 'PAID ...', undefined, { w: 100 });
      s.link('root-i1', 'root-i2');
      const leaf = ['NEW 05', 'NEW 09', 'PAID 02', 'PAID 07', 'PAID 11', 'SENT 03'];
      leaf.forEach((t, i) => s.cell(`l${i}`, 40 + i * 68, 200, t, { w: 63, h: 34 }));
      s.node('heap', 210, 290, 'Table pages (heap)', undefined, { w: 190, tone: 'violet' });
      s.step('An index on status and created, for 100 million rows. It is only 4 levels deep, because one page of 8 kilobytes holds hundreds of entries.');
      s.step('Status equals PAID, and created after day 5. Go down once, then read the leaves from left to right. This is perfect.', { 'root,i2': 'green' }, 'root>i2', 'i2>l3', { 'l3,l4': 'green' });
      s.step('For each hit, the database must still fetch the row from the table. That is one random read per row.', 'l3>heap !violet | l4>heap !violet');
      s.step('With INCLUDE total, the answer is already in the index. An index-only scan never touches the table.', { heap: 'gray|not needed' });
      s.step('Only created, without status? The dates are sorted inside each status, not over all. The index is nearly useless here.', { 'root,i2,i1': 'red', 'l0,l1,l2,l3,l4,l5': 'red' });
      s.step('So the order is: columns with equals first, then the one range or sort column. After a range, the next column cannot limit the scan any more.', { 'root,i1,i2,l0,l1,l2,l3,l4,l5': 'plain' });
      s.step('And if 40 percent of the rows are PAID, the planner is right to read the full table. Many random reads are slower than one long scan.', { heap: 'amber|full scan wins' }, { 'l2,l3,l4': 'dim' });
    }),
  ],

  'forward-and-reverse-proxy': [
    scene('Why Nginx protects your Java threads', 190, (s) => {
      s.node('c', 55, 95, '5k phones', 'phone', { s: 'slow 4G', tone: 'blue', w: 92 });
      s.node('n', 195, 95, 'Nginx', 'router', { s: '5k connections', tone: 'amber', w: 112 });
      s.node('t', 345, 95, 'Tomcat', 'server', { s: '200 threads', load: 10, tone: 'green', w: 108 });
      s.link('c-n', 'n-t');
      s.step('Without a proxy, a slow phone needs 5 seconds to download the answer, and one Tomcat thread waits for it.', { n: 'dim' }, 'c>t *6', { t: { load: 100, tone: 'red', s: '200 / 200 busy' } });
      s.step('Two hundred slow phones are enough to block the whole server, although the CPU does nothing.');
      s.step('With buffering, Nginx takes the full answer in 2 milliseconds and frees the thread. Then it feeds the slow phone itself.', { n: 'show' }, 'c>n *5', 'n>t *5', 't>n 2 ms !green', { t: { load: 8, tone: 'green', s: '4 / 200 busy' } }, 'n>c 5 s !green');
      s.step('Nginx can hold thousands of connections, because it uses an event loop and not one thread per connection.', 'c>n *12');
      s.step('Keep connections to Tomcat open. Without upstream keepalive, each request pays a new handshake, and you run out of ports under load.', 'n>t reuse !green *6', { n: '|64 kept open' });
      s.step('Buffering is wrong for server-sent events and streaming answers of an AI model. The user would see nothing until the end. Switch it off there.', 't>n token !violet *6', { n: 'red|buffer full' }, 'n>c token !violet *6', { n: 'amber|buffering off' });
      s.step('Trust the X-Forwarded-For header only from your own proxy. A client can send it too, and fake any address.', 'c>n fake IP !red', 'n>t real IP !green');
    }),
  ],

  'heartbeats-and-health-checks': [
    scene('A pause of 40 seconds and two lock owners', 310, (s) => {
      s.node('a', 60, 65, 'Worker A', 'server', { s: 'has the lock', tone: 'green', w: 104 });
      s.node('b', 60, 235, 'Worker B', 'server', { s: 'waits', w: 104 });
      s.node('l', 215, 150, 'Lock', 'lock', { s: 'A, 30 s, token 33', tone: 'amber', w: 128 });
      s.node('st', 355, 150, 'Storage', 'disk', { s: 'last token 33', tone: 'violet', w: 108 });
      s.link('a-l', 'b-l', 'a-st', 'b-st');
      s.step('Worker A holds a lock with a lease of 30 seconds. It sends a heartbeat every 10 seconds to renew it.', 'a>l renew !green', 'l>a ok !green');
      s.step('Now the JVM of A stops for 40 seconds, for example because of a full garbage collection. A does not notice it.', { a: 'gray|paused 40 s' });
      s.step('No heartbeat, so the lease ends. This is correct. B gets the lock.', { l: 'red|expired' }, 'b>l lock?', 'l>b yes, 34 !green', { l: 'amber|B, 30 s, token 34', b: 'green|has the lock' });
      s.step('A wakes up. For A no time has passed, so it writes. B writes too. Both are sure that they own the lock.', { a: 'red|thinks: my lock' }, 'a>st write !red | b>st write', { st: 'red|corrupt file' });
      s.step('No timeout can prevent this. The storage must check. Every lock gives a growing number, the fencing token.', 'b>st token 34 !green', { st: 'violet|last token 34' });
      s.step('A arrives with token 33. The storage has already seen 34, so it refuses. The data is safe.', 'a>st token 33 !red', 'st>a refused !amber', { a: 'plain|no lock' });
      s.step('The same idea is everywhere: the epoch in Kafka, the term in Raft, and the version column in your own table.');
    }),
  ],

  idempotency: [
    scene('A crash between the payment and the answer', 310, (s) => {
      s.node('c', 50, 70, 'Client', 'phone', { s: 'key K1', tone: 'blue', w: 82 });
      s.node('api', 190, 70, 'Pay API', 'server', { w: 90 });
      s.node('bank', 350, 70, 'Bank', 'card', { s: '0 payments', tone: 'violet', w: 98 });
      s.link('c-api', 'api-bank');
      s.table('k', 85, 175, [60, 100, 90], ['key', 'state', 'answer'], [['', '', '']], { name: 'idempotency_key (key is UNIQUE)' });
      s.link('api-k0');
      s.step('A check in the code is not enough. Two parallel requests both find nothing, and both pay.');
      s.step('So insert first. The unique index lets exactly one request win, before any money moves.', 'c>api K1', 'api>k0 INSERT', { k0: { c: ['K1', 'STARTED', '-'], tone: 'amber' } });
      s.step('A second request with the same key gets a conflict. The answer is 409: still working, please try again soon.', 'c>api K1 again', 'api>k0 INSERT !red', 'api>c 409 !amber');
      s.step('The bank takes the money. Then our server crashes, before it can save the answer.', 'api>bank pay, K1', { bank: '|1 payment' }, { api: 'down|crashed' });
      s.step('The client tries again. The row says STARTED, but nobody works on it any more. We do not know if the money is gone.', { api: 'up|restarted' }, 'c>api K1', 'k0>api STARTED !amber', { k0: { tone: 'red' } });
      s.step('So send the same key to the bank. The bank also knows K1 and only returns the old result. No second payment.', 'api>bank pay, K1', 'bank>api same result !green', { k0: { c: ['K1', 'DONE', '201'], tone: 'green' } }, 'api>c 201 !green');
      s.step('Also save a hash of the body. The same key with another amount is a bug in the client, so answer 422.', 'c>api K1, other body !red', 'api>c 422 !red');
    }),
  ],

  'bloom-filters': [
    scene('Two hash values, k positions, zero disk reads', 290, (s) => {
      s.arr('b', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 120, { size: 34, gap: 4 });
      s.node('k', 80, 45, 'key', 'key', { s: 'user:42', tone: 'blue', w: 90 });
      s.node('d', 330, 235, 'SSTable', 'disk', { s: '10 ms per read', tone: 'violet', w: 116 });
      s.text('t', 125, 235, 'm bits, n keys, k hashes', { fs: 12.5 });
      s.step('The filter is only a bit array. A new key sets k bits. You need only two real hash values: position i is h1 plus i times h2.', 'k>b1 | k>b4 | k>b8', { 'b1,b4,b8': { t: '1', tone: 'green' } });
      s.step('A second key sets its own bits. Some can be the same, and that is normal.', { k: '|user:77' }, 'k>b3 | k>b4 | k>b9', { 'b3,b9': { t: '1', tone: 'green' } });
      s.step('Lookup user 99. One of its bits is 0, so this key was never added. No disk read. This answer is always right.', { k: 'amber|user:99' }, 'k>b1 | k>b6', { b6: 'red', d: 'gray|skipped' });
      s.step('Lookup user 55. All its bits are 1, but other keys set them. This is a false positive, and we read the disk for nothing.', { k: 'amber|user:55', b6: 'plain' }, 'k>b1 | k>b3 | k>b8', { 'b1,b3,b8': 'red' }, 'b8>d !red', { d: 'red|not found' });
      s.step('The size: about 10 bits per key and 7 hashes give 1 percent errors. Each 5 bits more make it 10 times better.', { 'b1,b3,b8': 'green', d: 'violet|10 ms per read', t: { t: '1 billion keys = 1.2 GB', tone: 'green' } });
      s.step('You must know n before. With two times more keys than planned, 1 percent becomes about 16 percent, and it is silent. So measure it.', { t: { t: '2x keys: 1% becomes 16%', tone: 'red' } });
      s.step('You cannot delete, because a bit may belong to many keys. Rebuild it, or use a cuckoo filter, which can delete.');
    }),
  ],

  'distributed-transactions': [
    scene('Two-phase commit: the coordinator dies', 280, (s) => {
      s.node('c', 60, 140, 'Coordinator', 'server', { s: 'phase 1', tone: 'amber', w: 112 });
      s.node('a', 330, 60, 'Orders DB', 'db', { s: 'idle', w: 124 });
      s.node('b', 330, 220, 'Stock DB', 'db', { s: 'idle', w: 124 });
      s.link('c-a', 'c-b');
      s.step('Phase 1: the coordinator asks both databases to prepare. Each one writes to its log and keeps its locks.', 'c>a PREPARE | c>b PREPARE', { 'a,b': 'amber|prepared, locks on' }, 'a>c yes !green | b>c yes !green');
      s.step('Both said yes. Now they have promised it. They may not commit and may not roll back on their own.');
      s.step('The coordinator crashes at exactly this moment. The databases do not know the decision.', { c: 'down|crashed' }, { 'a,b': 'red|in doubt' });
      s.step('The locks stay, for minutes or hours. Every other transaction on these rows waits. In Postgres, vacuum is blocked too.', { 'a,b': 'red|in doubt, blocking' });
      s.step('So 2PC gives atomic commits, but its availability is the product of all members. That is why services rarely use it between each other.');
      s.step('It lives on inside systems: Kafka transactions, Spanner and Flink use it, with a coordinator that is itself replicated.', { c: 'up|replicated' }, 'c>a COMMIT !green | c>b COMMIT !green', { 'a,b': 'green|committed' });
    }),
    scene('The outbox: one local commit, then a relay', 270, (s) => {
      s.node('o', 60, 75, 'Orders', 'server', { tone: 'blue', w: 86 });
      s.node('db', 210, 75, 'Orders DB', 'db', { s: 'order + outbox', tone: 'violet', w: 118 });
      s.node('cd', 355, 75, 'Relay', 'gear', { s: 'reads the WAL', tone: 'amber', w: 104 });
      s.node('k', 355, 210, 'Kafka', 'queue', { w: 90 });
      s.node('st', 190, 210, 'Stock', 'server', { s: 'seen: -', tone: 'green', w: 100 });
      s.link('o>db', 'db>cd', 'cd>k', 'k>st');
      s.step('The dual write problem: save the order, then send to Kafka. A crash in between, and the two sides never agree again.', 'o>db', 'o>k lost !red');
      s.step('The outbox pattern writes the event into a table, in the same local transaction as the order. Both or nothing.', 'o>db !green *2', { db: 'green|order + event 81' });
      s.step('A relay like Debezium reads the write-ahead log and publishes the event. It never misses a commit.', 'db>cd WAL !violet', 'cd>k event 81');
      s.step('The relay crashes after sending, before saving its position. After the restart it sends event 81 again.', { cd: 'down|crashed' }, { cd: 'up|reads the WAL' }, 'cd>k event 81 !amber');
      s.step('So the consumer stores the event id in the same transaction as its own change. The second one hits the unique key and is ignored.', 'k>st event 81', { st: 'green|seen: 81' }, 'k>st event 81 !amber', { st: 'green|81 again: skip' });
      s.step('Result: effectively once, with only local transactions. The price is a delay of some milliseconds, and an outbox table to clean.');
    }),
  ],
};
