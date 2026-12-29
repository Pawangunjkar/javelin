# what-is-an-api | What is an API?
> An API is a promise to people you do not know. The skill is to change the code without breaking the promise.

## Why "I only added a value" can break clients
@anim 1

## What is compatible and what is not
| Change | Request | Response |
|---|---|---|
| Add an optional field | Safe | Safe, if clients ignore unknown fields |
| Add a required field | **Breaks** | Safe |
| Remove a field | Safe, if you ignore it | **Breaks** |
| Add an enum value | Safe | **Breaks** strict clients |
| Make a rule stricter (max 50, not 100) | **Breaks** | Safe |
| Change the default sort | – | **Breaks**, and nobody notices at first |

Rule: be careful in what you **send**, and stable in what you **accept**.

```java Client side: be a tolerant reader
@JsonIgnoreProperties(ignoreUnknown = true)
record OrderDto(String id, Status status) {}

enum Status { NEW, PAID, @JsonEnumDefaultValue UNKNOWN }

JsonMapper mapper = JsonMapper.builder()
    .enable(DeserializationFeature.READ_UNKNOWN_ENUM_VALUES_USING_DEFAULT_VALUE)
    .build();
```

## Non-functional parts of the contract
Write down latency (p99), rate limits, maximum body size, time zone, order of lists, retry rules and how long old versions live. If you do not write it, clients will take today's behaviour as the promise.

## Choose the style
- **REST:** public APIs, caching, many different clients.
- **gRPC:** inside, strong types, streaming, low overhead.
- **GraphQL:** many screens that need different data from many sources.
- **Events or webhooks:** the server knows first, and polling would be waste.

## Interview questions
Q: How do you find out if a change breaks someone, before the deploy?
A: Three layers. A diff tool on the OpenAPI or proto file in the pipeline. Consumer-driven contract tests with Pact for clients that I know. And usage logs per field and client for the ones I do not know.
Q: What is Hyrum's law and what do you do about it?
A: With enough users, every visible behaviour is used by somebody. So I show less: no internal ids, opaque cursors, random order where order is not promised. What nobody can see, nobody can depend on.
Q: Would you share a DTO library between services?
A: No, not for business objects. It couples the releases of all services. Each consumer should define only the fields it reads, or generate its client from the spec.

## Remember
Adding to requests is safe when optional. Adding to responses is safe only for tolerant readers. Test it in the pipeline.

# rest | REST
> The strong part of REST is not nice URLs. It is that HTTP already has caching, conditions and concurrency control.

## Optimistic locking over HTTP
@anim 1

## The same in Spring
```java ETag from the @Version column
@PutMapping("/orders/{id}")
ResponseEntity<OrderDto> update(@PathVariable long id,
        @RequestHeader(value = "If-Match", required = false) String ifMatch,
        @RequestBody @Valid UpdateOrder body) {
    if (ifMatch == null) return ResponseEntity.status(428).build();       // precondition required
    long expected = Long.parseLong(ifMatch.replace("\"", ""));
    Order saved = service.update(id, expected, body);                     // 412 on a mismatch
    return ResponseEntity.ok().eTag("\"" + saved.version() + "\"").body(OrderDto.of(saved));
}
```

The version check must be in the `UPDATE ... WHERE id = ? AND version = ?`. A check in Java before the update has the same race again.

**The Hibernate trap:** if you load the entity and set `version` by hand from the request, Hibernate ignores it for a managed entity. Compare it yourself, or merge a detached entity.

## Richardson levels, honestly
| Level | Meaning | In practice |
|---|---|---|
| 0 | One URL, one method | SOAP, JSON-RPC |
| 1 | Resources | URLs per thing |
| 2 | Methods and status codes | **Where most good APIs are** |
| 3 | Hypermedia links | Useful for workflows: `cancel` link only when cancel is allowed |

## What breaks in production
- **Chatty APIs:** a screen needs 12 calls. On a phone with 100 ms latency that is a second. Offer `?expand=customer,lines` or a BFF.
- **Entities as DTOs:** a new column is suddenly public, and a client can set `role=ADMIN` (mass assignment).
- **Actions pressed into CRUD:** "approve" is not a `PATCH status`. Make it a resource: `POST /orders/42/approvals`. It has its own rules, rights and history.

## Interview questions
Q: What does stateless really forbid?
A: Conversation state on the server that is needed to understand the next request. State of resources is fine. The value is that any instance can take any request, and that a retry can go somewhere else.
Q: Strong and weak ETags: what is the difference?
A: A strong one means byte for byte equal, and it is needed for `If-Match` and range requests. A weak one, `W/"7"`, means the same content for the user. Gzip in a proxy often turns strong ETags into weak ones, and then `If-Match` fails.
Q: When would you not use REST?
A: For streaming in both directions, for very high call rates between services, or when the domain is commands and not resources. Then gRPC or messages fit better.

## Remember
ETag plus `If-Match` stops lost updates. Level 2 is enough. Actions can be resources too.

# http-methods | HTTP Methods
> The method is a promise to every proxy, browser and client library: may this be repeated, cached, prefetched?

## What happens when the answer is lost
@anim 1

## The promises
| Method | Safe | Idempotent | Cacheable | Body |
|---|---|---|---|---|
| GET, HEAD | Yes | Yes | Yes | No (proxies may drop it) |
| QUERY (RFC 10008) | Yes | Yes | Yes, body is part of the key | Yes |
| PUT, DELETE | No | Yes | No | Yes / avoid |
| POST | No | No | Rare | Yes |
| PATCH | No | It depends | No | Yes |

**Idempotent** is about the state on the server, not about the answer. `DELETE` twice gives 204 and then 404, and that is fine.

**QUERY** closes an old gap: a safe request with a body, for big search filters. Check that your proxies and libraries support it. Otherwise use `POST /search`, and accept that it is not cached.

## Two kinds of PATCH
```http Merge Patch and JSON Patch
PATCH /customers/7
Content-Type: application/merge-patch+json

{ "phone": null, "city": "Pune" }          # null deletes, missing stays

PATCH /customers/7
Content-Type: application/json-patch+json
If-Match: "12"

[ { "op": "test", "path": "/city", "value": "Mumbai" },
  { "op": "replace", "path": "/city", "value": "Pune" } ]
```

Merge Patch cannot change one element of an array, it replaces the whole array. JSON Patch can, but is harder for clients.

## What breaks in production
- **Automatic retries of the HTTP client.** Apache HttpClient and some proxies repeat idempotent requests after a connection error. If your `PUT` sends an e-mail, the customer gets two.
- **PUT with missing fields.** PUT replaces everything. An old client that does not know the new field deletes it.
- **Method override:** `X-HTTP-Method-Override` can go around a firewall rule that only allows GET and POST.

## Interview questions
Q: Create with PUT or POST?
A: PUT when the client knows the id, for example a UUID it made. Then a retry is safe for free. POST when the server creates the id, and then I add an idempotency key.
Q: Is `GET` with a body allowed?
A: The spec says it has no defined meaning. Many proxies, caches and libraries drop it or refuse it. Elasticsearch accepts it, but also offers POST for this reason.
Q: DELETE for a soft delete?
A: Yes. The client says "this resource should be gone", and later a GET gives 404 or 410. How the row is kept inside is not part of the contract. For GDPR I need a second, real delete.

## Remember
Safe can be prefetched, idempotent can be repeated, POST can do neither. PATCH depends on the body.

# status-codes | HTTP Status Codes
> A status code is an instruction for a machine: repeat, repeat later, change something, or give up.

## What the client should do
@anim 1

## The pairs people mix up
| Pair | Difference |
|---|---|
| 401 / 403 | Who are you? / I know you, but no |
| 403 / 404 | Use 404 when even the existence is secret |
| 400 / 422 | Cannot read it / can read it, but the rules say no |
| 409 / 412 | State conflict / your `If-Match` did not fit |
| 502 / 503 / 504 | Bad answer / not available now / no answer in time |
| 301, 302 / 307, 308 | Client may change POST to GET / method stays |

## One error format for everything
```java Problem Details (RFC 9457) in Spring Boot
@RestControllerAdvice
class Errors extends ResponseEntityExceptionHandler {
    @ExceptionHandler(OutOfStock.class)
    ProblemDetail outOfStock(OutOfStock e) {
        var p = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Item is sold out");
        p.setType(URI.create("https://api.shop.example/problems/out-of-stock"));
        p.setProperty("code", "OUT_OF_STOCK");        // stable, clients use this
        p.setProperty("sku", e.sku());
        p.setProperty("traceId", MDC.get("traceId")); // support can find it
        return p;
    }
}
```

Clients must branch on `code` or `type`, never on the text. Texts are translated and corrected.

## Codes and your alerts
- Alert on **5xx**, because this is your fault. Watch **4xx** per client: a jump from one client is their release, a jump from all clients is yours.
- `499` in Nginx: clients give up. Your latency is a problem, although your own graphs show no error.
- A timeout of a partner should be a 502 or 504 and not a 500. Then on-call sees at once where to look.

## Interview questions
Q: A bulk call with 100 items, 3 fail. Which code?
A: 207 or 200 with a result per item, and a clear field like `failed: 3`, so it cannot be missed. If it must be all or nothing, then one transaction and a 4xx. The choice must be in the documentation, and items need their own keys, so the client can repeat only the 3.
Q: The database is down. 500 or 503?
A: 503 with `Retry-After`, because it is temporary and nothing was done. Load balancers and clients understand it. And I do not show the SQL error.
Q: Should an empty search give 404?
A: No, 200 with an empty list. The search worked. 404 is for one resource that does not exist.

## Remember
4xx: change the request. 429 and 503: wait. 500 and 504: unknown, so only repeat what is idempotent.

# request-and-response | Request & Response
> Know where the time goes: waiting for a thread, waiting for a connection, the query, and the JSON.

## Follow one request
@anim 1

## Settings that matter more than code
```yaml Spring Boot: limits on every queue
server:
  tomcat:
    threads.max: 200            # platform threads
    accept-count: 100           # waiting connections
    max-connections: 8192
spring:
  threads.virtual.enabled: true   # Java 21+, needs 24+ to avoid pinning in synchronized
  jpa.open-in-view: false
  datasource.hikari:
    maximum-pool-size: 10
    connection-timeout: 1000    # ms. The default is 30 s, far too long
```

**Virtual threads move the queue.** With 200 platform threads, at most 200 requests fight for 10 connections. With virtual threads it can be 5,000. They all wait at Hikari and time out there. So you need an own limit (a `Semaphore` or a bulkhead) in front.

## Body size and streaming
- A list of 200,000 rows as `List<Dto>` needs all of it in memory, several times for parallel users. Stream it as NDJSON, with a cursor from the database, or make an export job.
- Compress answers above about 1 KB. Brotli or gzip makes JSON 5 to 10 times smaller.
- Limit the **request** body too. Otherwise 50 uploads of 1 GB end your JVM.

## What breaks in production
- **Everything is slow, CPU is at 5%.** The thread dump shows 200 threads in `HikariPool.getConnection`. One slow query holds all connections.
- **Remote call inside a transaction.** The payment provider needs 3 seconds, and you hold a database connection and row locks all this time.
- **Reading the body twice** in a filter for logging: the controller gets an empty body. Wrap the request, or log at the gateway.

## Interview questions
Q: p50 is 20 ms, p99 is 3 s. Where do you start?
A: This gap means waiting, not slow code. I look at the pool wait time, GC pauses, locks, and cold caches, and I open some slow traces and see which span is long. Then I check if it is always the same customer with much data.
Q: Virtual threads or WebFlux?
A: For normal blocking work with JDBC, virtual threads: simple code, stack traces and debugging work. WebFlux is still good for real streaming with backpressure, and for gateways.
Q: How do you do a graceful shutdown?
A: `server.shutdown=graceful`: no new connections, open requests get for example 20 seconds. Before that, readiness goes down and a short `preStop` sleep gives the load balancer time to notice.

## Remember
Short pool timeout, no open-in-view, no remote call in a transaction, and a limit in front of the smallest pool.

# headers | HTTP Headers
> Headers control caches, security and tracing. A wrong or missing one gives bugs that only some users see.

## Vary: the cache key you forgot
@anim 1

## A default set for an API
```java Security and cache headers in Spring Security
http.headers(h -> h
    .contentTypeOptions(withDefaults())                      // X-Content-Type-Options: nosniff
    .httpStrictTransportSecurity(s -> s.maxAgeInSeconds(31_536_000).includeSubDomains(true))
    .contentSecurityPolicy(c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
    .cacheControl(withDefaults()));                          // no-store for everything private
```

| Header | Why a senior cares |
|---|---|
| `traceparent` | Connects logs and spans over all services |
| `Idempotency-Key` | Makes POST safe to repeat |
| `Retry-After` | Steers all well-made clients |
| `Prefer: respond-async` | Client asks for 202 |
| `Server-Timing` | Shows your DB and cache time in the browser tools |
| `Forwarded`, `X-Forwarded-*` | Real client address and scheme, only from trusted proxies |

## HTTP/2 and HTTP/3
Header names are lower case. Repeated headers are compressed (HPACK, QPACK), so a cookie costs little from the second request on. Hop-by-hop headers like `Connection` do not exist there any more.

## What breaks in production
- **Request smuggling:** front and back proxy read the length differently (`Content-Length` and `Transfer-Encoding`). An attacker hides a second request in the first one. Use HTTP/2 to the back, and refuse unclear requests.
- **CRLF injection:** user input in a header value can start a new header. Frameworks block it, own string building does not.
- **Case-sensitive code:** `headers.get("X-Tenant")` on a plain map fails when the proxy sends `x-tenant`.
- **HTTP behind the proxy:** the app thinks it is `http` and builds wrong redirect links. Set `server.forward-headers-strategy`.

## Interview questions
Q: Your redirect after login goes to `http://`. Why?
A: TLS ends at the load balancer and the app sees plain HTTP. The proxy must send `X-Forwarded-Proto`, and the app must be told to trust it from this proxy only.
Q: Where do you put the tenant: header, path or token?
A: The truth is in the token, because it is signed. A path is good for links and routing, but it must be compared with the token. A plain header can be faked.
Q: What does `Cache-Control: private` do that `no-store` does not?
A: The browser may keep the answer, shared caches may not. `no-store` means nobody writes it at all. For bank data I use `no-store`.

## Remember
`Vary` is part of the cache key. Trust forwarded headers only from your proxy. Send `traceparent` everywhere.

# json | JSON
> JSON has no dates, no decimals and no big integers. Every team must decide these things, once.

## Numbers, money, null
@anim 1

## Decide once, for all services
| Topic | Decision |
|---|---|
| Ids | Always strings, even when they are numbers today |
| Money | `{ "amount": "19.99", "currency": "EUR" }`, or minor units |
| Time | Instant in UTC with `Z`. A **date** (birthday) without time. A future meeting: local time **plus zone name** |
| Enums | Upper case text, clients must accept unknown ones |
| Top level | Always an object, never an array. Then you can add fields later |
| Missing / null | Leave out, or always send. Not mixed |

Why not UTC for a future meeting: governments change time zones. "9:00 in Berlin on 1 June" must stay 9:00.

```java Jackson: safe defaults
JsonMapper mapper = JsonMapper.builder()
    .addModule(new JavaTimeModule())
    .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
    .enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
    .build();
// Jackson 3 (Spring Boot 4) has java.time built in and writes ISO dates by default
```

## Security
- **Polymorphic types with class names** (`enableDefaultTyping`) allowed remote code execution many times. Use `@JsonTypeInfo(use = NAME)` with a fixed list.
- **Deep nesting** and huge numbers can use much CPU. Jackson has limits since 2.15 (`StreamReadConstraints`).
- **Double keys:** `{"role":"USER","role":"ADMIN"}`. Your gateway may read the first, your service the last.

## Speed
For big internal traffic, the CPU time for JSON can be higher than your logic. Order of steps: fewer fields, then compression, then Protobuf (often 2 to 5 times smaller before compression, and faster).

## Interview questions
Q: How do you do PATCH in Java, when null and missing look the same?
A: With `JsonNullable<String>` it has three states: undefined, null, value. Or I take the `JsonNode`, check `has("phone")`, and apply it to a validated DTO. A plain record cannot do it.
Q: JSON or Protobuf in Kafka?
A: Protobuf or Avro with a schema registry, when several teams read it. The registry refuses incompatible schemas at build time. JSON is okay inside one team, but use JSON Schema.
Q: Why should a list endpoint not return a plain array?
A: Because there is no place for a cursor, a total or warnings later. Adding a wrapper is then a breaking change.

## Remember
Ids and money as strings, time in UTC except future local time, object at the top, no class names in JSON.

# endpoints-and-resources | Endpoints & Resources
> Good resources follow the business, not the tables. Long work, bulk work and actions are resources too.

## Long work as a job resource
@anim 1

## Hard cases, and good answers
| Need | Design |
|---|---|
| Action with rules | `POST /orders/42/cancellations` |
| Long work | `POST /exports` → 202 → `GET /exports/17` |
| Bulk change | `POST /order-batches`, result per item |
| Complex search | `POST /order-searches`, or `QUERY /orders` |
| Many-to-many | `PUT /users/7/roles/admin` |
| Me | `/me` as an alias, never an id from the client that you do not check |

Nesting: at most one level (`/customers/7/orders`). An order has its own identity, so it also lives at `/orders/42`. Deep paths make every client know the full hierarchy.

## Authorization per object
```java The query carries the rule, so nobody can forget it
@Query("select o from Order o where o.id = :id and o.tenantId = :tenant")
Optional<Order> findVisible(long id, String tenant);

@GetMapping("/orders/{id}")
OrderDto get(@PathVariable long id, @AuthenticationPrincipal Jwt jwt) {
    return orders.findVisible(id, jwt.getClaimAsString("tenant"))
                 .map(OrderDto::of).orElseThrow(NotFound::new);   // 404, not 403
}
```

UUIDs are no protection. They only make guessing harder. Links are shared, logged and forwarded.

## What breaks in production
- **202 without a way to ask.** The client gets "accepted" and then nobody knows if it worked.
- **Two exports for one click.** The job endpoint needs an idempotency key, or returns the running job.
- **Endless jobs.** Each one needs a timeout, a heartbeat, and a cleanup of old files.

## Interview questions
Q: Polling, webhook, SSE or WebSocket for the job result?
A: Polling with `Retry-After` always works and is easy. Webhook for server clients with long jobs. SSE for a progress bar in the browser. WebSocket only if the client must send as well.
Q: How do you design an endpoint for 10,000 price updates?
A: One batch resource with at most for example 1,000 items per call, an id per item, and a result per item. Inside it is a job with batches of JDBC updates. One transaction over all 10,000 would hold locks too long.
Q: Singular or plural, verbs or nouns: does it matter?
A: Consistency matters. I use plural nouns and the same rules everywhere, checked by a linter like Spectral. Then nobody has to discuss it again.

## Remember
Make jobs, batches and actions resources. One level of nesting. The object check belongs into the query.

# query-and-path-params | Query & Path Parameters
> Every filter that you offer is a query plan that you must pay for. Offer less, and index it.

## Free sorting is a gift for attackers
@anim 1

## An allow-list in code
```java Client names are keys, never SQL
private static final Map<String, String> SORT = Map.of(
    "newest",  "created_at DESC, id DESC",
    "oldest",  "created_at ASC, id ASC",
    "total",   "total DESC, id DESC");

String orderBy = SORT.get(req.sort());
if (orderBy == null) throw new BadRequest("sort must be one of " + SORT.keySet());
int limit = Math.clamp(req.limit(), 1, 100);

jdbc.sql("SELECT id, total FROM orders WHERE tenant_id = :t AND status = ANY(:s) ORDER BY "
         + orderBy + " LIMIT :n")
    .param("t", tenant).param("s", statuses).param("n", limit);
```

`status = ANY(:s)` with an array has one plan and one statement in the cache. `IN (?, ?, ?)` makes a new statement for each length.

## The optional filter problem
`WHERE (:status IS NULL OR status = :status)` looks smart, but with a generic plan the database cannot use the index well. Build the SQL only with the filters that are set. Criteria API, jOOQ or Querydsl do this safely.

## Filter language: how far?
| Level | Example | Cost |
|---|---|---|
| Fixed fields | `?status=PAID&from=2026-01-01` | Low, choose this |
| Operators | `?total[gte]=100` | Medium |
| Own language | `?filter=status eq 'PAID' or ...` | High: parser, limits, any combination without index |

## What breaks in production
- **`LIKE '%abc%'`** on a big table. Use trigram (`pg_trgm`) or a search engine, and ask for at least 3 letters.
- **Array in the URL:** 2,000 ids are longer than the 8 KB limit of proxies, so 414.
- **Double decoding:** `%252e%252e` becomes `..` when two layers decode. Path checks must run after the last decoding.
- **`+` in a query is a space.** An e-mail like `a+b@x.com` must be encoded.

## Interview questions
Q: A filter works in tests and kills production. What was missing?
A: Realistic data and the plan. I test with the volume of the biggest tenant, set a `statement_timeout` per role, and look at `EXPLAIN` for every allowed combination.
Q: What belongs into the path, what into the query?
A: The path is identity: it must exist, or 404. The query is a view on it: filter, sort, page, fields. A wrong query value is 400, an empty result is 200.
Q: Should unknown query parameters be an error?
A: For a public API I say yes, 400. A typing error like `?satus=PAID` would otherwise return all orders, and nobody notices. But CDN and tracking parameters must be allowed.

## Remember
Allow-list for names, bind for values, `ANY` for lists, hard limits, no secrets in URLs.

# api-keys | API Keys
> A key is a password for a program. The work is in storing, limiting, rotating and finding leaked ones.

## The life of a key
@anim 1

## Create and check
```java Only the hash is stored
static final SecureRandom RND = new SecureRandom();

record NewKey(String shownOnce, String prefix, byte[] hash) {}

static NewKey create() {
    byte[] secret = new byte[32];
    RND.nextBytes(secret);
    String prefix = "shop_live_" + HexFormat.of().formatHex(secret, 0, 4);
    String key = prefix + "_" + Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    return new NewKey(key, prefix, sha256(key));
}

static boolean matches(String given, byte[] storedHash) {
    return MessageDigest.isEqual(sha256(given), storedHash);   // constant time
}
```

Cache the result for about 30 seconds in the gateway. Then a revoke needs up to 30 seconds, so write that down.

## Which method for which caller?
| Caller | Use |
|---|---|
| Partner server, low risk | API key with scopes and an IP list |
| Your own workloads | **No stored secret**: workload identity (Kubernetes service account token, cloud roles) |
| Bank, health | mTLS, or OAuth client credentials with `private_key_jwt` |
| Browser or mobile app | Never a secret key. Everybody can read it there |
| Important requests | Signature over method, path, body and time (HMAC, RFC 9421) |

## What breaks in production
- **One key for everything.** Make keys per environment, per client and per scope. Then a leak is small.
- **Key in the query string:** it is in all logs. Use the `Authorization` header.
- **No `last_used_at`:** nobody dares to delete old keys. Update it at most once per minute, otherwise it is a hot row.
- **Rotation by calendar only.** A rotation that was never tested fails in the emergency. Do it automatically.

## Interview questions
Q: A customer key is on GitHub. What are your first 30 minutes?
A: Create a new key, give it to the customer, revoke the old one. Then look in the logs: which calls from which addresses since the commit time. If data was read, it is a security incident with a legal deadline. Deleting the commit does not help, it was already copied.
Q: Why is a fast hash fine here, but not for passwords?
A: A key has 256 random bits, so nobody can try them all. Passwords have maybe 30 bits, so they need a slow hash like Argon2.
Q: What can HMAC signing do that a bearer key cannot?
A: The secret never travels. A logged or stolen request cannot be changed, and with a time and a nonce it cannot be repeated.

## Remember
Random, prefixed, hashed, scoped, two active at once, last used. Better still: no stored secret at all.

# oauth-and-jwt | OAuth 2.0 & JWT
> OAuth is about getting tokens safely. JWT is only a format. Most holes come from missing checks and long lifetimes.

## Rotation finds the thief
@anim 1

## Which flow today (OAuth 2.1)
| Client | Flow |
|---|---|
| Web app, SPA, mobile | Authorization code **with PKCE** |
| Service to service | Client credentials |
| TV, CLI | Device code |
| Implicit, password grant | Removed. Do not use |

PKCE: the app creates a random `verifier`, sends only its hash first, and the verifier with the code. A stolen code is useless without it. The `state` and `nonce` values still protect the login itself.

## All checks, not only the signature
```java Spring resource server with audience and algorithm
@Bean
JwtDecoder jwtDecoder() {
    var decoder = NimbusJwtDecoder.withJwkSetUri("https://login.example/jwks")
        .jwsAlgorithm(SignatureAlgorithm.ES256).build();              // fixed list, never "none"
    decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
        JwtValidators.createDefaultWithIssuer("https://login.example"),   // iss, exp, nbf
        new JwtClaimValidator<List<String>>("aud", a -> a != null && a.contains("orders-api"))));
    return decoder;
}
```

Without the `aud` check, a token for the chat app also opens the payment API.

## Where does the browser keep tokens?
The safest way is a **BFF**: tokens stay on the server, and the browser gets only a session cookie with `HttpOnly`, `Secure`, `SameSite`. `localStorage` can be read by every script on the page, also by a bad npm package.

## What breaks in production
- **Key rotation:** the auth server signs with a new key, and the API has the old key set in its cache. Load the set again when an unknown `kid` comes, but limit it, for example once per minute.
- **Clock differences:** `nbf` is 2 seconds in the future on another machine. Allow about 30 to 60 seconds.
- **Roles in the token are old.** A fired employee stays admin until `exp`. Read critical rights from the database.
- **Forwarding the user token to all services:** use **token exchange** (RFC 8693) for a smaller token per audience.

## Interview questions
Q: How do you log a user out everywhere, now?
A: Revoke the session and its refresh tokens. Access tokens live 5 to 10 minutes more. If this is too long, services check a small deny list of session ids in Redis, or I use opaque tokens with introspection for the sensitive API.
Q: JWT or server session for a normal web app?
A: A session cookie. It is simple, short and can be ended at once. JWTs are useful between services and for several audiences.
Q: What does DPoP or mTLS binding add?
A: The token works only together with a private key of the client. So a stolen token alone is worthless. Banks require this.

## Remember
Code flow with PKCE, short access tokens, rotating refresh tokens, check `iss`, `aud`, `exp` and the algorithm.

# rate-limiting | API Rate Limiting
> Everybody can build a limiter. Seniors also build the client that never hits it.

## From retry storm to calm
@anim 1

## The client side in Java
```java Shared limiter, then backoff with full jitter
RateLimiter limiter = RateLimiter.of("partner", RateLimiterConfig.custom()
    .limitForPeriod(9).limitRefreshPeriod(Duration.ofSeconds(1))
    .timeoutDuration(Duration.ofSeconds(2)).build());          // wait at most 2 s, then fail

Duration waitTime(HttpResponse<?> r, int attempt) {
    var header = r.headers().firstValue("Retry-After");         // seconds or a date
    if (header.isPresent()) return parse(header.get());
    long cap = Math.min(20_000, 200L << attempt);               // 200, 400, 800 ms ...
    return Duration.ofMillis(ThreadLocalRandom.current().nextLong(cap));
}
```

This limiter is per JVM. With 6 pods you need `limit ÷ 6` each, or one shared queue with one sender.

## Design the server side
- **What is counted:** cost points, not requests. An export is 50, a read is 1.
- **Two windows:** 20 per second against bursts, 10,000 per day against misuse.
- **Tell the client:** `RateLimit` headers on every answer, not only on the 429. `Retry-After` on the 429.
- **Limit at login:** by account **and** by address. Only by account, an attacker can lock out your users. Only by address, a botnet goes through.
- **Concurrency limits** are often better than rate limits: at most 5 running reports per customer.

## Interview questions
Q: Your partner has a limit of 100 per minute, and you have 500,000 records to sync. How?
A: First ask for a bulk or change feed API, because this would run for 3.5 days. If there is none, a queue with one rate-limited sender, priority for new changes, a saved position, and a number that shows when it will be finished.
Q: Why jitter and not only exponential backoff?
A: Without it, all clients that failed together come back together: 1, 2, 4 seconds later, each time as one wave. Random waiting spreads them over the whole time.
Q: Should a 429 count as an error in your SLO?
A: Not when the client is over its agreed limit. But I look at how many good customers see 429. If many do, the limit is wrong.

## Remember
Limit yourself first, respect `Retry-After`, always jitter. Count cost, and tell the client how much is left.

# pagination | API Pagination
> OFFSET is wrong in two ways: it gets slower with each page, and it skips or repeats rows when data changes.

## What the user never sees
@anim 1

## Keyset in SQL and Spring
```sql The row comparison uses the index from the first byte
CREATE INDEX orders_page_idx ON orders (tenant_id, created_at DESC, id DESC);

SELECT id, created_at, total
FROM orders
WHERE tenant_id = :t
  AND (created_at, id) < (:lastCreated, :lastId)   -- not: created_at < x OR (...)
ORDER BY created_at DESC, id DESC
LIMIT 51;                                          -- 51: is there a next page?
```

The row comparison works only when all columns go in the **same direction**. For mixed directions you need the longer OR form, and it needs an extra `created_at <= :lastCreated` to stay fast.

In Spring Data: `Window<Order> findFirst50By...(ScrollPosition position)` with `ScrollPosition.keyset()`.

## The cursor
Base64 of `{sort, lastCreated, lastId, filterHash}`. Put a signature on it, or check it like normal input. If the client changes the filter but keeps the cursor, answer 400.

## The total count
`COUNT(*)` with a filter must visit all matching rows. Options: no total, "more than 1,000" (`SELECT count(*) FROM (... LIMIT 1001)`), an estimate from the planner, or a counter table.

## What breaks in production
- **Sorting by a column that changes.** With `updated_at`, a row jumps to the front while the client pages: seen twice or never. For syncing data, use a change sequence.
- **Late commits:** a row with an earlier `created_at` is committed after you have passed it. Sync clients should read again with a small overlap.
- **NULL in the sort column:** comparisons with NULL are unknown, and the row disappears. Use `NOT NULL` or a default.

## Interview questions
Q: The product owner wants page numbers. What do you say?
A: For small lists, OFFSET is fine, for example up to 10,000 rows. For large ones I show "next", "previous" and good filters. Google itself does not show page 500. If it must be: a deferred join, where OFFSET runs only on the index and then loads 50 rows.
Q: How do you page through a result that must not change?
A: Use a snapshot: an export job, or search engines with a point in time plus `search_after`. Or fix an upper limit at the first page: `created_at <= T0`.
Q: What do you do for one page over 12 shards?
A: Ask every shard for 51 rows after the cursor, merge them, and take 50. With a keyset it is the same work for every page. With OFFSET, each shard must read offset plus 50.

## Remember
Keyset with a unique tie-breaker, one row more to know "next", an opaque cursor, and no exact total.

# versioning | API Versioning
> The best version is the one you do not need. Expand, migrate, contract.

## Rename without a new version
@anim 1

## Where to put the version
| Place | Good | Bad |
|---|---|---|
| `/v2/orders` | Visible, easy to route and cache | Same thing has two URLs |
| Header or media type | Clean URLs | Hard to see, needs `Vary` |
| **Date per client** (Stripe) | Small steps, each client stays on its date | You need a chain of converters |

Spring Framework 7 has it built in: `@GetMapping(path = "/orders/{id}", version = "2")`, with the version from path, header or parameter.

## One model inside, many outside
```java Old versions are only converters at the border
interface Downgrade { ObjectNode apply(ObjectNode response); }

// newest first: today -> 2026-06 -> 2025-11
NavigableMap<LocalDate, Downgrade> STEPS = new TreeMap<>(Map.of(
    LocalDate.of(2026, 6, 1),  r -> { r.set("name", r.remove("fullName")); return r; },
    LocalDate.of(2025, 11, 1), r -> { r.put("total", r.remove("totalMinor").asLong() / 100.0); return r; }));

ObjectNode forClient(ObjectNode latest, LocalDate clientVersion) {
    STEPS.tailMap(clientVersion, false).descendingMap().values().forEach(s -> s.apply(latest));
    return latest;
}
```

## End an old version
1. Measure usage per client, not only the total.
2. `Deprecation` and `Sunset` headers, plus an e-mail to a real person.
3. **Brownouts:** switch it off for 10 minutes, then an hour. The clients who never read e-mails call you now.
4. Switch off, answer `410 Gone` with a link.

## What breaks in production
- **Mobile apps** live for years. You need a forced update screen from day one.
- **`/v2` as a rewrite:** two code bases, every bug twice, and v1 never dies.
- **Database first, API later:** an old API version blocks a column change, when entities are the DTOs.

## Interview questions
Q: Is a bug fix a breaking change?
A: It can be. If clients work around the bug, the fix breaks them. I look at the usage, announce it, and put it behind a client version if the risk is real.
Q: How many versions do you support?
A: The current and one old one, with a written end date, for example 12 months for partners. Each more version costs tests and support for every feature.
Q: How is this different for events in Kafka?
A: Events are stored, so old versions are read again after years. I only add optional fields, with the check in the schema registry. For a real break I use a new topic, and write both for a time.

## Remember
Expand and contract. Old versions are converters at the edge. Brownouts find silent clients.

# idempotency | Idempotency in APIs
> The unique index decides who wins. Everything else is about what the loser gets to see.

## A double tap on two pods
@anim 1

## The full decision table
| Row state | Body hash | Answer |
|---|---|---|
| No row | – | Do the work, store the answer |
| DONE | Same | Stored answer, same code |
| DONE | Different | 422, the client has a bug |
| STARTED, lock is fresh | Same | 409 with `Retry-After` |
| STARTED, lock is old | Same | Take over, but **ask the provider first** |

```java Claim the key in its own short transaction
@Transactional(propagation = REQUIRES_NEW)
Claim claim(String account, String key, byte[] hash) {
    int won = jdbc.sql("""
        INSERT INTO idempotency_key (account_id, key, request_hash, state, locked_until)
        VALUES (:a, :k, :h, 'STARTED', now() + interval '60 seconds')
        ON CONFLICT DO NOTHING""")
        .param("a", account).param("k", key).param("h", hash).update();
    return won == 1 ? Claim.winner() : load(account, key).check(hash);
}
```

Why its own transaction: others must see STARTED **before** you call the payment provider. If the claim is in the big transaction, a second insert waits on the index until you commit.

## When you do not need the table
If everything is in one database, put the unique key on the business row: `UNIQUE (account_id, client_request_id)` in `orders`. On a conflict, read the order and return it. Less code, and no takeover problem.

## What breaks in production
- **A global key space.** Client A can send a key of client B and gets B's answer. Always include the account.
- **The answer has personal data** and stays for months. Store only the id of the created object, or delete after 24 to 72 hours.
- **Key in the gateway only.** The gateway can repeat after its own crash. The service that does the work must check.

## Interview questions
Q: The client uses a hash of the body as the key. Good idea?
A: No. A customer may buy the same coffee twice in a minute. The key is for one intention, so it is created when the form opens, or when the button is pressed first.
Q: How do you test this?
A: With an integration test that sends 50 equal requests at the same time through a `CountDownLatch` and expects one charge. And a test that kills the process between the charge and the DONE.
Q: How long must a key live?
A: Longer than the longest retry of any client, also queues and offline phones. For payments I keep a unique payment reference forever, and only the stored answer is deleted.

## Remember
INSERT decides, STARTED is visible to others, takeover asks the provider, key plus account.

# cors | CORS
> CORS makes the browser less strict. It never protects your API. A wrong setup only removes protection.

## What it stops, and what it does not
@anim 1

## Simple request or preflight?
| Request | Preflight? |
|---|---|
| GET, HEAD, POST with form, `text/plain` or multipart | No |
| `application/json`, own headers, PUT, PATCH, DELETE | Yes, `OPTIONS` |

So "we only accept JSON" is a small CSRF protection, but only when the server really **refuses** other content types.

```java Spring Security: exact origins, no reflection
@Bean
CorsConfigurationSource cors() {
    var c = new CorsConfiguration();
    c.setAllowedOrigins(List.of("https://app.shop.example"));      // exact list
    c.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
    c.setAllowedHeaders(List.of("Content-Type", "Authorization", "Idempotency-Key"));
    c.setExposedHeaders(List.of("ETag", "Retry-After"));           // otherwise JS cannot read them
    c.setAllowCredentials(true);                                   // cookies: "*" is not allowed then
    c.setMaxAge(Duration.ofHours(2));                              // Chrome's maximum
    var s = new UrlBasedCorsConfigurationSource();
    s.registerCorsConfiguration("/api/**", c);
    return s;
}
```

## Classic holes
- **Reflecting the origin** with credentials: every site is allowed.
- **Bad patterns:** `endsWith("shop.example")` also allows `evilshop.example`.
- **`null` allowed:** sandboxed iframes send `Origin: null`, and attackers can make one.
- **A forgotten subdomain** that somebody else can take over, and you allow `*.shop.example`.

## Faster without CORS
Serve the app and the API from one host (`/api` behind the same proxy). Then there is no preflight, no extra round trip, and cookies are first-party.

## Interview questions
Q: It works in Postman, but not in the browser. Why?
A: Postman does not check CORS. In the network tab I look at the OPTIONS request: often it gets 401, because the security filter wants a token before the CORS filter runs. A preflight never has credentials, so it must be answered before authentication.
Q: Do you still need CSRF tokens with SameSite cookies?
A: `Lax` is good, but it does not cover GET requests that change state, or attacks from a sibling subdomain, because that is the same site. For important apps I add a token, or check `Origin` and `Sec-Fetch-Site` on the server.
Q: Only errors of the API show as CORS errors. Why?
A: The error answer comes from a proxy or an early filter, without CORS headers. So the browser hides the real 502. The CORS headers must be on error answers too.

## Remember
Exact origins, `Vary: Origin`, preflight before auth. CORS is not authentication and does not stop CSRF.

# graphql | GraphQL
> GraphQL moves the query to the client. So cost control, batching and field-level rights become your work.

## N+1 and the DataLoader
@anim 1

## Batching in Spring for GraphQL
```java One query per level, not per row
@Controller
class OrderGraph {
    @QueryMapping
    List<Order> orders(@Argument int first) { return orders.findNewest(Math.min(first, 100)); }

    @BatchMapping                                   // builds a DataLoader for you
    Map<Order, Customer> customer(List<Order> orders) {
        var ids = orders.stream().map(Order::customerId).collect(toSet());
        var byId = customers.findAllById(ids).stream().collect(toMap(Customer::id, c -> c));
        return orders.stream().collect(toMap(o -> o, o -> byId.get(o.customerId())));
    }
}
```

## The price of flexibility
| Topic | REST | GraphQL |
|---|---|---|
| HTTP cache | Works by URL | Only with persisted queries over GET |
| Errors | Status codes | 200 with `errors`, partly good data |
| Rate limit | Per request | Per calculated cost |
| Authorization | Per endpoint | Per **field and object** |
| Monitoring | Per URL | Per operation name, all on `/graphql` |

## Protect the endpoint
1. **Depth** limit, for example 10. **Cost** limit: fields × list size.
2. `first` is required for lists, with a maximum.
3. Limit **aliases and batches**. 1,000 aliased `login` fields in one request go around your rate limit.
4. Introspection off is not security, but persisted queries (allow-list) are.

## Schema rules
- Nullable by default. If a non-null field fails, the error goes **up** and removes the parent, sometimes the whole answer.
- Mutations return a payload type with `userErrors`, not only the object.
- Lists as connections with cursors.
- No versions. Add fields, mark old ones `@deprecated`, and measure usage per field.

## Interview questions
Q: When would you not take GraphQL?
A: One client, simple CRUD, file transfer, or a public API with strong caching needs. Also when the team has no time for cost limits and field rights. A BFF with REST is often enough.
Q: What is federation, and what does it cost?
A: Each team owns a part of one graph, and a router joins them. Clients see one schema. The cost: the router plans queries over services, so one field can add a network hop, and N+1 can happen between services. You need schema checks in the pipeline.
Q: How do you do authorization?
A: In the domain layer, not in the resolvers. The same object can be reached over many paths in the graph, and one forgotten path is a hole.

## Remember
DataLoader per request, cost limits before execution, persisted queries, rights in the domain layer.

# grpc | gRPC
> gRPC gives you typed contracts, deadlines and streams. The traps are missing deadlines, load balancing and field numbers.

## Streams, deadlines, flow control
@anim 1

## Compatibility is in the numbers
```protobuf Never reuse a field number
message Order {
  reserved 4;                 // was: string coupon
  reserved "coupon";
  int64  id          = 1;     // numbers 1 to 15 need only one byte
  string customer_id = 2;
  Status status      = 3;
  optional int32 discount = 5;   // optional: "not set" is different from 0
}
enum Status { STATUS_UNSPECIFIED = 0; STATUS_NEW = 1; STATUS_PAID = 2; }
```

Names can change, because only numbers travel. The type and the number may not change. Zero must be "unspecified", because a missing value is read as 0.

```java Client: deadline on every call
OrderReply r = stub.withDeadlineAfter(500, TimeUnit.MILLISECONDS)
                   .getOrder(GetOrder.newBuilder().setId(42).build());
```

## Status codes and retries
| Code | Repeat? |
|---|---|
| `UNAVAILABLE` | Yes, with backoff |
| `RESOURCE_EXHAUSTED` | Yes, later |
| `DEADLINE_EXCEEDED` | Only if idempotent, the work may be done |
| `INVALID_ARGUMENT`, `NOT_FOUND` | No |
| `ABORTED` | Repeat the whole transaction |

Retries, hedging and load balancing can come from the **service config**, without own code.

## What breaks in production
- **L4 load balancing:** all calls stay on one pod. Use `dns:///` with a headless service and `round_robin`, or a mesh. Set `MAX_CONNECTION_AGE` on the server, so clients connect again and see new pods.
- **Message size:** the default maximum is 4 MB for receiving. Stream larger data.
- **Firewalls and NAT** drop quiet connections. Set keepalive pings, but not more often than the server allows, otherwise you get `too_many_pings`.
- **Browsers** cannot use native gRPC. You need gRPC-Web or Connect.

## Interview questions
Q: How much faster is gRPC really?
A: Protobuf is smaller and parses much faster than JSON, and one connection saves handshakes. But if the call needs 20 ms in the database, nobody sees it. The bigger gains are the typed contract, deadlines and streaming.
Q: How does a deadline stop the database query?
A: The server gets a cancelled `Context`. Generated code does not stop your JDBC call. I must listen for it, or set the query timeout from `Context.current().getDeadline()`.
Q: One big stream or many calls?
A: Many unary calls are easier: balancing, retries and metrics work per call. A stream stays on one server for its whole life. I use it for large results, for live updates, and for very many small messages.

## Remember
Always a deadline, never reuse numbers, zero is unspecified, balance per request.

# webhooks | Webhooks
> A webhook receiver has one job: check, store, answer 200. All other work comes later.

## Five things that go wrong
@anim 1

## Receiver in Spring
```java Raw bytes, constant time, insert, done
@PostMapping("/webhooks/pay")
ResponseEntity<Void> receive(@RequestBody byte[] raw,
                             @RequestHeader("X-Signature") String sig,
                             @RequestHeader("X-Timestamp") long ts,
                             @RequestHeader("X-Event-Id") String eventId) {
    if (Math.abs(Instant.now().getEpochSecond() - ts) > 300) return status(401).build();
    byte[] expected = hmacSha256(secret, concat((ts + ".").getBytes(UTF_8), raw));
    if (!MessageDigest.isEqual(expected, HexFormat.of().parseHex(sig))) return status(401).build();
    inbox.insertIgnore(eventId, raw);        // UNIQUE (event_id)
    return ok().build();                     // a worker does the rest
}
```

`@RequestBody MyDto` and then `toJson(dto)` for the check does not work. Spaces, order and number formats change, so the signature is different.

## If you are the sender
- **Outbox table**, so that no event is lost between commit and send.
- **Retries** with growing pauses over 1 to 3 days, then switch the endpoint off and send an e-mail.
- **A queue per customer.** One dead endpoint with 30 s timeouts must not block all others.
- **SSRF protection:** customers enter the URL! Block private addresses and `169.254.169.254`, resolve DNS once and connect to that address, follow no redirects.
- **Two active secrets** for rotation, an event id, a time, and a version.
- A page where customers see failed deliveries and can send them again. It saves most support tickets.

## Thin or fat events?
| | Fat (all data) | Thin (id and type) |
|---|---|---|
| Extra call | No | Yes, a GET |
| Order problem | Yes, old data can arrive last | No, GET gives the newest state |
| Private data | Travels to the URL | Stays behind your login |

A good middle way: fat, but with a `version` per object, and the receiver ignores older versions.

## Interview questions
Q: How do you handle events in the wrong order?
A: I do not depend on the order. Each object has a version or an `updated_at` from the sender, and I apply only newer ones. For money I read the current state from the API and do not trust the event.
Q: The receiver was down for two days. How do you get the data back?
A: From a list endpoint of the provider with a cursor: give me all events since X. The nightly reconciliation finds the rest. A webhook is only a fast hint, the API is the truth.
Q: Webhook or message broker?
A: Between companies, webhooks, because HTTP is all you share. Inside one company, a broker: replay, consumer groups and backpressure are already solved.

## Remember
Verify the raw bytes, store, 200. Deduplicate by event id, ignore old versions, reconcile every night.

# openapi-docs | OpenAPI Docs
> A spec that nobody checks is wrong after two months. Its value is in the pipeline, not in the web page.

## A breaking change that never ships
@anim 1

## The pipeline
```yaml Four checks on every pull request
steps:
  - run: spectral lint openapi.yaml                       # naming, errors, security set
  - run: oasdiff breaking origin/main:openapi.yaml openapi.yaml --fail-on ERR
  - run: ./gradlew openApiGenerate compileJava            # server interface fits the spec
  - run: schemathesis run openapi.yaml --url http://localhost:8080
```

## Write a spec that machines can use
```yaml Small details with big effect
components:
  schemas:
    OrderStatus:
      type: string
      description: New values can be added. Treat unknown values as OTHER.
      enum: [NEW, PAID, SENT]
    Order:
      type: object
      required: [id, status]                 # only what you can promise forever
      properties:
        id:     { type: string, example: "ord_7Hk2" }
        status: { $ref: "#/components/schemas/OrderStatus" }
        note:   { type: [string, "null"], maxLength: 500 }   # OpenAPI 3.1
```

- `operationId` becomes the method name in all generated clients. Changing it breaks their code.
- Describe **errors** as carefully as success. Clients need the list of `code` values.
- `maxLength`, `maxItems` and `pattern` are security limits, and test tools use them.

## Design first or code first?
| | Design first | Code first |
|---|---|---|
| Clients can start early | Yes, with a mock server | No |
| Drift between spec and code | Build fails | Not possible, but quality of the spec suffers |
| Good for | Public API, several teams | One team, internal |

AI agents read your spec too. Clear descriptions and examples decide if an agent calls the right operation.

## Interview questions
Q: How do you keep documentation correct?
A: I make it part of the build. Either the code is generated from the spec, or the spec is generated from the code and committed, and a diff in the pull request shows every change. Tests validate real answers against it.
Q: Would you publish generated clients?
A: Yes for the main languages, but thin ones, with a version that follows the spec. Generated code should not be in the public types of my own code. I wrap it, so a new generator does not change everything.
Q: Contract tests or OpenAPI checks?
A: They answer different questions. The spec check says "we did not break the document". Pact says "this consumer uses these fields, and they still work". For few known consumers, Pact is stronger. For a public API, only the spec is possible.

## Remember
Lint, breaking-change diff, compile, fuzz. A spec without these checks is only a nice picture.
