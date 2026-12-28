# rate-limiting | Rate Limiting
> Rate limiting means a client may only make a certain number of requests in a certain time.

## Think of it like this
A water park slide has a guard who lets one person go every five seconds. Without the guard everybody would jump at once and somebody would get hurt.

@anim 1

## Why we need it
- Stop attacks, for example someone trying thousands of passwords.
- Protect the system from a client with a bug that calls in an endless loop.
- Share fairly: one customer cannot take everything.
- Control costs, for example with a paid AI or SMS service behind your API.

## The common algorithms
| Algorithm | How it works | Note |
|---|---|---|
| **Token bucket** | Tokens fill at a fixed speed, each request takes one | Allows short bursts. Used most often |
| **Leaky bucket** | Requests wait in a bucket and leave at a fixed speed | Very smooth output, but requests wait |
| **Fixed window** | Count per minute, reset at 12:01, 12:02… | Simple. Problem at the border, see below |
| **Sliding window** | Count the last 60 seconds from now | More exact, needs more memory |

**The border problem of the fixed window:** the limit is 100 per minute. A client sends 100 requests at 12:00:59 and 100 more at 12:01:01. That is 200 requests in 2 seconds, and both windows say "fine".

## What the client sees
```http Too many requests
HTTP/1.1 429 Too Many Requests
Retry-After: 30
```

A good client waits as long as `Retry-After` says. If it is missing, it waits 1 s, then 2 s, then 4 s, plus a small random time. This is **exponential backoff with jitter**.

## With many servers
If each of 5 servers counts alone, a client can make 5 times more requests than allowed. So the counter is kept in one shared place, usually **Redis**. The check and the change must be one atomic step, for example a small Lua script, because two servers can ask at the same moment.

## Interview questions
Q: Explain the token bucket algorithm.
A: A bucket has a maximum number of tokens and gets new tokens at a fixed rate. Each request takes one token. If there is no token, the request is rejected with 429. The bucket size sets how big a burst can be, and the refill rate sets the average speed.
Q: Where do you put the rate limiter?
A: Usually in the API gateway, so bad traffic is stopped before it reaches the services and all services are protected in the same way.
Q: How do you limit by user when you have many gateway servers?
A: I keep the counters in Redis with the user id or API key as the key, and update them atomically with a Lua script. If Redis is down, I decide per API whether to let requests pass or to reject them.

## Remember
Token bucket: no token, no entry. Status 429 plus Retry-After. Shared counters live in Redis.

# api-gateway | API Gateway
> An API gateway is the single front door for all your services. It checks, routes and protects every request.

## Think of it like this
In a big office building there is a reception. They check your ID, tell you which floor to go to, and stop unwanted visitors. The people on each floor do not need their own guard.

@anim 1

## What it does
1. **Routing**: `/orders` goes to the order service, `/users` to the user service.
2. **Authentication**: checks the token once, at the door.
3. **Rate limiting**: stops clients who call too often.
4. **HTTPS**: opens the encryption (TLS termination).
5. **Combining**: one request from the phone, several calls inside.
6. **Logging and metrics**: one place that sees everything.

```yaml Spring Cloud Gateway (WebFlux) routes
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: orders
              uri: lb://order-service      # lb = load balanced by name
              predicates:
                - Path=/api/orders/**
              filters:
                - StripPrefix=1
                - name: RequestRateLimiter
                  args:
                    redis-rate-limiter.replenishRate: 10
                    redis-rate-limiter.burstCapacity: 20
```

## Gateway, load balancer, reverse proxy
| | Main job |
|---|---|
| Reverse proxy | Stand in front of servers and pass requests |
| Load balancer | Share requests between **equal** copies of one service |
| API gateway | Choose between **different** services, plus login, limits, combining |

A gateway is a reverse proxy with extra skills. In real systems you often see: load balancer → gateway → services.

## BFF: Backend for Frontend
The phone needs small answers, the website needs big ones. Then teams build one gateway for each client type. This is the BFF pattern.

## Common mistakes
- Putting business rules in the gateway, like "gold customers get 10% off". Then every team must change the gateway all the time. Keep it simple.
- Running only one instance. If the door is closed, the whole building is closed.
- Services that trust everybody inside. They should still check **what** the user may do (authorization).

## Interview questions
Q: Why do we need an API gateway in microservices?
A: Without it, each client must know all service addresses, and every service must repeat login checks, limits and logging. The gateway gives one address and does these common jobs in one place.
Q: What is the difference between an API gateway and a load balancer?
A: A load balancer shares traffic between copies of the same service. A gateway understands the request and routes it to different services, and it also does authentication, rate limiting and combining of answers.
Q: Is the gateway a single point of failure?
A: It can be. So I run several stateless instances behind a load balancer, set timeouts to the services, and keep business logic out of it.

## Remember
One door for all services: who are you, where do you want to go, and not too often please.

# monolith-vs-microservices | Monolith vs Microservices
> A monolith is one program that does everything. Microservices are many small programs that work together.

## Think of it like this
A monolith is one big family house: cheap, and everybody can talk across the room. But if the water pipe breaks, all have a problem. Microservices are separate flats: more independent, but you must use the phone to talk, and every flat needs its own kitchen.

@anim 1

## Side by side
| | Monolith | Microservices |
|---|---|---|
| Deploy | Everything together | Each service alone |
| Calls | Method call: nanoseconds, never lost | Network call: milliseconds, can fail |
| Data | One database, easy transactions | One database per service, sagas |
| Scaling | Copy the whole program | Copy only the busy service |
| Debugging | One log, one stack trace | Needs distributed tracing |
| Good for | Small teams, new products | Many teams, big products |

## When to use what
**Start with a monolith.** At the beginning you do not know the right borders between the parts. In a monolith, moving a class is easy. Moving a border between two services is hard.

**Move to microservices when you feel real pain**: teams block each other on releases, or one part needs 20 times more machines than the rest.

**The middle way is a modular monolith**: one program, but with clean modules that talk only over clear interfaces. Later, each module can become a service.

## The distributed monolith
This is the worst of both worlds. You have 10 services, but they all share one database, or they must always be deployed together. You pay the price of the network, and you get no independence.

## Moving step by step
The **strangler fig** pattern: put a gateway in front of the old system. Build one new service, for example payments, and route only `/payments` to it. Repeat until the old system is empty. Never rewrite everything at once.

## Interview questions
Q: When would you NOT use microservices?
A: With a small team, a new product or unclear business borders. The network, deployment and monitoring work is then bigger than the benefit. I would start with a modular monolith.
Q: What are the main problems of microservices?
A: Network calls can be slow or fail, there are no simple transactions over several databases, debugging needs tracing, and there is much more to deploy and monitor.
Q: How would you move from a monolith to microservices?
A: Step by step with the strangler fig pattern. I choose one part with a clear border, build it as a service with its own data, route its traffic there through a gateway, and then take the next part.

## Remember
Start with one program and clean modules. Split only when the pain is real. Shared database = distributed monolith.

# sql-vs-nosql | SQL vs NoSQL
> SQL databases keep data in strict, linked tables. NoSQL databases use other shapes that are easier to spread over many machines.

## Think of it like this
SQL is a well organised office with forms: every form has the same fields, and forms refer to each other by number. A document database is a set of folders: everything about one customer is in one folder, and each folder can look different.

@anim 1

## The four kinds of NoSQL
| Kind | Shape | Example | Good for |
|---|---|---|---|
| Key-value | key → value | Redis, DynamoDB | Cache, sessions, carts |
| Document | JSON-like documents | MongoDB | Product catalog, profiles |
| Wide-column | Rows with many flexible columns, sorted by key | Cassandra, HBase | Huge write load, time series, messages |
| Graph | Points and connections | Neo4j | Friends of friends, fraud search |

## Side by side
| | SQL | NoSQL (typical) |
|---|---|---|
| Structure | Fixed columns | Flexible |
| Connections | Joins and foreign keys | Data stored together |
| Transactions | Strong ACID | Often limited to one document or key |
| Growing | Bigger machine, read replicas, hard sharding | Sharding is built in |
| You design from | The data | The **questions** you will ask |

The line is not so sharp any more. PostgreSQL can store JSON, and MongoDB has transactions over several documents.

## How to decide
Ask these questions:
1. Is the data strongly connected, and must it be exactly right (orders, money)? **SQL**.
2. Do I need many different queries and reports that I do not know yet? **SQL**.
3. Do I have a huge number of writes and a simple access by key? **Key-value or wide-column**.
4. Does every item look different? **Document**.

If you are not sure, take PostgreSQL. It is good enough for most products. Big systems use several databases together, for example PostgreSQL for orders, Redis for sessions and Cassandra for messages.

## Common mistakes
- "NoSQL is faster than SQL." Not in general. It is faster for the access pattern it was designed for.
- Choosing MongoDB because there is "no schema". There is always a schema. If it is not in the database, it is hidden in your code.

## Interview questions
Q: How do you choose between SQL and NoSQL?
A: I look at the data and the queries. Connected data with transactions and flexible queries: SQL. Very high scale with simple access by key, or data without fixed structure: a matching NoSQL type. If nothing speaks against it, I start with PostgreSQL.
Q: What does denormalization mean?
A: Storing the same data in several places on purpose, so a read needs no join. Reads become faster, but an update must change all copies.
Q: Why is it easier to shard a NoSQL database?
A: Items are independent and are read by one key, so they can be split by this key. SQL databases have joins and transactions between tables, and these become hard when the rows are on different machines.

## Remember
SQL: design from the data. NoSQL: design from the questions. When unsure, PostgreSQL.

# indexing | Database Indexing
> An index is a small, sorted helper list that lets the database jump to a row instead of reading the whole table.

## Think of it like this
You search for "caching" in a 900-page book. Without an index you read every page. With the index at the back you find "caching … page 412" and open that page directly.

@anim 1

## How it works
Most databases use a **B+ tree**. It is always sorted and very flat. Each page holds hundreds of keys, so even with a million rows the tree has only 3 or 4 levels. That means 3 or 4 page reads instead of thousands.

Because it is sorted, it helps with:
- exact search: `WHERE email = 'a@b.com'`
- ranges: `WHERE created_at > '2026-01-01'`
- sorting: `ORDER BY created_at`

```sql See if the index is used
CREATE INDEX idx_orders_user_date ON orders (user_id, created_at);

EXPLAIN ANALYZE
SELECT id, total FROM orders
WHERE user_id = 42
ORDER BY created_at DESC
LIMIT 10;
-- before: Seq Scan on orders   (reads the whole table)
-- after:  Index Scan Backward using idx_orders_user_date
```

## Two important kinds
**Composite index** (several columns): think of a phone book sorted by last name, then first name. You can search by last name, or by last name + first name. But searching only by first name does not work well. This is the **leftmost prefix rule**. An index on `(user_id, created_at)` helps for `user_id`, and for `user_id + created_at`, but not for `created_at` alone.

**Covering index**: all columns of the query are already in the index. Then the database does not open the table at all.

## When the index is not used
- A function on the column: `WHERE LOWER(name) = 'asha'`. Create an index on `LOWER(name)`.
- A wildcard at the start: `LIKE '%sha'`.
- The value is in most rows, like `status = 'ACTIVE'` for 95% of them. Reading the table is cheaper then.

## The price
Every INSERT, UPDATE and DELETE must also change the index, and it needs disk space. Ten indexes on one table make writes slow. Remove indexes that nobody uses.

## Interview questions
Q: How does an index make a query faster?
A: It is a sorted tree of the column values with pointers to the rows. The database walks down a few levels, from top to leaf, and jumps to the row. That is O(log n) instead of reading all n rows.
Q: You have an index on (a, b). Does WHERE b = 5 use it?
A: Normally not well, because the index is sorted by a first. This is the leftmost prefix rule. I would create a separate index on b, or put b first if most queries need it.
Q: Why not create an index on every column?
A: Each index makes writes slower and needs space. I create indexes for the columns in WHERE, JOIN and ORDER BY of the important queries, and I check with EXPLAIN that they are used.

## Remember
An index is the back of the book. Fast reads, slower writes. (a, b) helps for a and for a+b, not for b alone.

# forward-and-reverse-proxy | Forward & Reverse Proxy
> A proxy is a middleman. A forward proxy works for the clients, a reverse proxy works for the servers.

## Think of it like this
**Forward proxy:** you ask a friend to buy something for you. The shop sees only your friend, not you. **Reverse proxy:** you call the main number of a company. The reception connects you to somebody. You do not know who sits where.

@anim 1

A forward proxy is used by companies and schools to block sites, to log traffic or to hide the internal addresses. A VPN has a similar effect for you: the website sees the VPN server, not your home address.

@anim 2

## What a reverse proxy does
- **TLS termination**: it handles HTTPS, and the app servers behind it can speak plain HTTP.
- **Load balancing** between several app servers.
- **Caching and compression** of static files.
- **Protection**: the app servers are not reachable from the internet.
- **Routing**: `/api` to the Java app, everything else to the frontend.

```nginx Nginx as a reverse proxy for Spring Boot
server {
    listen 443 ssl;
    server_name shop.com;
    ssl_certificate     /etc/ssl/shop.crt;
    ssl_certificate_key /etc/ssl/shop.key;

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Why `X-Forwarded-For`? For the app, every request now comes from Nginx. This header carries the real address of the user. Without it, your logs and your rate limits see only one client.

## Side by side
| | Forward proxy | Reverse proxy |
|---|---|---|
| Stands in front of | Clients | Servers |
| Who sets it up | The company of the client | The owner of the website |
| Who is hidden | The client | The servers |
| Examples | Squid, a company proxy | Nginx, HAProxy, Cloudflare |

## Interview questions
Q: What is the difference between a forward and a reverse proxy?
A: A forward proxy acts for clients. The website does not see who the client is. A reverse proxy acts for servers. The client does not see which server answers.
Q: Why put Nginx in front of a Spring Boot app?
A: It handles HTTPS, serves static files quickly, shares the load between several app instances, buffers slow clients and hides the app from the internet.
Q: How does the app know the real client IP behind a proxy?
A: The proxy adds the X-Forwarded-For header. The app should trust it only when the request really comes from the known proxy, because a client can also send a fake header.

## Remember
Forward = hides the clients. Reverse = hides the servers.

# heartbeats-and-health-checks | Heartbeats & Health Checks
> Small regular signals that show which machines are alive, so broken ones can be replaced quickly.

## Think of it like this
**Heartbeat:** a child on a school trip calls home every evening. No call for three evenings, and the parents act. **Health check:** the teacher walks around and asks each child, "Are you OK?"

@anim 1

## Two directions
| | Heartbeat (push) | Health check (pull) |
|---|---|---|
| Who starts | The node says "I am alive" | The monitor asks "are you OK?" |
| Used by | Kafka consumers, Eureka, cluster nodes | Load balancers, Kubernetes |

## How long should we wait?
This is a real trade-off:
- **Too short**: a slow network or a Java GC pause looks like a crash. Healthy nodes are removed (false alarm).
- **Too long**: users get errors for a long time, because nobody notices the dead node.

A typical rule: one beat every 5 seconds, dead after 3 missed beats.

## Liveness and readiness
Kubernetes uses two different questions. Interviewers like this one:

- **Liveness**: "Is the process stuck?" If the check fails, Kubernetes **restarts** the container.
- **Readiness**: "Can you take traffic now?" If it fails, the container gets **no requests**, but it is not restarted.

```yaml Kubernetes probes for Spring Boot Actuator
livenessProbe:
  httpGet: { path: /actuator/health/liveness, port: 8080 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet: { path: /actuator/health/readiness, port: 8080 }
  periodSeconds: 5
```

## Common mistakes
- Checking the database in the **liveness** probe. The database is down for one minute, and Kubernetes restarts all your healthy apps again and again. A restart does not repair the database. Put such checks in readiness.
- A health check that does heavy work. It runs every few seconds on every server, so it must be cheap.

## Interview questions
Q: What is the difference between a heartbeat and a health check?
A: With a heartbeat the node sends a signal by itself. With a health check a monitor asks the node. Both find dead nodes.
Q: What is the difference between liveness and readiness probes?
A: A failed liveness probe restarts the container. A failed readiness probe only takes it out of traffic until it is ready again.
Q: A node misses its heartbeats. Is it dead?
A: Not for sure. It could be slow, or only the network is broken. That is why we wait for several missed beats. For a leader we also need a majority vote, so that we never have two leaders.

## Remember
Heartbeat: "I am alive." Health check: "Are you OK?" Liveness restarts, readiness only stops the traffic.

# idempotency | Idempotency
> An operation is idempotent if doing it many times has the same result as doing it once.

## Think of it like this
You press the lift button five times. The lift comes once. That is idempotent. A coffee machine that gives a coffee for each press is not.

@anim 1

## Why it matters
Networks are not safe. A client sends a request and gets **no answer**. Three things could have happened:
1. The request never arrived.
2. The server crashed in the middle.
3. The work is done, only the answer was lost.

The client cannot see the difference, so it must retry. A retry is only safe if the operation is idempotent.

| Operation | Idempotent? | Why |
|---|---|---|
| GET /orders/5 | Yes | Only reads |
| PUT /users/5 (name = Asha) | Yes | The end result is the same |
| DELETE /orders/5 | Yes | After the first time it is gone and stays gone |
| POST /payments | **No** | Every call takes money |
| `balance = 900` | Yes | Sets a fixed value |
| `balance = balance - 100` | **No** | Changes each time |

## Idempotency keys
For a POST, the **client** creates a unique id (a UUID) and sends the same id with every retry:

```http The same key for every retry
POST /payments HTTP/1.1
Idempotency-Key: 8f14e45f-ceea-467f-a8f2-1c9e3b0d5a77
Content-Type: application/json

{ "orderId": 512, "amount": 100 }
```

```java Let the database stop duplicates
@Transactional
public PaymentResult pay(String key, PaymentRequest request) {
    // key is the primary key: the second INSERT changes 0 rows
    int inserted = jdbc.update(
        "INSERT INTO idempotency_keys(key, status) VALUES (?, 'STARTED') ON CONFLICT DO NOTHING", key);
    if (inserted == 0) return loadSavedResult(key);   // seen before

    PaymentResult result = takeMoney(request);
    saveResult(key, result);
    return result;
}
```

Do not write "first SELECT, then INSERT". Two requests at the same moment would both find nothing and both would pay. The **unique key in the database** decides who is first.

## Interview questions
Q: What is idempotency and why is it important?
A: Repeating the operation does not change the result after the first time. It is important because clients retry when they get no answer, and queues can deliver a message twice.
Q: How do you make a payment API idempotent?
A: The client sends a unique idempotency key. The server stores the key with a unique constraint in the same transaction as the payment. If the key exists already, it returns the saved result.
Q: Is DELETE idempotent if the second call returns 404?
A: Yes. Idempotent means that the state of the server is the same, not that the answer is the same. After both calls the item is gone.

## Remember
No answer means "maybe done". With an idempotency key, a retry is always safe.

# bloom-filters | Bloom Filters
> A tiny data structure that can say "definitely not here" or "maybe here", without storing the items.

## Think of it like this
A guard remembers only the colours of the shirts that came in, not the people. Somebody with a green shirt asks for their friend. If no green shirt came in, the friend is **definitely not** inside. If a green shirt came in, **maybe** it was the friend, or maybe somebody else.

@anim 1

## How it works
You have a row of **m** bits, all 0, and **k** hash functions.
- **Add an item**: compute k positions and set these bits to 1.
- **Check an item**: look at the same k positions.
  - One of them is 0 → **definitely not** in the set.
  - All are 1 → **maybe** in the set.

It can be wrong only in one direction. A "maybe" can be a mistake (a **false positive**). A "no" is always true. There are no false negatives.

You choose the size. For 1% false positives you need about **10 bits per item**. One million emails need only about 1.2 MB, no matter how long the emails are.

```java With Google Guava
BloomFilter<String> taken = BloomFilter.create(
        Funnels.stringFunnel(StandardCharsets.UTF_8), 1_000_000, 0.01);
taken.put("asha@mail.com");

if (!taken.mightContain(email)) {
    return "free";                    // 100% sure, no database call
}
return repository.existsByEmail(email) ? "taken" : "free"; // check the "maybe"
```

## Where it is used
- **Cassandra, HBase**: "Is this key maybe in this file?" If not, skip the slow disk read.
- **Caching**: stop requests for ids that do not exist, before they reach the database.
- **Web crawlers**: "Did I already visit this URL?"

## Limits
- You cannot remove an item. Its bits may belong to other items too. (A *counting* Bloom filter can do it, with more memory.)
- You cannot list the items.
- If you add many more items than planned, more and more bits are 1, and nearly every answer becomes "maybe".

## Interview questions
Q: What is a Bloom filter?
A: A bit array with several hash functions that tests if an item is in a set. It says "definitely not" or "maybe". It needs very little memory because it does not store the items.
Q: Can it have false negatives?
A: No. When an item is added, all its bits are set to 1 and never go back to 0. So if one bit is 0, the item was never added.
Q: Give a real use case.
A: A database like Cassandra keeps one Bloom filter per data file in memory. Before reading a file from disk, it asks the filter. If the answer is "no", it skips the file and saves a slow disk read.

## Remember
"No" is certain. "Yes" means maybe. About 10 bits per item for 1% errors.

# distributed-transactions | Distributed Transactions
> How to change data in several databases so that either everything happens or nothing happens.

## Think of it like this
You book a holiday: flight, hotel and car, from three companies. If the hotel is full, you do not want the flight. **Two-phase commit** is like asking all three "can you hold it for me?" and only then saying yes to all. A **saga** is like booking one after another and cancelling the first ones if a later one fails.

@anim 1

## Two-phase commit (2PC)
1. **Prepare**: the coordinator asks all databases. They do the work, lock the rows, and vote yes or no.
2. **Commit** if all said yes, **rollback** if one said no.

It gives strong consistency. But it is **blocking**: everybody waits with locked rows for the slowest one. If the coordinator dies at the wrong moment, the locks stay. So it is rarely used between microservices.

## Saga
A saga is a chain of small local transactions. Each step commits immediately. If a step fails, the earlier steps are undone by **compensating transactions**:

| Step | Do | Undo |
|---|---|---|
| 1 | Create the order | Cancel the order |
| 2 | Take the payment | Refund the payment |
| 3 | Reserve the stock | Release the stock |

If step 3 fails, the saga runs "refund" and then "cancel". There are no long locks, but for a short time other users can see a half-finished state, like an order with the status PENDING.

| | 2PC | Saga |
|---|---|---|
| Consistency | Strong | Eventual |
| Locks | Long | Short |
| If something fails | Rollback | Compensation |
| Good for | Few databases, one network | Microservices |

## The outbox pattern
A service must save an order **and** send an event. If it crashes between the two, one of them is missing. So it writes the order and the event into its **own** database in one local transaction. A separate process reads the outbox table and sends the events.

## Interview questions
Q: Why is 2PC not popular in microservices?
A: All participants keep locks until the end, so the slowest one slows down everybody. The coordinator is a weak point: if it fails after the vote, the others stay blocked. Also many NoSQL databases and message brokers do not support it well.
Q: What is a compensating transaction?
A: A new transaction that undoes the effect of an earlier one, for example a refund for a payment. It is not a real rollback, because the first change was already visible.
Q: How do you make sure that an event is sent when the data is saved?
A: With the transactional outbox. The data and the event are saved in the same local transaction. A separate process publishes the event with at-least-once delivery, and the consumers are idempotent.

## Remember
2PC: ask all, then commit all, with locks. Saga: step by step, and undo with compensation. Between microservices, choose the saga.
