# monolith-vs-microservices | Monolith vs Microservices
> Count the services that one feature and one click must touch. That number tells you if your split is good.

## What a bad split costs
@anim 1

## Measure your architecture
| Metric | Healthy | Alarm |
|---|---|---|
| Services changed per feature | 1 | 3 or more |
| Sync call depth per click | 1 to 2 | 4 or more |
| Deploys that need another team | Rare | Every release |
| Services per team | 1 to 3 | 10 |
| Time from commit to production | Under 1 hour | Days, with a release train |

The four DORA numbers (deploy frequency, lead time, failure rate, recovery time) must get **better** after a split. If not, the split was only cost.

## Three ways to reduce the call depth
1. **Copy data by events.** Order keeps `customer_name`, so it does not ask.
2. **Give the caller everything.** The client sends the price quote it got, signed, and no service asks again.
3. **Merge.** Two services that always talk are one service.

```java ArchUnit: keep the borders inside one code base
@ArchTest
static final ArchRule modules_only_via_api = slices()
    .matching("com.shop.(*)..").should().notDependOnEachOther()
    .ignoreDependency(alwaysTrue(), resideInAPackage("com.shop.*.api.."));
```

## What breaks in production
- **Shared library with business logic:** one change means that 30 services must be released again.
- **End-to-end tests over 20 services** are red every day, so nobody trusts them. Use contract tests per pair and test in production with canaries.
- **Local development** needs 15 containers and 32 GB of RAM.

## Interview questions
Q: Your CTO wants microservices for "scaling". What do you ask?
A: What must scale: load or teams? A stateless monolith scales with more instances behind a balancer. If one part has a very different load, we take out this one part. If 80 developers wait for each other, then splitting by team makes sense.
Q: How do you prove that the split was a mistake?
A: With data: tickets that touch several services, deploys that go together, and time spent on incidents between services. Then I merge the worst pair first and compare.
Q: What is the first thing you take out of a monolith?
A: Something with a clear border, few writes from outside and real pain, like notifications or document creation. Not the heart of the system. The first one is for learning the platform.

## Remember
One feature, one service. Depth 2. Improve the DORA numbers, or merge back.

# service-boundaries | Service Boundaries (DDD)
> A border is right when both sides can change without asking each other. Language, consistency and change history show you where it is.

## Find the border
@anim 1

## Aggregates: the unit of consistency
- One transaction changes **one** aggregate. Others follow by events.
- Keep it small. `Customer` with a list of 10,000 orders is wrong. The order holds the `customerId`.
- Only the root has a repository, and only the root is changed from outside.
- A version column on the root protects the whole aggregate.

```java The rule lives inside, not in a service class
public class Order {                         // aggregate root
    private final List<Line> lines = new ArrayList<>();
    private Status status = Status.DRAFT;

    public void addLine(ProductId product, Money price, int qty) {
        if (status != Status.DRAFT) throw new OrderClosed(id);
        if (total().plus(price.times(qty)).isGreaterThan(LIMIT)) throw new LimitReached(id);
        lines.add(new Line(product, price, qty));   // price is copied, not referenced
    }
}
```

## How contexts can work together
| Relation | Meaning | Example |
|---|---|---|
| Customer / supplier | The supplier plans for your needs | Orders and Payment |
| Conformist | You take their model as it is | A big partner API |
| Anti-corruption layer | You translate | An old ERP |
| Published language | One documented event format | Company-wide events |
| Shared kernel | Common code, changed together | Only between very close teams |

## What breaks in production
- **Entity services** (`CustomerService`, `AddressService`) with only CRUD. The logic is then in the callers, and every use case is a chain.
- **Event storming without the business people.** You only find the tables that you already have.
- **Teams and services do not match** (Conway's law). Two teams in one service slow each other down, whatever the code looks like.

## Interview questions
Q: "The credit limit of a customer must never be exceeded" over all orders. Which aggregate?
A: The strict rule needs one place: a `CreditAccount` aggregate with a reserved amount. Placing an order first reserves there. I also ask the business how strict it is. Often a limit that is checked some seconds later is fine, and then an event is enough.
Q: How big is a microservice?
A: As big as one bounded context, or a part of it that a team can own alone. Lines of code say nothing.
Q: How do you change a border that was wrong?
A: First move the data ownership in one direction with events or CDC, then the logic, then delete the old one. It is expensive, so I prefer to find borders inside a modular monolith, where moving code is cheap.

## Remember
Different meaning, different context. One transaction, one aggregate. Together in Git, together in a service.

# api-gateway | API Gateway
> The gateway can check who somebody is. Only the service knows what this person may see.

## Identity at the edge, ownership inside
@anim 1

## Who checks what
| Check | Where |
|---|---|
| TLS, WAF, size limits, bots | Edge |
| Token signature, expiry, audience | Gateway **and** service |
| Scope: `orders:read` | Gateway or service |
| Object: is this your order? | **Only the service**, in the query |
| Field: may you see the margin? | Service |

```java Service: verify again, then filter by owner
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(a -> a
            .requestMatchers(GET, "/orders/**").hasAuthority("SCOPE_orders:read")
            .anyRequest().denyAll())                       // deny by default
        .oauth2ResourceServer(o -> o.jwt(withDefaults()))
        .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
        .csrf(c -> c.disable())                            // tokens in headers, no cookies
        .build();
}
```

## BFF or one gateway?
One general API for web, app and partners gets slow to change, because every client wants something else. A **BFF** per client type, owned by the frontend team, joins calls and holds the tokens. Do not put business rules there, otherwise you have them twice.

## Roll out routes like code
Routes live in Git, a pipeline checks them, and the change goes to 1% of the traffic first. The biggest gateway outages of large companies came from a **config** change that went everywhere at once.

## Interview questions
Q: Two teams argue: retries in the gateway or in the service client?
A: Near the failing call, so in the client that knows whether the call is idempotent. The gateway only retries connection errors for GET, where nothing was sent.
Q: How do you protect internal admin endpoints?
A: They are not on the public gateway at all. Own port, own network path, login by the company identity provider, and `denyAll` as the default. Hiding the URL is not protection.
Q: The gateway adds 40 ms. How do you find out where?
A: A trace with a span per filter. Usual reasons: token introspection over the network on every call, no keepalive to the services, TLS handshakes, or a blocking filter. A good gateway adds 1 to 5 ms.

## Remember
Verify twice, own the object check, one BFF per client type, config changes as canary.

# service-discovery | Service Discovery
> The list of healthy instances is always a little old. Design for this gap, not against it.

## The gap at every deploy
@anim 1

## Shut down without errors
```yaml Kubernetes: order of events
spec:
  terminationGracePeriodSeconds: 45      # preStop + graceful + reserve
  containers:
    - name: orders
      lifecycle:
        preStop: { sleep: { seconds: 10 } }        # news travels to all proxies
      env:
        - { name: SERVER_SHUTDOWN, value: graceful }
        - { name: SPRING_LIFECYCLE_TIMEOUT_PER_SHUTDOWN_PHASE, value: 30s }
```

## Ways to find a service
| Way | Who chooses | Good | Watch out |
|---|---|---|---|
| ClusterIP (kube-proxy) | Kernel, per connection | Nothing to do | Long HTTP/2 connections |
| Headless DNS | Client | Per request | DNS cache |
| Registry (Eureka, Consul) | Client | Works outside Kubernetes | One more system to run |
| Mesh (xDS) | Proxy | Fast updates, zones, outliers | Complexity |

A registry should be **AP**: an old list is better than no list. Eureka even stops removing instances when too many disappear at once, because then the network is probably the problem.

## DNS details that cost days
- The JVM caches good answers for **30 s** by default. Connection pools keep old addresses much longer. Set a maximum connection age.
- In Kubernetes, `ndots:5` makes 4 useless lookups for `api.partner.com`. Write the name with a dot at the end, or lower `ndots`.
- DNS is a shared part for all pods. NodeLocal DNSCache takes away load and lost UDP packets.

## Interview questions
Q: Why is `kubectl delete pod` followed by some 502 errors, although shutdown is graceful?
A: SIGTERM and the removal from the endpoint lists run in parallel. The app closes its port before all proxies know it. A `preStop` sleep of 5 to 15 seconds closes this gap.
Q: Client-side or server-side discovery?
A: Server-side is simple and works for every language. Client-side saves a hop and can balance per request, but every language needs a good library. A mesh gives the second one without the library.
Q: The registry is down. What happens to calls?
A: Nothing at first. Clients must keep the last list and use passive health checks. Only new instances are not seen. If a registry outage stops the traffic, the client is built wrongly.

## Remember
preStop, graceful, exit. Keep the last good list. Limit the age of connections.

# sync-vs-async | Sync vs Async Communication
> Sync couples you in time: if they are slow, you are slow. Async moves the problem to order, duplicates and lag.

## Little's law kills the caller
@anim 1

## Decide per interaction
| Question | Sync | Async |
|---|---|---|
| Does the user need the result now? | Yes | No |
| May the work be lost when the target is down? | You must repeat | The broker keeps it |
| Several receivers? | N calls | One event |
| Load peaks | Go through to the target | The queue makes them flat |
| Debugging | One trace, one error | Correlation id, dead letters |

**Command or event?** A command says "do this" to one receiver (`ChargeCard`). An event says "this happened" to anybody (`OrderPlaced`). An event named `SendMailRequested` is a hidden command.

## The request-reply trap
Sending a message and then blocking until a reply message comes has the problems of both worlds. If you need the answer, make a call. If you do not, give the user a status page: `202` and then polling or push.

```java Isolation when you must stay sync
Semaphore mailSlots = new Semaphore(20);          // bulkhead: mail can use 20 threads, never 200

void sendMail(Mail m) {
    if (!mailSlots.tryAcquire()) { outbox.save(m); return; }   // full: do it later
    try { mailClient.send(m); }                                // timeout 500 ms
    catch (Exception e) { outbox.save(m); }
    finally { mailSlots.release(); }
}
```

## What breaks in production
- **Queue as a trash can:** producers are faster than consumers all day. The queue does not solve it, it only hides it until the disk is full. You need backpressure or more consumers.
- **Priority inversion:** a million newsletter mails wait before one password reset. Use separate queues.
- **UI lies:** "Order complete" is shown, but the payment fails two seconds later. Say "Order received".

## Interview questions
Q: How do virtual threads change this picture?
A: Blocked threads are cheap now, so 1,000 waiting calls do not kill the JVM. But the connections, the memory per request and the target's limits stay. And the user still waits. So I still need timeouts and bulkheads.
Q: How do you show the result of async work to the user?
A: The write returns an id and a status. The page asks every second or gets a push by SSE. For most cases, optimistic UI with a clear way back is enough.
Q: Everything async: good or bad?
A: Bad as a rule. A simple read becomes a puzzle. I use sync for queries and for the one step that decides, and async for all consequences.

## Remember
Sync for what the user waits for, async for consequences. Threads needed = rate × latency.

# rest-vs-grpc | REST vs gRPC
> The choice is less about speed. It is about who the callers are, and about how your load balancing works.

## The hot pod
@anim 1

## Compare with numbers
| | REST + JSON | gRPC + Protobuf |
|---|---|---|
| Payload (typical) | 100% | 30 to 50% |
| CPU to parse | 100% | 10 to 30% |
| Contract | OpenAPI, optional | `.proto`, always |
| Streaming | SSE, chunked | Both directions |
| Browser | Yes | Needs a proxy |
| Debug with curl | Yes | `grpcurl` and reflection |
| Caching in a CDN | Yes | No |

If a call takes 20 ms in the database, 0.2 ms less JSON does not matter. It matters for 50,000 small calls per second, or for a deep call tree.

```java Client-side balancing without a mesh
ManagedChannel ch = ManagedChannelBuilder
    .forTarget("dns:///stock-headless.shop.svc.cluster.local:9090")
    .defaultLoadBalancingPolicy("round_robin")      // default is pick_first: one pod!
    .keepAliveTime(30, TimeUnit.SECONDS)
    .build();

Server server = NettyServerBuilder.forPort(9090)
    .maxConnectionAge(5, TimeUnit.MINUTES)          // clients look at DNS again
    .maxConnectionAgeGrace(30, TimeUnit.SECONDS)
    .build();
```

## A common setup
gRPC inside, REST at the edge. The gateway translates, or `grpc-gateway`/Envoy does it from annotations in the `.proto`. Do not offer both by hand, they will drift apart.

## Interview questions
Q: You see 1 of 10 pods with high CPU after moving to gRPC. Explain.
A: HTTP/2 uses one long connection, and the Kubernetes service balances connections, not calls. I use a headless service with `round_robin`, or an L7 proxy, and a maximum connection age on the server.
Q: How do you version gRPC?
A: The package name has the version, `shop.orders.v1`. Inside a version I only add fields. `buf breaking` in the pipeline refuses changed numbers or types.
Q: What about GraphQL between services?
A: No. The callers are known and the queries are fixed, so I pay for flexibility that nobody uses. GraphQL belongs at the edge, for user interfaces.

## Remember
`pick_first` is the default, so set `round_robin`. REST for outside, gRPC for many small inside calls.

# kafka-and-rabbitmq | Kafka & RabbitMQ
> Know exactly when a message counts as saved, and when it counts as done. Both are settings, not magic.

## acks, in-sync replicas, high watermark
@anim 1

## The consumer side: commit order
| Order | Crash in between | Result |
|---|---|---|
| Commit, then work | Work is lost | At most once |
| Work, then commit | Work is repeated | At least once |
| Work and offset in one DB transaction | Nothing | Effectively once |

```java Spring Kafka: retry topics and a dead letter topic
@RetryableTopic(attempts = "4",
    backOff = @BackOff(delay = 1000, multiplier = 5),       // 1 s, 5 s, 25 s
    exclude = { InvalidOrder.class })                       // no retry for bad data
@KafkaListener(topics = "orders", groupId = "billing", concurrency = "3")
public void on(OrderPaid e) {
    if (inbox.insertIgnore(e.eventId()) == 0) return;       // seen before
    invoices.create(e);
}

@DltHandler
public void dead(OrderPaid e) { alerts.deadLetter(e); }
```

Retry topics **break the order** per key. If order matters, block the partition for a short time, or park all later messages with the same key.

## Rebalances
- **Static membership** (`group.instance.id`): a restart within the session timeout moves no partition. Good for rolling deploys.
- The **new group protocol** (`group.protocol=consumer`, ready since Kafka 4.0) moves partitions step by step, without stopping the full group.
- `max.poll.interval.ms` is the time for one batch. Slow work needs smaller batches, not a longer interval.

## RabbitMQ at the same depth
- **Quorum queues** (Raft) for safe data. Classic mirrored queues are gone since version 4.
- **Publisher confirms**, otherwise a publish can disappear without an error.
- **Prefetch** 10 to 50. Unlimited prefetch loads the full queue into one consumer.
- **Delivery limit** plus dead letter exchange against poison messages.

## Interview questions
Q: Kafka or RabbitMQ for sending e-mails?
A: RabbitMQ, or a table with `SKIP LOCKED`. It is a job queue: each job alone, with retry and priority, and nobody wants to replay. Kafka is for events that several teams read, now or later.
Q: One partition has 10 times more lag. Why?
A: A hot key, for example one big customer, or one poison message, or one slow consumer. I look at the messages per key. A hot key needs a finer key, if the order allows it, like customer plus order.
Q: Does Kafka lose data when a broker crashes before writing to disk?
A: A broker answers from the page cache, it does not force the disk write. Safety comes from replicas on other machines. If all in-sync replicas lose power at once, data can be lost. That is why replicas are spread over zones.

## Remember
`acks=all` with `min.insync.replicas=2`, work before commit, inbox against duplicates, retry topics cost order.

# event-driven-architecture | Event-Driven Architecture
> Events remove the coupling between services and hide the process. For an important process, somebody must hold the map.

## Choreography, then orchestration
@anim 1

## What is in an event?
| Type | Content | Trade-off |
|---|---|---|
| Notification | Only the id | Receivers call back, load and coupling |
| State transfer | All needed data | Bigger, but receivers are independent |
| Domain event | What happened, in business words | Best for logic, needs good names |

```json CloudEvents envelope with everything you will need later
{
  "specversion": "1.0",
  "id": "0192f0c1-7f3e-7c41-9b1c-0d6a5f1f2a11",
  "source": "/orders",
  "type": "com.shop.order.paid.v1",
  "subject": "order-42",
  "time": "2026-12-01T10:15:30Z",
  "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
  "data": { "orderId": "42", "version": 7, "total": { "amount": "19.99", "currency": "EUR" } }
}
```

`id` against duplicates, `version` against wrong order, `traceparent` for debugging.

## Durable workflows
Tools like **Temporal** or Camunda save the state of a process after every step. In Temporal you write normal code, and after a crash it is replayed from the history. So the workflow code must be deterministic: no `now()`, no random, no direct I/O. All of this belongs into activities.

## What breaks in production
- **Event loops:** A changes B, B sends an event, A reacts. Check if the state really changed before you send.
- **Events as a database:** a consumer needs data from three years ago, but the topic keeps 7 days. Plan the first load: compacted topic or snapshot.
- **No owner of the schema.** Every topic needs a team, a registry and a compatibility rule.

## Interview questions
Q: How do you debug "customer 7 did not get a mail"?
A: With the correlation id I look for the order in the traces: event sent, event read, mail sent. If it stops, I check the lag and the dead letter topic of the next consumer. A workflow engine would show the step at once.
Q: How does a new consumer get the old data?
A: From a compacted topic that keeps the last state per key, or from a snapshot export plus the events since then. The order is important: note the offset first, then load the snapshot, then replay from the noted offset.
Q: When is event-driven the wrong choice?
A: When the user waits for one answer, when the process is short and has one owner, or when the team has no tracing and no dead letter handling. Then a call is simpler and safer.

## Remember
Orchestrate inside a process, choreograph between areas. Id, version and trace in every event.

# database-per-service | Database per Service
> Splitting the database is the real cost of microservices: joins, transactions and reports must all be solved again.

## Four ways to join
@anim 1

## Choose by need
| Way | Freshness | Works when the other is down? | Cost |
|---|---|---|---|
| Bulk API call | Now | No | Latency |
| Local copy by events | Seconds | Yes | Storage, events, first load |
| BFF joins | Now | Partly | Only for reads on screens |
| CQRS view | Seconds | Yes | One more model |
| Warehouse | Minutes | Yes | For reports only |

A local copy is **read only**. The owner is still the other service. Copy 2 fields, not 40.

```java Keep the copy correct when events come late or twice
@Transactional
public void on(CustomerChanged e) {
    jdbc.sql("""
        INSERT INTO customer_copy (id, name, version) VALUES (:id, :name, :v)
        ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
        WHERE customer_copy.version < EXCLUDED.version""")   // old event: 0 rows, ignored
        .param("id", e.id()).param("name", e.name()).param("v", e.version()).update();
}
```

## One server, many schemas
"Database per service" means own schema and own user, not own server. Many services can share one Postgres cluster. Own servers are for services with special load or safety needs. But remember: one shared server is a shared failure.

## Split a shared database
1. Find who reads and writes each table (`pg_stat_statements`, database users per service).
2. Give each table one owner. Others get a **view** as a contract for now.
3. Replace the views with an API or events, one by one.
4. Move the tables with CDC, and then switch the writer.

## Interview questions
Q: How do you keep a foreign key over two services?
A: I cannot. The order stores the id and the needed data of that moment. When a customer is deleted, an event comes and I decide by the business rule: anonymise, block or keep. A nightly job looks for ids without a partner.
Q: Management wants a live dashboard over 12 services. How?
A: CDC from each database into a stream and then to an analytic store like ClickHouse or BigQuery. The contract is a clean public data set per service and not the raw tables, otherwise every column change breaks the dashboard.
Q: Two services need the same reference data, like countries. Copy or service?
A: Copy, as a small library or a file with a version. A network call for a list that changes once a year is a waste, and a new point of failure.

## Remember
Own schema, own user, one writer. Copy few fields with a version. Reports go to a warehouse.

# saga | Saga Pattern
> A saga is a state machine that must survive crashes. The order of the steps decides how much can go wrong.

## Pivot, compensation and dirty reads
@anim 1

## The three kinds of steps
| Kind | Rule | Example |
|---|---|---|
| Compensatable | Has an undo | Reserve stock |
| **Pivot** | Decides: go or no go | Charge the card |
| Retriable | Must succeed at some time | Send, write invoice |

After the pivot, a business "no" is not allowed any more. So check everything that can say no **before** it.

```java One step: state change and command in one transaction
@Transactional
void onReply(SagaReply r) {
    Saga saga = sagas.lockById(r.sagaId());                 // SELECT ... FOR UPDATE
    if (saga.version() != r.expectedVersion()) return;       // late or double answer
    Step next = r.ok() ? saga.advance() : saga.compensate(); // pure state machine, easy to test
    outbox.add(next.command(saga.id(), saga.version()));     // command key = saga id + step
}
```

## The nasty cases
- **Timeout is not a failure.** The payment may be done. Ask for the state first, then compensate. A compensation for a step that arrives **later** must win: store "cancelled" even when nothing was found yet.
- **Compensation is not the reverse.** A sent mail cannot be unsent, so a second mail says sorry. A payment is not deleted, there is a refund.
- **Two sagas on one object:** order 42 is cancelled and changed at the same time. Use a semantic lock: status `CHANGING`, and the second one waits or gets a no.

## Interview questions
Q: Orchestration or choreography?
A: Up to three steps with no branches: choreography is fine. More steps, timeouts, or someone asks "where is my order": orchestration, because the state is in one table. The orchestrator must hold only the flow, not the rules of the services.
Q: How do you handle missing isolation?
A: Pending states that others can see, steps in the right order, reading the data again before the pivot, and changes that work in any order, like "add 5" and not "set to 95".
Q: Would you build it or use Temporal?
A: One simple saga: a table, an outbox and a timer job are enough. With several long processes, human steps and versions, a workflow engine is cheaper than my own one.

## Remember
Undo steps, pivot, retry steps. State in a table, every command idempotent, a timeout means "unknown".

# cqrs | CQRS
> Two models: one protects the rules, one answers questions fast. The gap between them is your main problem.

## The late projection, solved
@anim 1

## Levels, from cheap to expensive
| Level | Setup | Delay |
|---|---|---|
| 1 | Separate read queries (jOOQ, projections) in one database | 0 |
| 2 | Materialised view or a summary table in the same transaction | 0 to minutes |
| 3 | Read replica | Milliseconds |
| 4 | Own store (Elasticsearch, Redis) by CDC or events | Seconds |

Level 1 solves many "Hibernate is slow" problems: commands use entities, queries read flat records.

```java A projector that survives crashes and duplicates
@Transactional
void apply(OrderEvent e) {
    int changed = jdbc.sql("""
        UPDATE order_view SET status = :s, version = :v
        WHERE id = :id AND version = :v - 1""")          // exactly the next one
        .param("s", e.status()).param("v", e.version()).param("id", e.orderId()).update();
    if (changed == 0 && viewVersion(e.orderId()) < e.version() - 1) throw new GapFound(e);  // retry later
    positions.save("order_view", e.position());           // same transaction
}
```

## Rebuild without downtime
New table `order_view_v2`, a second projector from position 0, wait until the lag is zero, switch the reads with a flag, delete the old one after a week. If the rebuild takes 3 days, you must know this **before** the incident.

## What breaks in production
- **Validation against the read model:** "is this e-mail free?" can be answered with old data. Unique rules belong to a constraint on the write side.
- **Side effects in a projector:** a rebuild sends 2 million mails again. Projectors only write their own table.
- **No metric for the delay.** Show the age of the newest event as a number and alert on it.

## Interview questions
Q: Does CQRS need event sourcing?
A: No. A normal write database plus CDC to a search index is CQRS. Event sourcing nearly always needs CQRS, because you cannot query a list of events well.
Q: The user does not see their own change. What do you do?
A: Return the new state from the command and show it directly. Or read with a minimum version. Or send exactly this user to the write database for some seconds.
Q: When do you say no to CQRS?
A: For simple CRUD with similar reads and writes. Two models need more code, more tests and more operation. I start with level 1 and go up only with a measured reason.

## Remember
Start at level 1. Position and rows in one transaction, version against gaps, projectors have no side effects.

# event-sourcing | Event Sourcing
> The events are the truth, and the state is a calculation. You win a full history and pay with schema evolution.

## Conflicts, snapshots, old events
@anim 1

## The event store is one table
```sql Optimistic locking by primary key
CREATE TABLE event (
  stream_id  uuid,
  version    int,                          -- 1, 2, 3 ... per stream
  type       text        NOT NULL,         -- 'MoneyWithdrawn'
  schema_v   smallint    NOT NULL,
  data       jsonb       NOT NULL,
  meta       jsonb       NOT NULL,         -- user, trace id, command id
  position   bigint GENERATED ALWAYS AS IDENTITY,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (stream_id, version)         -- two writers: only one wins
);
```

**The gap problem:** `position` is given before the commit. A reader that asks "position > 811" can see 813 before 812 is committed, and then it misses 812. Solutions: one writer, read only up to the oldest running transaction (`pg_snapshot_xmin`), or read the WAL.

## Design rules
- Names from the business and in the past: `LimitRaised`, not `AccountUpdated`.
- Store the **reason** and the calculated result. If the tax rule changes next year, the replay must not give another tax.
- Keep streams short. Close the books: one stream per account **and year**, with an opening balance.
- Snapshots are a cache. You must be able to delete them all.

## What breaks in production
- **Kafka as the event store:** no check of the version per key and no fast load of one stream. Use it for sending events out, not as the source.
- **Personal data** in events: encrypt with a key per person, or keep it outside and store only an id.
- **Wrong events:** never `UPDATE` them. Write a correcting event, as in accounting.

## Interview questions
Q: When is event sourcing worth it?
A: When the history itself is the product: accounting, trading, insurance, audits, or when "what did we know on 3 March?" is a real question. For a product catalogue, an audit table is enough.
Q: Event sourcing or an audit log: what is the difference?
A: With an audit log, the state is the truth and the log can be wrong or missing. With event sourcing, the state comes only from the events, so the history is always complete.
Q: How do you change the shape of an old event?
A: Upcasters: small functions from schema 1 to 2, used while reading. For bigger changes, copy the store into a new one with a migration, and switch. The business code knows only the newest form.

## Remember
Append with a version, snapshots are only a cache, upcast on read, one key per person for deleting.

# circuit-breaker | Circuit Breaker
> The breaker does not heal the other service. It protects your threads and gives the other one time.

## From closed to half-open
@anim 1

## Settings with a reason
```yaml Resilience4j: count slow calls too
resilience4j:
  circuitbreaker.instances.prices:
    slidingWindowType: TIME_BASED
    slidingWindowSize: 30                 # seconds
    minimumNumberOfCalls: 50              # no decision with 3 calls at night
    failureRateThreshold: 50
    slowCallDurationThreshold: 800ms
    slowCallRateThreshold: 60
    waitDurationInOpenState: 20s
    permittedNumberOfCallsInHalfOpenState: 5
    ignoreExceptions: [ com.shop.PriceNotFound ]   # a 404 is not an outage
  timelimiter.instances.prices: { timeoutDuration: 1s }
  bulkhead.instances.prices:    { maxConcurrentCalls: 25 }
```

## The order around a call
Resilience4j in Spring: `Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( call ) ) ) ) )`. So the retry is **outside**, and each try counts for the breaker. When it is open, the retry gets `CallNotPermitted` at once. Do not repeat this one.

| Tool | Protects against |
|---|---|
| Timeout | Waiting forever |
| Bulkhead | One target takes all threads |
| Breaker | Hitting something that is down |
| Retry | Short, random errors |
| Load shedding | Too much incoming work |

If you can have only two, take **timeout and bulkhead**.

## What breaks in production
- **One breaker for a sharded target.** Shard 3 is down, and the breaker opens for all customers. Key it by shard or host.
- **The fallback is worse than the error.** It calls the database that is already busy. Or it returns price 0. A fallback needs a load test too.
- **State per pod:** 40 pods each learn it alone. That is fine and simpler than shared state in Redis.

## Interview questions
Q: How do you choose the thresholds?
A: From real data: the slow limit is about two times the normal p99. The window has enough calls to be fair, at least 50. Then I test it with injected latency, because a breaker that was never open is only a hope.
Q: Is a breaker still useful with a service mesh?
A: The mesh does outlier detection per pod, which removes one bad instance. A breaker in the app is per dependency and knows a business fallback. They solve different problems.
Q: What does the user see when it is open?
A: That is a product decision. Price page: last known price with a note. Recommendations: an empty box. Payment: a clear "please try again later", and never a pretended success.

## Remember
Count slow calls, enough calls in the window, one per target, and a fallback that costs nothing.

# retries-and-timeouts | Retries & Timeouts
> Retries make small errors disappear and big outages longer. A budget gives you the first without the second.

## The storm
@anim 1

## Timeouts, all of them
| Timeout | Typical | Note |
|---|---|---|
| Connect | 100 to 300 ms in one region | 3 s is a SYN retry, much too long |
| Pool wait | 200 ms to 1 s | Often forgotten, HikariCP default is 30 s |
| Read or response | p99.9 plus reserve | Many clients: endless by default |
| Total for the call | Given by the caller | Includes all retries |
| DB statement | Less than the HTTP timeout | Otherwise the query runs on for nobody |

A **read timeout** counts between two packets. A server that sends one byte per second never hits it. So you also need a total limit.

```java JDK HttpClient: total time, budget and jitter
static final RetryBudget BUDGET = new RetryBudget(0.10);       // max 10% extra calls

HttpResponse<String> get(URI uri, Duration total) throws Exception {
    long end = System.nanoTime() + total.toNanos();
    for (int i = 0; ; i++) {
        Duration left = Duration.ofNanos(end - System.nanoTime());
        try {
            var r = client.send(HttpRequest.newBuilder(uri).timeout(left).GET().build(), ofString());
            if (r.statusCode() < 500 || i == 2 || !BUDGET.tryUse()) return r;
        } catch (IOException e) {
            if (i == 2 || !BUDGET.tryUse()) throw e;
        }
        Thread.sleep(ThreadLocalRandom.current().nextLong(50L << i));   // full jitter
    }
}
```

## Hedging
Send the same read a second time after the p95 time and take the first answer. It adds about 5% load and cuts the p99 a lot. Only for idempotent reads, and never without a budget.

## Interview questions
Q: What is a metastable failure?
A: A state that stays bad after the reason is gone. A short peak makes calls slow, clients repeat, the repeats keep the load high. It only ends when somebody removes load: retry budget, load shedding, or cutting traffic and letting it back slowly.
Q: Retry on a timeout?
A: Only when the operation is idempotent or has a key, and when there is time left in the total budget. A timeout says "unknown". And if the target is overloaded, a retry makes it worse.
Q: What do you check first in a code review of a client?
A: All timeouts set, response body closed, pool size, retry only on one level, and metrics with a tag for the attempt.

## Remember
Total deadline, retry on one level, 10% budget, full jitter. Inner timeouts shorter than outer ones.

# load-balancing | Load Balancing between Services
> Inside the cluster, the caller balances. The interesting questions are zones, bad instances and overload.

## Stay in the zone, but not at any price
@anim 1

## Kubernetes setup
```yaml Spread the pods, then prefer the near ones
# Deployment
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: DoNotSchedule
    labelSelector: { matchLabels: { app: stock } }
---
# Service
spec:
  trafficDistribution: PreferSameZone  # called PreferClose before 1.34
```

`PreferSameZone` looks only at whether endpoints exist, not at their load. With few pods per zone, use a mesh with locality failover, or accept cross-zone traffic.

## Algorithms for services
| Algorithm | When |
|---|---|
| Round robin | Equal pods, equal calls |
| Least request (P2C) | **Good default**: calls differ, pods differ |
| Peak EWMA | Uses latency too, reacts fast to a slow pod |
| Ring hash, Maglev | Local caches per key |
| Subsetting | 1,000 clients × 1,000 servers would be a million connections, so each client takes 20 |

## The fast-failing pod
A broken pod answers 500 in 1 ms. Least request likes it, because it is always free. So it gets **most** of the traffic. Outlier detection must remove it. This is one of the best stories for an interview.

## Overload
If all pods are full, balancing does not help. The server must refuse early: a concurrency limit, a short queue, and a 503 in 1 ms. Serve the **newest** requests first when overloaded (LIFO), because the oldest clients have already given up.

## Interview questions
Q: Should the client or the platform balance?
A: The platform for most teams: a mesh or an L7 proxy, one place, every language. Client-side in a library when a hop is too expensive, or when I need routing by key.
Q: How do you do a canary at this level?
A: Weights: 1% to the new version, then compare error rate and latency with the **same number of fresh old pods**, not with warm old ones. Then 10, 50, 100, automatic stop on a bad result.
Q: Why are new pods slow for a minute?
A: JIT, empty caches, class loading, and connection pools. Slow start in the balancer, warm-up calls before readiness, or AppCDS and the AOT cache in newer JDKs.

## Remember
P2C plus outlier detection, spread over zones, refuse early. A pod that fails fast looks attractive.

# docker | Docker
> A container is a Linux process with limits. Most Java problems in containers are about memory, CPU quota and signals.

## Exit code 137
@anim 1

## A production Dockerfile for Spring Boot
```dockerfile Small, cached layers, non-root, right PID 1
FROM eclipse-temurin:25-jdk AS build
WORKDIR /src
COPY . .
RUN ./gradlew bootJar --no-daemon && java -Djarmode=tools -jar build/libs/app.jar extract --layers --launcher --destination out

FROM eclipse-temurin:25-jre
RUN useradd --uid 10001 app
WORKDIR /app
COPY --from=build /src/out/dependencies/ ./
COPY --from=build /src/out/spring-boot-loader/ ./
COPY --from=build /src/out/snapshot-dependencies/ ./
COPY --from=build /src/out/application/ ./
USER 10001
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps"
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
```

The dependency layer (60 MB) stays the same between builds. Only the application layer (1 MB) is pushed. Pin the base image by **digest** for builds that you can repeat.

## Where does the memory go?
`container = heap + metaspace + thread stacks + code cache + direct buffers + GC data + native libs`

Start with `-XX:NativeMemoryTracking=summary` and look with `jcmd 1 VM.native_memory`. If the heap is fine but RSS grows, think of direct buffers (Netty), many threads, or glibc arenas (`MALLOC_ARENA_MAX=2`, or jemalloc).

## CPU in containers
- With less than 2 CPUs or less than about 1.8 GB, the JVM chooses **SerialGC**. Set the GC yourself, if that surprises you.
- `availableProcessors()` decides the size of many pools. With a limit of 1 CPU, `ForkJoinPool` is tiny.
- Throttling: look at `container_cpu_cfs_throttled_periods_total`. Many teams set CPU **requests** and no CPU limit for latency-critical services.

## Interview questions
Q: OOMKilled or OutOfMemoryError: how do you tell them apart?
A: `OOMKilled`, code 137, is the kernel: the total was over the container limit, no dump. `OutOfMemoryError` is the JVM: the heap or metaspace is full, and there is a dump and a log. The first one often means that the heap percentage is too high.
Q: Alpine or Debian as base?
A: Alpine uses musl. It is small, but native libs and DNS behave differently. I take a slim Debian or a distroless image. Size matters less than the shared layers.
Q: How do you make images safe?
A: Non-root, read-only file system, no shell if possible, a scan in the pipeline, an SBOM, signed images, and weekly rebuilds for patches. No secrets in layers, they stay in the history.

## Remember
Heap at 75%, exec form for signals, layers by change rate, non-root, digest.

# kubernetes | Kubernetes
> Kubernetes compares wanted and real state, again and again. Your work is to tell the truth in probes, requests and budgets.

## Rolling update, step by step
@anim 1

## The YAML that prevents incidents
```yaml Deployment and budget
spec:
  replicas: 6
  strategy: { rollingUpdate: { maxSurge: 1, maxUnavailable: 0 } }
  template:
    spec:
      containers:
        - name: orders
          resources:
            requests: { cpu: "1", memory: 1Gi }
            limits:   { memory: 1Gi }          # memory: equal. CPU: no limit
          securityContext: { runAsNonRoot: true, readOnlyRootFilesystem: true, allowPrivilegeEscalation: false }
---
apiVersion: policy/v1
kind: PodDisruptionBudget
spec: { minAvailable: 4, selector: { matchLabels: { app: orders } } }
```

| Setting | If wrong |
|---|---|
| Memory request < limit | The node is overbooked, and pods are killed at random |
| No requests | First to be evicted (`BestEffort`) |
| PDB `minAvailable` = replicas | Nodes can never be drained, the upgrade hangs |
| Liveness too strict | Restart loop under load |

## How it works inside
`kubectl apply` → API server → etcd. The **Deployment controller** makes a ReplicaSet, this one makes pods, the **scheduler** picks a node, the **kubelet** starts containers. Nobody calls anybody. Each one watches the API server. So if the control plane is down, running pods continue.

## Find the problem fast
```bash First five commands
kubectl get events --sort-by=.lastTimestamp | tail -20
kubectl describe pod orders-7d9f            # last state, exit code, probe errors
kubectl logs orders-7d9f --previous         # log of the crashed container
kubectl top pod --containers
kubectl debug -it orders-7d9f --image=nicolaka/netshoot --target=orders
```

## Interview questions
Q: A pod is `Pending`. What are the reasons?
A: No node has enough free requests, or taints, affinity or topology rules do not fit, or a volume is in another zone. `describe` shows it in the events. Free real CPU does not matter, only the requests count.
Q: How do you run a schema migration with 6 pods?
A: As its own Job before the rollout, not at the start of every pod. The change must fit to the old version: expand first, contract in a later release. Then a rollback of the app is always possible.
Q: HPA, VPA, cluster autoscaler: how do they work together?
A: HPA changes the number of pods, VPA their size, the cluster autoscaler or Karpenter adds nodes for pending pods. HPA and VPA must not use the same CPU signal, or they fight.

## Remember
Request = limit for memory, a PDB with room, migrations fit two versions, and read the events first.

# service-mesh | Service Mesh
> A mesh moves mTLS, retries and routing out of the code. You pay with latency, memory and one more system to understand.

## Identity, rules, canary
@anim 1

## Three rules in Istio
```yaml Strict mTLS, allow only Orders, canary 5%
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: shop }
spec: { mtls: { mode: STRICT } }
---
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: payment, namespace: shop }
spec:
  selector: { matchLabels: { app: payment } }
  action: ALLOW
  rules:
    - from: [{ source: { principals: ["cluster.local/ns/shop/sa/orders"] } }]
      to:   [{ operation: { methods: ["POST"], paths: ["/charge"] } }]
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
spec:
  parentRefs: [{ kind: Service, group: "", name: payment }]
  rules:
    - backendRefs:
        - { name: payment-v1, port: 8080, weight: 95 }
        - { name: payment-v2, port: 8080, weight: 5 }
```

## Sidecar or sidecar-less
| | Sidecar | Ambient (Istio) / Cilium |
|---|---|---|
| Where | One proxy per pod | One per node for L4, extra proxy for L7 |
| Memory | 50 MB or more × pods | Much less |
| Update of the mesh | Restart all pods | No restart |
| Isolation | Per pod | Shared on the node |

## Do you need it?
Ask first: do we need mTLS between all services **now**? Do we have many languages? Do we have a platform team? With 10 Java services and one team, Spring Security, Resilience4j and OpenTelemetry are cheaper.

## What breaks in production
- **Double retries:** the mesh repeats 2 times by default, and your code 3 times. Switch one off.
- **Start and stop order:** the app starts before the proxy and has no network. Native sidecars (init containers with `restartPolicy: Always`) solve it.
- **Server-first protocols** like MySQL, when the mesh tries to detect HTTP. Name the ports correctly (`tcp-mysql`).

## Interview questions
Q: Does a mesh replace authentication of users?
A: No. mTLS says which **service** is calling. The user is in the JWT. A good rule needs both: Orders may call Payment, for user 7, for their own order.
Q: Calls fail with `503 UC` or `UF`. What is that?
A: Envoy's response flags. `UF` is a failed connection to the upstream, `UC` is a connection that the upstream closed, often the keepalive race. `UO` means that the circuit breaking limit was hit. They are in the access log, and that is where I start.
Q: How would you introduce a mesh?
A: One namespace, `PERMISSIVE` mode first, look at the telemetry to see who still talks plain text, then `STRICT`. After that authorization, first as a dry run. Traffic rules last.

## Remember
mTLS identity per service account, strict step by step, only one place for retries, and a real reason.

# distributed-tracing | Distributed Tracing
> A trace shows where the time went. The skill is reading its patterns, and keeping the right traces.

## Patterns and sampling
@anim 1

## Setup that gives value
```yaml OpenTelemetry Collector: keep what matters
processors:
  memory_limiter: { check_interval: 1s, limit_percentage: 80 }
  tail_sampling:
    decision_wait: 30s
    policies:
      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }
      - { name: slow,   type: latency, latency: { threshold_ms: 1000 } }
      - { name: rest,   type: probabilistic, probabilistic: { sampling_percentage: 1 } }
```

The Java agent (`-javaagent:opentelemetry-javaagent.jar`) gives spans for HTTP, JDBC, Kafka and Redis without code. Add only **business** attributes by hand: `order.id`, `tenant.id`, `cart.size`. These make the search useful.

## Where the context gets lost
| Place | Fix |
|---|---|
| `CompletableFuture`, own executors | `Context.taskWrapping(executor)` |
| Kafka | Header `traceparent`. For batches use **span links**, because one batch has many parents |
| `@Async` in Spring | `ContextPropagatingTaskDecorator` |
| Old proxies | They remove unknown headers |

## Read it like a detective
- **Child longer than the parent:** the parent did not wait, or the clocks differ.
- **A gap at the start:** queue time before your code. Measure the wait for thread and connection as own spans.
- **All spans slow at the same moment:** GC pause or CPU throttling.
- **Critical path:** only spans on the longest chain are worth improving. Making a parallel, shorter one faster changes nothing.

## Interview questions
Q: Head or tail sampling?
A: Head is cheap and simple, but it decides before we know if something is wrong. Tail keeps all errors and slow ones, but the collectors hold every span for 30 seconds and need sticky routing by trace id. I start with head at 10% plus metrics, and go to tail when we really miss traces.
Q: What does tracing cost?
A: Little CPU, usually some percent. The real costs are network and storage, because of many spans and attributes. So no span for every small method, and no full SQL parameters.
Q: Personal data in spans?
A: Attributes must follow the same rules as logs. I use an allow-list, remove query parameters and tokens in the collector, and store ids, not names.

## Remember
N+1, gap, serial calls, critical path. Tail sampling for errors and slow ones. Pass the context to threads and messages.

# logging-and-monitoring | Logging & Monitoring
> Alert on what users feel, and use the error budget. Everything else is only for finding the reason.

## Budget, burn rate, cardinality
@anim 1

## The alert rule
```yaml Two windows: fast alarm, fast end
- alert: CheckoutBurnsBudget
  expr: |
    ( sum(rate(http_server_requests_seconds_count{uri="/checkout",status=~"5.."}[1h]))
      / sum(rate(http_server_requests_seconds_count{uri="/checkout"}[1h])) > 14.4 * 0.001 )
    and
    ( sum(rate(http_server_requests_seconds_count{uri="/checkout",status=~"5.."}[5m]))
      / sum(rate(http_server_requests_seconds_count{uri="/checkout"}[5m])) > 14.4 * 0.001 )
  labels: { severity: page }
  annotations: { runbook: "https://wiki.example/checkout-errors" }
```

| Burn rate | Budget used | Action |
|---|---|---|
| 14.4 over 1 h | 2% in one hour | Wake somebody up |
| 6 over 6 h | 5% in six hours | Wake somebody up |
| 1 over 3 days | 10% in three days | Ticket |

## Metrics that lie
- **Averages** hide pain. Use p99 from histograms. You cannot take the average of percentiles from 10 pods. Add the buckets, then calculate.
- **`histogram_quantile`** guesses inside a bucket. Put a bucket border exactly at your SLO, for example 300 ms.
- **Client-side view:** your server says 50 ms, but the user waited 2 s in the queue before you.

## Logs at senior level
JSON, with `trace_id`, `span_id`, tenant and a stable `event` name. Log one line per request at the border and errors **once**, not in every catch. Cost: 1 KB × 5,000 requests per second is about 430 GB per day. So sample the good ones and keep all the bad ones.

## USE and RED
- **RED** for services: Rate, Errors, Duration.
- **USE** for resources: Utilisation, Saturation, Errors. Saturation (queue length, pool wait) warns earlier than utilisation.

## Interview questions
Q: How do you choose an SLO?
A: From the user journey and not from the server. "99.9% of checkouts are good within 1 second, over 28 days." I look at what we reach today, ask the business what hurts, and agree on what happens when the budget is empty: features stop, reliability work starts.
Q: You get 200 alerts per week. What do you do?
A: For every alert I ask: what did the person do? If nothing, delete it or make it a dashboard. Page only for user symptoms. Then few SLO alerts stay.
Q: Prometheus uses 60 GB of memory. Why?
A: Too many time series. I look at the top metrics by series in the TSDB status page. Usually it is a label like user id, full URL or pod hash. I remove it in the app, or drop it with relabeling.

## Remember
SLO and burn rate wake people up, causes do not. Low cardinality in metrics, details in traces and logs.
