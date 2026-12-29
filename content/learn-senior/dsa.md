# arrays | Arrays
> Big O counts steps. Real speed counts cache misses. Arrays win because the CPU loads their neighbours for free.

## Same Big O, ten times slower
@anim 1

## Numbers to remember
| Read from | Time (about) |
|---|---|
| L1 cache | 1 ns |
| L2 / L3 | 4 ns / 15 ns |
| RAM | 80 to 100 ns |
| NVMe disk | 50,000 to 100,000 ns |

An `int[1_000_000]` needs 4 MB. A `List<Integer>` with the same values needs about 20 MB: 4 bytes per reference plus 16 bytes per `Integer`, spread over the heap. So every read can be a cache miss. Project Valhalla (value classes) wants to repair this.

## Patterns that interviews test
| Pattern | Trick | Problem |
|---|---|---|
| Prefix sum | `sum(l..r) = p[r+1] - p[l]` | Subarrays with sum k (plus a map) |
| Difference array | Add at the start, subtract after the end | Many range updates |
| Kadane | Best ending here = max(x, best + x) | Largest subarray sum |
| Index as hash | Put value v at place v | First missing positive, O(1) memory |
| Dutch flag | Three pointers | Partition of quicksort |

## In Java
- `ArrayList` grows by 50%. Removing at index 0 in a loop is O(n²). Use `removeIf`.
- `Arrays.sort(int[])` is dual-pivot quicksort, with heapsort as a guard against bad input. `Arrays.sort(Object[])` is TimSort, which is stable.
- `Arrays.asList` is a view on the array. `List.of` cannot be changed and refuses `null`.
- **False sharing:** two threads write to neighbour fields in one cache line and slow each other down. `LongAdder` avoids this with padding.

## Interview questions
Q: Why is `ArrayList` faster than `LinkedList` even for inserting in the middle?
A: The LinkedList must first walk to the place, with a cache miss per node. The ArrayList moves memory with one fast `System.arraycopy`. I use LinkedList practically never. For both ends I take `ArrayDeque`.
Q: Find the count of subarrays with sum k, with negative numbers.
A: A window does not work with negative numbers. I use prefix sums: for each prefix p, I look in a map how often p - k was seen before. O(n) time and memory. The map starts with {0: 1}.
Q: 10 GB of integers, 1 GB of memory, sort them.
A: External sort: sort parts of about 500 MB, write them to disk, then merge all with a heap. If the values are from a small range, counting is much better: a bitmap for all 32-bit ints needs 512 MB.

## Remember
Arrays are fast because of the cache. Prefix sum, difference array and "index as hash" solve many hard-looking tasks.

# strings | Strings
> Most string problems are about not doing work twice: not copying, not comparing again, not going back.

## KMP: keep what you know
@anim 1

## Choose the algorithm
| Need | Algorithm | Time |
|---|---|---|
| One pattern | KMP, Z function | O(n + m) |
| Many patterns at once | Aho-Corasick | O(n + matches) |
| Compare any two substrings | Rolling hash | O(1) after O(n) |
| Longest palindrome | Expand around the middle (n²), Manacher (n) | – |
| Substring search in a big index | Suffix array, or n-grams in search engines | – |

**Rolling hash** (Rabin-Karp): `h = h * B + c mod M`. Take a large M (2^61 - 1) and a random B, otherwise somebody can build collisions. Check a hit with a real comparison.

## In Java
- **Compact strings:** Latin-1 text uses 1 byte per char. One `€` or emoji changes the complete string to 2 bytes per char.
- `"😀".length()` is 2. Use `codePoints()`. Even this is wrong for combined emojis, `BreakIterator` or the regex `\X` knows real characters.
- `+` in one expression is fast (`invokedynamic`). `+=` in a loop is still O(n²).
- `String.intern()` fills a global table. For many equal strings use G1 with `-XX:+UseStringDeduplication`.
- `split("|")` splits at every letter, because `|` is a regex sign.

## The regex bomb
`(a+)+$` on `aaaaaaaaaaaaaaaaaaaaaaaa!` needs exponential time in Java's engine, because it goes back and tries all ways. This is called **ReDoS**. Never run a regex from a user. Use atomic groups `(?>a+)`, a length limit, or RE2/J, which is always linear.

## Interview questions
Q: How does `String.indexOf` work, and why not KMP?
A: It is a simple search, but the JIT replaces it with vector instructions that compare 16 or 32 bytes at once. For normal text this is faster than KMP. KMP is important when the worst case matters or when the input is a stream.
Q: Longest substring that appears twice?
A: Binary search on the length plus a rolling hash in a set: O(n log n). It works, because if a length works, every shorter one works too. The exact way is a suffix array with the LCP array.
Q: Why is `String` immutable?
A: Security (a checked path cannot change later), the string pool, a cached hash code, and safe use between threads.

## Remember
Never go back in the text. Rolling hash for compares, Aho-Corasick for many patterns, and no user regex.

# hashing | Hashing
> O(1) is a promise on average. Know what breaks it: bad hashes, resizing, changed keys and threads.

## Inside HashMap
@anim 1

## Details that seniors know
- The default size is 16, load factor 0.75. `new HashMap<>(1000)` still resizes at 768 entries. Use `HashMap.newHashMap(1000)`.
- `h ^ (h >>> 16)` mixes the upper bits in, because only the lower bits choose the bucket.
- One entry costs about 32 bytes, plus key and value. For millions of `long` keys use a primitive map (fastutil, Eclipse Collections).
- The order can change after a resize. If a test depends on it, the test is wrong.

## ConcurrentHashMap
- Reads take no lock. A write into an empty bucket is a CAS, otherwise it locks **only the first node of this bucket**.
- `size()` is an estimate, built like a `LongAdder`.
- `computeIfAbsent` runs the function **under the bucket lock**. Slow I/O there blocks other keys too, and changing the same map inside can fail or hang.
- `get` then `put` is a race. Use `merge`, `compute`, `putIfAbsent`.

## Patterns
| Pattern | Example |
|---|---|
| Value → index | Two sum |
| Normal form → group | Anagrams: sorted letters or a count array as the key |
| Prefix sum → count | Subarrays with sum k |
| Set for start of a chain | Longest consecutive row: start only when `x - 1` is missing |
| Map + list | `insert`, `delete`, `getRandom` in O(1): swap with the last one |

## Interview questions
Q: What happens when two threads write to a `HashMap`?
A: Lost entries, a wrong size, and before Java 8 even an endless loop, because a parallel resize could make a circle in the list. I take ConcurrentHashMap, or I keep the map inside one thread.
Q: The rule of `equals` and `hashCode` in JPA entities?
A: The generated id is null before saving, so the hash would change inside a set. I use a business key, or compare by id when it is not null and return a constant hash code per class.
Q: How would you design a hash map for 100 GB?
A: Split by hash over machines with fixed slots or consistent hashing. On one machine: off-heap memory or an embedded store like RocksDB, because a 100 GB heap of small objects is bad for the GC.

## Remember
Power of two, 0.75, tree at 8. Give the size, never change a key, atomic methods for threads.

# two-pointers | Two Pointers
> It works when you can prove: moving this pointer cannot lose the best answer. Say this proof in the interview.

## The lower side decides
@anim 1

## Why it is correct
If `h[l] < h[r]`, then on the right there is a wall that is at least as high as `h[r]`. So the water at `l` depends only on `maxL`. We can finish place `l` now, without knowing everything on the right.

## The four forms
| Form | Moves | Problems |
|---|---|---|
| From both ends | One of them, by a rule | Pair sum, container, rain water |
| Same direction | Fast one reads, slow one writes | Remove duplicates in place |
| Two sorted inputs | The smaller one | Merge, intersection, merge join in a database |
| Fast and slow | 2 steps and 1 step | Cycle, middle of a list |

**3-sum:** sort, fix one, and two pointers for the rest: O(n²). Skip equal values at all three places. For k-sum this is recursion down to 2-sum.

```java 3-sum: where the duplicates are skipped
Arrays.sort(a);
for (int i = 0; i < n - 2 && a[i] <= 0; i++) {        // later all are positive
    if (i > 0 && a[i] == a[i - 1]) continue;
    int l = i + 1, r = n - 1;
    while (l < r) {
        int s = a[i] + a[l] + a[r];
        if (s < 0) l++;
        else if (s > 0) r--;
        else {
            res.add(List.of(a[i], a[l++], a[r--]));
            while (l < r && a[l] == a[l - 1]) l++;     // skip the same second number
        }
    }
}
```

## Traps
- `a[l] + a[r]` overflows for big ints. Use `long`.
- It needs a sorted input or a monotonic rule. Two sum on unsorted data with needed indexes: use a map.
- `l < r` or `l <= r`: ask if one element alone is a valid answer.

## Interview questions
Q: Container with most water: why move the lower line?
A: The area is limited by the lower line. If I move the higher one, the width gets smaller and the height cannot grow above the lower line. So all these pairs are worse, and I can skip them.
Q: Where does this exist in real systems?
A: Merge join in databases, merging SSTables in an LSM tree, comparing two sorted exports to find missing records without loading them into memory.
Q: Rain water in 2D?
A: Two pointers are not enough. I use a min-heap with the border cells and always go in from the lowest border. O(n·m·log(n·m)).

## Remember
Say why the moved pointer cannot lose the answer. Sorted or monotonic, otherwise a map.

# sliding-window | Sliding Window
> Grow on the right, shrink on the left, and keep a small state that is cheap to update in both directions.

## When the state is a maximum
@anim 1

## Which state for which question?
| Question | State |
|---|---|
| Sum, average | One number |
| Different letters, "at most k kinds" | Count map |
| All needed letters (minimum window) | Count map plus `missing` counter |
| Maximum or minimum | Monotonic deque |
| Median | Two heaps with lazy delete, or a tree |

## The two templates
```java Longest and shortest window
// longest: shrink only while the window is broken
for (int r = 0, l = 0; r < n; r++) {
    add(a[r]);
    while (broken()) remove(a[l++]);
    best = Math.max(best, r - l + 1);
}
// shortest: shrink while it is still good
for (int r = 0, l = 0; r < n; r++) {
    add(a[r]);
    while (good()) { best = Math.min(best, r - l + 1); remove(a[l++]); }
}
```

**"Exactly k"** is hard to do directly. Calculate `atMost(k) - atMost(k - 1)`.

## The condition for a window
If I shrink a good window, does it move in one direction only? With **negative numbers**, a sum does not. "Shortest subarray with sum ≥ k" with negatives needs prefix sums plus a monotonic deque.

## In production
- **Rate limiter:** sliding window log or counter.
- **Stream processing:** Flink has tumbling, sliding and session windows. The hard part there is **late events**: a watermark says up to which time the data is complete.
- **TCP** itself uses a sliding window for flow control.

## Interview questions
Q: The `while` is inside the `for`. Why is it still O(n)?
A: The left pointer only moves forward, at most n times in total. So the work of all inner loops together is n, not per step. This is amortised analysis.
Q: How do you calculate a moving p99 over the last 5 minutes for a million events per second?
A: Not with all values. One histogram per 10 seconds in a ring of 30. Each time I add the new one, remove the oldest and read the percentile from the sum. The error is a known bucket width.
Q: Minimum window substring: what do you count?
A: `need[c]` per letter and one number `missing`. When a needed letter comes in, `missing` goes down. At zero the window is good and I shrink. So I never compare full maps.

## Remember
State cheap to add and remove, amortised O(n), deque for the maximum, `atMost(k) - atMost(k-1)`.

# binary-search | Binary Search
> You do not search a number in an array. You search the border between "no" and "yes".

## Search the answer itself
@anim 1

## One template for everything
```java First index where the condition is true
int lo = 0, hi = n;                 // hi = n means: nobody is true
while (lo < hi) {
    int mid = (lo + hi) >>> 1;      // no overflow
    if (ok(mid)) hi = mid;          // the answer is mid or left of it
    else         lo = mid + 1;
}
return lo;
```

- First value ≥ x: `ok(i) = a[i] >= x`. First value > x: `a[i] > x`. The count of x is the difference.
- Last "yes": search the first "no", then minus one.
- On doubles: do 100 rounds, not `while (hi - lo > eps)`.

## Problems that hide it
| Problem | The yes/no question |
|---|---|
| Ship in D days, split array | Is this capacity enough? |
| Eating bananas, minimum speed | Is it done in H hours? |
| K-th smallest in a sorted matrix | Are at least k values ≤ x? |
| Rotated sorted array | Which half is sorted? |
| Median of two sorted arrays | Is the cut too far right? |

## In production
- **`git bisect`** finds the bad commit: 1,000 commits, 10 tests.
- Indexes, SSTables, Kafka: the index is **sparse** (one entry per 4 KB block), so binary search in the index, then a short scan.
- Find the capacity of a service: binary search on the load with the question "p99 below 300 ms?".

## Interview questions
Q: How do you avoid endless loops?
A: The range must get smaller in every round. With `hi = mid`, mid must be rounded down, and `lo = mid + 1`. If I write `lo = mid`, I must round up. I test with two elements.
Q: `Arrays.binarySearch` gives -4. What does it mean?
A: Not found. The place to insert is `-(-4) - 1 = 3`. With duplicates, it gives any one of them, not the first.
Q: Why is binary search on a large array slower than expected?
A: Every jump is a cache miss and a wrong branch prediction. The Eytzinger layout or a B-tree layout puts the first steps into one cache line. This is the reason why databases use wide pages.

## Remember
Find a monotonic yes/no question. `hi = mid`, `lo = mid + 1`, return `lo`. Think of the answer range, not only of arrays.

# recursion | Recursion
> Divide, trust, combine. The combining step is where the hard problems are solved.

## Count while you merge
@anim 1

## Know the cost without drawing the tree
`T(n) = a · T(n/b) + O(n^d)` (master theorem):

| Case | Example | Result |
|---|---|---|
| `a < b^d` | Quickselect: T(n/2) + n | O(n) |
| `a = b^d` | Merge sort: 2T(n/2) + n | O(n log n) |
| `a > b^d` | 3T(n/2) + n (Karatsuba) | O(n^1.58) |

## Quickselect: the k-th largest in O(n)
```java Average O(n), random pivot against bad input
int select(int[] a, int lo, int hi, int k) {
    while (true) {                                   // loop, so no deep stack
        int p = partition(a, lo, hi, ThreadLocalRandom.current().nextInt(lo, hi + 1));
        if (p == k) return a[p];
        if (p < k) lo = p + 1; else hi = p - 1;
    }
}
```

## Stack depth is a real limit
- A thread has 512 KB to 1 MB of stack: about 10,000 to 20,000 simple frames. A list with 100,000 nodes ends in `StackOverflowError`.
- Java has **no** tail call optimisation. Write a loop or use your own `ArrayDeque`.
- JSON from outside with 100,000 nested brackets can attack a recursive parser. Limit the depth.
- Virtual threads have stacks that grow on the heap, but the maximum size is still limited.

## Fork/Join
Split until about 10,000 elements, then calculate directly. `parallelStream` uses the **common pool** for the complete JVM. One blocking call in it slows down all others.

## Interview questions
Q: How do you turn a recursion into a loop?
A: If the call is the last action, a simple loop. Otherwise my own stack with the state: node and "which child is next". For post-order, I push the node a second time with a mark.
Q: When does memoisation help?
A: When the same sub-problem comes again. Merge sort has no overlap, so it does not help. Fibonacci or a grid path has much overlap, and it goes from exponential to linear.
Q: Merge sort or quicksort for a database sort on disk?
A: Merge sort, because it reads and writes in order and needs only one block per run in memory. It is also stable.

## Remember
Trust the halves, work in the combine step. Master theorem for the cost, own stack for deep input.

# backtracking | Backtracking
> Backtracking is brute force that stops early. Your score in the interview comes from the pruning.

## Prune before you go deeper
@anim 1

## The template and its costs
| Family | Size of the tree | Rule against duplicates |
|---|---|---|
| Subsets | 2^n | Sort, skip `a[i] == a[i-1]` on the same level |
| Permutations | n! | `used[]`, and the same skip rule |
| Combination sum | Exponential | Go on with `i` (reuse) or `i + 1` |
| Grid, words | 4^length | Mark the cell, remove the mark |

n ≤ 20 in the task points to 2^n. n ≤ 10 points to n!. n ≤ 40: **meet in the middle**, 2 × 2^20.

## Prune like a professional
1. **Order the choices:** the place with the fewest options first (Sudoku). This one rule makes the biggest difference.
2. **Bound:** if the best possible rest cannot beat the best solution so far, stop. This is branch and bound.
3. **Break symmetry:** the first queen only in the left half.
4. **Remember states:** if (position, remaining) can come again, it is DP.

```java N-Queens with bits: no arrays, very fast
int count(int cols, int d1, int d2, int full) {
    if (cols == full) return 1;
    int sum = 0;
    for (int free = full & ~(cols | d1 | d2); free != 0; free &= free - 1) {
        int bit = free & -free;                       // lowest free column
        sum += count(cols | bit, (d1 | bit) << 1, (d2 | bit) >>> 1, full);
    }
    return sum;
}
```

Here the undo is for free, because the state is passed as values.

## In production
Regex engines, SQL planners (order of joins), dependency solvers (Maven, npm, pip) and timetables. For real scheduling problems use a solver: OR-Tools, Timefold. Do not write your own.

## Interview questions
Q: Results are all empty lists at the end. What is the bug?
A: I added the same mutable list and later undid every choice. I must add a copy: `result.add(new ArrayList<>(path))`.
Q: How do you find out if it is backtracking or DP?
A: Do I need **all** solutions? Then backtracking, because the output is already exponential. Do I need a count, a best value or yes/no, and the states overlap? Then DP.
Q: How would you run it in parallel?
A: Split the first one or two levels into tasks, and share the best value so far in an `AtomicInteger` for pruning. Work stealing helps, because the parts have very different sizes.

## Remember
Choose, check, explore, undo. Fewest options first, copy the result, and look at n for the expected tree.

# linked-lists | Linked Lists
> In practice you nearly never use a linked list alone. Together with a map it gives O(1) order changes.

## LRU in O(1)
@anim 1

## From LRU to real caches
| Policy | Good | Bad |
|---|---|---|
| LRU | Simple | One full table scan throws out everything useful |
| LFU | Keeps popular items | Old stars never leave |
| Clock | One bit per page, no list change on read | Only close to LRU |
| **W-TinyLFU** (Caffeine) | Best hit ratio in most tests | Complex |

A strict LRU must change the list on every **read**, so each read needs a lock. Caffeine writes reads into small ring buffers and updates the order later in one batch. Redis takes 5 random keys and removes the oldest of them: nearly as good, with no list at all.

```java Three lines for a single thread
Map<String, byte[]> cache = new LinkedHashMap<>(16, 0.75f, true) {     // access order
    @Override protected boolean removeEldestEntry(Map.Entry<String, byte[]> e) { return size() > 1000; }
};
```

## List tricks for the interview
- **Dummy head:** no special case for the first node.
- **Fast and slow** for the middle and for a cycle. After they meet, start one again at the head: the next meeting point is the start of the cycle.
- **Reverse in groups of k:** reverse a part, connect, go on. Draw the four pointers first.
- **Merge k lists:** a heap with k heads, O(n log k), or merge pairs.
- **Copy with random pointers:** put each copy right behind its original, then you need no map.

## In production
`AbstractQueuedSynchronizer`, the base of `ReentrantLock`, keeps waiting threads in a linked queue. The Linux kernel uses lists **inside** the objects (intrusive), so there is no extra memory for nodes.

## Interview questions
Q: Why does the fast and slow trick find the start of the cycle?
A: When they meet, the slow one walked `a + b` and the fast one double. So `a + b` is a multiple of the cycle length. A pointer from the head and one from the meeting point both need `a` more steps to the start.
Q: Make the LRU thread safe.
A: Simple: one lock, good to some million operations per second. Better: split by hash into 16 parts, each with its own LRU. In a real project: Caffeine.
Q: Add a TTL to each entry.
A: Check the expiry on read, plus a cleaner. For many timers, a **timer wheel** is O(1) for adding and removing. A heap would be O(log n).

## Remember
Map plus doubly linked list. Dummy nodes. In production: Caffeine, not your own LRU.

# stacks-and-queues | Stacks & Queues
> A monotonic stack answers "who is the next bigger or smaller one" for all elements in O(n).

## Who stops whom?
@anim 1

## The pattern
Keep the stack sorted. When a new element breaks the order, the ones that you pop have found their answer: **the new one is their next smaller (or bigger) one**.

| Problem | Order in the stack | Work on pop |
|---|---|---|
| Next warmer day | Going down | `i - top` |
| Largest rectangle | Going up | Height × width |
| Remove k digits, smallest number | Going up | Delete the digit |
| Sum of all subarray minimums | Going up | Left × right × value |

## Other favourites
- **Min stack:** store (value, minimum up to here) together.
- **Queue from two stacks:** move only when the out-stack is empty. Amortised O(1).
- **Expressions:** one stack for numbers and one for operators, or a recursive parser.

## Queues in Java under load
| Queue | Use |
|---|---|
| `ArrayDeque` | One thread, stack and queue. Never `Stack` |
| `ArrayBlockingQueue` | Limit and backpressure |
| `LinkedBlockingQueue` | **Without a size it is endless: OutOfMemoryError** |
| `ConcurrentLinkedQueue` | No blocking, CAS |
| `SynchronousQueue` | Hand over directly, used by `newCachedThreadPool` |

`Executors.newFixedThreadPool` has an endless queue inside. Build the `ThreadPoolExecutor` yourself with a limit and `CallerRunsPolicy`.

**Little's law:** a queue of 1,000 with 100 tasks per second means 10 seconds of waiting. If the client gives up after 2 seconds, your queue is only work for nobody. Keep it short.

## Interview questions
Q: Trapping rain water: stack or two pointers?
A: Both O(n). The stack fills the water in horizontal layers and works on a stream from the left. Two pointers need O(1) memory, but both ends.
Q: Why is `ArrayDeque` better than `Stack` and `LinkedList`?
A: `Stack` extends `Vector`, so every call is synchronized, and it goes through in the wrong order. `LinkedList` makes a node object per element. `ArrayDeque` is a ring buffer in one array.
Q: How would you build a bounded blocking queue?
A: A ring buffer, one `ReentrantLock`, two conditions, `notFull` and `notEmpty`. Always wait in a `while` and not in an `if`, because of spurious wakeups.

## Remember
The one who pops you is your answer. Every queue in production needs a limit and a plan for "full".

# heaps | Heaps & Priority Queue
> A heap knows only one thing: the best element. That is enough for top-k, merging, scheduling and medians.

## Two heaps, one median
@anim 1

## Patterns
| Need | Heap |
|---|---|
| Top k largest from a stream | **Min**-heap of size k: O(n log k) |
| K-th largest, all data there | Quickselect O(n) |
| Merge k sorted inputs | Heap with k heads |
| Next event in time | Heap by time, `DelayQueue` |
| Median, percentiles | Two heaps, or a histogram |
| Best task with a waiting time | Heap plus queue (task scheduler) |

## Details
- The children of `i` are at `2i + 1` and `2i + 2`. No pointers.
- Building from n elements is **O(n)**, not O(n log n), because most nodes are near the bottom and move little. `new PriorityQueue<>(list)` does this, a loop with `add` does not.
- `PriorityQueue.remove(object)` and `contains` are O(n). Use **lazy delete**: mark it, and skip it when it comes to the top.
- The iterator is **not** sorted. Only `poll` gives the order.
- Equal priorities have no fixed order. Add a sequence number for fair FIFO.

```java Comparator without overflow
// wrong: (a, b) -> a.cost() - b.cost()        // overflow with big negative numbers
Queue<Job> q = new PriorityQueue<>(Comparator.comparingLong(Job::cost).thenComparingLong(Job::seq));
```

## In production
`ScheduledThreadPoolExecutor` uses a heap. Kafka and Netty use **timer wheels**, because with a million timers that are mostly cancelled, O(log n) per cancel is too much. Top-k over a stream with many different keys: **Count-Min Sketch** plus a small heap.

## Interview questions
Q: Top 10 search words of the last hour, a million per second.
A: Split by word over workers. Each worker has a count-min sketch and a heap of 10 per minute. An aggregator merges the minutes and the workers. It is approximate, and I say how big the error is. The exact way: count in Flink with keyed state.
Q: Why a min-heap for the largest k?
A: On top is the weakest of the best k. A new element must only beat this one. Otherwise it is thrown away in O(1). Memory is k and not n.
Q: How do you delete from a two-heap median with a window?
A: Lazy delete: a map counts elements that should be gone. When such an element is on top, I throw it away. The sizes are counted separately. Or two `TreeMap`s.

## Remember
Min-heap for the top k, heapify is O(n), lazy delete, sequence number for equal priorities.

# binary-trees | Binary Trees
> Ask for each node: what do I need from my children, and what do I return to my parent? These are often two different things.

## Answers travel up
@anim 1

## "Return one thing, remember another"
```java Maximum path sum: the classic trap
int best = Integer.MIN_VALUE;

int gain(Node n) {                                   // best path that goes DOWN from n
    if (n == null) return 0;
    int l = Math.max(0, gain(n.left));               // negative: leave it out
    int r = Math.max(0, gain(n.right));
    best = Math.max(best, l + n.val + r);            // path that bends here
    return n.val + Math.max(l, r);                   // the parent can use only one side
}
```

The same form solves diameter, balanced tree, longest path with equal values, and "house robber" on a tree (return two numbers: with and without this node).

## Which order for which task?
| Order | Task |
|---|---|
| Pre-order | Copy, serialise, give values **down** (path so far) |
| In-order | Sorted order of a BST |
| Post-order | Calculate from children, delete |
| Level order | Shortest depth, right side view |

A tree is unique from pre-order **plus** in-order, or from pre-order with marks for `null`.

## Many LCA questions
One LCA is O(n). For a million queries on one tree: **binary lifting**. Store the 2^k-th ancestor for each node: O(n log n) to prepare, O(log n) per question.

## In production
- **Merkle trees:** each node has the hash of its children. Git, Cassandra repair and blockchains find the difference of two big data sets in O(log n) steps.
- **Org trees and categories in SQL:** adjacency list with a recursive CTE, a path (`ltree`), or a closure table.
- Syntax trees with visitors, and the React tree.

## Interview questions
Q: The tree has a million nodes and looks like a list. What breaks?
A: The recursion: stack overflow. I use my own stack, or Morris traversal for O(1) memory. It uses the empty right pointers as a way back and repairs them later.
Q: LCA, but one of the nodes may not exist?
A: The short solution gives a wrong answer then, because it stops at the first found node. I must search the complete tree and count the found targets.
Q: How do you serialise a tree?
A: Pre-order with `#` for null, read back with a queue of tokens. Level order works too, but a thin deep tree needs care. For production I would use a normal format with ids and parent ids.

## Remember
Return what the parent can use, remember the best on the side. Post-order is the default for calculations.

# binary-search-trees | Binary Search Trees
> A tree is only log n when it stays balanced. In practice you use a red-black tree in memory and a B+ tree on disk.

## Rotation
@anim 1

## Balanced structures compared
| Structure | Property | Used in |
|---|---|---|
| AVL | Very strict, fast reads | Some in-memory databases |
| Red-black | At most 2 log n, few rotations | `TreeMap`, HashMap buckets, Linux |
| B+ tree | Hundreds of keys per page, leaves linked | Databases, file systems |
| Skip list | Random levels, easy without locks | `ConcurrentSkipListMap`, Redis sorted sets |
| LSM | Append, merge later | RocksDB, Cassandra |

Why a skip list for threads? A rotation changes several nodes at once and needs locks. A skip list insert is one CAS per level.

## What `TreeMap` can do for you
```java Order questions in O(log n)
NavigableMap<LocalTime, Price> prices = new TreeMap<>();
prices.floorEntry(now);                       // price that is valid now
prices.subMap(from, true, to, false);         // a live view, no copy
prices.headMap(limit).clear();                // delete everything old

// interval calendar: does the new one overlap?
var before = bookings.floorEntry(start);      // start -> end
var after  = bookings.ceilingEntry(start);
boolean free = (before == null || before.getValue() <= start) && (after == null || after.getKey() >= end);
```

**Trap:** `TreeMap` uses only the comparator, not `equals`. If the comparator returns 0 for two different objects, one of them disappears.

## Interview questions
Q: Check if a tree is a valid BST.
A: Pass a range down: (min, max), with `Long` limits or null. Comparing only with the direct children is the classic mistake. Or go in-order and check that each value is bigger than the one before.
Q: K-th smallest element, with many inserts?
A: Store the size of the sub-tree in each node, an order statistic tree. Then select and rank are O(log n). Java has none built in. For small value ranges I use a Fenwick tree.
Q: Why do databases not use red-black trees?
A: One node per disk page would mean 27 page reads for 100 million rows. A B+ tree has hundreds of keys per page, so 4 levels, and the upper ones are always in memory. And the linked leaves make range scans sequential.

## Remember
Balance is everything. `TreeMap` for order questions, skip list for threads, B+ tree for disks.

# tries | Tries (Prefix Trees)
> A trie shares prefixes. It is the right tool for prefix questions, and too much memory for everything else.

## Autocomplete that is fast enough
@anim 1

## Choose the structure
| Need | Structure |
|---|---|
| Exact word | `HashSet`, not a trie |
| Prefix, words change | Trie or radix tree |
| Prefix, fixed list | Sorted array and binary search |
| Prefix plus typing errors | FST with a Levenshtein automaton (Lucene) |
| Many patterns in one text | Aho-Corasick: trie plus fail links like KMP |
| Longest matching prefix | Radix tree: IP routing, URL routers |
| Maximum XOR of two numbers | Trie over 32 bits |

## Autocomplete at scale
1. **Data:** search logs → count per day with decay, so new trends win.
2. **Build:** a job builds the top 10 per prefix every hour and writes one compact file. Live updates per search are too expensive.
3. **Serve:** in memory, split by prefix. But not by first letter only, `s` is much bigger than `x`.
4. **Client:** wait 100 ms after the last key (debounce), cancel old requests, cache each prefix in the CDN.
5. **Filter:** bad words and private data must never be suggested.

The budget is under 100 ms in total, otherwise the user has typed the next letter.

## Interview questions
Q: Word search on a letter grid with 10,000 words?
A: Put the words into a trie and walk the grid once with DFS plus the trie node. When there is no child, stop. I also remove found words from the trie, so dead branches get cut. Searching each word alone would be 10,000 times more work.
Q: How do you reduce the memory?
A: Radix tree for long chains, arrays with a bit mask instead of maps, and shared endings (DAWG or FST). Lucene keeps its term index as an FST, a few MB for millions of terms.
Q: Trie or hash map with all prefixes as keys?
A: For fixed autocomplete, the map `prefix -> top 10` is great: one lookup, easy to put into Redis. It needs more memory, but the operation is simple. I would really take this one first.

## Remember
Store the answer in the node. Radix tree for memory, FST with errors, a prefix map for simple systems.

# graphs-bfs-dfs | Graphs: BFS & DFS
> First step: what is a node, what is an edge? The state is often more than a place. Then the algorithm is easy.

## Many starts, one BFS
@anim 1

## The state is the node
"Shortest way, and you may break one wall": the node is not `(y, x)` but `(y, x, wallsLeft)`. "Shortest way that collects all keys": `(y, x, keyMask)`. Then it is a normal BFS on a bigger graph.

| Question | Tool |
|---|---|
| Shortest, all edges equal | BFS |
| Edges cost 0 or 1 | 0-1 BFS with a deque |
| Different costs | Dijkstra |
| Start and goal known, wide graph | BFS from both sides |
| Cycle in a directed graph | DFS with 3 colours |
| Strongly connected parts | Tarjan, Kosaraju |
| Two groups possible? | Colour with 2 colours |
| Critical connections | Tarjan's bridges |

```java Directed cycle: "seen" is not enough
enum Color { WHITE, GRAY, BLACK }          // new, on the current path, finished

boolean cycle(int n) {
    color[n] = GRAY;
    for (int m : graph[n]) {
        if (color[m] == GRAY) return true;               // back to my own path
        if (color[m] == WHITE && cycle(m)) return true;
    }
    color[n] = BLACK;
    return false;
}
```

## At scale
- "Friends of friends" for a user with 5,000 friends can touch millions of nodes. Limit it, sample it, or calculate it before.
- In SQL: a recursive CTE with a depth limit and a cycle check. For deep questions all day: a graph database.
- A web crawler is a BFS with a queue per host, politeness and a bloom filter for "seen".

## Interview questions
Q: BFS uses too much memory. What are the options?
A: Search from both sides: `2 · b^(d/2)` and not `b^d`. Or iterative deepening: DFS with growing depth limits, memory of DFS and the shortest path of BFS. Or A* with a good estimate.
Q: When do you mark a node as seen?
A: When it goes into the queue. If I mark it when it comes out, it can be in the queue many times, and the memory explodes.
Q: How does the GC of the JVM use this?
A: It is a graph search from the roots, with colours too. White is not seen, grey is seen but children are open, black is done. Concurrent collectors need barriers, because the program changes the edges during the search.

## Remember
Define the state, mark when adding, multi-source for "nearest", three colours for directed cycles.

# topological-sort | Topological Sort
> An order is only the first result. The same walk gives parallel levels, the finish time and the critical path.

## Build plan with times
@anim 1

## Two ways
| | Kahn (queue) | DFS (post-order reversed) |
|---|---|---|
| Finds a cycle | Done count < n | Grey node |
| Parallel levels | Yes, natural | No |
| Smallest order by name | With a priority queue | Hard |
| Deep graphs | No stack problem | Stack overflow possible |

To **show** the cycle to the user, use DFS: the path from the grey node back to itself is the message "A needs B needs C needs A".

## A small parallel runner
```java Start everything whose counter is 0
void run(Graph g, Executor pool) {
    var left = new ConcurrentHashMap<Task, AtomicInteger>();
    var done = new CountDownLatch(g.size());
    g.tasks().forEach(t -> left.put(t, new AtomicInteger(g.inputs(t).size())));
    Consumer<Task>[] start = new Consumer[1];
    start[0] = t -> pool.execute(() -> {
        try { t.run(); }
        finally { done.countDown(); }
        for (Task next : g.outputs(t))
            if (left.get(next).decrementAndGet() == 0) start[0].accept(next);
    });
    g.tasks().stream().filter(t -> g.inputs(t).isEmpty()).forEach(start[0]);
    await(done);
}
```

If a task fails here, the tasks behind it never start and `await` hangs. Real tools add: error handling (cancel everything behind a failed task), retries, limits per resource, and a cache by input hash (Gradle, Bazel).

## In production
Gradle, Airflow, Terraform (`plan` is a graph), Spring bean creation, spreadsheet recalculation, database migrations with branches, and starting services.

## Interview questions
Q: Course schedule with "at most 3 courses per term"?
A: With general graphs and a limit per level this is hard (NP). For small n, up to 15 or so, DP over bit masks: which set is finished. In practice I use a heuristic: tasks on the longest path first.
Q: The graph changes while tasks run. How do you deal with it?
A: I version the graph per run. A run keeps its version, new changes count for the next run. For live graphs like a spreadsheet, I mark all dependents as dirty and calculate only those, in topological order.
Q: How do you find the critical path?
A: Longest path in a DAG: finish(t) = own time + max(finish of the inputs), in topological order. Then walk back from the end over the input that decided. It is O(V + E). In a general graph, longest path is NP-hard.

## Remember
Counters of open inputs. Levels run in parallel, the critical path decides the total time.

# dijkstra | Dijkstra's Shortest Path
> Greedy works here because costs are never negative. Skip old queue entries, and know what comes after Dijkstra.

## Old entries and negative edges
@anim 1

## The family
| Situation | Algorithm | Time |
|---|---|---|
| No weights | BFS | V + E |
| Weights ≥ 0 | Dijkstra | E log V |
| One goal, good estimate | A* | Often much less |
| Negative edges | Bellman-Ford | V · E |
| All pairs, up to about 400 nodes | Floyd-Warshall | V³ |
| Maps with millions of nodes | Contraction hierarchies | Micro- to milliseconds per query |

**A\*** adds an estimate of the rest: `priority = cost + h(node)`. `h` must never be too high (admissible). For a map: air distance ÷ highest speed.

## Extra conditions change the state
- **At most k stops** (cheapest flights): the node is `(city, stops)`. Or Bellman-Ford with exactly k + 1 rounds on a **copy** of the array.
- **Minimise the maximum edge** (least effort): same code, but `max(d, edge)` and not `d + edge`.
- **Multiply probabilities:** largest first, `d * p`. Or use `-log(p)` as the cost.
- **Second shortest way:** store two distances per node.

## Traps
- `int` overflow with `Integer.MAX_VALUE + cost`. Use `long`, or check before adding.
- Never change `dist` of an object that is already in the `PriorityQueue`. The heap does not notice it, and the order is broken. Add a new record.
- Stop early when the goal is **polled**, not when it is seen the first time.

## Interview questions
Q: Design the routing of a map app.
A: Dijkstra over a continent is too slow. I prepare the graph: contraction hierarchies or partitions with shortcuts. Live traffic changes the weights, so I take a method where only the weights are updated, like customizable route planning. The arrival time also needs a prediction of traffic at the time when I get there.
Q: Where is Dijkstra in networking?
A: OSPF: every router knows the full map of its area and runs Dijkstra. BGP is different: a path vector with policies, because companies do not share their map.
Q: Why does Dijkstra fail with one negative edge, although there is no negative cycle?
A: It fixes a node when it is polled. A later path over the negative edge could be shorter, but the node is not opened again. With the version that adds entries again, the result gets right, but the time can be exponential.

## Remember
Skip old entries, `long` for sums, polled means final. A* with an estimate, Bellman-Ford for negative edges.

# union-find | Union-Find (Disjoint Set)
> Whenever things only join and never split, union-find is the shortest and fastest answer.

## Kruskal's cheapest network
@anim 1

## The full class
```java Path halving and union by size
final class Dsu {
    final int[] parent, size;
    int groups;

    Dsu(int n) {
        parent = IntStream.range(0, n).toArray();
        size = new int[n];
        Arrays.fill(size, 1);
        groups = n;
    }
    int find(int x) {
        while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
        return x;
    }
    boolean union(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;                     // already together
        if (size[a] < size[b]) { int t = a; a = b; b = t; }
        parent[b] = a; size[a] += size[b]; groups--;
        return true;
    }
}
```

Both tricks together give O(α(n)) per call. α is the inverse Ackermann function: below 5 for every number that fits into the universe.

## Problems that hide it
- **Merge accounts:** same e-mail means same person. Join by e-mail, then collect by root.
- **Islands that appear one by one:** number of groups after every step.
- **Equations** `a == b`, `b != c`: first all equal ones, then check the others.
- **Ratios** `a / b = 2`: weighted union-find, the edge to the parent stores the factor.
- **Swim in rising water, minimum bottleneck path:** sort the edges and join until start and goal are together.

## BFS or union-find?
All edges known, one question: BFS, simpler. Edges come one after another with questions in between: union-find. Edges get deleted: go backwards in time, or use much harder dynamic structures.

## Interview questions
Q: Kruskal or Prim?
A: Kruskal sorts the edges, good for sparse graphs and when edges are already a list. Prim grows from one node with a heap, good for dense graphs or when edges are calculated on the fly, like distances between points.
Q: Entity resolution over 500 million customer records on many machines?
A: Local union-find per part, then joining the parts step by step. In Spark this is "connected components" with small-star and large-star rounds. The real danger is one wrong link, like a shared e-mail `info@...`, that joins thousands of people. So I limit the group size and check strange groups.
Q: Can you undo the last union?
A: Yes, without path compression, only union by size, and a stack with the changes. Then find is O(log n). This is used for offline questions with deleted edges.

## Remember
`find` with halving, `union` by size, count the groups. Join only. Backwards for deletes.

# dynamic-programming | Dynamic Programming
> Say the state in one sentence. If you can do this, the formula and the code are easy.

## Edit distance
@anim 1

## The method
1. **State:** "dp[i][j] is the price for the first i letters of a into the first j of b."
2. **Last decision:** what can be the last step? Replace, delete, insert.
3. **Start values** and the **order** of the loops.
4. **Memory:** which old rows do I still need?
5. **Way back**, if the steps are asked and not only the price.

## The families
| Family | State | Examples |
|---|---|---|
| Line | `dp[i]` | House robber, decode ways |
| Two texts | `dp[i][j]` | LCS, edit distance, regex |
| Knapsack | `dp[capacity]` | Coin change, partition sum |
| Interval | `dp[l][r]` | Matrix chain, burst balloons |
| Bit mask | `dp[set]` or `dp[set][last]` | Travelling salesman, n ≤ 20 |
| Tree | Per node, 2 values | House robber III |
| Digits | position, tight, sum | Count numbers with a rule |

```java Knapsack: the loop direction is the whole difference
// every item ONCE: from high to low, so dp[c - w] is still from the row before
for (Item it : items) for (int c = cap; c >= it.w(); c--) dp[c] = max(dp[c], dp[c - it.w()] + it.v());

// items UNLIMITED (coins): from low to high
for (int coin : coins) for (int c = coin; c <= cap; c++) ways[c] += ways[c - coin];
```

Coins in the outer loop count **combinations**. Amounts in the outer loop count **orders** (1+2 and 2+1 are two).

## Faster than n²
**Longest increasing subsequence** in O(n log n): `tail[k]` is the smallest end of a row with length k + 1. Binary search for each number. The array `tail` is **not** the subsequence itself, only its length is right.

## In production
`git diff` (Myers is a shortest path in the edit graph), spelling correction, DNA alignment, join order in SQL planners (Postgres uses DP below 12 tables, then a genetic search), text justification.

## Interview questions
Q: Top-down or bottom-up?
A: Top-down is faster to write and visits only the needed states. Bottom-up has no stack problem and allows less memory. In the interview I start top-down and explain how I would turn it around.
Q: Knapsack with a capacity of 10^9?
A: The table is too big. "O(n·W)" is only pseudo-polynomial. If the values are small, I turn the table: smallest weight for each value. With n ≤ 40, meet in the middle.
Q: How do you see that greedy is not enough?
A: I search a small counterexample: coins 1, 3, 4 and the sum 6. If the choice now changes what is possible later, I need DP.

## Remember
State in one sentence, last decision, order, memory. Loop direction decides once or unlimited.

# greedy | Greedy
> Greedy code is short. The work is the proof. Without a proof, or a counterexample search, it is guessing.

## Sweep line for overlaps
@anim 1

## How to prove it
- **Exchange:** take any best solution. Change its first choice into the greedy one. It does not get worse. So a best solution with the greedy choice exists. Repeat.
- **Lower bound** (as in the rooms): show that nobody can do better than x, and that greedy reaches x.
- **Stays ahead:** after every step, greedy is at least as far as any other solution.

## Which key to sort by?
| Problem | Sort by |
|---|---|
| Most meetings in one room | **End** |
| How many rooms | Events, or start plus a heap of ends |
| Merge intervals | Start |
| Fewest arrows, points in intervals | End |
| Jobs with deadline and profit | Profit down, latest free slot |
| Smallest maximum delay | Deadline |
| Order of tasks for the smallest total waiting | Shortest first |
| Largest number from parts | Compare `a+b` with `b+a` |

## Gas station, jump game: one pass
**Jump game:** remember the farthest reachable place. **Gas station:** if the tank goes below zero at i, no start from the old start up to i works. So start again at i + 1. This is the proof, say it.

## In production
- **Huffman** codes in gzip, Dijkstra, Prim, Kruskal.
- **Kubernetes scheduler:** scores nodes and takes the best for this pod now, not a global optimum. That is why a "descheduler" exists.
- **Bin packing** (first fit decreasing) is at most about 22% worse than the best. Often a simple greedy with a known limit is better than an exact solver.
- **Cache eviction:** the best rule (Belady: remove what is needed last) needs the future. All real rules guess it.

## Interview questions
Q: Weighted intervals: each meeting has a value. Still greedy?
A: No. A long meeting can be worth more than two short ones. Sort by the end and use DP: `dp[i] = max(dp[i-1], value + dp[last one that ends before i])`, with binary search, O(n log n).
Q: Calendar with 10 million bookings: is this time free?
A: Not a full sweep. A `TreeMap` with start as key and two neighbour checks, or in Postgres an exclusion constraint with a GiST index on a time range: `EXCLUDE USING gist (room WITH =, during WITH &&)`. Then the database makes double bookings impossible.
Q: Task scheduler with a cooldown n: what is the idea?
A: The most frequent task makes the frame: `(max - 1) * (n + 1) + numberOfTasksWithMax`. The answer is the maximum of this and the number of tasks. No simulation is needed.

## Remember
Exchange argument or lower bound. Sort by the end for "most", events for "how many at once". Values mean DP.
