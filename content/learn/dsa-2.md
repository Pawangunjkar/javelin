# heaps | Heaps & Priority Queue
> A heap always gives you the smallest (or biggest) item immediately, even when items come and go all the time.

## Think of it like this
In a hospital emergency room, the person with the most serious problem is next, not the one who came first. New patients come all the time, but the staff always know who is next.

@anim 1

## How it works
A heap is a complete binary tree: every row is full, only the last row may have free places on the right. So it fits into a simple array without pointers:

- children of index `i`: `2i + 1` and `2i + 2`
- parent of index `i`: `(i - 1) / 2`

| Operation | Time |
|---|---|
| `peek()`: look at the smallest | O(1) |
| `offer()`: add | O(log n) |
| `poll()`: take the smallest | O(log n) |
| Build a heap from n items | O(n) |

A heap is **not** completely sorted. It only promises that the top is the smallest.

## In Java
```java PriorityQueue
PriorityQueue<Integer> min = new PriorityQueue<>();                      // smallest first
PriorityQueue<Integer> max = new PriorityQueue<>(Comparator.reverseOrder()); // biggest first
PriorityQueue<Task> tasks = new PriorityQueue<>(Comparator.comparingInt(Task::priority));
```

## The most important pattern: top K
"Find the 10 biggest numbers of a billion." Do not sort everything. Keep a **min-heap with only K items**. When it gets too big, throw away the smallest.

```java K biggest numbers
List<Integer> topK(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();   // min-heap!
    for (int n : nums) {
        heap.offer(n);
        if (heap.size() > k) heap.poll();                  // the smallest goes out
    }
    return new ArrayList<>(heap);
}
```

Time O(n log k), memory only O(k). Why a **min**-heap for the **biggest**? Because we must quickly find the weakest of our winners.

## Common mistakes
- Printing or looping over a `PriorityQueue` and expecting a sorted order. Only repeated `poll()` gives a sorted order.
- Changing the priority of an object that is already inside. The heap does not notice. Remove it and add it again.

## Interview questions
Q: What is the difference between a heap and a binary search tree?
A: A heap only guarantees that the parent is smaller than its children, so the minimum is on top. A search tree is completely ordered from left to right, so it can search any value in O(log n) if it is balanced.
Q: How do you find the k-th largest element?
A: With a min-heap of size k. After all numbers, the top of the heap is the k-th largest. O(n log k) time.
Q: How do you merge k sorted lists?
A: Put the first node of each list into a min-heap. Take the smallest, add it to the result, and put the next node of the same list into the heap. O(n log k).

## Remember
"Top K", "next smallest", "most important first" → PriorityQueue. For the K biggest use a min-heap.

# binary-trees | Binary Trees
> A tree where each node has at most two children: left and right.

## Think of it like this
A family tree upside down: one person on top, and below each person at most two children. Every child is the top of its own small tree. This is why recursion fits so well.

@anim 1

## Words you need
- **Root**: the node on top. **Leaf**: a node without children.
- **Height**: the longest way from the root down to a leaf.
- **Balanced**: left and right side have nearly the same height, everywhere.

## Four ways to visit all nodes
| Order | When is the node itself used? | Good for |
|---|---|---|
| Preorder | Before its children | Copy or save a tree |
| Inorder | Between left and right | Sorted output of a search tree |
| Postorder | After its children | Delete a tree, sizes of folders |
| Level order | Row by row, with a queue | Shortest depth, print each level |

```java All of them in Java
void inorder(Node n, List<Integer> out) {
    if (n == null) return;
    inorder(n.left, out);
    out.add(n.val);            // move this line up for preorder, down for postorder
    inorder(n.right, out);
}

List<List<Integer>> levels(Node root) {
    List<List<Integer>> out = new ArrayList<>();
    Queue<Node> queue = new ArrayDeque<>();
    if (root != null) queue.offer(root);
    while (!queue.isEmpty()) {
        List<Integer> level = new ArrayList<>();
        for (int i = queue.size(); i > 0; i--) {   // exactly one row
            Node n = queue.poll();
            level.add(n.val);
            if (n.left != null) queue.offer(n.left);
            if (n.right != null) queue.offer(n.right);
        }
        out.add(level);
    }
    return out;
}
```

## How to solve tree problems
Ask three questions:
1. What is the answer for an empty tree (`null`)? That is the base case.
2. What do I need to know from my left and right child?
3. How do I combine it with my own value?

```java Are two trees the same?
boolean same(Node a, Node b) {
    if (a == null || b == null) return a == b;
    return a.val == b.val && same(a.left, b.left) && same(a.right, b.right);
}
```

All these solutions visit every node once: O(n) time. The memory is O(height).

## Interview questions
Q: What is the difference between DFS and BFS in a tree?
A: DFS goes deep first and uses recursion or a stack. Preorder, inorder and postorder are DFS. BFS goes row by row and uses a queue.
Q: How do you check if a tree is balanced?
A: A recursive method returns the height of each side. If the heights differ by more than 1 somewhere, it returns −1 to say "not balanced". So each node is visited only once, O(n).
Q: What is the lowest common ancestor and how do you find it?
A: The deepest node that has both given nodes below it. I search in the left and in the right side. If both sides find something, the current node is the answer. Otherwise I pass up the side that found something.

## Remember
Every child is a small tree → recursion. Row by row → queue. Pre, in, post = where the node stands.

# binary-search-trees | Binary Search Trees
> A binary tree with one rule: smaller values are on the left, bigger values on the right.

## Think of it like this
It is binary search in the form of a tree. At each node you ask, "Smaller or bigger?" and you walk to one side. The other side is out.

@anim 1

## How fast is it?
| Operation | Balanced tree | Line (worst case) |
|---|---|---|
| Search, insert, delete | O(log n) | O(n) |

If you insert values that are already sorted, a simple tree becomes a line. **Self-balancing** trees turn small parts around (rotations) to stay flat. In Java, `TreeMap` and `TreeSet` use a red-black tree.

## Deleting a node: three cases
1. **No child**: just remove it.
2. **One child**: the child takes its place.
3. **Two children**: replace the value with the smallest value of the right side (the next bigger one), then delete that one.

## The famous check: is it a valid search tree?
It is **not** enough to compare each node with its two children. A value deep in the left side could still be bigger than the root. So give each node a minimum and a maximum:

```java Valid BST
boolean valid(Node n, long min, long max) {
    if (n == null) return true;
    if (n.val <= min || n.val >= max) return false;
    return valid(n.left, min, n.val) && valid(n.right, n.val, max);
}
// start: valid(root, Long.MIN_VALUE, Long.MAX_VALUE)
```

## TreeMap: the useful one
```java Sorted keys and neighbours
TreeMap<Integer, String> events = new TreeMap<>();
events.put(900, "Breakfast"); events.put(1300, "Lunch");
events.floorKey(1000);      // 900:  last event before 10:00
events.ceilingKey(1000);    // 1300: next event after 10:00
```

A HashMap cannot do this. Use a TreeMap if you need order, ranges or neighbours.

## Interview questions
Q: What is a binary search tree?
A: A binary tree where all values on the left of a node are smaller and all values on the right are bigger. If it is balanced, search, insert and delete take O(log n).
Q: How do you find the k-th smallest value in a BST?
A: With an inorder walk, because it visits the values in sorted order. I count and stop at the k-th node.
Q: HashMap or TreeMap?
A: HashMap for the fastest access, O(1) on average, without order. TreeMap when I need sorted keys, ranges or the next smaller or bigger key, with O(log n).

## Remember
Left smaller, right bigger. Inorder = sorted. Keep it balanced, or it becomes a line.

# tries | Tries (Prefix Trees)
> A tree of letters where words with the same beginning share the same path.

## Think of it like this
The search field of your phone. You type "ja" and it shows "java", "jam", "january". It does not check all words. It walks to j → a and shows what is below.

@anim 1

## How it works
Each node has up to 26 children, one for each letter, and a mark "a word ends here". Without this mark you could not know whether "car" is a word, or only the beginning of "card".

```java A small trie
class Trie {
    private static class Node {
        Node[] next = new Node[26];
        boolean end;
    }
    private final Node root = new Node();

    void insert(String word) {
        Node n = root;
        for (char c : word.toCharArray()) {
            if (n.next[c - 'a'] == null) n.next[c - 'a'] = new Node();
            n = n.next[c - 'a'];
        }
        n.end = true;
    }
    boolean search(String word)     { Node n = walk(word); return n != null && n.end; }
    boolean startsWith(String part) { return walk(part) != null; }

    private Node walk(String s) {
        Node n = root;
        for (char c : s.toCharArray()) {
            n = n.next[c - 'a'];
            if (n == null) return null;
        }
        return n;
    }
}
```

## Trie or HashSet?
| | HashSet | Trie |
|---|---|---|
| Is this word there? | Fast | Fast |
| Which words start with "ca"? | Must check all words | Walk 2 steps, then collect |
| Memory | Less | More: many nodes with empty places |

## Where it is used
Autocomplete, spell checking, IP routing (longest matching prefix), and word games like Boggle.

## Common mistakes
- Returning `true` in `search` when the path exists, but no word ends there. "ca" is not a word.
- Forgetting other characters. With `next[26]`, only a–z works. For all characters use a `Map<Character, Node>`.

## Interview questions
Q: What is a trie and when is it better than a HashMap?
A: A tree where each edge is a letter. It is better when I need prefixes, for example autocomplete. A HashMap can only find complete keys.
Q: What is the time complexity of insert and search?
A: O(L), where L is the length of the word. It does not depend on the number of stored words.
Q: How would you build autocomplete with the best 5 suggestions?
A: Walk to the node of the prefix. To be fast, I store the top 5 words directly in each node and update them when the word popularity changes, instead of searching the complete part below each time.

## Remember
Prefix questions → trie. Time depends on the word length only. Mark the end of a word.

# graphs-bfs-dfs | Graphs: BFS & DFS
> A graph is a set of points and connections. BFS explores it ring by ring, DFS follows one path to its end.

## Think of it like this
**BFS**: a stone falls into water, and the waves go out in rings. **DFS**: you explore a cave, follow one tunnel to the end, and come back to the last crossing.

@anim 1

@anim 2

## How to store a graph
Usually as an **adjacency list**: for each point, a list of its neighbours.

```java Build the graph and run BFS
Map<Integer, List<Integer>> graph = new HashMap<>();
for (int[] e : edges) {
    graph.computeIfAbsent(e[0], k -> new ArrayList<>()).add(e[1]);
    graph.computeIfAbsent(e[1], k -> new ArrayList<>()).add(e[0]);  // both directions
}

int shortest(int start, int goal) {
    Queue<Integer> queue = new ArrayDeque<>(List.of(start));
    Map<Integer, Integer> dist = new HashMap<>(Map.of(start, 0));
    while (!queue.isEmpty()) {
        int cur = queue.poll();
        if (cur == goal) return dist.get(cur);
        for (int next : graph.getOrDefault(cur, List.of())) {
            if (dist.containsKey(next)) continue;      // already seen
            dist.put(next, dist.get(cur) + 1);
            queue.offer(next);
        }
    }
    return -1;
}
```

## Which one do I take?
| Question | Take |
|---|---|
| Shortest way, all steps cost the same | **BFS** |
| Is there any way at all? | Both |
| Count islands or groups | Both, DFS is shorter |
| Is there a cycle? Which order? | DFS |
| Try all paths | DFS (backtracking) |

Both visit each point and each connection once: O(V + E).

## A grid is a graph too
"Number of islands": each cell is a point, and its neighbours are up, down, left and right.

```java Number of islands
int islands(char[][] g) {
    int count = 0;
    for (int r = 0; r < g.length; r++)
        for (int c = 0; c < g[0].length; c++)
            if (g[r][c] == '1') { count++; sink(g, r, c); }
    return count;
}
void sink(char[][] g, int r, int c) {
    if (r < 0 || c < 0 || r == g.length || c == g[0].length || g[r][c] != '1') return;
    g[r][c] = '0';                       // visited
    sink(g, r + 1, c); sink(g, r - 1, c); sink(g, r, c + 1); sink(g, r, c - 1);
}
```

## Common mistakes
- No "visited" mark: with a cycle the program runs forever.
- In BFS, marking a node when you take it **out** of the queue. Mark it when you put it **in**, or it goes in several times.

## Interview questions
Q: When do you use BFS and when DFS?
A: BFS for the shortest path in a graph without weights and for level problems. DFS for exploring everything, for cycles, for topological order and for backtracking.
Q: Why does BFS find the shortest path?
A: It visits all nodes with distance 1, then all with distance 2, and so on. So the first time it reaches a node, it used the fewest steps.
Q: What is the time and space complexity?
A: O(V + E) time for both. The space is O(V): the queue for BFS, the call stack for DFS, plus the visited set.

## Remember
BFS = queue = shortest steps. DFS = stack or recursion = go deep. Always mark visited.

# topological-sort | Topological Sort
> Put tasks in an order so that each task comes after everything it depends on.

## Think of it like this
Getting dressed: socks before shoes, shirt before jacket. There are several correct orders, but never shoes before socks.

@anim 1

## How it works (Kahn's algorithm)
1. For each task, count how many others it waits for (the **in-degree**).
2. Put all tasks with 0 into a queue.
3. Take one, add it to the result, and subtract 1 from every task that waited for it.
4. If a task reaches 0, put it into the queue.
5. If the result has fewer tasks than expected, there is a **cycle**, and no order exists.

```java Course schedule
int[] order(int n, int[][] needs) {              // needs: [course, before]
    List<List<Integer>> next = new ArrayList<>();
    for (int i = 0; i < n; i++) next.add(new ArrayList<>());
    int[] waits = new int[n];
    for (int[] p : needs) { next.get(p[1]).add(p[0]); waits[p[0]]++; }

    Queue<Integer> ready = new ArrayDeque<>();
    for (int i = 0; i < n; i++) if (waits[i] == 0) ready.offer(i);

    int[] result = new int[n];
    int k = 0;
    while (!ready.isEmpty()) {
        int cur = ready.poll();
        result[k++] = cur;
        for (int c : next.get(cur)) if (--waits[c] == 0) ready.offer(c);
    }
    return k == n ? result : new int[0];         // empty = there is a cycle
}
```

Time: O(V + E).

## Where it is used
- Maven and Gradle: build module A before module B.
- Spring: create beans in the right order. "Circular dependency" is exactly the cycle case.
- Spreadsheets: calculate the cells in the right order.
- Database migrations with foreign keys.

## Common mistakes
- Turning the arrow around. Write down the meaning first: "before → after".
- Forgetting the cycle check at the end.

## Interview questions
Q: What is a topological sort and when does it exist?
A: An order of the nodes of a directed graph where each edge goes from an earlier to a later node. It exists only if the graph has no cycle (a DAG).
Q: How do you detect a cycle with Kahn's algorithm?
A: Nodes in a cycle wait for each other, so their in-degree never becomes 0. If the result contains fewer nodes than the graph, there is a cycle.
Q: Is the topological order unique?
A: Usually not. If several tasks are ready at the same time, any of them can be next. With a priority queue instead of a queue, you get, for example, the alphabetically smallest order.

## Remember
"Must be done before" → topological sort. Start with tasks that wait for nothing. Something left over = cycle.

# dijkstra | Dijkstra's Shortest Path
> Find the cheapest way from one point to all others, when each connection has its own cost.

## Think of it like this
A navigation app. The way with the fewest streets is not always the fastest. It always continues from the place that it can reach **earliest**, and it improves its times when it finds a better way.

@anim 1

## How it works
1. The start has distance 0, all others infinity.
2. Take the open point with the **smallest** distance. Now its distance is final.
3. For each neighbour: is "my distance + the cost of this way" smaller than its known distance? Then update it. This is called **relaxing** the edge.
4. Repeat until all points are final.

A **priority queue** gives us the smallest distance quickly.

```java Dijkstra with a PriorityQueue
int[] dijkstra(List<List<int[]>> graph, int start) {      // int[]{neighbour, cost}
    int[] dist = new int[graph.size()];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[start] = 0;
    PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(x -> x[1]));
    pq.offer(new int[]{start, 0});
    while (!pq.isEmpty()) {
        int[] top = pq.poll();
        int cur = top[0];
        if (top[1] > dist[cur]) continue;                 // old entry, skip it
        for (int[] e : graph.get(cur)) {
            int next = dist[cur] + e[1];
            if (next < dist[e[0]]) {
                dist[e[0]] = next;
                pq.offer(new int[]{e[0], next});
            }
        }
    }
    return dist;
}
```

Time: O((V + E) log V).

## Why no negative costs?
Dijkstra says "the smallest open distance is final". This is only true if every further step makes the way longer. With a negative cost, a later way could be cheaper, and the result is wrong. Then use **Bellman-Ford**, O(V × E).

## Which algorithm?
| Situation | Algorithm |
|---|---|
| All steps cost the same | BFS |
| Different costs, none negative | Dijkstra |
| Negative costs | Bellman-Ford |
| One goal, and you know the rough direction | A* |

## Interview questions
Q: How does Dijkstra's algorithm work?
A: It is a greedy algorithm. It always takes the open node with the smallest known distance, makes it final, and updates its neighbours if the way through this node is cheaper. A priority queue finds the smallest node.
Q: Why does it fail with negative weights?
A: It never changes a node that is final. A negative edge found later could make that node cheaper, but Dijkstra would not look at it again.
Q: How do you get the path itself, and not only the distance?
A: I store for each node where I came from (a parent array). At the end I walk back from the goal to the start and turn the list around.

## Remember
BFS with costs = Dijkstra = priority queue. Always the nearest open point next. No negative costs.

# union-find | Union-Find (Disjoint Set)
> A very fast way to answer "Are these two in the same group?" while groups are being joined.

## Think of it like this
Every group of friends has a boss. To know if two people are in the same group, ask both, "Who is your boss?" When two groups join, one boss accepts the other as the new boss.

@anim 1

## How it works
Each item has a parent. The one at the top is the root (the boss).
- `find(x)`: walk up to the root.
- `union(a, b)`: connect the root of a with the root of b.

Two tricks make it extremely fast:
1. **Path compression**: during `find`, point everybody on the way directly to the root.
2. **Union by size**: the smaller group goes under the bigger group, so the tree stays flat.

```java Union-Find
class UnionFind {
    private final int[] parent, size;
    int groups;

    UnionFind(int n) {
        parent = new int[n]; size = new int[n]; groups = n;
        for (int i = 0; i < n; i++) { parent[i] = i; size[i] = 1; }
    }
    int find(int x) {
        if (parent[x] != x) parent[x] = find(parent[x]);   // path compression
        return parent[x];
    }
    boolean union(int a, int b) {
        int ra = find(a), rb = find(b);
        if (ra == rb) return false;                        // already together
        if (size[ra] < size[rb]) { int t = ra; ra = rb; rb = t; }
        parent[rb] = ra;                                   // small under big
        size[ra] += size[rb];
        groups--;
        return true;
    }
}
```

## Where it is used
- **Is there a cycle** in an undirected graph? If `union` returns false, this edge closes a circle.
- **Kruskal's algorithm**: connect all cities with the cheapest cables.
- **Number of groups** in a network, or merging accounts of the same person.

## Union-Find or DFS?
If the graph is fixed, DFS is simple and good. If connections are **added one after another** and you ask in between, Union-Find is much better, because DFS would start again each time.

## Common mistakes
- Connecting `a` and `b` directly instead of their **roots**.
- Trying to remove a connection. Union-Find cannot split groups.

## Interview questions
Q: What is Union-Find?
A: A data structure for separate groups. find returns the representative of a group, union joins two groups. With path compression and union by size, both are almost O(1).
Q: How do you find a cycle in an undirected graph with it?
A: For each edge, I check if both ends have the same root. If yes, they are already connected, so this edge makes a cycle. If not, I join them.
Q: What is the exact time complexity?
A: O(α(n)) per operation on average. α is the inverse Ackermann function. For any realistic n it is less than 5, so we treat it as constant.

## Remember
Same boss = same group. Connect the roots, not the items. Compress the path.

# dynamic-programming | Dynamic Programming
> Solve small problems first, save the answers, and use them to build the answer of the big problem.

## Think of it like this
"What is 1+1+1+1+1+1+1?" You count: 7. "And one more +1?" You say 8 immediately. You did not count again, because you **remembered** the 7.

@anim 1

## When does it work?
1. **Repeated small problems**: the same question comes again and again.
2. **The best big answer is built from the best small answers**.

## How to find a solution: 4 steps
1. **State**: say in one sentence what `dp[i]` means. This is the most important step. Example: "dp[x] = fewest coins for the amount x".
2. **Rule**: how do I get `dp[i]` from smaller ones? Think about the **last** choice.
3. **Start**: what do I know without any work? `dp[0] = 0`.
4. **Order**: calculate the small ones first.

## Two styles
```java Climbing stairs: 1 or 2 steps at a time
// top-down: recursion + memory (memoization)
int climb(int n, Integer[] memo) {
    if (n <= 2) return n;
    if (memo[n] != null) return memo[n];
    return memo[n] = climb(n - 1, memo) + climb(n - 2, memo);
}

// bottom-up: a loop; only the last two values are needed
int climb(int n) {
    int a = 1, b = 1;
    for (int i = 2; i <= n; i++) { int next = a + b; a = b; b = next; }
    return b;
}
```

Start with recursion, because it is easier to think about. Then add the memory. Then, if needed, turn it into a loop.

## The usual families
| Family | Example | State |
|---|---|---|
| One line | House robber, stairs | `dp[i]` = best for the first i |
| Knapsack | Coins, equal sum | `dp[amount]` |
| Two texts | Longest common subsequence, edit distance | `dp[i][j]` = first i and first j letters |
| Grid | Number of paths | `dp[row][col]` |

## Common mistakes
- Starting with code. First write the sentence for `dp[i]`.
- `dp` too small: for the amount n you need `n + 1` places.
- Using `Integer.MAX_VALUE` as infinity and adding 1: it becomes negative.

## Interview questions
Q: What is dynamic programming?
A: A technique for problems with overlapping subproblems. Each subproblem is solved once and saved. This often turns exponential time into polynomial time.
Q: What is the difference between memoization and tabulation?
A: Memoization is top-down: recursion plus a cache, and it calculates only what is needed. Tabulation is bottom-up: a loop fills a table, there is no recursion depth problem, and the memory can often be reduced.
Q: How do you see that a problem is a DP problem?
A: It asks for the best value, the number of ways, or if something is possible, and at each step I have choices. If plain recursion solves the same subproblem many times, DP helps.

## Remember
Say what `dp[i]` means. Think about the last choice. Solve each small problem only once.

# greedy | Greedy
> Always take the choice that looks best right now, and never go back.

## Think of it like this
You pay 80 rupees with as few notes as possible: first the 50, then the 20, then the 10. You always take the biggest that fits. With our normal money this works. With strange coins it can fail.

@anim 1

## When is greedy correct?
Greedy is fast and short, but it is **not always right**. In the lesson on dynamic programming, the coins were 1, 3 and 4, and the amount was 6:
- Greedy: 4 + 1 + 1 = **3 coins**.
- Best: 3 + 3 = **2 coins**.

So you must show that the local best choice never destroys the best total. For meetings: the one that ends first leaves the most free time. If any best plan starts with another meeting, we can replace that meeting with ours, and the plan is still valid. This is called an **exchange argument**.

## Typical greedy problems
| Problem | Sort by, or take |
|---|---|
| Most meetings in one room | Earliest end |
| Merge overlapping times | Earliest start |
| Fewest rooms | Start and end times separately |
| Jump game | Keep the furthest place you can reach |
| Huffman coding | The two rarest letters (heap) |

```java Jump game: can I reach the last index?
boolean canJump(int[] jumps) {
    int reach = 0;
    for (int i = 0; i < jumps.length; i++) {
        if (i > reach) return false;             // I never get here
        reach = Math.max(reach, i + jumps[i]);
    }
    return true;
}
```

```java Merge overlapping times
int[][] merge(int[][] times) {
    Arrays.sort(times, Comparator.comparingInt(t -> t[0]));
    List<int[]> out = new ArrayList<>();
    for (int[] t : times) {
        if (out.isEmpty() || out.getLast()[1] < t[0]) out.add(t.clone());
        else out.getLast()[1] = Math.max(out.getLast()[1], t[1]);
    }
    return out.toArray(new int[0][]);
}
```

## Greedy or DP?
Try to find a **counterexample** with small numbers. If you find one, greedy is wrong, so use DP. If you cannot find one, look for a short reason why it is right.

## Interview questions
Q: What is a greedy algorithm?
A: An algorithm that takes the best local choice at each step and never changes it. It is only correct if local best choices lead to the best total result.
Q: Why sort meetings by end time and not by start time or length?
A: A meeting that starts first can be very long and block everything. A short meeting can lie between two others and block both. The one that ends first always leaves the most time.
Q: What is the difference between greedy and dynamic programming?
A: Greedy makes one choice and moves on. DP looks at all choices and combines saved results. DP is slower, but it is also correct when the best local choice is wrong.

## Remember
Best now, never look back. Often: sort first, then one loop. Search for a counterexample before you trust it.
