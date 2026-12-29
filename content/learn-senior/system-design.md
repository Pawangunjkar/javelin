# vertical-vs-horizontal-scaling | Vertical vs Horizontal Scaling
> Scaling out is easy for stateless code. The real limit is always the part that all servers share.

## What really happens when you scale out
@anim 1

## The theory in two formulas
- **Amdahl:** if 5% of the work is serial (a lock, one leader), the maximum speed-up is 20x, with any number of servers.
- **Little's law:** `requests in flight = throughput × latency`. 2,000 requests per second at 50 ms means 100 requests at the same time. This is how you size thread pools and connection pools.

The **Universal Scalability Law** adds a second cost: servers that must talk to each other. Because of it, throughput can even go **down** when you add nodes.

## Size it like a senior
| Question | How to calculate |
|---|---|
| How many pods? | peak req/s ÷ (req/s of one pod at 60% CPU), plus one zone that may fail |
| DB connections needed | queries/s × average query time. 4,000 × 5 ms = 20 busy connections |
| Pool size per pod | busy connections ÷ pods, plus some reserve. Usually 5 to 15, not 50 |
| Failure of one of 3 zones | the others get 50% more load, so run at 60% or less |

A big pool does not make the database faster. A DB machine with 16 cores can run about 16 to 40 queries at the same time. More of them only wait inside the database, where you cannot see them.

```yaml Kubernetes: scale on the right signal
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 6            # survives the loss of one zone
  maxReplicas: 30           # 30 pods x pool 10 = 300 < DB limit
  metrics:
    - type: Pods
      pods:
        metric: { name: http_requests_in_flight }
        target: { type: AverageValue, averageValue: "40" }
  behavior:
    scaleDown: { stabilizationWindowSeconds: 300 }   # no flapping
```

## What breaks in production
- **CPU is the wrong signal** for apps that wait for I/O. CPU stays at 30% while all threads are blocked. Scale on requests in flight or queue lag.
- **Autoscaling is slow:** metric delay, new node, image pull and JVM warm-up can take 1 to 5 minutes. For a planned sale, scale before it.
- **Scale-in kills work.** Without a graceful shutdown, running requests are cut off.

## Interview questions
Q: You doubled the pods, but throughput is the same. How do you find the reason?
A: Something shared is full. I look at time spent waiting: connection pool wait time, DB active sessions and locks, a hot Redis key, an external API limit. In the DB, `pg_stat_activity` shows what the sessions wait for. Then I remove work there with a cache, a better index or batching, before I add hardware.
Q: When is a bigger machine the better answer?
A: For stateful systems, and earlier than many people think. One machine with 128 cores and 2 TB of RAM handles a lot, with normal transactions and joins. It saves a year of sharding work. I still need a replica for failover, because one machine is one point of failure.
Q: How do you choose the maximum number of pods?
A: From the limits behind them: DB connections, partitions in Kafka, limits of partner APIs. An autoscaler without this maximum turns a traffic peak into a database outage.

## Remember
Find the shared part first. Calculate with Little's law, cap the autoscaler by the database, and scale on waiting work, not on CPU.

# load-balancing | Load Balancing
> The algorithm is the easy part. Old load numbers, cold servers, long connections and deploys are the hard part.

## Why "least loaded" can be the worst choice
@anim 1

## L4 or L7, with the real differences
| | L4 (NLB, IPVS) | L7 (Envoy, Nginx, ALB) |
|---|---|---|
| Balances | Connections | Requests |
| HTTP/2 and gRPC | One connection stays on one server | Every call can go to another server |
| TLS | Can pass through | Ends here, so it can read headers |
| Retries, header routing | No | Yes |
| Extra latency | Tens of microseconds | About 0.5 to 2 ms |

**The gRPC trap:** a Kubernetes `ClusterIP` service is L4. gRPC keeps one HTTP/2 connection open for hours, so all calls of a client go to **one** pod. New pods get nothing. Fix it with a headless service plus client-side balancing, or with a mesh.

```yaml Envoy: P2C, outlier detection and slow start
clusters:
  - name: orders
    lb_policy: LEAST_REQUEST            # power of two choices by default
    least_request_lb_config:
      slow_start_config: { slow_start_window: 30s }
    outlier_detection:                  # passive health check
      consecutive_5xx: 5
      base_ejection_time: 30s
      max_ejection_percent: 30          # never remove everybody
```

## What breaks in production
- **Deep health checks** that call the database: the DB is slow for 10 seconds, all servers become "unhealthy" together, and the balancer has nobody left. Check only the process itself for removal. Many balancers have a **panic mode** that sends traffic to all when too many look sick.
- **Idle timeouts in the wrong order.** If the app closes a kept-open connection after 60 s and the balancer after 75 s, you get random 502 errors. The server's timeout must be **longer** than the balancer's.
- **Pod shutdown race in Kubernetes:** the pod stops before all proxies know it. Add a `preStop` sleep of 5 to 10 seconds, then shut down gracefully.

## Interview questions
Q: Why is random choice of two better than always taking the best?
A: Because load numbers are old and many balancers decide at the same time. They would all choose the same server. Two random candidates keep the choices spread, and already with two the longest queue grows only like log log n, not like log n / log log n as with pure random.
Q: How is the load balancer itself made highly available?
A: Two levels. DNS or anycast brings users to a region. There, routers spread packets over several L4 balancers with ECMP, and these use consistent hashing, so a connection survives when one of them dies. Small setups use two nodes with one virtual IP (VRRP).
Q: Would you use sticky sessions?
A: Only as an optimisation, for example for a warm local cache or WebSockets. Never for correctness. They make load uneven, and a dead server loses its users' sessions.

## Remember
Balance requests, not connections. Two random choices, passive ejection with a limit, slow start and draining.

# caching | Caching
> Reading from a cache is trivial. The senior topics are the race with writers, the stampede and the hot key.

## The race nobody tests
@anim 1

## The stampede
@anim 2

```java Two levels: Caffeine in the pod, Redis behind it
private final LoadingCache<Long, Product> local = Caffeine.newBuilder()
    .maximumSize(50_000)
    .refreshAfterWrite(Duration.ofSeconds(5))   // background reload, one thread per key
    .expireAfterWrite(Duration.ofSeconds(60))
    .recordStats()
    .build(this::loadFromRedisOrDb);            // single flight per key

Duration ttl() {                                // jitter: keys must not expire together
    return Duration.ofSeconds(300 + ThreadLocalRandom.current().nextInt(60));
}
```

## Choose with numbers
| Place | Read time | Problem |
|---|---|---|
| Caffeine (heap) | about 100 ns | Every pod has its own copy, invalidation needs pub/sub |
| Redis, same zone | 0.3 to 1 ms | Network, serialisation, one thread per shard |
| Postgres, page in RAM | 1 to 5 ms | Connections and CPU |

**Hit ratio is not linear.** From 90% to 99% sounds small, but the database gets 10 times less load. The other way round, a cache restart at 99% means **100 times** more load on the database. Can it survive that? If not, the cache is not an optimisation any more. It is a part you cannot lose.

## What breaks in production
- **Hot key:** one key gets 200,000 reads per second, but a Redis shard does about 100,000 commands. Put it in a local cache for 1 second, or store copies `key#1` to `key#10`.
- **Big key:** a value of 5 MB blocks the single Redis thread for everybody. Split it.
- **Penetration:** requests for ids that do not exist always miss. Cache the "not found" for a short time, or use a bloom filter.
- **Eviction policy:** the Redis default is `noeviction`. When memory is full, writes fail. For a cache set `allkeys-lru` or `allkeys-lfu`.

## Interview questions
Q: Why delete the key on a write, and not update it?
A: Two writers can update the database in one order and the cache in the other order. Then the cache stays wrong. A delete has no value that can be in the wrong order. A small race with readers remains, so I add a TTL, a version check, or invalidation from the change log.
Q: Is it possible to have a cache that is always consistent with the database?
A: Not without coordination on every access, which kills the speed. In practice I define how old data may be, for example 5 seconds for a price list. The checkout always reads the price from the database.
Q: Redis goes down. What does your service do?
A: Short timeouts of about 50 ms and a circuit breaker, so threads do not wait. Then the local cache, and a limit on parallel database loads. The rest gets a fast error. Sending everything to the database would only move the outage.

## Remember
Single flight, jitter and refresh before expiry. Write down how stale data may be, and test a cold cache.

# cdn | CDN (Content Delivery Network)
> A CDN is a large distributed cache in front of you. Your work is the cache key, the headers and the invalidation.

## Shield and stale answers
@anim 1

## The headers you should know by heart
```http Different rules for browser and CDN
# file with a hash in the name: cache forever
Cache-Control: public, max-age=31536000, immutable

# HTML or public API: the browser asks again, the edge keeps it 60 s
Cache-Control: public, max-age=0, s-maxage=60,
               stale-while-revalidate=30, stale-if-error=86400
ETag: "v42"
Surrogate-Key: product-42 category-7

# personal data
Cache-Control: private, no-store
```

`no-cache` does **not** mean "do not store". It means "store it, but ask before each use". `no-store` is the one that forbids storing.

## Invalidate in seconds
Purge by URL is not enough, because product 42 is on 300 pages. With **tags** (surrogate keys) each answer carries the ids it was built from. When product 42 changes, you purge the tag `product-42` once. For assets, never purge: use a new file name per build.

## More than static files
- **TLS near the user:** the handshake needs 2 round trips. With 15 ms to the edge and not 200 ms to the origin, even uncached API calls get faster.
- **Origin connections stay open**, so the edge needs no new handshake to you.
- **Edge code** is good for redirects, A/B tests, token checks. It is not good for logic that needs your database.

## What breaks in production
- **Private data in the public cache.** An answer with `Set-Cookie` or a user name is cached, and the next user gets it. This is the worst CDN accident. Make `private, no-store` the default of your API and open single routes.
- **Cache poisoning:** the app uses a header like `X-Forwarded-Host` in the page, but this header is not in the cache key. An attacker can then fill the cache with a bad page.
- **Deploy order:** new HTML points to new assets that are not uploaded yet, so the 404 is cached. Upload assets first, HTML last, and keep old assets for some days.

## Interview questions
Q: The hit ratio dropped from 95% to 60% after a release. What do you check?
A: The cache key and the headers. Usual reasons: a new query parameter, a new `Vary` header, a `Set-Cookie` on public pages, or a shorter `s-maxage`. I compare the cache status header of the top URLs before and after.
Q: How do you protect private videos on a CDN?
A: With signed URLs or signed cookies that end after some minutes. The edge checks the signature itself. The origin accepts only requests from the CDN, otherwise users go around it.
Q: Can you cache a page that is 95% the same for everybody?
A: Yes. Cache the common page, and load the personal 5% with a separate uncached call, or put it together at the edge.

## Remember
Cache key, `s-maxage`, stale answers, tags for purge. And `private, no-store` as the default for APIs.

# database-sharding | Database Sharding
> Sharding is a decision for years: the key you choose decides which queries stay cheap and which become impossible.

## Moving data while users write
@anim 1

## Why all-shard queries get slow
@anim 2

## Choose the shard key
| Key | Good | Bad |
|---|---|---|
| `tenant_id` | All data of one customer together, joins and transactions work | One huge tenant fills a shard |
| `user_id` (hash) | Even load | Cross-user queries touch all shards |
| Date (range) | Time queries, easy delete | All writes go to the newest shard |
| `tenant_id` + hash of `user_id` | Big tenants are split too | Tenant reports touch some shards |

A good key has **many values**, is in **almost every query**, and does **not change**.

## Things you lose
- **Transactions over shards.** You need sagas or 2PC.
- **Global unique constraints.** Unique e-mail needs its own small table, sharded by e-mail.
- **Auto increment.** Use Snowflake ids or UUIDv7. Both sort by time, so they are friendly to B+ trees.
- **Foreign keys and joins** to other shards. Copy small reference tables to every shard.
- **Simple operations.** Every migration, backup and failover now runs N times.

```java Lookup with a bucket, not with the server count
int bucket = Math.floorMod(Hashing.murmur3_32_fixed().hashLong(tenantId).asInt(), 1024);
DataSource ds = shardMap.shardFor(bucket);   // map is versioned and cached, shard verifies it
```

## Before you shard
Go through this list first: indexes and slow queries, archive old rows, table **partitioning** in one server, read replicas, a cache, a bigger machine, and moving one big table to its own database. Many companies stop here and never need sharding.

## Interview questions
Q: What is the difference between partitioning and sharding?
A: Partitioning splits a table inside one server. It helps with deletes and with skipping partitions, but CPU and memory stay the same. Sharding puts the parts on different servers, so writes scale too, but transactions and joins over parts are lost.
Q: One tenant has 40% of the traffic. What now?
A: Give this tenant its own shard. This works because the bucket map can place a bucket anywhere. If the tenant is still too big, I split it by a second key like `user_id`, and accept that its reports ask several shards.
Q: How do you find an order by order number, when the shard key is the customer?
A: Three ways: put the bucket number inside the order number, keep a lookup table from order to customer, or ask all shards when it is rare. I like the first one, because it needs no extra read.

## Remember
Logical buckets plus a versioned map. The key comes from the most frequent query. Shard last.

# replication | Replication
> Every replication setup answers two questions: how much data may we lose (RPO), and how long may we be down (RTO).

## Failover without two leaders
@anim 1

## What does "commit" wait for?
```sql PostgreSQL: durability per transaction
-- cluster: one of two replicas must confirm
ALTER SYSTEM SET synchronous_standby_names = 'ANY 1 (r1, r2)';

-- payment: safe on the replica's disk (default "on")
SET LOCAL synchronous_commit = on;

-- also visible for reads on the replica
SET LOCAL synchronous_commit = remote_apply;

-- click tracking: do not even wait for the local disk
SET LOCAL synchronous_commit = off;
```

| Mode | RPO | Cost |
|---|---|---|
| Async | Some ms to seconds of writes | None |
| Quorum, same region | 0 for one lost node | 0.5 to 2 ms per commit |
| Quorum, other region | 0 for one lost region | 60 ms or more per commit |

**One synchronous replica is a trap.** If it dies, the leader waits forever and writes stop. Always take "any 1 of 2".

## Physical or logical
- **Physical** (WAL bytes): exact copy, fast, same major version. For failover and reads.
- **Logical** (row changes): can copy some tables, other versions, other systems. For zero-downtime upgrades and CDC. DDL and sequences need care.

## What breaks in production
- **Replication slot of a dead consumer:** the leader keeps all WAL for it until the disk is full, and then the main database stops. Set `max_slot_wal_keep_size`.
- **Query conflicts:** a long report on the replica blocks replay, or it is cancelled. `hot_standby_feedback` helps, but makes bloat on the leader.
- **Lag hides:** measure it in seconds **and** in bytes. With no writes, "seconds since the last replay" grows although nothing is missing.

## Interview questions
Q: How do you avoid split brain?
A: With a majority and a lease. The leader lives only as long as it can renew its lease in etcd or ZooKeeper, and stops itself before the lease ends. The new leader has a higher epoch, and everybody refuses the old one. Tools like Patroni do this. Two nodes alone cannot do it, you need a third vote.
Q: After a failover, some orders are missing. Why, and what do you do?
A: Replication was asynchronous and the old leader had writes that nobody received. The old node still has them, so I save its data before `pg_rewind`, compare the orders and repair them by hand. For the future: quorum commit for orders.
Q: Multi-leader or leaderless: when?
A: Only when writes must continue in several regions or offline. Then I need conflict rules. Last-write-wins loses data silently and depends on clocks. CRDTs merge safely, but only for types like counters and sets.

## Remember
RPO comes from the commit mode, RTO from detection plus promotion. Majority, lease and epoch stop split brain.

# cap-theorem | CAP Theorem
> CAP only says something about the time of a network split. PACELC says what you pay on all other days.

## Watch a quorum system during a split
@anim 1

## Say it precisely
- **C** is linearizability: reads see the newest finished write. It is **not** the C of ACID.
- **A** means every node that is alive must answer. That is much stricter than "99.99% uptime".
- **P** is not a choice. Networks do split. So the choice is C or A **during** a split.

A CP system can have better real uptime than an AP system. If the clients can reach the majority, CP looks fully available.

## PACELC for real systems
| System | On partition | Else | Why |
|---|---|---|---|
| etcd, ZooKeeper | C | C | Raft or Zab, majority for writes |
| Spanner | C | C | Paxos plus synchronised clocks, waits out the clock error |
| Cassandra, `ONE` | A | L | Any replica answers |
| Cassandra, `QUORUM` | C (mostly) | C | R + W > N |
| DynamoDB, default read | A | L | A strong read is an option and costs double |
| Postgres with async replicas | C on the leader | L on replicas | Depends on where you read |

So it is not a label for a database. It is a choice **per operation**.

## R + W > N is not everything
With 3 copies, writing 2 and reading 2 means one node is in both groups. But this alone is not linearizable: a write that failed halfway can be seen by one reader and not by the next one. You also need read repair before the answer, or a consensus protocol.

## Design with it
For each operation, ask: what is worse, a wrong answer or no answer?

- **Account transfer, last ticket:** no answer is better. CP.
- **Cart, likes, product view:** an answer is better. AP, and merge later.
- **Stock in a shop:** often AP plus an apology process. Selling 3 too many is cheaper than closing the shop.

## Interview questions
Q: Is a single Postgres server CA?
A: The label does not fit. CAP is about data on several nodes. One server has no partition between copies, but if the client cannot reach it, it is simply not available.
Q: Why do etcd clusters have 3 or 5 nodes, and not 4?
A: 4 nodes need a majority of 3, so they survive only one failure, the same as 3 nodes. The fourth node only adds work. 5 nodes survive two failures.
Q: How can a leader give linearizable reads without a disk write?
A: It must be sure that it is still the leader. Raft uses ReadIndex, where the leader asks a majority with a heartbeat before it answers. With lease reads it trusts its clock for a short time. That is faster, but depends on limited clock drift.

## Remember
Choose per operation. During a split: wrong answer or no answer? On normal days: latency or consistency?

# consistency-models | Consistency Models
> A consistency model is a contract: which old or strange results may a reader see?

## The cheapest useful guarantee
@anim 1

## The ladder, strongest first
| Model | Promise | Typical price |
|---|---|---|
| Strict serializable | Transactions, in real-time order | Consensus and locks, or clock wait |
| Linearizable | One object looks like one copy | A majority per operation |
| Sequential | All see the same order, maybe late | Cheaper reads |
| Causal | An answer never appears before its question | Track dependencies |
| Session guarantees | You see your own writes, time never goes back | A token per client |
| Eventual | If writes stop, all copies become equal | Almost none |

**Two words that people mix up:** *serializable* is about **transactions** (many objects, some order). *Linearizable* is about **one object** and real time. You can have one without the other. Postgres `SERIALIZABLE` on the leader is serializable, and a read on a replica can still be old.

## Clocks cannot order events
Clocks on servers differ by milliseconds. So "the newest timestamp wins" can throw away the newer write. Better tools:

- **Version number per object** plus compare-and-set: the simple answer in most business apps.
- **Vector clocks:** they show that two writes happened without knowing each other, so you can merge.
- **Hybrid logical clocks** (CockroachDB, YugabyteDB): close to real time, but never go against causality.

```java Read-your-writes with a log position
String lsn = jdbc.queryForObject("select pg_current_wal_lsn()::text", String.class); // on the leader, after the commit
response.addHeader("X-Read-After", lsn);

// next request, on the replica
Boolean ready = replica.queryForObject(
    "select pg_last_wal_replay_lsn() >= ?::pg_lsn", Boolean.class, lsn);
DataSource ds = Boolean.TRUE.equals(ready) ? replicaDs : leaderDs;
```

## Interview questions
Q: A user saves a profile, reloads and sees the old one. Name three fixes.
A: Read your own profile from the leader for some seconds after a write. Or send a token with the log position and wait until the replica has it. Or let the client show the saved value itself. I prefer the token, because it is exact and loads the leader only when needed.
Q: Where do you need linearizability in a normal business system?
A: Where a decision must be unique: a lock, a leader, a unique user name, the last seat. There a conditional write on one leader is enough. Most lists and pages do not need it.
Q: What is wrong with "it is eventually consistent, so it is fine"?
A: It gives no time limit and no order. I ask for numbers: 99.9% of reads are at most 2 seconds old. And I need a check that finds copies that never become equal, because of a lost event.

## Remember
Name the guarantee, not just "eventual". Session guarantees solve most user complaints for almost no cost.

# consistent-hashing | Consistent Hashing
> The goal: when one of N nodes changes, only 1/N of the keys move. The rest is about balance.

## Virtual nodes at work
@anim 1

## Compare the algorithms
| Algorithm | Memory | Balance | Add or remove |
|---|---|---|---|
| `hash % N` | None | Very good | Moves almost everything |
| Ring with 150 virtual nodes | N × 150 entries | About ±10% | Any node |
| Rendezvous (highest random weight) | List of nodes | Very good | Any node, but O(N) per lookup |
| Jump hash | None | Nearly perfect | Only at the end of the list |
| Maglev table | One big array | Nearly perfect | Any node, moves a few keys more |
| Fixed slots (Redis Cluster: 16,384) | Small map | You decide | You move slots yourself |

For fewer than about 50 nodes, **rendezvous hashing** is the simplest correct answer: calculate `hash(key, node)` for every node and take the biggest.

```java Ring lookup in O(log n)
private final NavigableMap<Long, String> ring = new TreeMap<>();

void add(String node) {
    for (int i = 0; i < 150; i++) ring.put(hash(node + "#" + i), node);
}
String nodeFor(String key) {
    var e = ring.ceilingEntry(hash(key));
    return (e != null ? e : ring.firstEntry()).getValue();  // around the ring
}
List<String> replicasFor(String key, int n) {               // skip the same machine
    var out = new LinkedHashSet<String>();
    long h = hash(key);
    for (String s : ring.tailMap(h, true).values()) { out.add(s); if (out.size() == n) return List.copyOf(out); }
    for (String s : ring.values()) { out.add(s); if (out.size() == n) break; }
    return List.copyOf(out);
}
```

## What breaks in production
- **Copies on the same rack.** The next two places on the ring can be virtual nodes of one machine or one zone. The replica choice must skip them.
- **Different views.** Clients that learn about a dead node at different times send the same key to different nodes. For a cache that means some misses. For stored data you need a versioned map and one owner.
- **`hashCode()` as hash function.** It is badly spread for similar strings. Use Murmur3 or xxHash.

## Interview questions
Q: Why does Redis Cluster use fixed slots and not a ring?
A: Slots make the map explicit. An operator can move exactly slot 5460 from A to B, weights are simple, and all clients can hold the full map. With a ring, the positions are given by the hash and you cannot steer them.
Q: How do you handle nodes of different size?
A: More virtual nodes for the stronger machine. A machine with double memory gets 300, not 150. Rendezvous hashing has a weighted version too.
Q: Consistent hashing is in place, but one node is still at 100%. Why?
A: Hashing spreads keys, not requests. One hot key goes to one node. I add bounded load, or a local cache for hot keys, or copy that key to several nodes and read from a random one.

## Remember
Ring plus virtual nodes, or rendezvous for small clusters. Keys are balanced, traffic is not.

# message-queues | Message Queues
> At-least-once is the normal case. So duplicates, order, lag and poison messages are your job.

## Three classic incidents in one group
@anim 1

## Kafka and RabbitMQ are different machines
| | Kafka | RabbitMQ (quorum queue) |
|---|---|---|
| Model | Log, the consumer moves an offset | Queue, a message is deleted after ack |
| Replay | Yes, until retention ends | No (streams can) |
| Parallelism | At most one consumer per partition | Many consumers on one queue |
| Order | Per partition | Per queue, only with one consumer |
| Retry of one message | You build it (retry topics, DLT) | Built in, with dead-lettering |
| Best for | Events, CDC, high throughput | Jobs, commands, routing |

Since version 4.2, Kafka also has **share groups**: queue-style reading with an ack per message.

## Settings that decide about data loss
```properties Producer and topic for important data
# producer
acks=all
enable.idempotence=true          # no duplicates from producer retries
delivery.timeout.ms=120000
# topic (replication factor 3)
min.insync.replicas=2            # with acks=all: survives one broker without loss
unclean.leader.election.enable=false
# consumer
enable.auto.commit=false         # commit after the work is done
max.poll.records=100
```

`acks=all` with `min.insync.replicas=1` is a famous mistake. "All" can then mean only the leader itself.

## Numbers
- Partitions needed = target throughput ÷ throughput of one consumer. 20,000 msg/s ÷ 1,000 = 20, so take 30 for growth.
- You can add partitions later, but then the same key goes to **another** partition, and the order for this key breaks once.
- Alert on **lag in seconds**. 10,000 messages can be 1 second or 3 hours.

## Interview questions
Q: Does Kafka have exactly-once?
A: Inside Kafka, yes: read, process and write in one Kafka transaction, for example with Kafka Streams. As soon as I call a payment API or write to Postgres, no. There I need idempotent handlers, or I store the offset in the same database transaction as the result.
Q: One message always fails. How do you keep the order and still move on?
A: If order per key matters, I must not only skip it. Later messages of the same key must wait or go to the retry topic too. Without that need: retry with backoff in a separate topic, then the dead letter topic, with an alert and a tool to send it again.
Q: Consumers are too slow. What are your options?
A: First make the work cheaper: batch database writes, parallel I/O. Then more consumers up to the number of partitions. Then parallel processing by key inside a consumer, and commit only up to the oldest finished offset. More partitions are the last step.

## Remember
`acks=all`, `min.insync.replicas=2`, commit after the work, idempotent handler, dead letter topic, lag in seconds.

# rate-limiting | Rate Limiting
> A limiter is a small distributed system. The questions are atomicity, speed, and what happens when it is down.

## The race, and the fix
@anim 1

## Token bucket, atomic in Redis
```lua token_bucket.lua: one key per client
local rate, burst = tonumber(ARGV[1]), tonumber(ARGV[2])   -- tokens per second, size
local t = redis.call('TIME')                                -- clock of Redis, not of the app
local now = t[1] + t[2] / 1000000
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(b[1]) or burst
local ts = tonumber(b[2]) or now
tokens = math.min(burst, tokens + (now - ts) * rate)
local ok = tokens >= 1
if ok then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('EXPIRE', KEYS[1], math.ceil(burst / rate) * 2)
return { ok and 1 or 0, math.ceil((1 - tokens) / rate) }    -- allowed?, Retry-After
```

## Compare the algorithms
| Algorithm | Memory per client | Behaviour |
|---|---|---|
| Fixed window | 1 counter | Up to 2x the limit at the window border |
| Sliding log | One entry per request | Exact, but expensive |
| Sliding window counter | 2 counters | Good estimate, very cheap |
| Token bucket | 2 numbers | Allows a burst, then a steady rate |
| Leaky bucket (as queue) | A queue | Steady output, adds waiting time |

## Rate limit is not overload protection
A limit per client does not help when 10,000 good clients come together. For your own protection you need **load shedding**: watch requests in flight or queue time, and refuse early. Drop the cheap things first: background jobs, then search suggestions, and the checkout last.

**Adaptive concurrency** does it without a fixed number. It measures latency, like TCP does, and lowers the limit when latency goes up.

## What breaks in production
- **Limit per IP:** a whole company or mobile network shares one address. Limit by API key or user, and use the IP only before login.
- **429 without `Retry-After`:** all clients come back in the same second. Send it, and let clients add jitter.
- **Refusing costs too.** TLS and JSON parsing happen before your limiter in the app. Refuse at the edge.

## Interview questions
Q: Design a limiter for 1 million requests per second over 3 regions.
A: No global counter per request, the round trip is too slow. Each region gets a part of the limit, each gateway takes tokens in packets and counts locally. Every second they report the usage, and parts are moved to where the traffic is. The result can be some percent above the limit, and I agree on that with the business.
Q: Redis for the limiter is slow. What happens to requests?
A: The limiter call has a timeout of some milliseconds. After it, a local limit in the gateway decides. For login and SMS I fail closed, because the damage of abuse is bigger there.
Q: How do you make limits fair between customers?
A: Limit the cost and not the count: a report costs 50 points, a read costs 1. GraphQL needs this for sure. And for shared workers I use one queue per tenant with round robin, so one customer cannot fill all.

## Remember
Atomic script, local packets of tokens, `Retry-After` with jitter, and a decision for "limiter down" before it happens.

# api-gateway | API Gateway
> The gateway is on the path of every request. So deadlines, retries and what you put into it matter more than features.

## One slow service, one deadline
@anim 1

## Gateway, mesh, BFF
| | Job | Traffic |
|---|---|---|
| API gateway | Login, limits, routing, public contract | Outside to inside |
| Service mesh | mTLS, retries, metrics between services | Service to service |
| BFF | Joins data for **one** client type, owned by that team | Outside to inside |

They do not replace each other. Many teams need a gateway, few need a mesh on day one.

## Security that people get wrong
- The gateway checks the **token**: signature, issuer, audience, expiry. The service must still check **ownership**: may this user see order 42? A gateway cannot know that. A missing check (BOLA) is number one of the OWASP API list.
- Remove headers like `X-User-Id` from outside requests, before you set them yourself.
- Services must not trust "it comes from inside". Use mTLS or pass the signed token on.

```yaml Spring Cloud Gateway: a budget per route
spring.cloud.gateway.server.webflux:
  httpclient: { connect-timeout: 200, response-timeout: 800ms }
  routes:
    - id: reviews
      uri: lb://reviews
      predicates: [ "Path=/api/reviews/**" ]
      filters:
        - name: CircuitBreaker
          args: { name: reviews, fallbackUri: "forward:/empty-reviews" }
        - name: Retry
          args: { retries: 1, methods: GET, statuses: BAD_GATEWAY }
```

## What breaks in production
- **Blocking code in a reactive gateway.** One JDBC call on the Netty event loop stops thousands of requests. Use BlockHound in tests.
- **One shared gateway for all teams:** every change waits for one team, and one bad route config stops everybody. Keep routes as code per team, with canary rollout.
- **Different timeouts in the chain.** The outer timeout must be longer than the inner one, otherwise the work continues after nobody waits.

## Interview questions
Q: Where do you put retries?
A: In one place, close to the failing call, only for idempotent requests, with backoff, jitter and a budget of about 10% extra traffic. Retries on several levels multiply, and they turn a small problem into an outage.
Q: Is the gateway a single point of failure?
A: Logically yes, so it must be boring: stateless, many instances over zones, config that is checked and rolled out slowly. It must keep working with the last good config when the control plane is down.
Q: How does a deadline travel through services?
A: gRPC does it by itself: the rest of the time goes along in `grpc-timeout`. With HTTP, I send a header with the remaining time and each service uses the smaller one of its own timeout and this value. When it is over, it cancels the DB query too.

## Remember
Thin gateway, one deadline for the whole tree, retries on one level, and ownership checks stay in the service.

# monolith-vs-microservices | Monolith vs Microservices
> Microservices solve a team problem, not a speed problem. The hard part is moving the data, not the code.

## Strangler fig, step by step
@anim 1

## Decide with signals
| Signal | It says |
|---|---|
| Many teams wait for one release train | Split along the team borders |
| One module needs 50x more CPU or other hardware | Take out this module |
| One part needs other security (cards, health data) | Take it out, the audit gets smaller |
| "The code is messy" | Do **not** split. Clean modules first |
| 8 developers, one product | Modular monolith |

**The price list:** a method call takes nanoseconds and never fails halfway. A network call takes 0.5 to 2 ms, can fail, and can succeed without telling you. With 6 services in a row and 99.9% each, you get 99.4%, which is over 4 hours of errors per month.

## The modular monolith is a real target
```java Spring Modulith: the build fails when borders are broken
@Test
void modulesAreClean() {
    ApplicationModules.of(ShopApplication.class).verify();
}

@ApplicationModuleListener             // async, after commit, stored until it is done
void on(OrderPaid event) { invoices.create(event.orderId()); }
```

Each module has its own tables (one schema per module) and talks only through interfaces and events. Later, taking one out is a small step.

## What breaks in production
- **Shared database.** Two services read the same tables, so no column can be changed. That is a monolith with network errors.
- **Splitting by layer or noun** ("customer service", "address service"): each use case then needs five calls. Split by business ability: ordering, billing, shipping.
- **No platform.** Without tracing, central logs, CI templates and on-call per team, each new service makes everything slower.

## Interview questions
Q: How do you find service borders?
A: I look for places where words change their meaning and where data changes together. "Product" is something else for the catalog and for the warehouse, so that is a border. If two parts must be in one transaction, they belong together. The Git history helps too: files that always change together stay together.
Q: You took over 60 services for 25 developers. What do you do?
A: I measure which services are always deployed together and which call each other in long chains. Those I merge back. The goal is that a normal feature changes one service. The number of services has no value by itself.
Q: How do you move data ownership without downtime?
A: Copy with CDC, compare in shadow mode, then switch the writer in one step while CDC runs in the other direction as a way back. There is never a moment with two writers. Dual writes from the app are not safe.

## Remember
Modules first. Split for teams, scaling or security. One writer per table, and always finish the migration.

# sql-vs-nosql | SQL vs NoSQL
> Look at the storage engine and at the access patterns. The words "SQL" and "NoSQL" say very little.

## The write path of an LSM tree
@anim 1

## B+ tree or LSM tree
| | B+ tree (Postgres, InnoDB) | LSM (Cassandra, RocksDB, ScyllaDB) |
|---|---|---|
| Write | Find the page and change it, plus WAL | Append and sort later |
| Read one key | 3 to 4 pages | Several files, bloom filters help |
| Range read | Very good | Good after compaction |
| Hidden cost | Page splits, vacuum, random I/O | Compaction, tombstones |
| Good for | Mixed business load | Very many writes, time series |

## Model for the query, not for the entity
In Cassandra or DynamoDB you first write down **all queries**, and then make one table per query. The partition key is in every query. A new question later can mean a new table and a backfill.

```sql Cassandra: messages of a chat, newest first
CREATE TABLE messages_by_chat (
  chat_id  uuid,
  day      date,                 -- bucket: keeps partitions below about 100 MB
  sent_at  timeuuid,
  author   text, body text,
  PRIMARY KEY ((chat_id, day), sent_at)
) WITH CLUSTERING ORDER BY (sent_at DESC);
```

## Postgres is bigger than people think
`JSONB` with a GIN index for flexible fields, full-text search, partitions, `SKIP LOCKED` as a job queue, `pgvector` for AI search. One database with backups that work beats four databases. Add another store only for a **measured** reason.

## What breaks in production
- **Tombstones:** a Cassandra table used as a queue has thousands of delete marks, and a read must step over all of them. It ends in timeouts.
- **Unbounded partitions or documents:** a MongoDB document with an array that grows forever hits the 16 MB limit, and gets slow long before.
- **"Schemaless"** means the schema is in your code, in all old versions at once. Store a `schema_version` in each document.

## Interview questions
Q: 50,000 writes per second of sensor data. Which store?
A: The load is append-only, by device and time. I would start with Postgres plus TimescaleDB or partitions and batched `COPY`, which can do this on a good machine. If we need several regions or 10 times more, then Cassandra or ScyllaDB with device and day as the partition key. Old data goes to Parquet files in object storage.
Q: When is a document database really better?
A: When I always read and write one full aggregate, for example a form or a product with very different attributes, and rarely join over it. When reports and relations are important, SQL wins.
Q: Does NoSQL mean no transactions?
A: Not any more. DynamoDB and MongoDB have multi-item transactions, but they cost more and have limits. If I need them in every request, my model or my choice of database is wrong.

## Remember
Access patterns first, then the engine. LSM for writes, B+ tree for mixed work, Postgres as the default.

# indexing | Database Indexing
> An index is a sorted copy. Everything follows from the sort order and from how many rows it must visit.

## Column order decides
@anim 1

## Read a plan like a senior
```sql Look at rows, buffers and removed rows
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total FROM orders
WHERE status = 'PAID' AND created_at >= now() - interval '1 day'
ORDER BY created_at DESC LIMIT 50;

-- Index Only Scan Backward using orders_status_created_idx
--   Index Cond: (status = 'PAID' AND created_at >= ...)
--   Heap Fetches: 0            <- good, visibility map is fresh
--   Buffers: shared hit=6      <- 6 pages of 8 KB, not 60,000
```

Check three things: estimated rows against real rows (10x wrong means old statistics or columns that depend on each other), `Rows Removed by Filter` (the index does not fit), and `Buffers` (the real work).

## Index types worth knowing
| Type | Use |
|---|---|
| Partial: `WHERE status = 'OPEN'` | 1% of the rows are interesting, the index is 100x smaller |
| Covering: `INCLUDE (total)` | Index-only scan |
| Expression: `lower(email)` | The query uses the same expression |
| GIN | JSONB, arrays, full text |
| BRIN | Huge tables in time order, index of some KB |

**Clustered or not:** in InnoDB the table **is** the primary key index, and other indexes store the primary key. So a random UUIDv4 as key makes inserts slow and all indexes big. In Postgres, rows are in a heap and indexes point to them.

## The price of every index
- Each insert writes to every index. 10 indexes can make inserts 5 to 10 times slower.
- In Postgres, an update of an indexed column cannot be a **HOT** update, so **all** indexes get a new entry.
- Unused indexes: look for `idx_scan = 0` in `pg_stat_user_indexes`, on replicas too.

## What breaks in production
- `CREATE INDEX` blocks all writes. Use `CREATE INDEX CONCURRENTLY`. If it fails, an **invalid** index stays, and you must drop it.
- `WHERE created_at::date = '2026-12-01'` hides the column in a cast. Write a range.
- `LIMIT 10` with `ORDER BY`: the planner may walk the wrong index and hope to find 10 rows early. If the matching rows are at the end, it reads everything.

## Interview questions
Q: The index exists, but the database does not use it. Why?
A: Too many rows match, so a full scan is cheaper. Or the column is hidden in a function or cast. Or it is not the first column of the index. Or statistics are old. I check the plan with `ANALYZE` data before I change anything.
Q: Index on (a, b) and an index on (a). Do you need both?
A: Usually only (a, b), because it also serves queries on `a`. The single one is smaller, and in Postgres 13 and later deduplication makes it very small, but it costs on every write.
Q: How do you index for `WHERE tenant = ? AND status IN (...) ORDER BY created DESC LIMIT 20`?
A: Equality first, then the sort: (tenant, created DESC), and status as a filter, if most rows match. With (tenant, status, created) the IN list gives several sorted parts that must be merged. Which one wins depends on how selective status is, so I test both with real data.

## Remember
Equality, then sort or range, then INCLUDE. Read `BUFFERS`. Every index is a tax on writes.

# forward-and-reverse-proxy | Forward & Reverse Proxy
> A reverse proxy protects expensive app threads from cheap, slow connections. Most bugs live in timeouts and headers.

## Buffering saves your threads
@anim 1

## A production config, line by line
```nginx Keepalive to the app is off by default in older versions
upstream shop {
    server 10.0.0.11:8080 max_fails=3 fail_timeout=10s;
    server 10.0.0.12:8080 max_fails=3 fail_timeout=10s;
    keepalive 64;                          # idle connections per worker
}
server {
    location /api/ {
        proxy_pass http://shop;
        proxy_http_version 1.1;            # default since nginx 1.29.7
        proxy_set_header Connection "";    # do not send "close"
        proxy_set_header X-Forwarded-For $remote_addr;   # replace, do not append
        proxy_connect_timeout 200ms;
        proxy_read_timeout    5s;
        proxy_next_upstream   error timeout;   # POST is not repeated by default
        proxy_next_upstream_tries 2;
    }
    location /events/ {                    # server-sent events
        proxy_pass http://shop;
        proxy_buffering off;
        proxy_read_timeout 1h;
    }
}
```

## Which 5xx is it?
| Code | Meaning at the proxy | First look |
|---|---|---|
| 502 | Connection refused, reset or a bad answer | App crashed, or closed an idle connection |
| 503 | No healthy server, or a limit | Health checks, `limit_conn` |
| 504 | The app did not answer in time | Slow query, full thread pool |
| 499 | The **client** went away | Client timeout is shorter than yours |

## Forward proxies in the company
Outgoing traffic goes through a proxy with an allow list. For HTTPS the client sends `CONNECT host:443`, and the proxy only sees the host name. If it opens the TLS (inspection), it needs its own CA in every trust store. That is why Java apps fail there with `PKIX path building failed`: the JVM uses its own `cacerts` file.

An egress proxy is also your best tool against **SSRF**: a tricked service cannot call `169.254.169.254` or internal hosts.

## Interview questions
Q: Random 502 errors, about 0.1%, at low traffic. What is it?
A: Very likely the keepalive race. The app closes an idle connection at the same moment as the proxy sends a request on it. I make the app's keepalive timeout longer than the proxy's, for example 75 s and 60 s, and allow one retry for idempotent requests.
Q: Do virtual threads make the buffering proxy unnecessary?
A: They remove the biggest pain, a blocked slow client costs only a small stack now. But the proxy still gives TLS, limits, HTTP/2, static files and protection against slow-header attacks. And a slow client may still hold a DB connection if I stream inside a transaction.
Q: How do you get the real client IP safely?
A: The first proxy that I own replaces the header with the address it sees. Every later hop appends. The app takes the value counted from the right side, by the number of proxies I trust, and never the first one from the left.

## Remember
Buffer normal answers, stream events. Know 499, 502, 503, 504. App keepalive must live longer than proxy keepalive.

# heartbeats-and-health-checks | Heartbeats & Health Checks
> You can never know that a node is dead. You only know that you did not hear from it.

## The zombie leader
@anim 1

## Three probes, three questions
| Probe | Question | On failure | May check the DB? |
|---|---|---|---|
| startup | Has it started? | Waits, then restart | No |
| liveness | Is it stuck forever? | **Restart** | **Never** |
| readiness | Can it take traffic now? | Out of the balancer | With care |

If liveness checks the database, a DB problem of one minute restarts **all** pods. They come back with cold caches and open all connections together. A small problem became a big one.

```yaml Spring Boot probes that do no harm
startupProbe:   { httpGet: { path: /actuator/health/liveness,  port: 8081 }, periodSeconds: 5, failureThreshold: 30 }
livenessProbe:  { httpGet: { path: /actuator/health/liveness,  port: 8081 }, periodSeconds: 10, timeoutSeconds: 2, failureThreshold: 3 }
readinessProbe: { httpGet: { path: /actuator/health/readiness, port: 8081 }, periodSeconds: 5, failureThreshold: 2 }
```

## How fast should you decide?
Short timeout: many false alarms, and a failover costs more than a short pause. Long timeout: long outage. Typical: heartbeat every 1 to 3 s, dead after 10 to 30 s.

- **Phi accrual** (Cassandra, Akka) learns the normal gaps and gives a probability, not a yes or no.
- **SWIM gossip** (Consul, Serf): each node tests a few random others, and asks friends to test before it says "dead". The cost per node stays the same for 10 or 10,000 nodes.

## Gray failure
The health check says OK, but users get errors: a disk is slow, or one network path loses 2% of packets. Active checks do not see it. You need **passive** signals: error rate and latency per server from real traffic, and then remove the outlier.

## Interview questions
Q: Is a Redis lock with a TTL safe?
A: For efficiency, yes: it avoids double work most of the time. For correctness, no. A pause longer than the TTL gives two owners. If double work destroys data, the resource itself must check a fencing token, or I use a unique constraint or a version column.
Q: All pods restart in a loop during a traffic peak. Why?
A: The liveness probe times out, because the app threads are busy. Kubernetes kills the pod, the load moves to the others, and they fall too. I put probes on their own port and pool, use a longer timeout, and refuse extra load early.
Q: How does a leader know that it must stop?
A: It renews its lease and measures time with a monotonic clock. If it could not renew for a time shorter than the lease, it stops by itself, before another one can start. The fencing token protects the rest.

## Remember
Liveness never checks dependencies. A timeout is a guess, so protect the data with a fencing token.

# idempotency | Idempotency
> The client does not know if a timed-out request worked. So the server must make "again" harmless.

## The crash in the middle
@anim 1

## The table and the flow
```sql Insert first, decide by the row count
CREATE TABLE idempotency_key (
  account_id   bigint,
  key          text,
  request_hash bytea        NOT NULL,
  state        text         NOT NULL,       -- STARTED, DONE
  response     jsonb,
  locked_until timestamptz  NOT NULL,       -- takeover after a crash
  created_at   timestamptz  NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, key)             -- keys are unique per customer
);

INSERT INTO idempotency_key (account_id, key, request_hash, state, locked_until)
VALUES (?, ?, ?, 'STARTED', now() + interval '60 seconds')
ON CONFLICT DO NOTHING;                     -- 1 row: we do the work, 0 rows: look at the state
```

If the work is only in **your** database, do it in the same transaction as this row. Then the STARTED state and the takeover are not needed. The state machine is for calls to **other** systems.

## Choose the cheapest way
| Way | Example |
|---|---|
| Naturally idempotent | `SET status = 'PAID'`, `PUT` with the full object |
| Unique business key | `UNIQUE (order_id, payment_no)` |
| Conditional update | `UPDATE ... WHERE id = ? AND version = 7` |
| Key table | Money, external calls, stored answer |
| Consumer inbox | `processed_event(event_id)` in the same transaction |

## What breaks in production
- **A new key for each retry.** The client must create the key once per *intention*, before the first try, and save it.
- **Check then act:** `if (!exists) insert` is a race. Only the unique constraint decides.
- **Keys deleted too early.** Mobile clients and dead letter topics retry after days. Keep keys longer than the longest retry.
- **Storing a 500 as the final answer.** Then the customer can never pay. Store only final results: 2xx and real 4xx.

## Interview questions
Q: The payment provider timed out. What do you do with the order?
A: The state is unknown, so I say PENDING and not FAILED. I repeat with the same key, or ask the provider for the status. A job checks all pending payments against the provider's list. Never create a new payment with a new key.
Q: Is exactly-once delivery possible?
A: Not delivery over an unsafe network. But the **effect** can happen once: at-least-once delivery plus deduplication in the same transaction as the effect.
Q: PUT and DELETE are idempotent. So no work for me?
A: Only for the state of the resource. Side effects count too: if every PUT sends an e-mail or an event, a retry sends two. And a late PUT can overwrite a newer one, so I use `If-Match` with an ETag.

## Remember
One key per intention, the unique index decides, same key to the provider, and "unknown" is a real state.

# bloom-filters | Bloom Filters
> A few bits per key answer "surely not" or "maybe". It pays off when the "no" is frequent and the real check is slow.

## Bits, hashes and a false alarm
@anim 1

## The formulas
- Bits per key: `m/n = 1.44 × log2(1/p)`. For 1%: 9.6 bits. For 0.1%: 14.4 bits.
- Best number of hashes: `k = 0.69 × m/n`. For 1%: 7.
- The size of the key does not matter. A URL of 200 bytes also needs 10 bits.

| Keys | 1% errors | A `HashSet<Long>` for the same keys |
|---|---|---|
| 1 million | 1.2 MB | about 50 MB or more |
| 1 billion | 1.2 GB | not possible on a normal heap |

## Where you already use it
- **Cassandra, RocksDB, HBase:** one filter per SSTable, so most files are skipped.
- **Parquet files and Postgres BRIN indexes** (`bloom` operator classes): skip whole blocks of rows.
- **Spark and Flink joins:** send a filter of the small side to the big side, and drop rows before the shuffle.
- **Cache penetration:** ids that never existed do not reach the database.

```java Guava: say how many keys and which error you accept
BloomFilter<Long> ids = BloomFilter.create(Funnels.longFunnel(), 100_000_000, 0.01); // ~114 MB
ids.put(42L);
if (!ids.mightContain(id)) return Optional.empty();   // surely not in the DB
return repository.findById(id);                       // maybe
double now = ids.expectedFpp();                       // put this into your metrics
```

## Alternatives
| Filter | Better at |
|---|---|
| Cuckoo filter | Delete, and smaller below 3% errors |
| Blocked bloom | All bits in one cache line, so 1 cache miss and not 7 |
| Ribbon, XOR filter | About 20 to 30% smaller, but built once |
| Counting bloom | Delete, but 4 times bigger |
| HyperLogLog | Other question: **how many** different keys |

## What breaks in production
- The filter is filled at start, but **new rows** are not added on all pods. Then "surely not" is a lie, and the user does not find new data. Update it before the insert is visible, or skip it for new ids.
- It gets too full, step by step. Watch `expectedFpp` and rebuild in time.

## Interview questions
Q: When is a bloom filter useless?
A: When most lookups are for keys that exist. Then almost every answer is "maybe" and I pay both. Also when the real check is already in memory, or when I need a certain "yes".
Q: How do you check 10 billion crawled URLs?
A: 10 billion at 1% is 12 GB. That fits on one machine, or split by hash over several. A false positive means that we skip 1% of new pages, which is fine for a crawler. If it is not fine, a "maybe" is checked on disk.
Q: Why is there never a false negative?
A: Adding only sets bits to 1 and never back. So for a key that was added, all its bits are still 1. The same reason explains why you cannot delete.

## Remember
10 bits per key for 1%. "No" is certain, "yes" is a guess. Plan n, and measure the error rate.

# distributed-transactions | Distributed Transactions
> There is no cheap way to commit in two systems at once. So you choose: blocking (2PC), or temporary inconsistency (outbox and saga).

## Why 2PC blocks
@anim 1

## The outbox pattern
@anim 2

## Choose
| Pattern | Consistency | Isolation | Use |
|---|---|---|---|
| Local transaction | Full | Full | First ask: can both tables be in one service? |
| 2PC / XA | Atomic | Locks held over the network | Two databases in one app, short transactions |
| Outbox + events | Eventual | None | Default between services |
| Saga | Eventual, with compensation | None: others see steps in between | Processes over several services |
| TCC (try, confirm, cancel) | Reserve first | Reserved state | Seats, stock, limits |

## The outbox in code
```java Same transaction, then a relay
@Transactional
public Order place(NewOrder cmd) {
    Order order = orders.save(Order.from(cmd));
    outbox.save(new OutboxRow(UUID.randomUUID(), "order", order.id().toString(), // key = order id
                              "OrderPlaced", json(order)));
    return order;                       // commit: both rows or none
}

@Transactional
public void on(OrderPlaced e) {         // consumer
    if (inbox.insertIgnore(e.id()) == 0) return;   // seen before
    stock.reserve(e.orderId(), e.lines());
}
```

**Relay by polling** (`FOR UPDATE SKIP LOCKED`) is simple, but several workers break the order, and ids that commit late can be missed if you use "id > last". **CDC** (Debezium) reads the log in commit order, but you must run it and watch its replication slot.

## Missing isolation is the real saga problem
Between step 1 and step 4, others see half-finished work. Countermeasures:

- **Semantic lock:** status `PENDING`, and others must respect it.
- **Order of steps:** first everything that can be undone, then the one step that decides (the payment), then only steps that can be repeated until they work.
- **Read again before you act:** the price or stock may have changed.

## Interview questions
Q: What happens if a compensation fails?
A: It must be idempotent and repeated until it works, so it may not depend on business rules that can say no. After some hours it goes to a person, with the full state of the saga. That is why I want the saga state in a table and not only in events.
Q: Can `@TransactionalEventListener(AFTER_COMMIT)` replace the outbox?
A: No. If the JVM dies between commit and send, the event is gone. It is fine for things that may be lost. Spring Modulith's event publication registry stores the event in the same transaction, so that is an outbox.
Q: How do you find lost or doubled events after all?
A: Reconciliation. A nightly job compares counts and sums between both systems, for example paid orders against bookings, and reports differences. No design is complete without it.

## Remember
Dual writes are a bug. Outbox plus inbox gives "effectively once". Sagas need a pending state and reconciliation.
