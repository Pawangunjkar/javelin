# oauth-and-jwt | OAuth 2.0 & JWT
> OAuth lets an app use your data without knowing your password. A JWT is a signed token that proves who you are.

## Think of it like this
**OAuth**: a hotel. You show your passport at the reception (login). You get a key card (token) that opens only your room, only until Friday. You do not carry the passport to every door. **JWT**: the key card has your room number printed on it, with a stamp that nobody can copy.

@anim 1

## The four roles
| Role | In our example |
|---|---|
| Resource owner | You |
| Client | The photo app |
| Authorization server | Google login |
| Resource server | Google Drive API |

**Why first a code and not directly the token?** The code goes through the browser, where others could see it. It is useless alone. The token is fetched on a separate, safe way. Today, public clients (phone and browser apps) also add **PKCE**: a secret that is created new for each login, so a stolen code cannot be used by somebody else.

## OAuth, OpenID Connect, JWT
- **OAuth 2.0**: *authorization*. What may this app do?
- **OpenID Connect (OIDC)**: a layer on top for *authentication*. Who is the user? It adds the **ID token**. "Login with Google" uses this.
- **JWT**: only a *format* for a token.

@anim 2

## What is inside a JWT
```json The payload of a token
{
  "iss": "https://login.shop.com",
  "sub": "5",
  "aud": "orders-api",
  "roles": ["USER"],
  "exp": 1798482351
}
```

The server must check: the **signature**, `exp` (not expired), `iss` (from my login server) and `aud` (made for me).

**HS256 or RS256?** HS256 uses one shared secret: everybody who can check can also create tokens. RS256 uses a key pair: the login server signs with the private key, and all services check with the public key. For microservices take RS256 or ES256.

```java Spring Boot as a resource server
// application.yml: spring.security.oauth2.resourceserver.jwt.issuer-uri: https://login.shop.com
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(a -> a.anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .build();
}
```

## Access token and refresh token
The access token is short (5 to 15 minutes). If it is stolen, the damage is small. The refresh token lives longer, is kept safely, and is only used to get a new access token.

## Interview questions
Q: What is the difference between authentication and authorization?
A: Authentication: who are you? Authorization: what may you do? Login comes first, then the check of the rights.
Q: Is the content of a JWT secret?
A: No. It is only Base64URL encoded, and anybody can read it. The signature protects it only against changes. So there must be no secrets in it.
Q: How do you log out a user with a JWT?
A: The token stays valid until it expires. So I use short access tokens and delete the refresh token on logout. If it must work at once, I keep a list of blocked token ids in Redis until they expire.

## Remember
OAuth = permission without a password. OIDC = who is it. JWT = signed, readable, short life.

# rate-limiting | API Rate Limiting
> An API tells each client how many requests are allowed, and says "too many" when the limit is reached.

## Think of it like this
A free buffet with a sign: "Three plates per person, please." The sign is friendly. The waiter at the fourth plate says, "Please wait for the next round."

@anim 1

## The headers
| Header | Meaning |
|---|---|
| `X-RateLimit-Limit: 100` | You have 100 per window |
| `X-RateLimit-Remaining: 7` | 7 are left |
| `X-RateLimit-Reset: 1798482400` | The counter starts again at this time |
| `Retry-After: 53` | After a 429: wait so many seconds |

The `X-RateLimit` names are common, but not an official standard. Always read the documentation of the API.

## Limit by what?
- **API key or user**: fair and exact.
- **IP address**: for requests without login. Be careful: a whole office can share one IP.
- **Endpoint**: login 5 per minute, search 30, normal reads 300.

## As a client: behave well
```java Retry with growing pauses
Response callWithRetry(Request request) throws InterruptedException {
    for (int attempt = 0; attempt < 5; attempt++) {
        Response r = http.send(request);
        if (r.status() != 429 && r.status() != 503) return r;

        long wait = r.retryAfterSeconds()
                .map(s -> s * 1000L)
                .orElse((1L << attempt) * 1000L);                       // 1s, 2s, 4s, 8s …
        Thread.sleep(wait + ThreadLocalRandom.current().nextLong(300)); // a little random
    }
    throw new IllegalStateException("API is still busy");
}
```

**Why the random part?** If 1000 clients all wait exactly 60 seconds, they all come back in the same second. The random part (jitter) spreads them.

The algorithms on the server side (token bucket, sliding window) are explained in **System Design → Rate Limiting**.

## Interview questions
Q: Which status code is used for rate limiting, and which header?
A: 429 Too Many Requests, with Retry-After, so the client knows when to try again.
Q: What is exponential backoff with jitter?
A: After each failed try, the client waits twice as long, plus a small random time. This gives the server time to recover and avoids that all clients return together.
Q: What is the difference between rate limiting and throttling?
A: Often both words are used for the same thing. Strictly, rate limiting rejects requests over the limit, and throttling slows them down, for example by putting them in a queue.

## Remember
Read `Remaining`, respect `Retry-After`, wait longer each time, add some randomness.

# pagination | API Pagination
> Do not send 100,000 items at once. Send them page by page.

## Think of it like this
A book has pages for a good reason. And if somebody puts in a new page at the beginning while you read, "page 12" is suddenly something else. A bookmark stays correct.

@anim 1

## Two styles
| | Page number (offset) | Cursor |
|---|---|---|
| Request | `?page=3&size=20` | `?after=eyJpZCI6OTEyfQ&size=20` |
| Jump to page 50 | Yes | No |
| New data while reading | Doubles or gaps | Correct |
| Very deep pages | Slow | Always fast |
| Good for | Admin tables with page numbers | Feeds, mobile apps, big data |

A **cursor** is a bookmark: usually the id (and date) of the last item, encoded as text. The client must not read or build it. It just sends it back. So you can change what is inside later.

```json A good answer with a cursor
{
  "items": [ { "id": 914 }, { "id": 912 } ],
  "nextCursor": "eyJpZCI6OTEyfQ",
  "hasMore": true
}
```

```sql What the server does
SELECT * FROM posts
WHERE id < 912                 -- from the cursor
ORDER BY id DESC
LIMIT 21;                      -- one more than needed: is there a next page?
```

The trick with **size + 1**: ask for 21, show 20. If the 21st exists, `hasMore` is true. You need no expensive COUNT.

## Common mistakes
- No sorting, or sorting by a column with equal values. Always end with the id.
- No maximum page size.
- Counting all rows for each page. On a big table, the count can take longer than the page itself.

## Interview questions
Q: What is the problem with offset pagination?
A: The database must read and skip all rows before the page, so deep pages are slow. And if rows are added or deleted while reading, items appear twice or are missed.
Q: How does cursor pagination work?
A: The server returns a cursor that marks the last item. The next request sends it back, and the server reads the items after it with an index. So it is fast and stable.
Q: How do you know if there is a next page without COUNT?
A: I ask for one item more than the page size. If I get it, there is a next page.

## Remember
Page number for small tables, cursor for feeds. Fetch size + 1. Always sort by something unique.

# versioning | API Versioning
> Versioning lets you change your API without breaking the apps that already use it.

## Think of it like this
You move to a new shop address. You do not close the old shop on the same day. Both are open for some time, and a sign at the old one says, "We are moving, please come to the new address."

@anim 1

## What breaks a client?
| Safe change | Breaking change |
|---|---|
| Add a new optional field | Remove or rename a field |
| Add a new endpoint | Change a type: `5` → `"5"` |
| Add an optional parameter | Make a parameter required |
| Make a rule less strict | Change the meaning of a status code |

Try to live with safe changes only. A new version is work for everybody. This rule is known as Postel's law: be strict in what you send, and tolerant in what you accept.

A small trap: a new value in an enum, like status `"ON_HOLD"`, can also break clients that do not expect it.

## Where to put the version?
| Way | Example | Notes |
|---|---|---|
| In the URL | `/v2/users` | Easy to see and test. Most common |
| In a header | `Accept: application/vnd.shop.v2+json` | Clean URLs, harder to test in a browser |
| As a parameter | `/users?version=2` | Simple, but easy to forget |

## In Spring Boot
```java Two versions, one service
@RestController
class UserController {
    @GetMapping("/v1/users/{id}")
    UserV1 v1(@PathVariable long id) { return UserV1.from(service.find(id)); }

    @GetMapping("/v2/users/{id}")
    UserV2 v2(@PathVariable long id) { return UserV2.from(service.find(id)); }
}
```

Only the outside form (the DTO) is different. The business logic exists only once. Since Spring Framework 7, version mapping is also built in.

## How to end an old version
1. Announce it early, with a date (months, not days).
2. Send the headers `Deprecation` and `Sunset`.
3. Measure who still uses it, and contact them.
4. Switch it off. After that, answer with `410 Gone`.

## Interview questions
Q: How do you version a REST API?
A: Most often in the URL, like /v2/users, because it is visible, easy to test and easy to route. Alternatives are a header or a query parameter. More important is to avoid breaking changes at all.
Q: What is a breaking change?
A: A change that makes existing clients fail without a change in their code: removing or renaming fields, changing types, or new required input.
Q: How many versions should you support at the same time?
A: As few as possible, usually two: the current one and the one before, with a clear end date.

## Remember
Adding is safe, removing breaks. Old and new together for some time, with a clear end date.

# idempotency | Idempotency in APIs
> A request is idempotent if sending it again does not change the result any more.

## Think of it like this
"Set the alarm to 7:00." Say it five times: one alarm at 7:00. "Add one more alarm." Say it five times: five alarms.

@anim 1

## Why every client needs this
A timeout does **not** mean that nothing happened. Maybe the order was saved, and only the answer was lost. The client cannot know. So it wants to repeat, and it must be safe to repeat.

| Method | Repeat it? |
|---|---|
| GET, PUT, DELETE | Yes, always |
| POST | Only with an idempotency key |
| PATCH | Depends: "set price to 5" yes, "add 1" no |

## How to use the key
1. The client creates a UUID **once for each action** (for example when the user opens the payment page), not for each try.
2. It sends the same key with each retry: `Idempotency-Key: 8f14e45f-…`
3. The server saves the key and the result together.
4. If the key comes again → send the saved answer.

Special cases that a good server handles:

| Situation | Answer |
|---|---|
| Same key, first request is still running | `409 Conflict`, try again soon |
| Same key, but a different body | `422`: this is a mistake of the client |
| Key is older than 24 hours | May be forgotten (say it in the docs) |

## Sometimes you do not need a key
Let the client choose the id: `PUT /orders/8f14e45f-…`. A second PUT writes the same order again, and no double order can appear. Or use a natural rule in the database, like `UNIQUE (user_id, course_id)`: nobody can book the same course twice.

How to build it safely with a unique key in the database is shown in **System Design → Idempotency**.

## Interview questions
Q: Which HTTP methods are idempotent?
A: GET, HEAD, OPTIONS, PUT and DELETE. POST is not. PATCH is not guaranteed, because it depends on the kind of change.
Q: Who creates the idempotency key, the client or the server?
A: The client, because only the client knows that the second request is a repetition of the first one.
Q: A user double-clicks on "Pay". How do you prevent two payments?
A: The page creates one key and sends it with both requests. The server handles the first one and returns the saved result for the second. Disabling the button also helps, but it is not enough alone.

## Remember
Timeout = maybe done. Same action, same key. Then retrying is safe.

# cors | CORS
> CORS is a rule in the browser: a page from one site may read data from another site only if that other site allows it.

## Think of it like this
You are at a party at house A. You want something from the fridge in house B. The guard (your browser) first asks the owner of house B, "Is a guest of A allowed to take something?" No answer means no.

@anim 1

## What is an origin?
Scheme + host + port. All three must be equal.

| Page | API | Same origin? |
|---|---|---|
| `https://shop.com` | `https://shop.com/api` | Yes |
| `https://shop.com` | `https://api.shop.com` | No (host) |
| `http://localhost:3000` | `http://localhost:8080` | No (port) |
| `http://shop.com` | `https://shop.com` | No (scheme) |

## Why does this rule exist?
You are logged in at your bank. In another tab you open a bad website. Its JavaScript calls `bank.com/balance`, and your browser could send your bank cookie with it. Without the rule, the bad site could **read your balance**. The browser stops this.

## The preflight
"Simple" requests (GET, or a normal form POST) are sent directly. For everything else (PUT, DELETE, JSON body, own headers) the browser first asks with OPTIONS:

```http Question and answer
OPTIONS /orders/7 HTTP/1.1
Origin: https://shop.com
Access-Control-Request-Method: PUT

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://shop.com
Access-Control-Allow-Methods: GET, PUT
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Max-Age: 3600
```

`Max-Age` lets the browser remember the answer, so it does not ask each time.

```java Allow your frontend in Spring Boot
@Bean
CorsConfigurationSource cors() {
    var config = new CorsConfiguration();
    config.setAllowedOrigins(List.of("https://shop.com", "http://localhost:3000"));
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
    config.setAllowedHeaders(List.of("Content-Type", "Authorization"));
    var source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", config);
    return source;                      // and http.cors(withDefaults()) in Spring Security
}
```

## Common mistakes
- Trying to fix it in the frontend. Only the **server** can allow it.
- `Access-Control-Allow-Origin: *` together with cookies: the browser refuses this.
- Thinking CORS protects the API. A script outside the browser ignores it. You still need login checks.

## Interview questions
Q: What is CORS?
A: A browser mechanism. By default a page cannot read answers from another origin. With the Access-Control headers the server says which origins may do it.
Q: It works in Postman, but not in the browser. Why?
A: Postman is not a browser and does not check CORS. In the browser, the headers from the server are missing or the preflight fails.
Q: What is a preflight request?
A: An OPTIONS request that the browser sends before a non-simple request, to ask if the method and the headers are allowed.

## Remember
Origin = scheme + host + port. The server allows, the browser checks. CORS is not a login.

# graphql | GraphQL
> With GraphQL, the client describes exactly the data it wants and gets it with one request.

## Think of it like this
REST is a menu with fixed dishes: to get a little of everything you must order three. GraphQL is a buffet with one plate: you take exactly what you want, in one walk.

@anim 1

## How it works
The server publishes a **schema** with types:

```graphql The schema
type User   { id: ID!  name: String!  orders(last: Int): [Order!]! }
type Order  { id: ID!  total: Float!  items: [Item!]! }

type Query        { user(id: ID!): User }
type Mutation     { createOrder(input: OrderInput!): Order! }
type Subscription { orderChanged(id: ID!): Order! }
```

- **Query** = read. **Mutation** = change. **Subscription** = live updates.
- `!` means: never null.

```java Spring for GraphQL
@Controller
class UserGraph {
    @QueryMapping
    User user(@Argument long id) { return users.find(id); }

    @BatchMapping                                     // one call for ALL users: no N+1
    Map<User, List<Order>> orders(List<User> list) { return orders.findFor(list); }
}
```

## The N+1 problem
50 users, and for each one a query for the orders: 1 + 50 queries. A **DataLoader** (in Spring: `@BatchMapping`) collects the 50 ids and makes one query with `WHERE user_id IN (…)`.

## REST or GraphQL?
| | REST | GraphQL |
|---|---|---|
| Addresses | Many | One (`POST /graphql`) |
| Amount of data | Fixed by the server | Chosen by the client |
| Caching | Easy, HTTP does it | Harder, needs a client library |
| Errors | Status codes | Often 200 with an `errors` list |
| Good for | Public and simple APIs | Many different screens, mobile apps |

## Common mistakes
- No limit for the depth. A client can ask user → friends → friends → friends …, and your server is down. Limit the depth and the cost.
- Forgetting permissions for each field. Everything in the schema can be asked.

## Interview questions
Q: What problems does GraphQL solve?
A: Over-fetching, which means getting more fields than needed, and under-fetching, which means needing several requests for one screen.
Q: What is the N+1 problem in GraphQL?
A: A list is loaded with one query, and then a resolver runs one more query for each entry. A DataLoader collects the ids and loads them all in one query.
Q: When would you not use GraphQL?
A: For simple APIs with a few resources, for file downloads, when HTTP caching is important, or for a public API where I want to control the cost of each request.

## Remember
One address, the client chooses the fields. Watch N+1, depth and caching.

# grpc | gRPC
> gRPC lets a program call a method on another machine as if it were a local method, very fast.

## Think of it like this
REST is a letter: everybody can read it, but it is long. gRPC is a phone line between two offices with a fixed list of short codes: fast, but both need the same code book.

@anim 1

## The three ideas
1. **Contract first**: a `.proto` file describes the methods and the messages.
2. **Protocol Buffers**: data is binary. Only field **numbers** are sent, not names. So it is small and quick to read.
3. **HTTP/2**: many calls at the same time on one connection, and streaming.

## Four kinds of calls
| Kind | Example |
|---|---|
| Unary: 1 → 1 | Get a price |
| Server streaming: 1 → many | Live prices |
| Client streaming: many → 1 | Upload sensor data |
| Both directions | Chat |

```java A client in Java
var stub = PriceServiceGrpc.newBlockingStub(channel)
        .withDeadlineAfter(300, TimeUnit.MILLISECONDS);   // always set a deadline
PriceReply reply = stub.getPrice(PriceRequest.newBuilder().setProductId(42).build());
```

## Changing the contract
The number of a field is its identity. You may add new fields with **new numbers**. Never give an old number to another field. When you remove a field, write `reserved 3;`, so nobody uses it again.

## REST or gRPC?
| | REST + JSON | gRPC |
|---|---|---|
| Readable for people | Yes | No, needs tools (grpcurl) |
| Speed and size | Good | Better |
| Browser | Directly | Only with gRPC-Web and a proxy |
| Streaming | Limited | Built in |
| Use it for | Public APIs, web | Calls between your own services |

## Common mistakes
- No deadline: one slow service blocks all the services that wait for it.
- A normal Layer 4 load balancer. The connection stays open, so all calls go to **one** server. You need balancing for each request (Layer 7, or in the client).

## Interview questions
Q: Why is gRPC faster than REST with JSON?
A: The data is binary and smaller, reading it needs less CPU, and HTTP/2 sends many calls over one open connection.
Q: Why don't we use gRPC for public web APIs?
A: Browsers cannot use it directly, the messages are not readable, and each client must generate code from the proto file. REST is easier for people you do not know.
Q: What is a deadline in gRPC?
A: The time until which the client wants the answer. It is passed on to the next services. When it is over, all of them stop working on this call.

## Remember
Contract + binary + HTTP/2. Inside: gRPC. Outside: REST. Always with a deadline.

# webhooks | Webhooks
> A webhook is a call in the other direction: the other system calls you when something happens.

## Think of it like this
You wait for a parcel. **Polling**: you look out of the door every five minutes. **Webhook**: the driver rings the bell.

@anim 1

## How it works
1. You register a URL: `https://shop.com/hooks/payments`.
2. An event happens.
3. They send a POST with the event to your URL.
4. You answer quickly with a 2xx. If not, they try again later.

## A safe receiver
```java Four rules in one method
@PostMapping("/hooks/payments")
ResponseEntity<Void> receive(@RequestBody byte[] raw,
                             @RequestHeader("X-Signature") String signature) {
    String expected = hmacSha256Hex(secret, raw);                         // 1. raw bytes!
    if (!MessageDigest.isEqual(expected.getBytes(UTF_8), signature.getBytes(UTF_8)))
        return ResponseEntity.status(401).build();

    Event event = json.readValue(raw, Event.class);
    if (!inbox.saveIfNew(event.id(), raw))                                // 2. seen before?
        return ResponseEntity.ok().build();

    // 3. the real work happens later, from the inbox table or a queue
    return ResponseEntity.ok().build();                                   // 4. answer fast
}
```

1. **Check the signature** (HMAC) over the raw bytes, and compare with a method that always needs the same time.
2. **Expect doubles**: save the event id with a unique key.
3. **Answer first, work later**. If your work takes 30 seconds, the sender thinks that you are down.
4. **Do not trust the order**: "refunded" can arrive before "paid". If it is important, ask the API for the current state.

## Webhook, polling or WebSocket?
| | Who starts | Good for |
|---|---|---|
| Polling | You ask again and again | Simple, no public address needed |
| Webhook | The other server calls you | Events between servers |
| WebSocket | Open line in both directions | Live data in a browser, chat |

## On your laptop
Other companies cannot reach `localhost`. Use a tunnel tool like ngrok or cloudflared during development.

## Interview questions
Q: What is the difference between a webhook and an API?
A: With an API, I call the other system when I want something. With a webhook, the other system calls me when something happened. It is sometimes called a reverse API.
Q: How do you make sure that a webhook is real?
A: The sender signs the body with a shared secret. I calculate the HMAC over the raw body and compare it. I also check a timestamp, so an old message cannot be sent again.
Q: What if my server is down when the event is sent?
A: Good senders repeat with growing pauses for hours or days. As a second safety, I run a job that asks their API once a day for events that I missed.

## Remember
Check the signature, skip doubles, answer fast, work later.

# openapi-docs | OpenAPI Docs
> OpenAPI is a standard file that describes a REST API, so that people and tools can understand it.

## Think of it like this
A building plan. The electrician, the painter and the buyer all use the same plan. Nobody has to ask, "Where is the door?"

@anim 1

## Swagger or OpenAPI?
**OpenAPI** is the name of the standard. **Swagger** was its old name, and today it is a group of tools: Swagger UI (web page), Swagger Editor. Many people still say "the Swagger file".

## In Spring Boot
Add `springdoc-openapi-starter-webmvc-ui`. Then you have:
- the file: `/v3/api-docs`
- the page: `/swagger-ui.html`

```java Add useful information
@Operation(summary = "Get one order", description = "Only the owner or an admin can read it")
@ApiResponse(responseCode = "200", description = "The order")
@ApiResponse(responseCode = "404", description = "No order with this id")
@GetMapping("/orders/{id}")
OrderView get(@Parameter(example = "71") @PathVariable long id) { … }
```

## Code first or contract first?
| | Code first | Contract first |
|---|---|---|
| Start with | Java controllers | The YAML file |
| Good | Fast, docs always fit the code | Teams can work in parallel, better design |
| Bad | The API follows the code by accident | More work at the beginning |
| Good for | Internal APIs, small teams | Public APIs, several teams |

## What good docs have
- An example for each request and each answer, also for **errors**.
- How to log in, and the limits.
- A "first call in 5 minutes" guide.
- A list of changes.

## Common mistakes
- Docs written by hand in a wiki. After two months they are wrong.
- Swagger UI open to everybody in production for an internal API. It is a map for attackers. Protect it or switch it off.

## Interview questions
Q: What is OpenAPI?
A: A standard format in YAML or JSON that describes a REST API: paths, parameters, bodies, answers and security. Tools use it for docs, client code, mocks and tests.
Q: What is the difference between Swagger and OpenAPI?
A: OpenAPI is the specification. Swagger is a set of tools around it, like Swagger UI. The specification was called Swagger until version 2.
Q: How do you keep documentation and code the same?
A: I generate the docs from the code, or the code from the contract. In the build pipeline, a check compares the new file with the old one and fails on breaking changes.

## Remember
One file: docs, clients, mocks, tests. Generate it, never write it twice.
