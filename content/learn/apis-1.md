# what-is-an-api | What is an API?
> An API is an agreement about how two programs talk: which questions you may ask, and which answers you get.

## Think of it like this
In a restaurant you do not walk into the kitchen. You read the **menu**, tell the waiter what you want, and get your food. The menu is the API. How the kitchen works is not your problem.

@anim 1

## How it works
API means *Application Programming Interface*. The important word is **interface**: the visible side. Behind it, everything can change, as long as the agreement stays the same.

There are different kinds:

| Kind | Example |
|---|---|
| Web API | `GET https://api.shop.com/orders/7` |
| Library API | The methods of `java.util.List` |
| Operating system API | "Open this file" |

When people say "API" at work, they normally mean a **web API** over HTTP.

## Who uses it?
- **Private**: only your own apps, for example your phone app and your backend.
- **Partner**: some companies you know.
- **Public**: everybody who registers, for example Google Maps or Stripe.

## A real example in Spring Boot
```java A small API
@RestController
@RequestMapping("/weather")
class WeatherController {

    record Weather(String city, int temp) {}

    @GetMapping
    Weather get(@RequestParam String city) {
        return new Weather(city, 31);          // Spring turns it into JSON
    }
}
```

```bash Call it
curl "http://localhost:8080/weather?city=Pune"
# {"city":"Pune","temp":31}
```

## What makes a good API?
- **Easy to guess**: if `/users/5` exists, then people expect `/orders/7`.
- **Stable**: changes do not break old clients.
- **Clear errors**: not only "error", but what is wrong and in which field.
- **Safe**: login, limits, HTTPS.

## Interview questions
Q: What is an API?
A: A contract between two programs. It defines which operations exist, what goes in and what comes out, and it hides how it works inside.
Q: What is the difference between an API and a web service?
A: A web service is an API that is reached over the network. Every web service is an API, but not every API is a web service. The Java Collections API, for example, is not.
Q: Why not let other apps read our database directly?
A: Then they depend on our tables, and we can never change them. Also there would be no login check, no validation and no limits. The API protects us and gives us freedom.

## Remember
The menu, not the kitchen. The inside may change, the agreement stays.

# rest | REST
> REST is a style for web APIs: things have addresses, and standard HTTP verbs say what to do with them.

## Think of it like this
In a library each book has a fixed place number. There are only a few actions: look at it, bring a new one, replace it, remove it. You do not need a special instruction for each book.

@anim 1

## The rules of REST
1. **Client and server are separate.** The server does not care whether the client is a phone or a website.
2. **Stateless.** Each request contains everything. The server does not remember the last one.
3. **Cacheable.** Answers say if they may be stored.
4. **Uniform interface.** The same verbs and status codes everywhere.
5. **Layers.** There may be a proxy, a cache or a gateway in between. The client does not notice.
6. Code on demand (optional, almost never used).

## Good and bad URLs
| Bad | Good | Why |
|---|---|---|
| `GET /getUser?id=5` | `GET /users/5` | The verb is GET already |
| `POST /deleteUser/5` | `DELETE /users/5` | Use the right method |
| `GET /user/5/order` | `GET /users/5/orders` | Plural for lists |
| `/users/5/orders/7/items/2/reviews` | `/items/2/reviews` | Not deeper than 2 or 3 levels |

## What about actions that are not a "thing"?
"Cancel an order" is an action. Two good ways:
- Change the status: `PATCH /orders/7` with `{"status": "CANCELLED"}`
- Make the action a thing: `POST /orders/7/cancellation`

## How "REST" is your API?
The Richardson model has levels: 0 = one URL for everything, 1 = separate resources, 2 = correct verbs and status codes, 3 = answers contain links to the next steps (**HATEOAS**). Most good APIs in real companies are on level 2.

## Interview questions
Q: What does stateless mean in REST?
A: The server keeps no session about the client between requests. Each request brings all it needs, for example the token. So any server can answer any request, and scaling is easy.
Q: What is the difference between REST and HTTP?
A: HTTP is the protocol, the way messages are sent. REST is a style of designing an API that normally uses HTTP. You can use HTTP without following REST.
Q: What is the difference between REST and SOAP?
A: SOAP is a strict protocol with XML envelopes and a WSDL contract. REST is a lighter style that uses normal HTTP, usually with JSON, and caching. SOAP is still used in banks and old enterprise systems.

## Remember
Nouns in the URL, verbs in the method, no memory on the server.

# http-methods | HTTP Methods
> The method says what you want to do: read, create, replace, change or delete.

## Think of it like this
A document in an office. You can **read** it (GET), **hand in** a new one (POST), **exchange** it completely (PUT), **correct one line** (PATCH), or **shred** it (DELETE).

@anim 1

## The table you must know
| Method | Does | Safe? | Idempotent? | Typical answer |
|---|---|---|---|---|
| GET | Read | Yes | Yes | 200 |
| POST | Create, or start something | No | **No** | 201 |
| PUT | Replace completely | No | Yes | 200 or 204 |
| PATCH | Change some fields | No | Not guaranteed | 200 |
| DELETE | Remove | No | Yes | 204 |
| HEAD | Like GET, but only headers | Yes | Yes | 200 |
| OPTIONS | What is allowed? (CORS) | Yes | Yes | 204 |

- **Safe**: changes nothing on the server.
- **Idempotent**: doing it ten times has the same result as one time.

## PUT and PATCH
The book is `{ "title": "SQL", "price": 20 }`.
- `PUT { "price": 22 }` → the new book is `{ "price": 22 }`. The title is **gone**, because PUT replaces everything.
- `PATCH { "price": 22 }` → `{ "title": "SQL", "price": 22 }`.

```java In Spring Boot
@PostMapping
ResponseEntity<Book> create(@RequestBody @Valid BookRequest body) {
    Book saved = service.create(body);
    return ResponseEntity.created(URI.create("/books/" + saved.id())).body(saved);  // 201 + Location
}

@PutMapping("/{id}")
Book replace(@PathVariable long id, @RequestBody @Valid BookRequest body) {
    return service.replace(id, body);
}

@DeleteMapping("/{id}")
@ResponseStatus(HttpStatus.NO_CONTENT)                                             // 204
void delete(@PathVariable long id) { service.delete(id); }
```

## Common mistakes
- Changing data with a GET, like `GET /users/5/delete`. A search engine or a browser that loads links in advance could delete your data.
- Sending passwords in a GET URL. URLs are saved in logs and in the browser history.

## Interview questions
Q: What is the difference between PUT and POST?
A: PUT replaces the resource at an address that the client knows, and it is idempotent. POST sends data to a collection, the server chooses the new address, and repeating it creates another one.
Q: What is the difference between PUT and PATCH?
A: PUT sends the complete new version. PATCH sends only the changes.
Q: Is DELETE idempotent if the second call returns 404?
A: Yes. Idempotent is about the state on the server: after one or many calls, the resource is gone. The status code may be different.

## Remember
GET reads, POST creates, PUT replaces all, PATCH changes a part, DELETE removes. Only POST (and sometimes PATCH) is dangerous to repeat.

# status-codes | HTTP Status Codes
> A three-digit number in every response that tells you how it ended.

## Think of it like this
A traffic light for requests. Green (2xx): fine. "Please go there" (3xx). "You made a mistake" (4xx). "We have a problem" (5xx).

@anim 1

## The codes you need
| Code | Name | When |
|---|---|---|
| **200** | OK | Normal success |
| **201** | Created | A new thing was created (with a Location header) |
| 202 | Accepted | We will do it later (queue) |
| **204** | No Content | Success, nothing to send |
| 301 / 308 | Moved Permanently | New address forever |
| 304 | Not Modified | Use your cached copy |
| **400** | Bad Request | The data is wrong |
| **401** | Unauthorized | Who are you? (no valid login) |
| **403** | Forbidden | I know you, but you may not |
| **404** | Not Found | Does not exist |
| **409** | Conflict | For example, this email exists already |
| 422 | Unprocessable Content | The form is right, the content is not |
| **429** | Too Many Requests | Slow down |
| **500** | Internal Server Error | A bug on the server |
| 502 | Bad Gateway | The server behind the proxy gave a bad answer |
| **503** | Service Unavailable | Overloaded or in maintenance |
| 504 | Gateway Timeout | The server behind the proxy was too slow |

## A good error body
The number alone is not enough. There is a standard for this, *Problem Details* (RFC 9457), and Spring supports it with `ProblemDetail`:

```json 400 with a clear explanation
{
  "type": "https://api.shop.com/errors/validation",
  "title": "Invalid order",
  "status": 400,
  "detail": "qty must be at least 1",
  "field": "items[0].qty"
}
```

```java One place for all errors
@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(OrderNotFound.class)
    ProblemDetail notFound(OrderNotFound e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
    }
}
```

## Common mistakes
- `200 OK` with `{"error": "failed"}`. Monitoring, caches and clients think all is fine.
- Sending a Java stack trace to the client. It helps attackers. Write it to the log, and send only an error id.
- 500 for bad input. If the client can fix it, it is a 4xx.

## Interview questions
Q: What is the difference between 401 and 403?
A: 401 means that you are not logged in or your token is invalid. 403 means that you are logged in, but you do not have the permission.
Q: When do you use 202 Accepted?
A: When the work takes long and runs in the background. The answer contains an address where the client can ask for the status.
Q: Which errors should a client repeat?
A: 429 and 503 after waiting (Retry-After), and 502 or 504 if the request is idempotent. Repeating a 400 or 404 makes no sense, because the answer will be the same.

## Remember
2 = good, 3 = go there, 4 = your mistake, 5 = our mistake. 401 = who are you, 403 = not allowed.

# request-and-response | Request & Response
> Every HTTP talk is one question (request) and one answer (response), and both have the same form.

## Think of it like this
A letter. On the envelope: the address and notes (first line and headers). Inside: the content (body). The answer is also a letter.

@anim 1

## The parts
| | Request | Response |
|---|---|---|
| First line | `POST /orders HTTP/1.1` | `HTTP/1.1 201 Created` |
| Headers | `Host`, `Authorization`, `Accept` … | `Content-Type`, `Location` … |
| Empty line | separates headers and body | the same |
| Body | JSON, a form, a file (optional) | JSON, HTML, an image (optional) |

## See it yourself
```bash curl shows everything with -v
curl -v https://example.com
# > GET / HTTP/2          lines with > are the request
# > host: example.com
# < HTTP/2 200            lines with < are the response
# < content-type: text/html
```

In the browser: press F12 → **Network** → click a request.

## What happens in Spring Boot?
1. Tomcat reads the request.
2. Filters run (login, logging).
3. The `DispatcherServlet` finds the controller method for the path.
4. Jackson turns the JSON body into your Java object, and `@Valid` checks it.
5. Your method runs and returns an object.
6. Jackson turns it back into JSON, and the response is sent.

## HTTP versions in one line each
- **HTTP/1.1**: text, one request after the other on a connection.
- **HTTP/2**: binary, many requests at the same time on one connection.
- **HTTP/3**: like 2, but over QUIC (UDP), better on bad mobile networks.

The meaning (methods, codes, headers) is the same in all versions.

## Interview questions
Q: What are the parts of an HTTP request?
A: The request line with method, path and version, then headers, an empty line, and an optional body.
Q: HTTP is stateless. How does a website know that I am logged in?
A: The client sends an identification with each request, for example a cookie with a session id, or an Authorization header with a token.
Q: Can a GET request have a body?
A: The standard does not define a meaning for it, and many servers, proxies and caches ignore or reject it. So filters belong in the query parameters, or you use POST for a complex search.

## Remember
First line, headers, empty line, body. One question, one answer, no memory.

# headers | HTTP Headers
> Headers are extra information about a message: who sends it, which format, how long you may keep it.

## Think of it like this
The notes on a parcel: "Fragile", "Keep cool", "Sender: …". They are not the content, but everybody who handles the parcel reads them.

@anim 1

## The most important headers
| Header | Direction | Meaning |
|---|---|---|
| `Content-Type` | both | Format of **this** body: `application/json` |
| `Accept` | request | Format I want to **get** |
| `Authorization` | request | My login: `Bearer eyJ…` |
| `Cookie` / `Set-Cookie` | request / response | Small data that the browser keeps |
| `Cache-Control` | mostly response | How long to keep it: `max-age=60`, `no-store` |
| `ETag` / `If-None-Match` | response / request | Fingerprint of a version |
| `Location` | response | Where the new thing is |
| `X-Request-Id` | both | Find one request in all logs |

## Safe cookies
```http A good session cookie
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600
```
- `HttpOnly`: JavaScript cannot read it (protects against XSS).
- `Secure`: only over HTTPS.
- `SameSite=Lax`: not sent with most requests from other sites (protects against CSRF).

## ETag can do one more thing
Two people edit the same document. With `If-Match: "a1"` you say: "Save my change only if it is still version a1." If somebody was faster, you get **412 Precondition Failed**, and nothing is overwritten.

## Common mistakes
- Mixing up `Accept` and `Content-Type`.
- `no-cache` does **not** mean "do not store". It means "ask me before you use your copy". To forbid storing, use `no-store`.

## Interview questions
Q: What is the difference between Content-Type and Accept?
A: Content-Type describes the body that I send. Accept says which format I would like in the answer. If the server cannot do it, it returns 406.
Q: What does an ETag do?
A: It is a fingerprint of a version. The client sends it back with If-None-Match. If nothing changed, the server answers 304 without a body, which saves time and data.
Q: Cookie or Authorization header?
A: The browser sends cookies automatically, which is comfortable but needs CSRF protection. The Authorization header must be added by code, which is normal for mobile apps and calls between services.

## Remember
Headers = notes on the envelope. Content-Type = what I send. Accept = what I want.

# json | JSON
> JSON is a simple text format for data that every programming language can read.

## Think of it like this
Two people with different languages both know the numbers and a few signs. They write a small list on paper, and both understand it.

@anim 1

## The rules
There are only six kinds of values: text, number, `true` / `false`, `null`, list `[ ]`, object `{ }`.

```json A correct example
{
  "id": 71,
  "customer": { "name": "Asha", "vip": true },
  "items": [
    { "sku": "LAMP-1", "qty": 2 }
  ],
  "note": null
}
```

Not allowed: comments, a comma after the last entry, single quotes, names without quotes. There is no date type, so send dates as text in the ISO form: `"2026-05-01T10:30:00Z"`.

## In Java with Jackson
```java Useful annotations
record OrderView(
    long id,
    @JsonProperty("customer_name") String customerName,             // another name in JSON
    @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal total,  // "19.99" as text
    @JsonInclude(JsonInclude.Include.NON_NULL) String note          // leave out if null
) {}
```

Do not return your JPA entities directly. You could show a password hash by accident, create endless loops (order → customer → orders → …), and every change of a table would change your API. Use separate records (DTOs).

## Common mistakes
- Big numbers: JavaScript is exact only up to 9,007,199,254,740,991. Send bigger ids as text.
- Money as a decimal number. Send it as text or in the smallest unit (1999 = 19.99).
- Building JSON by hand with `"{" + name + "}"`. One quote in a name breaks it. Always use a library.

## Interview questions
Q: Why is JSON more popular than XML for APIs?
A: It is shorter, easier to read, and maps directly to objects and lists. XML has more features, like namespaces and schemas with XSD, and is still used in older and enterprise systems.
Q: What are serialization and deserialization?
A: Serialization turns an object in memory into a format for sending or storing, like JSON. Deserialization does the opposite.
Q: How do you handle unknown fields in JSON?
A: Spring Boot ignores them by default. That is useful, because the server can add new fields without breaking old clients.

## Remember
Six kinds of values, double quotes, no last comma. DTOs outside, entities inside.

# endpoints-and-resources | Endpoints & Resources
> A resource is a thing in your API. An endpoint is the address plus the method that you call.

## Think of it like this
A resource is a house. The endpoint is the address and what you do there: "visit the house at Main Street 5".

@anim 1

## Resource or endpoint?
- Resource: **order 7**
- Its URL: `/orders/7`
- Endpoints: `GET /orders/7`, `PATCH /orders/7`, `DELETE /orders/7`

One resource, one address, several endpoints.

## Design an API step by step
Task: a small blog.

1. **Find the nouns**: posts, comments, authors.
2. **Collections and single items**: `/posts` and `/posts/{id}`.
3. **Relations**: comments belong to a post: `/posts/{id}/comments`.
4. **Add methods**:

| Endpoint | Meaning |
|---|---|
| `GET /posts?author=5&page=2` | List with filter |
| `POST /posts` | Write a new post |
| `GET /posts/12` | Read one |
| `PATCH /posts/12` | Correct the title |
| `DELETE /posts/12` | Delete |
| `GET /posts/12/comments` | Comments of this post |
| `POST /posts/12/comments` | Write a comment |

## Naming rules
- Plural nouns: `/orders`, not `/order` or `/orderList`.
- Small letters with hyphens: `/order-items`.
- No file endings: not `/orders.json`.
- No database names: `/tbl_usr_ord` tells everybody about your tables.
- If the thing has its own id, it can also have its own address: `/comments/99`.

## Interview questions
Q: What is the difference between a resource and an endpoint?
A: A resource is the thing, like order 7. An endpoint is the combination of an HTTP method and a URL which does something with it.
Q: How deep should URLs be nested?
A: Usually only one level, like /posts/12/comments. Deeper URLs are long and need ids that the client may not know. If the inner thing has its own id, I give it its own top-level address.
Q: Should I use numbers or UUIDs in URLs?
A: Numbers are short, but people can guess the next one and see how many you have. UUIDs hide this. In both cases the server must check whether this user may see this item. Otherwise it is a security hole called IDOR.

## Remember
Find the nouns, use the plural, stay flat. The method is the verb.

# query-and-path-params | Query & Path Parameters
> Path parameters choose one thing. Query parameters describe how you want to see a list.

## Think of it like this
"Go to shelf 7" is a path parameter: one place. "Show me the red ones, cheapest first" are query parameters: a wish about the list.

@anim 1

## Side by side
| | Path parameter | Query parameter |
|---|---|---|
| Example | `/products/2` | `/products?type=tech&sort=price` |
| Job | Which one? | Filter, sort, search, page |
| Required? | Always | Usually optional |
| If it does not match | 404 | 200 with an empty list `[]` |

The last line is a detail that interviewers like: `/products/999` → **404**. `/products?type=xyz` → **200** with an empty list, because the list exists, it is just empty.

```java Both in Spring Boot
@GetMapping("/products/{id}")
Product one(@PathVariable long id) { … }

@GetMapping("/products")
List<Product> list(@RequestParam(required = false) String type,
                   @RequestParam(defaultValue = "name") String sort,
                   @RequestParam(defaultValue = "20") int size) { … }
```

## Special characters
Spaces and signs like `&` must be encoded: `?q=coffee%20%26%20tea` means "coffee & tea". Let a library do this (`UriComponentsBuilder` in Java, `URLSearchParams` in JavaScript).

## Common mistakes
- Secret data in the URL: `?password=…` or `?token=…`. URLs are in logs, in the history, and are sent to other sites. Use the body or a header.
- No maximum for `size`. Somebody asks for `size=1000000` and your server is busy. Limit it, for example to 100.
- Putting the `sort` value directly into the SQL text. This is an SQL injection. Allow only a fixed list of names.

## Interview questions
Q: When do you use a path parameter and when a query parameter?
A: Path for identifying one resource. Query for optional things like filters, sorting and paging of a collection.
Q: What do you return when a filter finds nothing?
A: 200 with an empty list. The request was correct, there are just no results. 404 is for a single resource that does not exist.
Q: What if the filter is very complex?
A: URLs have practical length limits. Then I use POST /products/search with the filter as JSON in the body.

## Remember
Path = which one. Query = how. Nothing found: one item → 404, a list → `[]`.

# api-keys | API Keys
> An API key is a long secret text that tells the server which application is calling.

## Think of it like this
A member card of a gym. The card opens the door and counts your visits. It says "member 17", but it does not check your face. Whoever has the card can come in.

@anim 1

## How it works
1. The client registers and gets a key.
2. It sends the key with each request in a header: `X-API-Key: …`.
3. The server finds the app that owns the key, and checks the plan and the limits.

## What it is good for, and what not
| Good for | Not good for |
|---|---|
| Server to server | Login of a person |
| Counting and billing | Fine permissions for each user |
| Rate limits per customer | Public code (browser, mobile app) |

An API key identifies an **application**. OAuth and JWT identify a **user** and what they allowed.

## On the server: do it right
```java Create and check a key
String key = "sk_live_" + randomBase62(32);          // SecureRandom, show it only one time
repository.save(new ApiKey(sha256(key), customerId)); // save only the hash

Optional<ApiKey> found = repository.findByHash(sha256(incoming));
```

- Save only the **hash**. If your database is stolen, the keys are still useless.
- Give a prefix like `sk_live_`. Then tools can find leaked keys in GitHub.
- Allow **two active keys**, so customers can change them without downtime.
- Give each key only the rights it needs, and an end date.

## Common mistakes
- The key in the URL (`?key=…`): it is written into every log file.
- The key in Git. Even if you delete it later, it is still in the history. Change the key immediately.

## Interview questions
Q: What is the difference between an API key and a JWT?
A: An API key is a random text, and the server must look it up. A JWT contains signed information about the user, so the server can check it without a database. Keys are long-lived, JWTs are short-lived.
Q: A key was pushed to GitHub. What do you do?
A: Create a new key, switch the app, and disable the old one at once. Then check the logs for misuse. Removing it from the Git history alone is not enough.
Q: Where do you store API keys?
A: In a secret manager or in environment variables on the server, never in the code. On the side of the API, only as a hash.

## Remember
A key = which app, not which person. Only on servers, only in headers, stored as a hash.
