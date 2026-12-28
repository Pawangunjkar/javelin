# cqrs | CQRS
> Use one model for changing data and another model for reading it.

## Think of it like this
In a restaurant kitchen, the storage room is sorted for the cooks. The menu on the table is made for the guests. Both describe the same food, but for different people. Nobody gives the storage list to a guest.

@anim 1

## How it works
CQRS means *Command Query Responsibility Segregation*.

- **Command**: changes something, `ChangePrice`. It checks the rules. It returns little or nothing.
- **Query**: reads something, `ProductPage`. It changes nothing.

There are levels. You do not need the biggest one:

| Level | What is separate | Effort |
|---|---|---|
| 1 | Only the classes in your code | Small |
| 2 | Extra read tables in the same database | Medium |
| 3 | Different databases, connected by events | High |

```java Level 1 is already useful
class ChangePriceHandler {                          // write side: rules + JPA entity
    @Transactional
    void handle(ChangePrice cmd) {
        Product p = products.findById(cmd.productId()).orElseThrow();
        p.changePrice(cmd.newPrice());              // the rule "not negative" lives here
    }
}

class ProductPageQuery {                            // read side: plain, fast SQL
    ProductPage get(long id) {
        return jdbc.sql("SELECT name, price, stars FROM product_page WHERE id = ?")
                   .param(id).query(ProductPage.class).single();
    }
}
```

## The delay problem
A user saves a new price and the page still shows the old one for a moment. Ways to handle it:
- Show the new value directly in the frontend.
- Return the new version number, and let the read side wait for it.
- Say it honestly: "Your change will be visible soon."

## When to use it?
Good: much more reading than writing, complex search pages, very different needs on both sides. Not good: a simple app with forms (CRUD). There it only makes twice the work.

## Interview questions
Q: What is CQRS?
A: The separation of the write model and the read model. Commands change data and check rules, queries read data from a form that is optimised for reading.
Q: Does CQRS need event sourcing or two databases?
A: No. It can start with separate classes on one database. Event sourcing is often combined with it, but it is a different pattern.
Q: What is the main disadvantage?
A: More code, and with separate databases the read side is a little behind, so users may see old data for a moment.

## Remember
Commands change, queries read. Start small. Do not use it for simple forms.

# event-sourcing | Event Sourcing
> Do not save the current state. Save all events, and calculate the state from them.

## Think of it like this
A chess game. You can take a photo of the board (state), or write down each move (events). With the moves, you can rebuild the board at any moment, and you know how it got there. Your bank statement and Git work in the same way.

@anim 1

## How it works
```java State = all events played one after another
sealed interface AccountEvent {}
record Opened(String owner)          implements AccountEvent {}
record Deposited(BigDecimal amount)  implements AccountEvent {}
record Withdrawn(BigDecimal amount)  implements AccountEvent {}

BigDecimal balance(List<AccountEvent> events) {
    BigDecimal sum = BigDecimal.ZERO;
    for (AccountEvent e : events) {
        sum = switch (e) {
            case Opened o    -> sum;
            case Deposited d -> sum.add(d.amount());
            case Withdrawn w -> sum.subtract(w.amount());
        };
    }
    return sum;
}
```

The events are only **added**, never changed and never deleted. A mistake is corrected by a new event.

**Snapshot**: after, for example, 1000 events, save the state. Next time, load the snapshot and only the newer events.

**Projection**: "Show all accounts over 1000" would need all events of all accounts. So a listener builds a normal table from the events. That is CQRS, and this is why both patterns are often used together.

## Good and bad sides
| Good | Bad |
|---|---|
| Complete history (audit) | Hard to learn |
| "How was it on 1 March?" | Old events must be readable for ever |
| New reports from old events | Every query needs a projection |
| Easy to find bugs: play the events again | Deleting personal data (GDPR) is difficult |

For GDPR, many teams encrypt the personal data in the events with one key per user. Delete the key, and the data is unreadable. This is called crypto-shredding.

## Event sourcing is not event-driven
- **Event-driven**: services **tell** each other about events.
- **Event sourcing**: one service **stores** its own data as events.

You can use one without the other.

## Interview questions
Q: What is event sourcing?
A: The events are the source of truth, not the current state. The state is calculated by playing the events in order.
Q: How do you avoid playing millions of events?
A: With snapshots: I save the state from time to time and play only the events after the last snapshot.
Q: When would you use it?
A: When the history is important for the business, like accounts, bookings or medical records. For normal data, an audit table is simpler and enough.

## Remember
Save what happened, calculate what is. Only add, never change. Snapshots for speed.

# circuit-breaker | Circuit Breaker
> When another service is sick, stop calling it for a while, so it can recover and you do not get sick too.

## Think of it like this
The fuse in your house. Too much current → it switches off, and the house does not burn. Later you switch it on again and look if everything is fine.

@anim 1

## Why is a slow service worse than a dead one?
A dead service gives an error immediately. A **slow** one holds your thread for 30 seconds. With 200 threads and 10 requests per second, all threads are waiting after 20 seconds. Now **your** service is dead too, and then the next one. This is a **cascading failure**.

## The three states
| State | What happens | Next |
|---|---|---|
| **Closed** | All calls go through, results are counted | Too many errors → open |
| **Open** | No calls, immediate fallback | After the wait time → half-open |
| **Half-open** | A few test calls | Good → closed, bad → open |

```java With Resilience4j
@CircuitBreaker(name = "payment", fallbackMethod = "payLater")
Receipt pay(Order order) {
    return paymentClient.charge(order);
}
Receipt payLater(Order order, Throwable t) {
    queue.add(order);                                   // a real plan B
    return Receipt.pending(order.id());
}
```

```yaml Settings
resilience4j.circuitbreaker.instances.payment:
  slidingWindowSize: 20
  minimumNumberOfCalls: 10
  failureRateThreshold: 50          # percent
  slowCallDurationThreshold: 2s     # slow counts too
  slowCallRateThreshold: 80
  waitDurationInOpenState: 30s
  permittedNumberOfCallsInHalfOpenState: 3
```

## Good fallbacks
- Old data from the cache: "prices from 5 minutes ago".
- A default: no recommendations, show the bestsellers.
- Do it later: put it into a queue.
- Say clearly that it does not work now. This is better than a wrong answer.

## The family of protection
- **Timeout**: do not wait for ever.
- **Retry**: for short errors.
- **Circuit breaker**: for longer problems.
- **Bulkhead**: limited threads for each service, so one cannot take all. The name comes from the closed rooms in a ship.

## Interview questions
Q: Explain the circuit breaker pattern.
A: It watches the calls to another service. After too many errors it opens, and calls fail immediately with a fallback. After some time it lets test calls through. If they work, it closes again.
Q: What is the difference between retry and circuit breaker?
A: Retry hopes that the next try works, so it is for very short errors. A circuit breaker stops the calls when the problem lasts longer. They are used together, with only a few retries.
Q: Should a 404 count as an error for the breaker?
A: No. 4xx means that the request was wrong, the service is healthy. Only timeouts, connection errors and 5xx should count.

## Remember
Closed = works, open = stop, half-open = test. Slow is worse than dead. Always have a plan B.

# retries-and-timeouts | Retries & Timeouts
> Never wait for ever, and if you try again, do it a few times with growing pauses.

## Think of it like this
You call a friend, and the line is busy. You do not stay on the phone for an hour (timeout). You try again after 1 minute, then after 5 (backoff). You do not press redial 100 times.

@anim 1

## Timeouts
There are two kinds, set both:
- **Connect timeout**: how long until the connection exists? Short, for example 1 s.
- **Read timeout**: how long until the answer arrives? A bit more than the normal slowest time (p99).

```java Many clients wait for ever by default
var http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(1)).build();
var request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(2)).GET().build();
```

**The time budget:** the user waits at most 3 seconds. If Orders already used 2 seconds, then Payment has only 1 second left. The outer timeout must be longer than the inner one. Otherwise the inner services work for somebody who has already left.

## Which errors can be repeated?
| Repeat | Do not repeat |
|---|---|
| Timeout, connection lost (if idempotent) | 400, 401, 403, 404 |
| 502, 503, 504 | Business errors: "card refused" |
| 429, after Retry-After | POST without an idempotency key |

## Retries multiply!
Gateway tries 3 times → Orders tries 3 times → Stock tries 3 times. One click becomes 3 × 3 × 3 = **27** calls on a service that is already sick. Rule: repeat only on **one** level.

```yaml Resilience4j retry
resilience4j.retry.instances.stock:
  maxAttempts: 3
  waitDuration: 200ms
  enableExponentialBackoff: true
  exponentialBackoffMultiplier: 2      # 200 ms, 400 ms
  enableRandomizedWait: true           # jitter
```

## Interview questions
Q: Why does every network call need a timeout?
A: Without it, a hanging service blocks my threads and connections until my own service is dead. A quick error can be handled, an endless wait cannot.
Q: What is a retry storm?
A: Many clients repeat failed calls at the same time and overload a service that is just recovering. Backoff, jitter, few retries and a circuit breaker prevent it.
Q: What is the correct order of timeout, retry and circuit breaker?
A: The timeout is around each single try. The retry repeats the try. In Resilience4j the default order puts the retry outside of the circuit breaker, so each try is counted, and an open breaker stops further calls.

## Remember
Always a timeout. At most 2 or 3 retries, growing pauses, a bit of random, only on one level, only when it is safe.

# load-balancing | Load Balancing between Services
> Each service runs several times. Something must decide which copy gets the next call.

## Think of it like this
**Server-side**: a host in a restaurant takes you to a table. **Client-side**: you see all free tables yourself and choose one.

@anim 1

## Where can the choice happen?
| Place | Example | Good | Bad |
|---|---|---|---|
| In front (server-side) | Nginx, cloud load balancer | Clients are simple | One extra stop |
| In the caller (client-side) | Spring Cloud LoadBalancer | No extra stop, smart rules | A library in every service |
| In the platform | Kubernetes Service | Nothing to do | Simple rules only |
| In the sidecar | Istio, Linkerd | Smart, any language | More parts |

The algorithms (round robin, least connections, …) are explained in **System Design → Load Balancing**.

## What Kubernetes really does
A Service has one virtual IP. When a pod opens a **connection**, the network rules on the machine pick one of the ready pods. All requests on this connection go to the same pod. For short HTTP/1.1 connections this is fine. For gRPC and long connections it is not even.

## Pick two, take the better one
A simple and very good rule: choose **two** instances by chance, and take the one with fewer open requests. It is almost as good as knowing everything, and it avoids that all callers run to the same "best" server. It is known as *power of two choices*.

## Stay near
Calls to another data center zone are slower, and in the cloud they cost money. Good balancers prefer an instance in the same zone and go to another one only when needed.

## Interview questions
Q: What is the difference between client-side and server-side load balancing?
A: Server-side: a separate component receives the call and forwards it. Client-side: the caller knows all instances from the registry and chooses one itself, so there is one network stop less.
Q: How does a Kubernetes Service balance the load?
A: It has a stable virtual IP, and kube-proxy rules forward each new connection to one of the ready pods, roughly at random. It works per connection, not per request.
Q: What happens to running requests when an instance is stopped?
A: With a graceful shutdown, it is first taken out of the list, then it finishes the open requests, and then it stops. In Spring Boot, graceful shutdown is the default in new versions, or set with server.shutdown=graceful.

## Remember
Outside: a balancer in front. Inside: the client, the platform or a sidecar. Only healthy copies get calls.

# docker | Docker
> Docker packs your app with everything it needs, so it runs the same way everywhere.

## Think of it like this
Before containers, a ship was loaded with sacks, barrels and boxes in all sizes. Then came the standard container: same size everywhere, and any ship, train or truck can carry it. Nobody cares what is inside.

@anim 1

## Image and container
- **Image**: the recipe result, read-only. Like a **class** in Java.
- **Container**: a running copy. Like an **object**.

## Container or virtual machine?
| | Virtual machine | Container |
|---|---|---|
| Contains | A complete operating system | App and libraries |
| Shares the Linux kernel | No | Yes |
| Start time | Minutes or seconds | Less than a second (plus the start of your app) |
| Size | Gigabytes | Megabytes |
| Isolation | Stronger | Weaker, but usually good enough |

A container is only a normal Linux process with walls: **namespaces** (what can it see?) and **cgroups** (how much CPU and memory can it use?).

## A good Dockerfile for Java
```docker Two stages: build big, run small
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q dependency:go-offline        # cached until pom.xml changes
COPY src ./src
RUN mvn -q package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /src/target/*.jar app.jar
USER 1000
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
```

Why this order? Docker reuses a layer until something changes. Libraries change rarely, your code changes every day. So the libraries come first.

## The commands you need
```bash Daily work
docker build -t shop:1.0 .
docker run -d -p 8080:8080 --name shop shop:1.0
docker logs -f shop
docker exec -it shop sh          # a shell inside
docker stop shop && docker rm shop
docker compose up -d             # several containers from one file
```

## Common mistakes
- Passwords in the image. Everybody with the image can read them. Give them at the start.
- `latest` in production. You never know which version is running.
- Running as root.
- Saving important data inside the container.

## Interview questions
Q: What is the difference between an image and a container?
A: An image is a read-only package with layers. A container is a running instance of an image with a thin writable layer on top.
Q: How does a container differ from a virtual machine?
A: A VM has its own operating system. A container shares the kernel of the host and only isolates the process, so it is smaller and starts much faster.
Q: How do you make a Docker image smaller?
A: With a multi-stage build, a small base image with only the JRE, a .dockerignore file, and by not installing tools that are not needed.

## Remember
Image = class, container = object. Rare changes first, code last. No secrets, no root, no `latest`.

# kubernetes | Kubernetes
> Kubernetes runs your containers on many machines and makes sure that reality is always like your wish.

## Think of it like this
The heating at home. You set 21 °C. You do not switch it on and off yourself. The thermostat compares the wish with reality all the time and acts.

@anim 1

## The building blocks
| Thing | Simple meaning |
|---|---|
| **Pod** | One or more containers that live together, with one IP |
| **Deployment** | "I want 3 copies of this pod", updates included |
| **Service** | A fixed name and address for changing pods |
| **Ingress / Gateway** | The door from the internet |
| **ConfigMap / Secret** | Settings and passwords |
| **Namespace** | A folder for a team or environment |
| **StatefulSet** | Pods with a fixed name and disk, for databases |

## Who does what?
- **API server**: everybody talks to it.
- **etcd**: the database with all the wishes.
- **Scheduler**: finds a machine for a new pod.
- **Controller manager**: compares wish and reality.
- **kubelet**: works on each machine and starts the containers.

## Memory and CPU
```yaml Always set these
resources:
  requests: { cpu: "250m", memory: "512Mi" }   # reserved: used to find a place
  limits:   { memory: "768Mi" }                # over this: the container is killed (OOMKilled)
```

For Java: the heap is only a part of the memory. Set `MaxRAMPercentage` to about 75, so threads and metaspace have room too.

## Commands for a bad day
```bash First help
kubectl get pods
kubectl describe pod shop-7d9f        # look at the events at the bottom
kubectl logs shop-7d9f --previous     # the log before the crash
kubectl rollout undo deployment/shop  # back to the last version
kubectl scale deployment/shop --replicas=5
```

`CrashLoopBackOff` means: the app starts and dies again and again. Look at the logs. `ImagePullBackOff`: the image name or the login is wrong.

## Common mistakes
- No readiness probe. Users get errors in each deployment, because the app is not ready yet.
- No resource requests. One hungry pod disturbs all the others.
- Kubernetes for a small app with one server. It is a lot of extra work.

## Interview questions
Q: What is the difference between a Pod and a Deployment?
A: A Pod is one running unit and is not replaced by itself. A Deployment manages a number of equal pods, replaces them when they die, and does rolling updates.
Q: How does a rolling update work?
A: Kubernetes starts some new pods, waits until they are ready, and then stops some old ones, until all are new. If the new ones never get ready, the update stops, and I can roll back.
Q: What is a Service for?
A: Pods get new IP addresses all the time. A Service gives them one stable name and IP and shares the traffic between the ready pods.
Q: What happens if a node dies?
A: After some minutes, Kubernetes marks the pods as lost and starts new ones on other machines, as long as they are managed by a Deployment or a similar controller.

## Remember
You describe the wish, controllers make it true. Pod, Deployment, Service: know these three very well.

# service-mesh | Service Mesh
> A service mesh moves network work (security, retries, metrics) out of your code into small proxies.

## Think of it like this
Every manager in a company gets an assistant. The assistants make the calls, repeat them if nobody answers, keep a call list, and check who is speaking. The managers only say, "Please ask payment."

@anim 1

## Two parts
- **Data plane**: all the small proxies. The real traffic goes through them.
- **Control plane**: gives them rules and certificates. No normal traffic goes through it.

## What do you get?
| Feature | Without a mesh | With a mesh |
|---|---|---|
| Encryption between services (mTLS) | Work for every team | Switched on once |
| Retries, timeouts | A library in each language | A rule in YAML |
| "Who may call whom?" | Code | A rule |
| Metrics for each call | Code | Automatic |
| 5% of the traffic to the new version | Difficult | A rule |

```yaml Canary release with Istio
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata: { name: payment }
spec:
  hosts: [payment]
  http:
    - route:
        - destination: { host: payment, subset: v1 }
          weight: 95
        - destination: { host: payment, subset: v2 }
          weight: 5
      retries: { attempts: 2, perTryTimeout: 500ms }
```

**mTLS** means *mutual* TLS: both sides show a certificate. So Payment knows that it is really Orders who calls.

## Do you need it?
Yes, maybe: dozens of services, several languages, strong security rules, a platform team. No: five Java services. Resilience4j and Micrometer are enough.

Newer meshes also work **without a sidecar in each pod** (Istio ambient mode, Cilium). One proxy per machine saves memory.

## Interview questions
Q: What is a service mesh?
A: A layer for the communication between services. Proxies next to the services take care of encryption, retries, routing and metrics, and a control plane configures them.
Q: What is the sidecar pattern?
A: A helper container runs in the same pod as the app and gives it extra abilities without changing its code, for example a proxy or a log collector.
Q: What is the difference between an API gateway and a service mesh?
A: The gateway handles traffic from outside into the system (north-south). The mesh handles traffic between the services inside (east-west).

## Remember
Sidecars do the network work, the control plane gives the rules. Great for many services, too much for a few.

# distributed-tracing | Distributed Tracing
> Tracing follows one request through all services and shows how long each part took.

## Think of it like this
A parcel with a tracking number. You see: left the warehouse at 9:00, arrived in Delhi at 14:00, waiting for customs since 15:00. You know at once where it is stuck.

@anim 1

## The words
- **Trace**: the complete way of one request. It has a trace id.
- **Span**: one piece of work with a start and an end: an HTTP call, an SQL query.
- **Parent and child**: spans inside spans. So you get the picture of a waterfall.
- **Context propagation**: the trace id travels in a header to the next service.

```http The W3C standard header
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             version - trace id - id of the parent span - flags (01 = is recorded)
```

## In Spring Boot
Micrometer Tracing and OpenTelemetry do nearly everything. HTTP clients and Kafka send the header automatically, if you build them with the Spring beans.

```yaml Settings
management:
  tracing:
    sampling:
      probability: 0.1            # record 10% of the requests
logging:
  pattern:
    correlation: "[%X{traceId:-},%X{spanId:-}] "
```

The trace id in each log line is very useful: from a slow trace you jump directly to the logs of exactly this request.

## How many traces do I keep?
All of them is expensive. **Head sampling** decides at the start, for example 10%. **Tail sampling** decides at the end: keep all errors, all slow ones, and 1% of the rest. It is better, but needs a collector.

## Common mistakes
- `new RestTemplate()` or a new thread by hand. The trace id is lost, and the trace ends there. Use the Spring builders and context-aware executors.
- Personal data in span names or attributes.

## Interview questions
Q: What is distributed tracing?
A: Each request gets a trace id that is passed to all services. Every service reports spans with start and duration. Together they show the complete path and where the time is lost.
Q: What is the difference between a trace and a span?
A: A trace is the whole journey of one request. A span is one operation inside it. A trace is a tree of spans.
Q: How does the trace id get from one service to the next?
A: In a header, by standard traceparent from W3C. For Kafka it is in the message headers.

## Remember
One id through all services. The longest bar in the waterfall is your problem.

# logging-and-monitoring | Logging & Monitoring
> Metrics tell you that something is wrong, traces show where, and logs explain why.

## Think of it like this
A car. The warning light says that something is wrong (metric + alarm). The mechanic finds out which part (trace). The error memory says exactly what happened (log).

@anim 1

## The three pillars
| | Metrics | Logs | Traces |
|---|---|---|---|
| What | Numbers over time | Texts about events | The way of one request |
| Example | 12% errors | "certificate expired" | Payment took 1.4 s |
| Cost | Low | High | Middle |
| Tools | Prometheus, Grafana | Loki, Elasticsearch | Jaeger, Tempo |

## Which numbers matter?
The four **golden signals**: **latency** (how slow), **traffic** (how many), **errors** (how many fail), **saturation** (how full).

Look at **percentiles**, not at the average. 99 requests take 10 ms and one takes 5 seconds: the average is 60 ms and looks good. The p99 or maximum shows the unhappy customer.

## Good logs
```java Logs that help at 3 am
// bad
log.info("Error!!!");
log.info("user " + user);                           // maybe with password and email

// good: facts, ids, the exception as the last argument
log.warn("Payment failed orderId={} provider={} attempt={}", id, provider, attempt, ex);
```

| Level | Use |
|---|---|
| ERROR | Somebody must do something |
| WARN | Strange, but we can continue |
| INFO | Important business steps |
| DEBUG | Details, off in production |

In production write logs as **JSON** to the console (stdout). The platform collects them. Spring Boot can do it with `logging.structured.format.console: ecs`.

## Good alarms
- Alarm on what the **user** feels: errors, slow pages. Not on "CPU is 80%".
- Each alarm needs an action. If you ignore it three times, delete it. Too many alarms make people blind.
- Use goals: an **SLO** like "99.9% of the requests work in 30 days". The missing 0.1% is your **error budget**, about 43 minutes.

## Interview questions
Q: What is the difference between monitoring and observability?
A: Monitoring watches known problems with fixed rules. Observability means that I can also answer new questions from the outside, with metrics, logs and traces together.
Q: Why percentiles and not the average?
A: The average hides the slow requests. p99 = 800 ms means that 1% of the requests are slower than 800 ms, and with many calls per page, many users feel it.
Q: What must never be in a log?
A: Passwords, tokens, card numbers and personal data. Also be careful with user input with line breaks, because it can create false log lines.
Q: What are SLI, SLO and SLA?
A: SLI is what I measure, like the share of good requests. SLO is my own goal, like 99.9%. SLA is a contract with the customer, with a penalty if I miss it.

## Remember
Metrics: that. Traces: where. Logs: why. Alarm on user pain, look at p99, put the trace id in every log line.
