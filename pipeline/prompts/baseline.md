# Javelin Technical Accuracy Baseline

Every generated answer, diagram, and code example must be accurate against these pinned versions:

## Java Platform
- **Baseline:** Java 21 LTS (records, sealed classes, pattern matching for `switch`, record patterns, virtual threads via `Thread.ofVirtual()`, sequenced collections, generational ZGC `-XX:+UseZGC -XX:+ZGenerational`).
- **Java 25 LTS notes (where relevant):** `ScopedValue` finalized (JEP 506), flexible constructor bodies (JEP 513), compact object headers / AOT improvements, synchronized virtual-thread unmounting without pinning fixed in Java 24 (JEP 491).
- **Java 8+ features:** Describe lambdas (`invokedynamic` + `LambdaMetafactory`), Streams, `Optional`, `java.time`, and default interface methods as introduced *"since Java 8"*.
- **String Pool:** Lives in the main **Heap** (moved out of PermGen in Java 7; PermGen removed and replaced by native-memory **Metaspace** in Java 8). Compact Strings (`byte[]` + `coder`) since Java 9.
- **No separate JRE since Java 11:** Distribute applications using custom runtimes built with `jlink` or jpackage.
- **Deprecations/Removals:** `finalize()` deprecated for removal in Java 18 (JEP 421) — use `try-with-resources` and `java.lang.ref.Cleaner`. `Hashtable`, `Vector`, and `Stack` are legacy; prefer `ConcurrentHashMap`, `ArrayList`, and `ArrayDeque`.

## Spring Framework & Spring Boot
- **Baseline:** Spring Framework 6.x / Spring Boot 3.x (Java 17+ baseline, `jakarta.*` namespace, ProblemDetail RFC 9457, `RestClient` in 6.1+, `@HttpExchange` declarative HTTP interfaces, `Observability` via Micrometer).
- **Spring Framework 7 / Spring Boot 4 highlights:** Java 17/21+ baseline, Jakarta EE 11 alignment, JSpecify null-safety annotations, Jackson 3 support, API versioning support, and continued removal of legacy APIs.
- **Deprecations/Removals:**
  - `@Required` deprecated in Spring 5.1 and **removed** in Spring 6.0 (use constructor injection).
  - `global-session` bean scope (Portlet-only) **removed** in Spring 5.
  - `WebSecurityConfigurerAdapter` **removed** in Spring Security 6 (use `SecurityFilterChain` `@Bean` with Lambda DSL).
  - `META-INF/spring.factories` for auto-configuration **removed** in Spring Boot 3 (use `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`).
  - `RestTemplate` is in **maintenance mode** — prefer `RestClient` (sync) or `WebClient` (reactive).
  - `@MockBean` deprecated in Spring Boot 3.4 in favor of `@MockitoBean`.
  - Hystrix is in maintenance mode — use **Resilience4j**.

## Hibernate & Jakarta Persistence (JPA)
- **Baseline:** Hibernate ORM 6.x with Jakarta Persistence 3.x (`jakarta.persistence.*`).
- **Entity terminology:** JPA uses *entities* (not EJB 2 "entity beans") with states: Transient (new), Managed (persistent), Detached, and Removed.
- **Session methods:** `Session.save()`, `update()`, and `saveOrUpdate()` are **deprecated in Hibernate 6** and **removed in Hibernate 7** — use standard `persist()` and `merge()`. `Session.load()` is deprecated in favor of `getReference()` / `byId().getReference()`.
- **Second-level cache:** Use Ehcache 3 via JCache (`hibernate-jcache` + `ehcache` jakarta classifier), not legacy Ehcache 2 `EhCacheRegionFactory`.

## HashMap & Concurrency Numbers (Exact)
- `HashMap`: default initial capacity `16`, default load factor `0.75`, `TREEIFY_THRESHOLD = 8`, `UNTREEIFY_THRESHOLD = 6`, `MIN_TREEIFY_CAPACITY = 64`. Hash spread: `(h = key.hashCode()) ^ (h >>> 16)`.
- `Thread.State` enum values (exact 6): `NEW`, `RUNNABLE`, `BLOCKED`, `WAITING`, `TIMED_WAITING`, `TERMINATED` ("running" is NOT a JVM `Thread.State`).
