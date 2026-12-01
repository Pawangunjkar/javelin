# Javelin Question Bank (v1)

Copy this file into the repo as `content/question-bank.md`. `pnpm bank:import` parses it.

**Format rules (the importer depends on them):**
- Each topic starts with a heading `## PREFIX · Topic name`, followed by one markdown table.
- Columns: `ID | Question | Diagram | Lvl | Freq | Src | Notes`
- **Diagram** lists the suggested kinds (`architecture`, `flow`, `sequence`, `state`, `memory`, `class`, `compare`), comma-separated. The pipeline may add one.
- **Lvl:** J = junior (0–2 yrs), M = mid (2–5), S = senior (5+). **Freq:** H/M/L = how often it's asked.
- **Src:** `U#` = the question number from my real-interview list (shown with a 🔥 badge). `+` = added to complete the topic.
- **Notes:** `Fix:` = what was wrong or outdated in the original wording. `Must:` = facts the answer must get right.
- Don't use the `|` character inside cells. IDs are permanent: never renumber, only append.

---

## CJ · Core Java — OOP & Language

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| CJ-001 | What is abstraction, and how does Java achieve it? | class, compare | J | H | U1 | Must: hiding the *what* from the *how*; abstract classes (0–100% abstraction) vs interfaces; abstraction vs encapsulation (design level vs data hiding). |
| CJ-002 | Explain the four OOP pillars with Java examples: encapsulation, abstraction, inheritance, polymorphism. | class | J | H | U13 | Must: compile-time vs runtime polymorphism; IS-A; why Java has no multiple inheritance of state. |
| CJ-003 | Association vs aggregation vs composition (HAS-A) vs inheritance (IS-A): when should you prefer composition? | class, memory | M | H | U13 | Fix: "aggeration" → aggregation. Must: lifecycle ownership (composition = part dies with whole); UML diamonds; "favour composition over inheritance" with an example. |
| CJ-004 | Interface vs abstract class: what are the differences, and how did Java 8/9 (default, static, private methods) change the answer? | compare, class | J | H | U2, U42 | Fix: U2 and U42 were duplicates, merged. Must: state (fields) vs no instance state; constructors; multiple implementation; when to choose which; sealed interfaces (Java 17). |
| CJ-005 | Can an interface extend another interface? Can it implement one? How is the diamond problem with default methods resolved? | class | M | M | U53 | Fix: interfaces *extend* (can extend several), they never *implement*. Must: class wins over interface; more specific interface wins; otherwise you must override and call `X.super.m()`. |
| CJ-006 | Method overloading vs overriding: compile-time vs runtime polymorphism, covariant return types, and the rules for access modifiers and exceptions. | compare, flow | J | H | + | Must: dynamic dispatch via vtable idea; static methods are hidden, not overridden; overridden methods can't throw broader checked exceptions. |
| CJ-007 | What is loose coupling vs tight coupling, and how do interfaces and dependency injection achieve it? | compare, architecture | J | H | U9 | Must: depend on abstractions; easier testing with mocks; link to SPR-001 and DP-001 (D in SOLID). |
| CJ-008 | The `static` keyword: static variables, static methods, static blocks and static nested classes. When are they loaded and initialized? | memory, flow | J | H | U14 | Fix: only *nested* classes can be static; there is no top-level static class. Must: class-level storage (metaspace/heap mirror); static block runs once at class initialization; static methods can't use `this`. |
| CJ-009 | The `final` keyword: final variables, final methods, final classes, blank finals and effectively final. Is final the same as immutable? | class | J | H | U15 | Must: final reference ≠ immutable object; final methods prevent overriding; final classes (String) prevent subclassing; effectively final for lambdas. |
| CJ-010 | Object initialization order: field initializers, instance initializer blocks, constructors, static blocks and constructor chaining (`this()` / `super()`). | flow | M | M | U51 | Fix: original said "localization: assign the value at the time of creating the object". Interpreted as *initialization*. Must: parent static → child static → parent instance init + constructor → child instance init + constructor. |
| CJ-011 | Why is String immutable in Java? | memory | J | H | U6 | Must: string pool sharing, security (class loading, file paths, network), cached hashCode for HashMap keys, thread safety; compact strings (Java 9, byte[] + coder). |
| CJ-012 | String pool vs heap: `"abc"` vs `new String("abc")`, `intern()`. How many objects are created? | memory | J | H | U11, U67 | Fix: U11 and U67 merged. Must: string pool lives in the heap since Java 7; `new String("abc")` creates 1 or 2 objects depending on whether the literal is already pooled; compile-time constant folding (`"a"+"b"`). |
| CJ-013 | String vs StringBuilder vs StringBuffer. | compare | J | H | + | Must: mutability, synchronization, performance; how `+` compiles (invokedynamic StringConcatFactory since Java 9). |
| CJ-014 | `==` vs `equals()`, and the equals/hashCode contract. | flow, memory | J | H | + | Must: reference vs logical equality; what breaks in a HashMap if only equals is overridden; records generate both. |
| CJ-015 | Is Java pass-by-value or pass-by-reference? | memory | J | M | + | Must: always pass-by-value; object references are copied; the swap example. |
| CJ-016 | What is a marker interface (Serializable, Cloneable, RandomAccess)? How is it used, and why have annotations mostly replaced it? | class | M | M | U16, U66 | Fix: U16 (marker part) and U66 merged. Must: `instanceof` checks by the JDK; compile-time type safety vs annotations. |
| CJ-017 | What is serialization and deserialization? Cover Serializable, serialVersionUID, transient, Externalizable, custom writeObject/readObject and the security risks. | flow | M | M | U45 | Must: InvalidClassException on UID mismatch; static and transient fields not serialized; deserialization attacks and ObjectInputFilter; prefer JSON or Protobuf today. |
| CJ-018 | The `transient` keyword in Java vs `@Transient` in JPA. | compare | M | M | U58 | Fix: the original asked "transient in JPA". These are two different things and both must be explained. Must: Java transient = skipped by serialization; `@Transient` = not persisted as a column; note that the JPA *transient entity state* (ORM-003) is a third, unrelated meaning. |
| CJ-019 | What is the Java Reflection API, and why do frameworks (Spring, Hibernate, Jackson, JUnit) depend on it? | architecture | M | M | U54 | Must: runtime inspection and invocation; DI, ORM mapping, serialization, annotation processing at runtime; costs: performance, breaks encapsulation, module restrictions. |
| CJ-020 | How does reflection work internally (Class object, Method/Field/Constructor, setAccessible, MethodHandles, module rules)? | flow, memory | S | L | U59 | Must: Class object created at class loading; `Class.forName` triggers initialization; reflection reimplemented on method handles (JEP 416, Java 18); `--add-opens`. |
| CJ-021 | Shallow copy vs deep copy: what's wrong with Cloneable/clone(), and what are the alternatives? | memory | M | M | + | Must: copy constructors and static factories preferred; Effective Java item on clone. |
| CJ-022 | Wrapper classes, autoboxing/unboxing and the Integer cache (-128 to 127). | memory | J | M | + | Must: `Integer a=127,b=127; a==b` is true but 128 is false; NPE on unboxing null. |
| CJ-023 | Nested classes: static nested, inner, local and anonymous classes. When do you use each? | class, memory | M | M | + | Must: an inner class holds an implicit outer reference (memory leak risk). |
| CJ-024 | How do you design an immutable class in Java? | class | M | H | + | Must: final class, private final fields, no setters, defensive copies in and out; records as shallowly immutable carriers. |
| CJ-025 | Access modifiers, packages and the Java Platform Module System (JPMS) basics. | compare | J | M | + | Must: private/default/protected/public table; `module-info.java`, exports vs opens. |
| CJ-026 | What is `finalize()`, why is it deprecated for removal, and what replaced it? | flow | M | M | U31 | Fix: split out of U31. Must: unpredictable timing, resurrection, performance; deprecated for removal (JEP 421); use try-with-resources and `java.lang.ref.Cleaner`. |

## EXC · Exceptions

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| EXC-001 | Explain the exception hierarchy: Throwable, Error, Exception, RuntimeException. What is the difference between checked (compile-time) and unchecked (runtime) exceptions? | class | J | H | U4, U41 | Fix: U4 and U41 merged. "Compile-time exception" really means *checked*: the compiler forces you to handle it, but it is still thrown at runtime. Must: examples of each; Errors should not be caught. |
| EXC-002 | `throw` vs `throws`, and how try / catch / finally works. When does finally *not* run? | flow | J | H | U31 | Must: finally doesn't run on `System.exit`, JVM crash or an infinite loop; a return in finally overrides (anti-pattern). |
| EXC-003 | final vs finally vs finalize. | compare | J | H | U31 | Must: a keyword, a block and a deprecated method; link to CJ-009, EXC-002, CJ-026. |
| EXC-004 | How does try-with-resources work: AutoCloseable, closing order and suppressed exceptions? | sequence | M | H | U61 | Must: resources close in reverse order; `getSuppressed()`; desugared form; effectively-final resources (Java 9). |
| EXC-005 | Custom exceptions and best practices: exception chaining, multi-catch, translate vs propagate. | flow | M | M | + | Must: don't swallow, keep the cause, checked vs unchecked choice; Spring's unchecked DataAccessException philosophy. |
| EXC-006 | What are the exception rules for method overriding? | class | M | M | + | Must: an override can't throw new or broader checked exceptions; unchecked exceptions are unrestricted. |

## COL · Collections & Generics

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| COL-001 | Explain the Collection framework hierarchy: Iterable, Collection, List, Set, Queue, Deque, and why Map is separate. | class | J | H | U25 | Fix: U25 was a topic list; split into COL-001/003/004/005. |
| COL-002 | Collection vs Collections. | compare | J | H | U19 | Must: an interface vs a utility class (sort, unmodifiable, synchronized wrappers, emptyList). |
| COL-003 | ArrayList vs LinkedList vs Vector: internals, time complexity and when to use each. | memory, compare | J | H | U25 | Must: dynamic array (growth to 1.5x) vs doubly linked nodes; RandomAccess; cache locality makes ArrayList win in practice; Vector is synchronized legacy. |
| COL-004 | HashSet vs LinkedHashSet vs TreeSet. | compare | J | H | U25 | Must: hashing vs insertion order vs sorted (red-black tree, Comparable/Comparator); null handling. |
| COL-005 | HashMap vs LinkedHashMap vs TreeMap vs Hashtable. | compare | J | H | U25 | Must: ordering, null keys, complexity, thread safety; LinkedHashMap access-order mode for an LRU cache. |
| COL-006 | How does HashMap work internally (put/get, hashing, collisions, resize, treeification)? | memory, flow | M | H | U5 | Must: `hash = h ^ (h >>> 16)`, index = `(n-1) & hash`, default capacity 16, load factor 0.75, resize doubles and splits buckets, TREEIFY_THRESHOLD 8 with MIN_TREEIFY_CAPACITY 64, untreeify at 6, one null key; Java 8 changes. |
| COL-007 | HashMap vs Hashtable, and why is Hashtable considered legacy? | compare | J | H | U8 | Must: synchronization, nulls, fail-fast iterator vs Enumeration; use ConcurrentHashMap instead. |
| COL-008 | How does ConcurrentHashMap work? Compare Java 7 segments with Java 8+ CAS and bin-level locking. | memory, flow | S | H | U60 | Must: CAS for empty bins, `synchronized` on the bin head, lock-free reads via volatile, cooperative resize with ForwardingNode, no null keys or values (ambiguity), atomic compute/merge. |
| COL-009 | Set vs Map: how is HashSet backed by a HashMap internally? | memory | J | M | U64 | Must: elements stored as keys with a dummy PRESENT value. |
| COL-010 | Fail-fast vs fail-safe (weakly consistent) iterators. | flow, compare | M | H | U52 | Must: modCount and ConcurrentModificationException; CopyOnWriteArrayList snapshot; ConcurrentHashMap weakly consistent; `iterator.remove()` is safe. |
| COL-011 | If you convert an array to a List, can the list grow? `Arrays.asList` vs `new ArrayList<>(Arrays.asList(arr))` vs `List.of`. | memory | J | M | U17 | Fix: original wording "array copied into the ArrayList, can we increase size" clarified. Must: Arrays.asList is fixed-size and backed by the array (add throws UnsupportedOperationException, set writes through); the new ArrayList copy is resizable; List.of is immutable and rejects nulls. |
| COL-012 | Generics: why they exist, type erasure, bounded types and wildcards (PECS). | class | M | H | U7 | Fix: original "collection generic concept". Must: compile-time type safety, erasure and bridge methods, `? extends` vs `? super`, why `List<Object>` is not a supertype of `List<String>`. |
| COL-013 | Comparable vs Comparator. | compare | J | H | + | Must: natural vs external ordering; Comparator.comparing().thenComparing(); consistency with equals. |
| COL-014 | Queue, Deque, PriorityQueue, ArrayDeque and BlockingQueue: when to use which. | class | M | M | + | Must: PriorityQueue is a binary heap; ArrayDeque beats Stack/LinkedList; BlockingQueue for producer-consumer. |
| COL-015 | Why should HashMap keys be immutable, and what happens if a key mutates after insertion? | memory | M | M | + | Must: the entry is lost in the wrong bucket. |
| COL-016 | Iterator vs ListIterator vs Enumeration (and Spliterator). | compare | J | L | + | |
| COL-017 | WeakHashMap, IdentityHashMap and EnumMap: what they are and where they're used. | memory | S | L | + | |

## CON · Concurrency & Multithreading

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| CON-001 | Process vs thread. How does the OS schedule threads using CPU time slicing and context switching? | sequence | J | M | U40 | Fix: U40 was a topic list ("CPU time slicing thread executor, callable, future task"), split into CON-001/010/011. |
| CON-002 | How many ways can you create a thread in Java? | compare | J | H | U24 | Must: extend Thread, Runnable, Callable + ExecutorService, CompletableFuture, virtual threads (`Thread.ofVirtual`, Java 21); why Runnable is preferred over extending Thread. |
| CON-003 | Explain the thread lifecycle and its states. | state | J | H | U43 | Fix: `Thread.State` has NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING, TERMINATED. "Running" is not a separate JVM state; it's part of RUNNABLE. Must: which method causes each transition. |
| CON-004 | sleep() vs wait() vs join() vs yield(), and notify() vs notifyAll(). | compare, sequence | M | H | U44 | Must: wait releases the monitor and must be called while holding it (in a loop, against spurious wakeups); sleep keeps locks; join waits for a thread to finish; yield is only a hint. |
| CON-005 | What is a deadlock? How do you detect, prevent and handle it? | sequence | M | H | U3 | Must: the four Coffman conditions; a two-lock example; detection with jstack or ThreadMXBean.findDeadlockedThreads; prevention with lock ordering, `tryLock` with timeout, and fewer nested locks. |
| CON-006 | Livelock vs starvation vs deadlock. | compare | M | M | + | |
| CON-007 | `synchronized`: method vs block, object lock vs class lock. What is the difference between static and non-static synchronization? | memory, compare | M | H | U63 | Fix: "synchronisation" spelling. Must: an instance method locks `this`, a static method locks the Class object; they don't block each other; reentrancy. |
| CON-008 | What does `volatile` guarantee, and why isn't it enough for `count++`? | memory | M | H | U31 | Must: visibility and ordering (happens-before), not atomicity; double-checked locking needs volatile. |
| CON-009 | The Java Memory Model and happens-before. | memory | S | M | + | |
| CON-010 | ExecutorService and thread pools: how ThreadPoolExecutor handles a submitted task (core size, queue, max size, rejection policy). | flow | M | H | U40 | Must: the task-submission decision flow; Executors factory pitfalls (unbounded queues); graceful shutdown. |
| CON-011 | Callable vs Runnable; Future vs FutureTask vs CompletableFuture. | compare, sequence | M | H | U40 | Must: return value and checked exception; `Future.get` blocks; FutureTask is a Runnable + Future; CompletableFuture is non-blocking and composable. |
| CON-012 | ReentrantLock vs synchronized; ReadWriteLock, StampedLock and Condition. | compare | S | M | + | |
| CON-013 | Atomic classes and CAS (compare-and-swap); the ABA problem; LongAdder. | flow | S | M | + | |
| CON-014 | CountDownLatch vs CyclicBarrier vs Semaphore (vs Phaser). | sequence | M | M | + | |
| CON-015 | ThreadLocal: use cases, and memory leaks in thread pools. | memory | S | M | + | Must: ScopedValue (Java 21+ preview / final in 25) as the modern alternative. |
| CON-016 | Implement producer–consumer with wait/notify and with BlockingQueue. | sequence | M | M | + | |
| CON-017 | Virtual threads (Project Loom) vs platform threads: how they work, pinning, and when to use them. | architecture, compare | S | H | + | Must: carrier threads, mount/unmount on blocking; pinning in synchronized blocks fixed in Java 24 (JEP 491); don't pool virtual threads; `spring.threads.virtual.enabled`. |
| CON-018 | ForkJoinPool, work stealing and parallel streams. | flow | S | L | + | |

## J8 · Java 8+ and Modern Java

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| J8-001 | What are lambda expressions, and how are they compiled and executed? | flow | J | H | U33 | Must: target typing to a functional interface; effectively-final capture; `invokedynamic` + LambdaMetafactory (not anonymous classes). |
| J8-002 | What is a functional interface? Cover @FunctionalInterface and the built-ins: Function, Predicate, Consumer, Supplier, BiFunction, UnaryOperator. | class | J | H | U16 | Fix: U16 split; the marker-interface part is CJ-016. Must: exactly one abstract method (default/static and Object methods don't count). |
| J8-003 | What is the Consumer interface in Java 8 (accept, andThen, BiConsumer)? | flow | J | M | U62 | |
| J8-004 | Streams API: how does a pipeline (source, intermediate, terminal) execute lazily? | flow | J | H | U33 | Must: laziness, vertical (per-element) processing, short-circuiting, single use; show the per-element animation. |
| J8-005 | map vs flatMap; reduce; collect with Collectors (groupingBy, partitioningBy, toMap). | flow | M | H | + | Must: toMap duplicate-key exception and the merge function. |
| J8-006 | Intermediate vs terminal operations, stateless vs stateful operations, and parallel stream pitfalls. | compare | M | M | + | |
| J8-007 | Optional: correct usage and anti-patterns. | flow | M | M | + | Must: return type only, not fields or params; orElse vs orElseGet. |
| J8-008 | Method references: the four kinds. | class | J | M | + | |
| J8-009 | Default and static methods in interfaces: why they were added. | class | J | M | + | Must: interface evolution (Collection.stream). |
| J8-010 | The java.time API vs Date/Calendar. | compare | J | L | + | |
| J8-011 | Modern Java features: records, sealed classes, pattern matching for instanceof and switch, text blocks, `var`, sequenced collections. | class | M | H | + | Must: give the Java version for each; record patterns (21). |
| J8-012 | CompletableFuture composition: thenApply vs thenCompose vs thenCombine, allOf/anyOf, exception handling. | sequence | S | M | + | |

## JVM · JVM Internals & Memory

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| JVM-001 | What is the JVM? Is Java compiled or interpreted? (JDK vs JRE vs JVM) | architecture, compare | J | H | U49 | GOLDEN example. Fix: the answer is *both*. |
| JVM-002 | Class loader subsystem: Bootstrap, Platform, Application loaders; parent delegation; loading → linking → initialization. | flow | M | M | + | Must: the Platform loader replaced the Extension loader in Java 9; when a class is initialized. |
| JVM-003 | JVM runtime data areas: heap (young/old), metaspace, stacks, PC register, native stacks. | memory, architecture | M | H | + | |
| JVM-004 | Stack vs heap memory: what lives where? StackOverflowError vs OutOfMemoryError. | memory | J | H | U12 | Must: primitives and references in frames, objects on the heap; per-thread vs shared; escape analysis caveat. |
| JVM-005 | How does garbage collection work? Reachability, generations, minor/major GC, G1, ZGC, Shenandoah. | flow, memory | M | H | + | Must: GC roots; mark-sweep-compact; G1 is the default; generational ZGC (Java 21); stop-the-world. |
| JVM-006 | JIT compilation: interpreter, C1/C2 tiered compilation, inlining, escape analysis. | flow | S | M | + | |
| JVM-007 | Strong, soft, weak and phantom references. | memory | S | L | + | |
| JVM-008 | Memory leaks in Java: common causes and how to diagnose them (heap dump, jmap, JFR, VisualVM, MAT). | flow | S | M | + | |
| JVM-009 | What is Metaspace, and why was PermGen removed in Java 8? | memory | M | M | + | |

## SPR · Spring Framework Core

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| SPR-001 | What are IoC and dependency injection? Constructor vs setter vs field injection. | architecture, compare | J | H | U29 | Must: the container controls object creation and wiring; constructor injection is recommended (immutability, testability, required deps). |
| SPR-002 | BeanFactory vs ApplicationContext. | compare | J | H | U10 | Must: lazy vs eager singletons; ApplicationContext adds events, i18n MessageSource, AOP auto-proxying, environment and profiles, automatic BeanPostProcessor registration. |
| SPR-003 | Explain the Spring bean lifecycle. | flow | M | H | U18 | Must: BeanDefinition → instantiate → populate properties → Aware callbacks → BeanPostProcessor before-init → @PostConstruct / afterPropertiesSet / init-method → BeanPostProcessor after-init (AOP proxy created here) → ready → @PreDestroy / destroy / destroy-method. Prototype beans: no destroy callbacks. |
| SPR-004 | How does Spring create an object from a class name? | sequence | M | M | U46 | Fix: original "how the object is created in the spring? using class name". Must: component scan or config → BeanDefinition (class name) → class loading → constructor resolution via reflection (BeanUtils.instantiateClass) → dependency resolution; CGLIB subclass for @Configuration classes. |
| SPR-005 | Spring bean scopes: singleton, prototype, request, session, application, websocket. How do you inject a prototype into a singleton? | compare | J | H | U26 | Fix: "global session" was Portlet-only and was removed in Spring 5. Use application/websocket for the web scopes. Must: singleton per container ≠ GoF singleton; scoped proxies; ObjectProvider / @Lookup. |
| SPR-006 | Stereotype and configuration annotations: @Component, @Service, @Repository, @Controller vs @RestController, @Configuration vs @Component, and @Bean. | class | J | H | U28 | Fix: U28 split into SPR-006, SPR-007 and ORM-008; spelling fixed (@Bean, @Repository). Must: @Repository adds exception translation; @Configuration full mode (CGLIB, inter-bean calls return singletons) vs lite mode. |
| SPR-007 | Wiring annotations: @Autowired, @Qualifier, @Primary, @Value, @Resource/@Inject. What happened to @Required? | flow | J | H | U28 | Fix: @Required was deprecated in 5.1 and removed in 6.0; use constructor injection. Must: autowiring resolution order (by type → qualifier → primary → name). |
| SPR-008 | What is AOP in Spring, and how does it work with proxies (JDK dynamic proxy vs CGLIB)? | sequence | M | H | U20 | Must: cross-cutting concerns (logging, tx, security); proxy created by a BeanPostProcessor; the self-invocation problem. |
| SPR-009 | AOP terminology: aspect, join point, pointcut, advice types, target, proxy, weaving, and advice arguments (JoinPoint / ProceedingJoinPoint). | sequence, class | M | H | U21, U32 | Fix: U32 ("Joinpoint is method execution") merged in. It's correct *for Spring AOP*: a join point is always a method execution, whereas AspectJ also supports field access, constructors and more. Must: before, after-returning, after-throwing, after (finally), around. |
| SPR-010 | Spring AOP vs AspectJ. | compare | S | M | U27 | Must: runtime proxies vs compile/post-compile/load-time weaving; join point coverage; performance; Spring uses AspectJ *annotations* only. |
| SPR-011 | Transaction management: declarative (@Transactional) vs programmatic (TransactionTemplate / PlatformTransactionManager). How does the proxy apply it? | sequence | M | H | U30 | Must: proxy → TransactionInterceptor → begin → method → commit/rollback; the self-invocation pitfall; public methods. |
| SPR-012 | @Transactional propagation, isolation and rollback rules. | compare, sequence | S | H | + | Must: REQUIRED vs REQUIRES_NEW vs NESTED; checked exceptions do NOT roll back by default (rollbackFor); readOnly. |
| SPR-013 | Circular dependencies: how Spring resolves them, and why Spring Boot 2.6+ forbids them by default. | flow | S | M | + | Must: three-level singleton cache for setter/field injection; constructor cycles fail; @Lazy workaround; redesign is the real fix. |
| SPR-014 | Spring events: ApplicationEvent, @EventListener, @TransactionalEventListener and async events. | sequence | M | L | + | |
| SPR-015 | Which design patterns does Spring use internally? | class | M | M | + | Must: factory (BeanFactory), singleton, proxy (AOP), template method (JdbcTemplate), observer (events), front controller (DispatcherServlet), adapter (HandlerAdapter), strategy. |

## WEB · Spring MVC, Servlets & Web Layer

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| WEB-001 | What is Spring MVC? Explain the request flow through DispatcherServlet. | sequence, compare | J | H | U23, U38 | GOLDEN example. Must: @Controller + ViewResolver path vs @RestController + HttpMessageConverter path. |
| WEB-002 | ViewResolver, HandlerMapping, HandlerAdapter and HttpMessageConverter: what each component does in request and response handling. | architecture | M | M | U38 | Fix: original "view resolver and request and response handler" clarified into the concrete components. |
| WEB-003 | Exception handling in Spring MVC: @ExceptionHandler (controller-level), @ControllerAdvice / @RestControllerAdvice (global), HandlerExceptionResolver, ResponseStatusException, ProblemDetail. | flow | M | H | U50 | Must: resolver chain order (ExceptionHandlerExceptionResolver → ResponseStatusExceptionResolver → DefaultHandlerExceptionResolver); ProblemDetail (RFC 9457) since Spring 6. |
| WEB-004 | ServletContext vs ServletConfig. | compare | J | M | U65 | Must: one per web application vs one per servlet; context-param vs init-param; Spring Boot equivalents. |
| WEB-005 | Servlet lifecycle, and filters vs interceptors vs AOP: where each runs. | sequence, architecture | M | H | + | |
| WEB-006 | @RequestParam vs @PathVariable vs @RequestBody vs @ModelAttribute. | compare | J | H | + | |
| WEB-007 | @Controller vs @RestController, and ResponseEntity. | compare | J | H | + | |
| WEB-008 | Request validation with Bean Validation: @Valid vs @Validated, groups and error handling. | flow | M | M | + | |

## API · REST, SOAP & Web Services

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| API-001 | What is a web service? Types: SOAP, REST, gRPC, GraphQL. | architecture, compare | J | H | U34 | Fix: original "sending resource". REST transfers *representations* of resources. |
| API-002 | HTTP methods GET, POST, PUT, PATCH and DELETE: safety, idempotency and when to use each. | compare | J | H | U39, U34 | Must: GET/PUT/DELETE are idempotent, POST is not; PATCH idempotency depends on the patch; caching of GET. |
| API-003 | SOAP vs REST. | compare | J | H | U36 | Must: protocol vs architectural style; XML/WSDL/WS-Security vs any format; statelessness; when SOAP still fits. |
| API-004 | What are Jersey and RESTEasy? How does JAX-RS (Jakarta REST) compare with Spring MVC REST? | compare | M | L | U35 | Fix: "jeasry and reasteasy" → Jersey and RESTEasy, both implementations of the JAX-RS / Jakarta RESTful Web Services spec (reference impl: Jersey; RESTEasy from Red Hat). |
| API-005 | HTTP status codes every backend developer should know. | compare | J | H | + | Must: 200, 201, 204, 301/302, 304, 400, 401 vs 403, 404, 409, 422, 429, 500, 502, 503. |
| API-006 | REST API design best practices: resource naming, versioning, pagination, filtering, HATEOAS, idempotency keys. | architecture | M | H | + | |
| API-007 | PUT vs PATCH, and what idempotency really means. | sequence | M | H | + | |
| API-008 | REST clients in Spring: RestTemplate vs WebClient vs RestClient vs OpenFeign / HTTP interfaces. | compare | M | M | + | Must: RestTemplate is in maintenance mode; RestClient (6.1+); @HttpExchange interfaces. |

## BOOT · Spring Boot

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| BOOT-001 | What is Spring Boot, and how is it different from the Spring Framework? Key features. | architecture | J | H | + | Must: auto-configuration, starters, embedded server, opinionated defaults, actuator, externalized config. |
| BOOT-002 | What does @SpringBootApplication do, and what happens inside `SpringApplication.run()`? | sequence | M | H | + | Must: @SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan; environment preparation, context creation, refresh, runners. |
| BOOT-003 | How does auto-configuration work, and how do you override or exclude it? | flow | M | H | + | Must: `META-INF/spring/...AutoConfiguration.imports` (spring.factories for this purpose removed in Boot 3); @ConditionalOnClass / OnMissingBean / OnProperty; `--debug` condition report. |
| BOOT-004 | Spring Boot configuration: application.properties vs YAML, profiles, externalized config precedence, @Value vs @ConfigurationProperties, and config servers. | flow | J | H | U68 | Fix: original "Spring boot configuration" expanded into the full topic. Must: property source precedence (command line > env vars > profile-specific > application.yml); type-safe binding; `spring.config.import`. |
| BOOT-005 | What are Spring Boot starters, and how do you write a custom starter? | architecture | M | M | + | |
| BOOT-006 | How does the embedded server work (Tomcat/Jetty/Undertow), and how does an executable fat jar start? | sequence | M | M | + | Must: nested jar layout and the launcher; switching servers. |
| BOOT-007 | Spring Boot Actuator: endpoints, health checks, Micrometer metrics, securing actuator. | architecture | M | H | + | |
| BOOT-008 | CommandLineRunner vs ApplicationRunner, DevTools, and startup hooks. | flow | J | L | + | |
| BOOT-009 | What changed in Spring Boot 3 (and 4)? | compare | M | H | + | Must: Java 17 baseline, javax → jakarta, GraalVM native images, Micrometer observability, virtual threads support, ProblemDetail; Boot 4 / Framework 7 highlights verified against official release notes. |

## ORM · Hibernate, JPA & Spring Data

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| ORM-001 | What is ORM? JPA vs Hibernate vs Spring Data JPA. | architecture | J | H | + | Must: spec vs implementation vs repository abstraction. |
| ORM-002 | Hibernate core interfaces: Configuration, SessionFactory, Session, Transaction, Query/Criteria. | architecture | J | H | U47 | Fix: "hibernet" spelling. Must: SessionFactory is immutable, thread-safe, heavyweight, one per DB; Session is a lightweight, non-thread-safe unit of work holding the first-level cache; JPA equivalents EntityManagerFactory / EntityManager. |
| ORM-003 | What are the JPA/Hibernate entity lifecycle states, and what moves an entity between them? | state | J | H | U22, U57 | Fix: U22 and U57 merged; "entity bean" is EJB 2 terminology. JPA has *entities* with states transient (new), managed (persistent), detached, removed. Must: persist, find, merge, detach/clear/close, remove, flush/commit transitions. |
| ORM-004 | save() vs persist() vs saveOrUpdate() vs update() vs merge(). | compare | M | H | U48 | Fix: save/update/saveOrUpdate are deprecated in Hibernate 6 (removed in 7); use persist/merge. Must: save returns the id immediately (may INSERT outside a tx for IDENTITY); persist returns void, is JPA standard and doesn't guarantee immediate id assignment until flush; merge copies state onto a managed instance and returns it. |
| ORM-005 | Hibernate get() vs load(), and JPA find() vs getReference(). | compare, sequence | M | H | U55 | Must: get/find hit the DB (or cache) and return null if absent; load/getReference return a lazy proxy and throw ObjectNotFoundException / EntityNotFoundException on first access; load() deprecated in 6 in favour of getReference. |
| ORM-006 | First-level cache vs second-level cache vs query cache. | architecture | M | H | + | |
| ORM-007 | How do you configure the Hibernate second-level cache with Ehcache? | architecture, flow | S | M | U56 | Fix: modern setup is Ehcache 3 via JCache (JSR-107): the hibernate-jcache module plus ehcache (jakarta classifier). The old Ehcache 2 `EhCacheRegionFactory` is legacy. Must: enable `hibernate.cache.use_second_level_cache`, region factory `jcache`, @Cacheable + @Cache(usage = READ_WRITE…), concurrency strategies, cache config XML. |
| ORM-008 | JPA mapping annotations: @Entity, @Table, @Id, @GeneratedValue (strategies), @Column, @Transient, @Embeddable/@Embedded, @EmbeddedId vs @IdClass, @PrimaryKeyJoinColumn. | class | J | H | U28 | Fix: spelling (@GeneratedValue, @EmbeddedId). Must: IDENTITY vs SEQUENCE vs TABLE vs AUTO (IDENTITY disables JDBC batch inserts); @PrimaryKeyJoinColumn for JOINED inheritance and shared-PK one-to-one. |
| ORM-009 | Entity relationships: @OneToOne, @OneToMany, @ManyToOne, @ManyToMany. Owning side, mappedBy, cascade and orphanRemoval. | class | M | H | + | |
| ORM-010 | Lazy vs eager loading, LazyInitializationException, and the N+1 problem with its fixes. | sequence | M | H | + | Must: JOIN FETCH, @EntityGraph, batch size; open-session-in-view anti-pattern; default fetch types per relationship. |
| ORM-011 | Inheritance mapping strategies: SINGLE_TABLE, JOINED, TABLE_PER_CLASS, @MappedSuperclass. | class, compare | M | M | + | |
| ORM-012 | Dirty checking and flush modes: how does Hibernate know what to UPDATE? | flow | S | M | + | |
| ORM-013 | Optimistic (@Version) vs pessimistic locking in JPA. | sequence | S | H | + | |
| ORM-014 | Spring Data JPA: repositories, derived queries, @Query, projections, pagination and specifications. | architecture | J | H | + | |
| ORM-015 | JPQL/HQL vs Criteria API vs native SQL queries. | compare | M | M | + | |

## SEC · Spring Security

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| SEC-001 | Spring Security architecture: DelegatingFilterProxy, FilterChainProxy, SecurityFilterChain, AuthenticationManager, ProviderManager, UserDetailsService, SecurityContextHolder. | sequence, architecture | M | H | + | Must: lambda DSL; WebSecurityConfigurerAdapter removed (Spring Security 6). |
| SEC-002 | Authentication vs authorization; method security with @PreAuthorize. | compare | J | H | + | |
| SEC-003 | How does stateless JWT authentication work in a Spring Boot API? | sequence | M | H | + | Must: header.payload.signature; validation; refresh tokens; don't store secrets in a JWT. |
| SEC-004 | OAuth2 and OpenID Connect: authorization code flow with PKCE; resource server vs client. | sequence | S | M | + | |
| SEC-005 | CSRF, CORS and password hashing (BCrypt / Argon2): what each protects against. | compare | M | M | + | |

## MS · Microservices

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| MS-001 | Monolith vs microservices: trade-offs, and when NOT to use microservices. | compare | J | H | + | Must: the modular monolith as a middle ground. |
| MS-002 | Draw a typical Spring Cloud microservices architecture and explain each component. | architecture | M | H | + | Must: API gateway, service discovery, config server, load balancing, circuit breaker, message broker, tracing, per-service DB; animate a request end to end. |
| MS-003 | Service-to-service communication: synchronous (REST, gRPC, Feign) vs asynchronous (Kafka, RabbitMQ). | compare, sequence | M | H | + | |
| MS-004 | Service discovery: Eureka vs Kubernetes DNS; client-side vs server-side discovery. | sequence | M | M | + | |
| MS-005 | API Gateway (Spring Cloud Gateway): routing, authentication, rate limiting, aggregation. | architecture | M | H | + | |
| MS-006 | Circuit breaker with Resilience4j: closed, open and half-open states; retry, bulkhead, timeout, fallback. | state | M | H | + | Must: Hystrix is in maintenance and replaced by Resilience4j. |
| MS-007 | Distributed transactions: 2PC vs Saga (choreography vs orchestration). | sequence, compare | S | H | + | Must: compensating transactions. |
| MS-008 | Transactional outbox pattern and idempotent consumers. | sequence | S | M | + | |
| MS-009 | CQRS and event sourcing. | architecture | S | M | + | |
| MS-010 | Observability: distributed tracing (Micrometer Tracing / OpenTelemetry), correlation IDs, centralized logging, metrics. | architecture | M | M | + | |
| MS-011 | Centralized configuration: Spring Cloud Config vs Kubernetes ConfigMaps and Secrets. | architecture | M | M | + | |
| MS-012 | Kafka basics for Java developers: topics, partitions, consumer groups, offsets and delivery semantics. | architecture | M | H | + | Must: at-most / at-least / exactly-once; ordering only within a partition. |
| MS-013 | Database per service: how do you keep data consistent across services? | architecture | S | M | + | |
| MS-014 | Rate limiting and throttling: token bucket vs leaky bucket. | flow | M | M | + | |
| MS-015 | Deploying microservices: Docker, Kubernetes basics (Pod, Deployment, Service, Ingress) and the 12-factor app. | architecture | M | M | + | |
| MS-016 | Strangler fig pattern: migrating a monolith to microservices. | flow | S | L | + | |

## DP · SOLID, Principles & Design Patterns

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| DP-001 | Explain the SOLID principles with a Java example (violation → fix) for each. | class | J | H | + | Must: one before/after class diagram per letter. |
| DP-002 | DRY, KISS, YAGNI, composition over inheritance, and the Law of Demeter. | class | J | M | + | |
| DP-003 | Singleton pattern: eager, lazy, synchronized, double-checked locking with volatile, Bill Pugh holder, enum. How can it be broken? | class, sequence | M | H | + | Must: breaking via reflection, serialization (readResolve) and cloning; the enum singleton is safest. |
| DP-004 | Factory Method vs Abstract Factory. | class | M | H | + | |
| DP-005 | Builder pattern (and Lombok @Builder). | class | J | H | + | |
| DP-006 | Prototype pattern. | class | M | L | + | |
| DP-007 | Adapter vs Decorator vs Proxy vs Facade. | class, compare | M | H | + | Must: Java I/O streams as Decorator; Spring AOP as Proxy. |
| DP-008 | Strategy pattern vs State pattern. | class | M | M | + | |
| DP-009 | Observer pattern and publish–subscribe. | sequence | M | M | + | |
| DP-010 | Template Method pattern (JdbcTemplate, RestTemplate). | class | M | M | + | |
| DP-011 | Chain of Responsibility (servlet filters, Spring Security filter chain). | sequence | M | M | + | |
| DP-012 | Command and Iterator patterns. | class | M | L | + | |
| DP-013 | Design patterns in the JDK and in Spring: give real examples. | class | M | M | + | |
| DP-014 | Dependency Inversion Principle vs Dependency Injection vs Inversion of Control: the classic confusion. | compare | M | H | + | |

## DB · Databases, SQL & Distributed Data

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| DB-001 | What is a database index, and how does it work internally? | memory, architecture | J | H | U37 | Must: B+ tree structure, clustered vs non-clustered (secondary), composite index and leftmost-prefix rule, covering index, selectivity, costs on writes, when an index is ignored (functions on the column, leading wildcard LIKE). |
| DB-002 | ACID properties, with an example of each. | flow | J | H | + | |
| DB-003 | Transaction isolation levels and the anomalies they prevent (dirty read, non-repeatable read, phantom read). What is MVCC? | compare, sequence | M | H | + | Must: defaults (PostgreSQL Read Committed, MySQL InnoDB Repeatable Read). |
| DB-004 | CAP theorem (and PACELC): what does it really say? Give CP vs AP examples. | architecture, compare | M | H | + | Must: P is mandatory in distributed systems, so the trade-off is C vs A *during a partition*; PACELC adds latency vs consistency otherwise; examples (ZooKeeper/etcd CP, Cassandra/DynamoDB AP-tunable). |
| DB-005 | SQL vs NoSQL; the NoSQL types (document, key-value, wide-column, graph) and when to use each. | compare | J | H | + | |
| DB-006 | Normalization (1NF, 2NF, 3NF, BCNF) and when to denormalize. | flow | J | H | + | |
| DB-007 | SQL joins: inner, left, right, full outer, self and cross. | compare | J | H | + | |
| DB-008 | Classic SQL interview queries: Nth highest salary, find duplicates, GROUP BY + HAVING, window functions (ROW_NUMBER, RANK, DENSE_RANK). | flow | J | H | + | |
| DB-009 | WHERE vs HAVING; DELETE vs TRUNCATE vs DROP; UNION vs UNION ALL. | compare | J | H | + | |
| DB-010 | Views, stored procedures, functions and triggers. | compare | J | M | + | |
| DB-011 | Scaling databases: replication (leader–follower), read replicas, partitioning and sharding. | architecture | S | H | + | |
| DB-012 | Connection pooling: how HikariCP works and how to size a pool. | architecture | M | M | + | |
| DB-013 | Query optimization: reading an EXPLAIN plan, common slow-query causes. | flow | M | M | + | |
| DB-014 | Caching strategies: cache-aside, read-through, write-through, write-behind; Redis with Spring Cache. | sequence | M | H | + | |
| DB-015 | Database locking and deadlocks: row vs table locks, SELECT … FOR UPDATE. | sequence | S | M | + | |
| DB-016 | Strong vs eventual consistency; ACID vs BASE. | compare | M | M | + | |

## TEST · Testing

| ID | Question | Diagram | Lvl | Freq | Src | Notes |
|---|---|---|---|---|---|---|
| TEST-001 | JUnit 5 essentials: lifecycle annotations, assertions, parameterized tests. | flow | J | M | + | |
| TEST-002 | Mockito: mock vs spy, stubbing, verification, @Mock vs @MockitoBean. | compare | J | H | + | Must: @MockBean deprecated in Boot 3.4 in favour of @MockitoBean. |
| TEST-003 | Spring Boot test slices: @SpringBootTest vs @WebMvcTest vs @DataJpaTest. | compare | M | M | + | |
| TEST-004 | Integration testing with Testcontainers. | architecture | M | M | + | |

---

## Appendix A: Coverage map of the original 68 interview questions

Every question from the original list is covered. Duplicates were merged.

| U# | → ID(s) | U# | → ID(s) | U# | → ID(s) |
|---|---|---|---|---|---|
| 1 | CJ-001 | 24 | CON-002 | 47 | ORM-002 |
| 2 | CJ-004 | 25 | COL-001/003/004/005 | 48 | ORM-004 |
| 3 | CON-005 | 26 | SPR-005 | 49 | JVM-001 |
| 4 | EXC-001 | 27 | SPR-010 | 50 | WEB-003 |
| 5 | COL-006 | 28 | SPR-006, SPR-007, ORM-008 | 51 | CJ-010 |
| 6 | CJ-011 | 29 | SPR-001 | 52 | COL-010 |
| 7 | COL-012 | 30 | SPR-011 | 53 | CJ-005 |
| 8 | COL-007 | 31 | EXC-002, EXC-003, CJ-026, CON-008 | 54 | CJ-019 |
| 9 | CJ-007 | 32 | SPR-009 | 55 | ORM-005 |
| 10 | SPR-002 | 33 | J8-001, J8-004 | 56 | ORM-007 |
| 11 | CJ-012 | 34 | API-001, API-002 | 57 | ORM-003 |
| 12 | JVM-004 | 35 | API-004 | 58 | CJ-018 |
| 13 | CJ-002, CJ-003 | 36 | API-003 | 59 | CJ-020 |
| 14 | CJ-008 | 37 | DB-001 | 60 | COL-008 |
| 15 | CJ-009 | 38 | WEB-001, WEB-002 | 61 | EXC-004 |
| 16 | J8-002, CJ-016 | 39 | API-002 | 62 | J8-003 |
| 17 | COL-011 | 40 | CON-001, CON-010, CON-011 | 63 | CON-007 |
| 18 | SPR-003 | 41 | EXC-001 | 64 | COL-009 |
| 19 | COL-002 | 42 | CJ-004 | 65 | WEB-004 |
| 20 | SPR-008 | 43 | CON-003 | 66 | CJ-016 |
| 21 | SPR-009 | 44 | CON-004 | 67 | CJ-012 |
| 22 | ORM-003 | 45 | CJ-017 | 68 | BOOT-004 |
| 23 | WEB-001 | 46 | SPR-004 | | |

## Appendix B: Adding new questions

Append rows to the right topic table with the next free ID. Use `Src` = `U69`, `U70`… for questions you faced in real interviews, or `+` otherwise. Add `Fix:` or `Must:` notes when you know the trap. Then run `pnpm bank:import && pnpm factory:run --status pending`.
