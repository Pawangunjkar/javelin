# arrays | Arrays
> An array stores items next to each other in memory, so reading any item by its index is instant.

## Think of it like this
A row of lockers with numbers. "Open locker 57" is fast, you walk directly there. But if you want to put a new locker between 3 and 4, all lockers after it must move.

@anim 1

## How it works
All items have the same size and stand in one block. So the computer can calculate where item `i` is: **start address + i × size**. It needs no search.

| Operation | Time | Why |
|---|---|---|
| Read or write `a[i]` | O(1) | Calculate the address and jump |
| Search a value | O(n) | Look at each item |
| Insert or delete in the middle | O(n) | The other items must move |
| Add at the end (`ArrayList`) | O(1) average | Usually there is free space |

## Array and ArrayList
`int[]` has a fixed length. `ArrayList` is an array inside an object that can grow. When it is full, it creates a new array about 1.5 times bigger and copies everything. This copy is O(n), but it happens so rarely that the **average** add is O(1). This is called *amortized* O(1).

```java The basics
int[] a = {10, 20, 30, 40, 50};
int third = a[2];                       // 30, O(1)

List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
list.add(40);                           // at the end: fast
list.add(1, 15);                        // in the middle: moves 20, 30, 40
```

## An interview classic: move zeros to the end
Keep the order of the other numbers and use no extra array. The trick is one pointer that remembers the next free place.

```java One pass, no extra memory
void moveZeroes(int[] a) {
    int free = 0;                       // next place for a non-zero number
    for (int i = 0; i < a.length; i++) {
        if (a[i] != 0) {
            int t = a[free]; a[free] = a[i]; a[i] = t;
            free++;
        }
    }
}
```

## Common mistakes
- Going to `i <= a.length`. The last index is `length - 1`, so you get an `ArrayIndexOutOfBoundsException`.
- Removing items from an `ArrayList` in a normal for loop. The indexes change while you loop. Use `removeIf` or an iterator.

## Interview questions
Q: Why is array access O(1)?
A: The items are in one continuous block and have the same size. The address of item i is start + i × size, so there is no search.
Q: What is the difference between ArrayList and LinkedList?
A: ArrayList is backed by an array: fast access by index, slow insert in the middle. LinkedList has nodes with pointers: slow access by index, fast insert only if you already have the position. In practice ArrayList is almost always faster, because its memory is continuous and works well with the CPU cache.
Q: What does amortized O(1) mean for ArrayList.add?
A: Most adds just write into free space. Sometimes the array is full and everything is copied. Spread over all adds, the average cost per add stays constant.

## Remember
Index = instant. Middle insert = everything moves. ArrayList grows by copying.

# strings | Strings
> A Java String can never change. Every "change" creates a new String.

## Think of it like this
A String is a printed page. You cannot edit the ink. If you want to add one word, you must print a new page. A `StringBuilder` is a whiteboard: write, delete, add, all on the same board.

@anim 1

## Why are Strings immutable?
- **Safe**: a file name or a password check cannot be changed by other code after the check.
- **Shared**: many variables can point to the same text. This is the **String pool**.
- **Good keys**: the hash code never changes, so Strings work well in a HashMap.
- **Thread-safe**: nobody can change it, so all threads can read it.

## == and equals
```java The classic trap
String a = "hi";
String b = "hi";
String c = new String("hi");

a == b;         // true:  same object in the pool
a == c;         // false: c is a different object
a.equals(c);    // true:  same letters  ← always use this
```

`==` asks "is it the same object?". `equals` asks "is it the same text?".

## Building long text
```java Slow and fast
// slow: O(n²), a new String in every round
String s = "";
for (String word : words) s += word;

// fast: O(n)
StringBuilder sb = new StringBuilder();
for (String word : words) sb.append(word);
String result = sb.toString();
```

## Typical interview patterns
| Task | Idea |
|---|---|
| Palindrome | Two pointers, from the outside to the middle |
| Anagram | Count letters in an `int[26]` |
| First unique letter | Count first, then look a second time |
| Longest part without repeats | Sliding window |

```java Are two words anagrams?
boolean isAnagram(String a, String b) {
    if (a.length() != b.length()) return false;
    int[] count = new int[26];
    for (int i = 0; i < a.length(); i++) {
        count[a.charAt(i) - 'a']++;     // plus for the first word
        count[b.charAt(i) - 'a']--;     // minus for the second
    }
    for (int c : count) if (c != 0) return false;
    return true;
}
```

## Interview questions
Q: Why is String immutable in Java?
A: For security, for sharing in the String pool, for safe use in many threads, and because the hash code can be cached, which makes Strings good keys in a HashMap.
Q: What is the difference between String, StringBuilder and StringBuffer?
A: String cannot change. StringBuilder can change and is fast, but it is not thread-safe. StringBuffer is the same idea with synchronized methods, so it is slower and rarely needed.
Q: How many objects does new String("hi") create?
A: Up to two: the literal "hi" in the pool, if it is not there yet, and a new object on the heap because of the word new.

## Remember
Text comparison = `equals`. Many additions in a loop = `StringBuilder`.

# hashing | Hashing
> A hash function turns a key into a number, and this number tells you directly where the value is.

## Think of it like this
In a wardrobe at the theatre, your ticket number tells the person exactly which hook has your coat. They do not look at all coats.

@anim 1

## How it works
1. `key.hashCode()` gives a number.
2. The number is turned into a bucket index (in the animation: `% 5`).
3. The pair is stored in this bucket.
4. If two keys land in the same bucket, that is a **collision**. Both stay there in a small list, and `equals` finds the right one.

In Java, a bucket list with 8 or more entries becomes a red-black tree (when the table has at least 64 buckets). Then even a bad bucket needs only O(log n).

When the map is 75% full (the **load factor**), it doubles the number of buckets and moves the entries. So buckets stay short.

| Operation | Average | Worst case |
|---|---|---|
| put, get, remove | O(1) | O(n), or O(log n) with tree buckets |

## The golden rule: equals and hashCode together
If two objects are `equals`, they **must** have the same `hashCode`. Otherwise you put a value into bucket 3 and later search in bucket 7. The value is there, but you never find it. A `record` creates both methods correctly for you.

## The most useful trick in interviews
"Did I see this before?" With a HashMap, this question costs O(1). It turns many O(n²) solutions into O(n).

@anim 2

## When to use what
- `HashMap`: no order, fastest.
- `LinkedHashMap`: keeps the insert order. Good for an LRU cache.
- `TreeMap`: sorted keys, O(log n).
- `HashSet`: only "is it there?", no values.

## Common mistakes
- Using a mutable object as a key and changing it later. Its hash changes, and the entry is lost.
- Overriding `equals` but not `hashCode`.

## Interview questions
Q: How does a HashMap work inside?
A: It has an array of buckets. The hash code of the key gives the bucket index. Collisions are kept in a list inside the bucket, or in a tree when the list gets long. When the map is 75% full, it doubles its size and spreads the entries again.
Q: What happens if two keys have the same hashCode?
A: They go into the same bucket. Then the map uses equals to see if it is the same key. If yes, the value is replaced. If not, both entries stay in the bucket.
Q: Why must equal objects have the same hash code?
A: Because the map first uses the hash code to choose the bucket. If the hash is different, it looks in the wrong bucket and never calls equals.

## Remember
Hash → bucket → equals. "Did I see this before?" → HashMap or HashSet.

# two-pointers | Two Pointers
> Use two indexes that move towards each other (or in the same direction) and solve in one pass what looks like two loops.

## Think of it like this
You search two people whose heights together are 340 cm. All people stand sorted by height. You start with the shortest and the tallest. Too much together? Take somebody shorter on the right side. Too little? Take somebody taller on the left side.

@anim 1

## Why is it correct?
If `1 + 11` is too big, then 11 is too big even with the **smallest** number. So 11 can never be part of the answer, and we can forget it. Each step removes one number safely.

## Two kinds
| Kind | Movement | Examples |
|---|---|---|
| Opposite ends | left → … ← right | Pair sum, palindrome, container with most water |
| Same direction | slow →, fast → → | Remove duplicates, cycle in a linked list |

```java Same direction: remove duplicates from a sorted array
int removeDuplicates(int[] a) {
    if (a.length == 0) return 0;
    int slow = 0;                        // last unique number
    for (int fast = 1; fast < a.length; fast++) {
        if (a[fast] != a[slow]) a[++slow] = a[fast];
    }
    return slow + 1;                     // how many unique numbers
}
```

```java Opposite ends: palindrome
boolean isPalindrome(String s) {
    int left = 0, right = s.length() - 1;
    while (left < right)
        if (s.charAt(left++) != s.charAt(right--)) return false;
    return true;
}
```

## How to recognise it
- The array is **sorted** (or you may sort it).
- You need a **pair** or a **triple** with a condition.
- You must do it **in place**, without extra memory.

## Common mistakes
- Using the pair-sum version on an unsorted array. It gives wrong results. Sort first, or use a HashMap.
- `left <= right` instead of `left < right`: then one number can be used twice.

## Interview questions
Q: When do you use two pointers and when a HashMap for pair sum?
A: If the array is sorted, two pointers need no extra memory. If it is not sorted, or I need the original indexes, the HashMap solution with O(n) time and O(n) memory is better.
Q: What is the time complexity and why?
A: O(n). Together the two pointers move at most n steps, because they only move towards each other.
Q: How do you solve 3Sum?
A: Sort the array. Fix one number with a loop, and find the other two with two pointers in the rest. This is O(n²). I skip equal neighbours to avoid duplicate results.

## Remember
Sorted + pair = two pointers. Too small: left moves. Too big: right moves.

# sliding-window | Sliding Window
> Keep a window over a part of the array and move its edges, instead of checking every part from the beginning.

## Think of it like this
You look out of a train window. When the train moves, a new tree comes in on one side and an old tree goes out on the other side. You do not need to look at the complete landscape again.

@anim 1

## How it works
1. Move `right` one step, and take the new item into the window.
2. Is the rule broken? Move `left` until the window is fine again.
3. The window is valid now. Save the best result.

## Two kinds
**Fixed size**: the window always has k items. Add the new one, subtract the old one.

```java Biggest sum of k neighbours
int maxSum(int[] a, int k) {
    int sum = 0;
    for (int i = 0; i < k; i++) sum += a[i];
    int best = sum;
    for (int i = k; i < a.length; i++) {
        sum += a[i] - a[i - k];         // new one in, old one out
        best = Math.max(best, sum);
    }
    return best;
}
```

**Flexible size**: the window grows and shrinks, like in the animation.

## How to recognise it
The task contains words like **substring** or **subarray** (neighbours!), together with **longest**, **shortest**, **at most k**, or **sum of k**.

## Why O(n) and not O(n²)?
There may be a loop inside a loop, but `left` never goes back. Each item enters the window once and leaves it once. So there are at most 2n moves.

## Common mistakes
- Calculating the sum of the window again in each step. That is O(n × k).
- Using it for "sum equals k" with **negative** numbers. Then a bigger window does not mean a bigger sum. Use prefix sums with a HashMap.

## Interview questions
Q: What is the sliding window technique?
A: I keep a range with a left and a right edge. Right adds new items, left removes old ones when a rule is broken. So each item is handled at most twice, and the time is O(n).
Q: What is the difference between two pointers and sliding window?
A: A sliding window is a special two-pointer technique. Both pointers move in the same direction, and I care about everything between them.
Q: When does the sliding window not work?
A: When growing the window does not change the value in one clear direction, for example sums with negative numbers. Then I use prefix sums.

## Remember
Substring or subarray + longest or shortest = think of a window. Right grows, left repairs.

# binary-search | Binary Search
> In sorted data, look at the middle and throw away the half that cannot contain the answer.

## Think of it like this
"I think of a number between 1 and 100." You say 50. "Higher." Now you ask 75, not 51. After about 7 questions you know the number.

@anim 1

## How it works
Each look removes half: 1,000,000 → 500,000 → 250,000 → … After about 20 looks only one number is left. That is O(log n).

## Three details that make it correct
1. `while (lo <= hi)`: with `<` you would miss the last number.
2. `mid = lo + (hi - lo) / 2`: `(lo + hi) / 2` can be too big for an int with very large arrays.
3. `lo = mid + 1` and `hi = mid - 1`: without +1 and −1 the loop can run forever.

## First position
Often the question is not "is it there?" but "**where is the first one**?". Do not stop when you find it. Save it and look further left:

```java First index of target
int first(int[] a, int target) {
    int lo = 0, hi = a.length - 1, answer = -1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] >= target) {
            if (a[mid] == target) answer = mid;
            hi = mid - 1;               // maybe there is an earlier one
        } else {
            lo = mid + 1;
        }
    }
    return answer;
}
```

## Search in the answer
Binary search also works without an array. Example: "What is the smallest speed so that the ship arrives in time?" If speed 10 is enough, then 11 is also enough. The answers look like: no, no, no, **yes**, yes, yes. Binary search finds the first yes.

## Common mistakes
- Using it on unsorted data.
- Forgetting that `Arrays.binarySearch` returns a negative number if the value is not there, and any position if there are duplicates.

## Interview questions
Q: What is the time complexity of binary search and why?
A: O(log n), because each comparison removes half of the remaining items. For one million items that is about 20 comparisons.
Q: Why do we write lo + (hi - lo) / 2?
A: To avoid an integer overflow. For very large indexes, lo + hi can be bigger than the maximum int value and become negative.
Q: Can you use binary search on a linked list?
A: Not in a useful way. You cannot jump to the middle in O(1). You must walk there, so the advantage is lost.

## Remember
Sorted data, look at the middle, drop one half. Also for "smallest value that works".

# recursion | Recursion
> A method solves a problem by calling itself with a smaller version of the same problem.

## Think of it like this
You stand in a queue and want to know your position. You ask the person in front of you, "What is your position?" They ask the next one, and so on. The first person says "1". Then the answers come back, and each person adds 1.

@anim 1

## The two parts
1. **Base case**: the smallest problem. The answer is known, no more calls.
2. **Recursive step**: make the problem smaller and call yourself.

No base case, or a problem that does not get smaller → `StackOverflowError`.

## The secret: trust the call
Do not follow all calls in your head. Ask only: "If the call for the smaller problem gives the right answer, how do I build my answer from it?"

```java Depth of a tree
int depth(Node n) {
    if (n == null) return 0;                              // base case
    return 1 + Math.max(depth(n.left), depth(n.right));   // trust both calls
}
```

## Be careful with repeated work
```java Fibonacci: slow and fast
int fib(int n) {                       // O(2^n): fib(3) is calculated again and again
    return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

long fib(int n, long[] memo) {         // O(n): each value only once
    if (n < 2) return n;
    if (memo[n] != 0) return memo[n];
    return memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
}
```

## Recursion or loop?
| Recursion | Loop |
|---|---|
| Short and clear for trees, graphs, backtracking | Better for simple counting |
| Uses stack memory for each open call | No extra stack |
| Very deep calls (about 10,000+) can crash | No limit |

Java does **not** optimise tail recursion. A deep recursion stays deep.

## Interview questions
Q: What are the parts of a recursive method?
A: A base case that stops, and a recursive step that calls the method with a smaller problem and uses its result.
Q: What is the space complexity of factorial(n) with recursion?
A: O(n), because n calls are open on the stack at the same time. A loop needs only O(1).
Q: How do you avoid a StackOverflowError for very deep problems?
A: I write it as a loop with my own stack, for example an ArrayDeque on the heap, which can be much bigger than the call stack.

## Remember
Base case first. Make it smaller. Trust the call.

# backtracking | Backtracking
> Try a choice, go on, and if you are done or stuck, undo the choice and try the next one.

## Think of it like this
You are in a maze. You take a way. If it ends at a wall, you go back to the last crossing and take another way. You do not start again from the entrance.

@anim 1

## The pattern
Nearly every backtracking solution has this form:

```java The template
void solve(State state) {
    if (isComplete(state)) { save(copy(state)); return; }
    for (Choice c : choices(state)) {
        if (!allowed(c, state)) continue;   // cut early
        apply(c, state);                    // choose
        solve(state);                       // explore
        undo(c, state);                     // undo
    }
}
```

## Example: all orders of the numbers (permutations)
```java Permutations
void permute(int[] nums, List<Integer> path, boolean[] used, List<List<Integer>> out) {
    if (path.size() == nums.length) { out.add(new ArrayList<>(path)); return; }
    for (int i = 0; i < nums.length; i++) {
        if (used[i]) continue;
        used[i] = true;  path.add(nums[i]);
        permute(nums, path, used, out);
        used[i] = false; path.removeLast();
    }
}
```

`removeLast()` on a List exists since Java 21. Before that, write `path.remove(path.size() - 1)`.

## Pruning
**Pruning** means: cut a branch early when you see it can never work. In Sudoku, if a number is already in the row, do not try the 80 other fields first. Good pruning makes the difference between seconds and years.

## How many results?
| Problem | Results |
|---|---|
| Subsets of n items | 2ⁿ |
| Orders of n items | n! |

So backtracking is only for **small** inputs (n about 20 or less). This is also a hint in the interview: if n is small, think of backtracking.

## Common mistakes
- Saving `path` directly instead of a **copy**. All results then point to the same list, and at the end they are all empty.
- Forgetting to undo one of the changes (here: `used[i]` **and** `path`).

## Interview questions
Q: What is backtracking?
A: A search that builds a solution step by step. When a step cannot lead to a solution, or a solution is complete, it undoes the last choice and tries the next one.
Q: What is the difference between backtracking and brute force?
A: Brute force creates all combinations and checks them at the end. Backtracking checks during building and cuts bad branches early.
Q: Why do we add new ArrayList(path) and not path?
A: Because path is one object that we keep changing. We need a copy of its content at this moment.

## Remember
Choose → explore → undo. Save a copy. Cut bad branches early.

# linked-lists | Linked Lists
> Every item knows only where the next one is. Inserting is easy, but you cannot jump.

## Think of it like this
A treasure hunt: each note tells you where the next note is. To find note 10 you must read notes 1 to 9. But to add a new note between two others, you change only one of them.

@anim 1

## Compared with an array
| | Array | Linked list |
|---|---|---|
| Read item i | O(1) | O(n) |
| Insert at the front | O(n) | O(1) |
| Insert after a known node | O(n) | O(1) |
| Memory | Compact | Extra pointer for each node |

## Trick 1: slow and fast pointer
One pointer moves 1 step, the other 2 steps.

```java Find the middle, and find a cycle
Node middle(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
    }
    return slow;                        // fast is at the end, slow in the middle
}

boolean hasCycle(Node head) {
    Node slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) return true;  // on a circle, the fast one catches the slow one
    }
    return false;
}
```

## Trick 2: a dummy node
When the head can change, put a fake node in front. Then you do not need special cases.

```java Merge two sorted lists
Node merge(Node a, Node b) {
    Node dummy = new Node(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else                { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;    // the rest is already sorted
    return dummy.next;
}
```

## Common mistakes
- Losing the rest of the list. **Save `next` before you change a pointer.**
- `NullPointerException`: check `fast` and `fast.next` before `fast.next.next`.

## Interview questions
Q: How do you find a cycle in a linked list?
A: With Floyd's algorithm. A slow pointer moves one step, a fast pointer two steps. If there is a cycle, they meet. If fast reaches null, there is none. O(n) time and O(1) memory.
Q: How do you reverse a linked list?
A: Go through the list with prev and cur. Save the next node, point cur.next to prev, then move both forward. At the end prev is the new head.
Q: How do you remove the n-th node from the end in one pass?
A: Two pointers with a distance of n. When the first one reaches the end, the second one is just before the node to remove. A dummy node handles the case where the head is removed.

## Remember
Save `next` first. Slow and fast pointers for the middle and for cycles. A dummy node removes special cases.

# stacks-and-queues | Stacks & Queues
> Stack: the last one in is the first one out. Queue: the first one in is the first one out.

## Think of it like this
**Stack**: a pile of plates. You take the one on top. **Queue**: people waiting for a bus. The one who came first gets in first.

@anim 1

@anim 2

## In Java
Use `ArrayDeque` for both. The old class `Stack` is slow and outdated.

```java One class for both
Deque<Integer> stack = new ArrayDeque<>();
stack.push(1); stack.push(2);
stack.pop();                    // 2  (last in, first out)

Queue<Integer> queue = new ArrayDeque<>();
queue.offer(1); queue.offer(2);
queue.poll();                   // 1  (first in, first out)
```

All these operations are O(1).

## Where are they used?
| Stack | Queue |
|---|---|
| Method calls (call stack) | Tasks for a thread pool |
| Undo in an editor | Printer jobs |
| Back button of the browser | BFS in graphs |
| Checking brackets, DFS | Messages between services |

## The monotonic stack
A stack that stays sorted. It answers "What is the **next bigger** number?" for all items in O(n). Example: how many days until it is warmer?

```java Days until a warmer day
int[] waitForWarmer(int[] temp) {
    int[] days = new int[temp.length];
    Deque<Integer> stack = new ArrayDeque<>();          // days still waiting
    for (int i = 0; i < temp.length; i++) {
        while (!stack.isEmpty() && temp[i] > temp[stack.peek()]) {
            int j = stack.pop();
            days[j] = i - j;                            // day i is warmer than day j
        }
        stack.push(i);
    }
    return days;
}
```

Each day is pushed once and popped at most once, so it is O(n).

## Common mistakes
- Calling `pop()` on an empty stack. Check `isEmpty()` first, for example for the text `")"`.
- In the bracket problem, forgetting to check at the end that the stack is empty.

## Interview questions
Q: Why use ArrayDeque instead of Stack?
A: Stack extends Vector, so each method is synchronized and slower. It also allows access by index, which is not a real stack. The Java documentation recommends Deque.
Q: How do you build a queue with two stacks?
A: One stack for in, one for out. offer pushes to in. poll takes from out. If out is empty, I move everything from in to out, which turns the order around. The average cost is O(1).
Q: What is a monotonic stack good for?
A: Finding the next bigger or next smaller item for each position in O(n), for example warmer days, stock prices, or the largest rectangle in a histogram.

## Remember
Stack = LIFO = undo, brackets, DFS. Queue = FIFO = waiting line, BFS. In Java: `ArrayDeque`.
