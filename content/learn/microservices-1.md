# monolith-vs-microservices | Monolith vs Microservices
> One big program, or many small ones: each choice makes some things easy and other things hard.

## Think of it like this
A ship with one big hall, or a ship with closed rooms. If water comes into the big hall, the ship sinks. With closed rooms, only one room is full of water. But moving between the rooms is slower, because of all the doors.

@anim 1

## What is a microservice, exactly?
- It does **one business job**: orders, payment, search.
- It has its **own data**. Nobody else opens its database.
- It can be **deployed alone**, without asking other teams.
- It belongs to **one small team**.

The word "micro" is not about lines of code. It is about independence.

## When does it make sense?
| Sign | What it tells you |
|---|---|
| Five teams wait for the same release | Splitting helps |
| Search needs 20 servers, the rest needs 2 | Splitting helps |
| One team of 4 people | Stay with a monolith |
| Nobody knows yet what the product will be | Stay with a monolith |
| No automatic tests and deployments | First fix this |

## The hidden costs
In a monolith a method call takes nanoseconds and never gets lost. Between services you need: timeouts, retries, circuit breakers, tracing, service discovery, contracts, a gateway, central logs, and a plan for data in several databases. The rest of this topic explains exactly these things.

## Common mistakes
- **Distributed monolith**: services that must be deployed together or share one database.
- **Nano services**: 60 services for 8 developers.
- Splitting by technical layers (a "database service", a "validation service") and not by business areas.

## Interview questions
Q: What are the advantages of microservices?
A: Independent deployment, independent scaling, failures stay in one place, teams can work without waiting for each other, and each service can use the technology that fits.
Q: What are the disadvantages?
A: Network problems, no simple transactions, harder testing and debugging, and much more operations work.
Q: How big should a microservice be?
A: Big enough to do a complete business job, and small enough for one team. If two services always change together, they should be one.

## Remember
Independence is the goal, not size. Start with a clean monolith and split when it hurts.

# service-boundaries | Service Boundaries (DDD)
> Cut your system along the business areas, where people use the same words with the same meaning.

## Think of it like this
Countries have borders where the language changes. In a company too: "customer" means something else in sales than in support. Put the border where the language changes.

@anim 1

## The words of Domain-Driven Design
| Word | Simple meaning |
|---|---|
| **Domain** | The business problem, for example online shopping |
| **Subdomain** | A part of it: catalog, payment, shipping |
| **Bounded context** | An area in which each word has exactly one meaning |
| **Ubiquitous language** | Developers and business people use the same words |
| **Aggregate** | A group of objects that is changed together (an order with its lines) |

**Core, supporting, generic:** put your best people on the *core* subdomain (what makes you special). Buy the *generic* ones, like payment or email.

## How to find the borders
1. Sit together with business people and write down all events on sticky notes: "order placed", "money received", "parcel sent". This is called **event storming**.
2. Look for groups: events that belong together.
3. Listen for words that change their meaning.
4. Check: who changes this, and for which reason? One reason → one service.

## A quick test for your cut
- Can the service do its main job **without** calling three others first?
- Can you change it without changing another one?
- Can one team own it?

If the answer is no, the border is probably wrong.

## Common mistakes
- One service per database table: `UserService`, `AddressService`, `OrderLineService`. Then every small action needs five network calls.
- Sharing one `common-model.jar` with all classes. Now all services depend on each other again.

## Interview questions
Q: What is a bounded context?
A: An area of the system with its own model, in which every term has one clear meaning. It is a very good candidate for a microservice.
Q: How do you decide on the borders of a microservice?
A: By business capabilities, not by technical layers or tables. I look for things that change together, for the language of the experts, and for clear ownership by a team.
Q: What is an aggregate?
A: A group of objects that must always be consistent together, with one root object as the entry. One transaction changes only one aggregate.

## Remember
Cut where the words change their meaning. What changes together stays together.

# api-gateway | API Gateway
> One entrance in front of all microservices, so clients do not need to know what is behind it.

## Think of it like this
In a hospital you go to the reception. You do not walk around and look for the right doctor yourself. The reception checks your papers once and sends you to the right place.

@anim 1

## What belongs in the gateway?
| Yes | No |
|---|---|
| Routing by path | Business rules ("gold customers get 10% off") |
| Login check (token) | Database access |
| Rate limiting | Long calculations |
| TLS, CORS, compression | Changing the data of one single service |
| Request id for tracing | |

If each new feature needs a change in the gateway, it has become a second monolith.

## Combining answers
```java One call outside, three inside, at the same time
Mono<Profile> profile(long id) {
    return Mono.zip(
            users.get(id),
            orders.latest(id).onErrorReturn(List.of()),     // orders down? empty list
            ratings.of(id).onErrorReturn(Rating.EMPTY))     // ratings down? no stars
        .map(t -> new Profile(t.getT1(), t.getT2(), t.getT3()));
}
```

The time is as long as the **slowest** call, not the sum. And a missing part does not destroy the whole page.

## BFF: Backend for Frontend
The website shows a big table, the watch app shows two numbers. One gateway for both becomes complicated. So each kind of client gets its own small gateway, and the frontend team owns it.

## Security
The gateway checks the token: is it real, is it still valid? But each service must still check: **may this user see this order?** Never think "the request comes from inside, so it is safe". This idea is called **zero trust**.

## Interview questions
Q: What are the jobs of an API gateway?
A: Routing, authentication, rate limiting, TLS, combining answers, and giving each request a trace id.
Q: What is the BFF pattern?
A: A separate gateway for each kind of client, such as web and mobile. Each one returns exactly the data that this client needs.
Q: Name some gateway products.
A: Spring Cloud Gateway, Kong, NGINX, Traefik, and cloud services like Amazon API Gateway. In Kubernetes, the Gateway API is the modern standard for the entrance.

## Remember
One door, checks once, calls in parallel, no business rules inside.

# service-discovery | Service Discovery
> Services find each other by name, because their addresses change all the time.

## Think of it like this
You do not remember the phone number of your friend. You look for the name in your contacts. When the number changes, only the contact is updated.

@anim 1

## Two ways
| | Client-side | Server-side |
|---|---|---|
| Who asks the registry? | The caller | A router or the platform |
| Example | Eureka + Spring Cloud LoadBalancer | Kubernetes Service, cloud load balancer |
| Good | No extra network stop | The code knows nothing about it |
| Bad | Each language needs a library | You need a platform |

```java With Eureka: the name instead of an address
@Bean
@LoadBalanced
RestClient.Builder restClient() { return RestClient.builder(); }

// "payment" is looked up in the registry
Receipt r = builder.build().post().uri("http://payment/charges").body(charge)
        .retrieve().body(Receipt.class);
```

```yaml In Kubernetes: a Service gives a fixed name
apiVersion: v1
kind: Service
metadata: { name: payment }
spec:
  selector: { app: payment }      # all pods with this label
  ports: [ { port: 80, targetPort: 8080 } ]
```

Now `http://payment` always works inside the same namespace. Only pods that are **ready** get traffic.

## What if the registry is down?
Clients keep the last list in memory and continue with it. The registry itself runs with several copies. Eureka prefers to answer with maybe old data (AP). Consul and etcd prefer correct data (CP).

## Common mistakes
- Fixed IP addresses in config files.
- Long DNS caching in Java. The JVM can keep old addresses for some time. Set `networkaddress.cache.ttl` to a small value.

## Interview questions
Q: What is service discovery and why do we need it?
A: A way to find the current address of a service by its name. In the cloud, instances start, stop and move, so fixed addresses do not work.
Q: What is the difference between client-side and server-side discovery?
A: Client-side: the caller gets the list from the registry and chooses an instance. Server-side: the caller uses one fixed name, and a load balancer or Kubernetes chooses.
Q: Do you need Eureka in Kubernetes?
A: Usually not. Kubernetes Services and DNS already do this job.

## Remember
Names, not addresses. Register, heartbeat, look up. In Kubernetes it is built in.

# sync-vs-async | Sync vs Async Communication
> Synchronous: I ask and wait. Asynchronous: I leave a message and continue with my work.

## Think of it like this
**Phone call**: both must have time at the same moment. **Text message**: I send it, and you read it when you can.

@anim 1

## Side by side
| | Synchronous (REST, gRPC) | Asynchronous (Kafka, RabbitMQ) |
|---|---|---|
| The caller | Waits for the answer | Continues at once |
| If the other one is down | The call fails | The message waits |
| Total time | All calls added together | Only your own work |
| Understanding | Easy, step by step | Harder, spread over services |
| Consistency | Immediately | A bit later |

## The math of long chains
Each service works 99.9% of the time. A request that needs 5 services one after another works 0.999⁵ ≈ **99.5%** of the time. That is about 44 hours of errors per year instead of 9. Long synchronous chains make a system weak.

## How to choose
Ask: **does the user need this result now?**

| Step in a shop | Choice |
|---|---|
| Show the price | Sync |
| Is it in stock? | Sync |
| Send the confirmation mail | Async |
| Update the statistics | Async |
| Take the payment | Often: accept the order (202), and do it async |

## A clean pattern for slow work
```http Accept now, finish later
POST /reports HTTP/1.1

HTTP/1.1 202 Accepted
Location: /reports/88/status
```

The client asks for the status from time to time, or gets a webhook at the end.

## Common mistakes
- Thinking that `@Async` or `CompletableFuture` is the same as messaging. It only uses another thread. If the app crashes, the work is lost. A broker keeps it.
- Request and reply over a queue, and the caller waits. This has the disadvantages of both worlds.

## Interview questions
Q: When do you use synchronous and when asynchronous communication?
A: Synchronous when I need the answer to continue, usually for reading. Asynchronous for work that can happen later, for events with several listeners, and to survive the failure of another service.
Q: What is temporal coupling?
A: Two services must be running at the same moment to do the job. Synchronous calls have this problem, and a message broker removes it.
Q: What are the disadvantages of asynchronous communication?
A: Data is only consistent after a moment, messages can come twice or in the wrong order, and finding errors is harder without tracing.

## Remember
Need it now → sync. Can it wait → async. Avoid long chains.

# rest-vs-grpc | REST vs gRPC
> REST is easy to read and works everywhere. gRPC is smaller, faster and strict, best between your own services.

## Think of it like this
REST is a postcard: everybody can read it. gRPC is a barcode: small and quick for machines, but you need a scanner.

@anim 1

## Side by side
| | REST | gRPC |
|---|---|---|
| Format | JSON text | Protocol Buffers, binary |
| Contract | OpenAPI, optional | `.proto`, always |
| Transport | HTTP/1.1, 2 or 3 | HTTP/2 |
| Streaming | Limited (SSE) | In both directions |
| Browser | Yes | Only with gRPC-Web |
| Caching | Built into HTTP | No |
| Testing by hand | curl, Postman | grpcurl, Postman |
| Client code | By hand or generated | Always generated |

## When does the speed matter?
A call inside a data center takes maybe 1 ms. If your SQL query needs 50 ms, then JSON or binary makes **no difference**. gRPC is worth it if you have many thousands of small calls per second, big messages, or streams.

## A typical setup
- Browser → gateway: REST or GraphQL
- Gateway → services: gRPC or REST
- Service → service, "something happened": Kafka

## Common mistakes
- Choosing gRPC only because it is modern. The team must learn new tools, and debugging is harder.
- Kubernetes and gRPC: a normal Service balances **connections**, not calls. gRPC holds one connection open, so all calls go to one pod. Use a service mesh or client-side balancing.

## Interview questions
Q: When would you choose gRPC over REST?
A: For internal calls with high load and low latency, for streaming, and when services in different languages need a strict contract. For public APIs and browsers I choose REST.
Q: Why are Protocol Buffers smaller than JSON?
A: They send field numbers instead of names, and numbers in a compact binary form. There are no quotes, brackets or spaces.
Q: How do you change a gRPC contract safely?
A: I only add fields with new numbers, never change the type or number of an existing field, and mark removed numbers as reserved.

## Remember
Outside REST, inside maybe gRPC. First measure: usually the database is the slow part.

# kafka-and-rabbitmq | Kafka & RabbitMQ
> RabbitMQ delivers messages and then forgets them. Kafka writes them into a log that many can read again.

## Think of it like this
**RabbitMQ** is a post office: a letter goes to one person, and then it is gone from the post office. **Kafka** is a diary on a table: everybody can read it, at their own speed, also the pages of last week.

@anim 1

@anim 2

## Side by side
| | RabbitMQ | Kafka |
|---|---|---|
| Idea | Smart broker, simple consumer | Simple log, smart consumer |
| After reading | Message is deleted | Message stays (days or longer) |
| Read again | No (classic queue) | Yes |
| Several services read the same | One queue for each service | Consumer groups |
| Order | In one queue, with one consumer | Inside one partition |
| Amount | Tens of thousands per second | Up to millions per second |
| Special | Routing, priorities, delays | Streams, replay, big data |
| Good for | Tasks and jobs | Events and analytics |

## The words of Kafka
- **Topic**: a named log, like "orders".
- **Partition**: a topic is cut into parts, so several machines can work on it.
- **Offset**: the position of a message.
- **Consumer group**: consumers that share the work. Each partition is read by **only one** consumer of the group. So with 6 partitions, at most 6 consumers can work at the same time.
- **Key**: the same key → the same partition → the correct order.

```java Kafka with Spring
kafka.send("orders", order.customerId(), new OrderPlaced(order.id()));   // key = customer

@KafkaListener(topics = "orders", groupId = "mail")
void on(OrderPlaced e) {
    if (processed.saveIfNew(e.id())) mail.sendConfirmation(e);           // skip doubles
}
```

## Do not lose messages
Producer: `acks=all`. Broker: replication factor 3, `min.insync.replicas=2`. Consumer: commit the offset **after** the work. Then you have "at least once", and the consumer must handle doubles.

## Interview questions
Q: When do you choose Kafka and when RabbitMQ?
A: Kafka for event streams, big amounts, several independent readers and replay. RabbitMQ for task queues, flexible routing and simple jobs where each message is done once.
Q: How does Kafka guarantee the order?
A: Only inside a partition. So I use a key, like the order id, so that all events of one order go to the same partition.
Q: What is a rebalance?
A: When a consumer joins or leaves a group, Kafka shares the partitions again between the consumers. During this time, reading can stop for a moment.
Q: What is consumer lag?
A: The number of messages that are written but not yet read by a group. If it grows, the consumers are too slow, so I add consumers up to the number of partitions, or make the work faster.

## Remember
Tasks → RabbitMQ. Events and history → Kafka. Order only per partition, so choose the key well.

# event-driven-architecture | Event-Driven Architecture
> Services do not tell each other what to do. They say what happened, and others react.

## Think of it like this
A school bell. It does not say, "Anna, go to the yard, Ben, pack your bag." It just rings. Each person knows what to do.

@anim 1

## Command or event?
| | Command | Event |
|---|---|---|
| Example | `ChargeCard` | `OrderPlaced` |
| Grammar | Do this! | This happened (past) |
| Receiver | Exactly one | Zero, one or many |
| Can it be refused? | Yes | No, it has already happened |

## What to put into an event?
```json A good event
{
  "eventId": "3f1c…",
  "type": "OrderPlaced",
  "version": 1,
  "occurredAt": "2026-05-01T10:30:00Z",
  "data": { "orderId": 71, "customerId": 5, "total": "119.98" }
}
```

- **Thin** event (only the id): the receiver must ask for the details. More calls.
- **Fat** event (all the data): the receiver can work alone, but the contract is bigger.

Most teams choose the middle: the facts that most listeners need.

## The dual write problem
```java This is dangerous
orderRepository.save(order);        // 1. works
kafka.send("orders", event);        // 2. crash here: order saved, but nobody knows it
```

The solution is the **outbox pattern**: save the order and the event in the same database transaction. A separate job (or Debezium) reads the outbox table and sends the events to Kafka.

## Good and bad sides
| Good | Bad |
|---|---|
| New listeners without changing old code | The flow is hard to see |
| One service may be down | Data is correct only after a moment |
| Peaks are absorbed by the broker | Doubles and wrong order are possible |

## Choreography and orchestration
- **Choreography**: everybody reacts to events, there is no boss. Good for 2 to 4 steps.
- **Orchestration**: one service leads the process. Better for long processes, because you can see where it is.

## Interview questions
Q: What is the difference between an event and a command?
A: A command asks one receiver to do something and can fail. An event says that something has happened, and any number of services can react.
Q: What is the outbox pattern?
A: The change and the event are written into the same database in one transaction. Another process sends the events. So the data and the events can never be different for long.
Q: How do you change the format of an event?
A: Only add optional fields. For a breaking change I publish a new version next to the old one, until all consumers have moved. A schema registry can check this automatically.

## Remember
Say what happened. Save data and event together (outbox). Expect doubles.

# database-per-service | Database per Service
> Every microservice owns its data, and nobody else may read or write it directly.

## Think of it like this
You may ask your neighbour for milk. You may not walk into the kitchen and open the fridge. Tomorrow the fridge may be in another room, and that is not your business.

@anim 1

## What does "own database" mean?
Not always a separate server. It can be:

| Level | Isolation | Cost |
|---|---|---|
| Own tables, own user rights | Low | Cheap |
| Own schema | Middle | Cheap |
| Own database server | High | More expensive |

The rule is the important part: **only the owner has access**. Protect it with database users, not only with good will.

## How do I join data now?
1. **API composition**: ask both services and join in memory. Good for a few rows.

```java Join in code
List<Order> list = orders.latest(20);
Set<Long> ids = list.stream().map(Order::customerId).collect(toSet());
Map<Long, String> names = users.namesOf(ids);           // ONE call with all ids, not 20 calls
return list.stream().map(o -> new OrderRow(o, names.get(o.customerId()))).toList();
```

2. **Local copy**: listen to events like `UserRenamed` and keep the few fields that you need.
3. **CQRS view**: a separate read database that collects everything for searching.

## And transactions?
There is no transaction over two services. Use a **saga** with undo steps. Often the business already works like this: first "order received", later "order confirmed".

## Common mistakes
- A reporting tool that reads directly from all databases. It has the same problem: a rename breaks it. Send events to a data warehouse instead.
- Loading names one by one in a loop (N+1 over the network, which is very slow).

## Interview questions
Q: Why should microservices not share a database?
A: Because then they are coupled by the tables. A change by one team breaks another service, they cannot be deployed independently, and one heavy query slows down everybody.
Q: How do you query data from several services?
A: With API composition for small amounts, or with a local copy or a CQRS read model that is updated by events.
Q: Is it OK if several services use the same database server?
A: Yes, if each one has its own schema and its own user without rights for the others. It is cheaper, but the server is a shared risk.

## Remember
Only the owner touches the data. Ask the API, or keep a small copy through events.

# saga | Saga Pattern
> A saga is a chain of small transactions. If one fails, the earlier ones are undone one by one.

## Think of it like this
You plan a party. You book the room, then the music, then the food. The food company says no. So you cancel the music, then the room. Nobody can press one "undo everything" button for you.

@anim 1

## Two styles
| | Orchestration | Choreography |
|---|---|---|
| Who leads? | One saga manager | Nobody, services react to events |
| Can I see the state? | Yes, in one place | Hard |
| Good for | Many steps, conditions | 2 to 4 simple steps |
| Danger | The manager gets too smart | Circles of events nobody understands |

```java A small orchestrator
void run(Trip trip) {
    Deque<Runnable> undo = new ArrayDeque<>();
    try {
        flights.book(trip);  undo.push(() -> flights.cancel(trip));
        hotels.book(trip);   undo.push(() -> hotels.cancel(trip));
        cars.book(trip);
        trip.confirm();
    } catch (BookingFailed e) {
        while (!undo.isEmpty()) undo.pop().run();       // last one first
        trip.cancel();
    }
}
```

This shows the idea. In a real system the progress must be **saved after each step**, because the server can crash in the middle. Tools like Temporal, Camunda or Axon do this for you.

## Rules for undo steps
- They must be **idempotent**: "cancel" twice is no problem.
- They must not fail for ever: repeat them until they work.
- Some things cannot be undone, like a sent email. Put them at the **end**, or send a second mail "Sorry, …".

## What other users see
During the saga, the data is half-finished. This is the missing "I" (isolation) of ACID. Solutions: a status like `PENDING`, a reservation with an end time ("this seat is yours for 10 minutes"), and checking again before the last step.

## Interview questions
Q: What is the saga pattern?
A: A way to keep data consistent over several services without a distributed transaction. Each step is a local transaction, and if a step fails, compensating transactions undo the earlier steps.
Q: Orchestration or choreography?
A: Choreography for short and simple flows, because no central part is needed. Orchestration for longer flows, because the state is visible and the logic is in one place.
Q: What happens if a compensation fails?
A: It is repeated until it works, so it must be idempotent. After many tries, it goes to a dead letter queue, and a person looks at it.

## Remember
Small steps, each with an undo. Last one first. Save the progress. Things you cannot undo come last.
