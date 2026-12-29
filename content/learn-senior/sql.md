# select | SELECT
> The cost of a SELECT is the number of pages it touches and the bytes it sends. Ask for fewer of both.

## Where the time goes
@anim 1

## How the database reads
| Plan node | Reads | Good for |
|---|---|---|
| Seq Scan | All pages, in order | More than about 10% of the rows |
| Index Scan | Index, then one page per row | Few rows |
| Bitmap Heap Scan | Index first, then pages in disk order | Some thousand rows |
| **Index Only Scan** | Only the index | All columns are in the index |

The planner calculates with cost numbers. `random_page_cost` is 4 by default, from the time of spinning disks. On SSDs many teams use 1.1, and more indexes get chosen.

## Read a plan like a professional
```sql Always with BUFFERS
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM orders WHERE status = 'OPEN' ORDER BY id LIMIT 50;
-- Index Only Scan ... (cost=0.43..4.1 rows=50) (actual time=0.02..0.05 rows=50 loops=1)
--   Heap Fetches: 0
--   Buffers: shared hit=3          3 pages of 8 KB, all from memory
```

1. Compare `rows` (guess) and `actual rows`. A factor of 100 is the root of most bad plans.
2. Multiply time by `loops`.
3. `shared read` means it was not in the cache of Postgres.

## In Java
A list page needs a **projection** and no entity: `select new com.shop.OrderRow(o.id, o.total) from Order o`. No dirty checking, no lazy loading, far less memory.

## Interview questions
Q: A query is fast in psql and slow in the application. Why?
A: Often a different plan. JDBC uses prepared statements, and after five runs Postgres may take a generic plan that fits an average value but not mine. Other reasons: other parameter types that stop the index, more rows fetched, or time spent waiting for a connection. `auto_explain` shows the real plan.
Q: How do you find the queries that are worth the work?
A: `pg_stat_statements`, sorted by **total** time. A 5 ms query that runs 10 million times a day costs more than a 10 s report.
Q: What does the fetch size do?
A: Without it, the Postgres driver loads the complete result into memory. With `setFetchSize(1000)` and autocommit off, it uses a cursor and streams.

## Remember
Fewer pages, fewer bytes. EXPLAIN with BUFFERS, guess against actual, projections for lists.

# where | WHERE
> The database can only use an index when the condition describes a range in the index. And NULL is a third answer, not a value.

## The NULL trap
@anim 1

## Can the index help?
| Condition | Index on the column | Fix |
|---|---|---|
| `lower(email) = 'a@b.c'` | No | Index on `lower(email)` |
| `created_at::date = '2026-12-01'` | No | `>= '2026-12-01' AND < '2026-12-02'` |
| `amount * 1.19 > 100` | No | `amount > 100 / 1.19` |
| `name LIKE 'Ash%'` | Only with C collation or `text_pattern_ops` | – |
| `name LIKE '%sha%'` | No | Trigram index (`pg_trgm`, GIN) |
| `varchar_col = 123` | Error in Postgres, silent cast in MySQL | Right type |
| `a = 1 OR b = 2` | Bitmap of two indexes | Or `UNION ALL` |

## Order of columns in an index
For `WHERE tenant = ? AND status = ? AND day > ?` build `(tenant, status, day)`: **first the equal ones, then one range**. After a range column, the next columns can only filter and no longer jump.

A **partial index** is a strong tool: `CREATE INDEX ON orders (day) WHERE status = 'OPEN'`. If 1% of the orders are open, it has 1% of the size.

## What breaks in production
- **Skewed data:** tenant 7 has 60% of all rows. The same query needs another plan for this tenant.
- **Optional filters:** `(:x IS NULL OR col = :x)` gives a bad general plan. Build the SQL dynamically (Criteria, jOOQ) and only with the used filters.
- **IN with 10,000 ids:** parsing alone takes long. Use `= ANY(:array)` or join a temporary table.

## Interview questions
Q: Why is my index ignored?
A: The condition is not on the plain column, the types differ, too many rows fit, the statistics are old, or the table is small. I check with EXPLAIN. As a test I can set `enable_seqscan = off` in my session to see the cost of the other plan.
Q: `WHERE status <> 'DONE'` loses rows. Which?
A: Rows where the status is NULL, because NULL <> 'DONE' is unknown. I use `IS DISTINCT FROM`, or better, I make the column NOT NULL.
Q: How do you protect multi-tenant data from a forgotten WHERE?
A: Row Level Security in Postgres. A policy adds `tenant_id = current_setting('app.tenant')` to every query. The app role must not be the owner of the table, otherwise the policy does not count.

## Remember
Plain column on the left, equal before range, partial indexes. NOT EXISTS and never NOT IN with NULLs.

# order-by | ORDER BY
> A sort needs all rows before it can give the first one. An index gives the first one at once.

## Three ways to sort
@anim 1

## What EXPLAIN tells you
| Text in the plan | Meaning |
|---|---|
| `Sort Method: quicksort Memory: 3 MB` | All in memory, fine |
| `Sort Method: top-N heapsort` | Only the best N kept, very good |
| `Sort Method: external merge Disk: 850 MB` | Too little `work_mem` |
| `Incremental Sort` | Already sorted by the first column, only small groups to sort |
| No Sort node | The index gave the order |

## Index for order
For `WHERE customer = ? ORDER BY day DESC LIMIT 20` you need `(customer, day)`. An index can be read backwards, so DESC alone does not matter. But for `ORDER BY a ASC, b DESC` the index must have exactly this mix.

**The planner's gamble:** `WHERE rare = 1 ORDER BY id LIMIT 10`. It may walk the primary key and hope to find 10 hits soon. If the value is rare, it reads the whole table. The composite index `(rare, id)` ends this problem.

## Correct order
- Without ORDER BY there is **no** order. It only looks sorted, until a parallel scan or a vacuum changes it.
- **Not unique?** Then pages show rows twice or never. Always add the id: `ORDER BY day DESC, id DESC`.
- **NULL:** last in Postgres and Oracle for ASC, first in MySQL and SQL Server.
- **Text:** the order depends on the collation. An update of the operating system (glibc) can change it and **corrupt text indexes**. After such an upgrade, REINDEX.

## Interview questions
Q: A sort spills to disk. Do you raise work_mem?
A: First I ask if the sort is needed, and if wide columns can be left out. Then I raise it only for this one job, with `SET LOCAL`. Globally it is dangerous, because it counts per sort node, per connection and per parallel worker.
Q: How do you show "random 10 products" from 5 million?
A: Not with ORDER BY random(), it sorts all. I take random ids from the range and look them up, or `TABLESAMPLE`, or a prepared list that changes every minute.
Q: Users sort by any of 15 columns. 15 indexes?
A: No, each one costs on every write. I look at which are really used, index two or three, always with the tenant first, and limit the result with a filter. For free search and sort I use a search engine.

## Remember
Index in the order you need, tie-breaker by id, `work_mem` only locally, collations can change.

# group-by | GROUP BY
> The database either keeps all groups in memory or reads sorted rows. Its choice depends on a guess about the number of groups.

## Hash against sort
@anim 1

## Beyond one level
```sql Sub-totals in one scan
SELECT region, product, sum(eur) AS eur, grouping(region, product) AS level
FROM sales
WHERE day >= date '2026-01-01'
GROUP BY ROLLUP (region, product);   -- product per region, region total, grand total
```

`GROUPING SETS ((a), (b), ())` gives several independent groupings. `grouping()` tells if a NULL is a total or a real NULL in the data.

**Functional dependency:** in Postgres you may group by the primary key and select all other columns of this table.

## Fast reports on big tables
| Way | Fresh? | Cost |
|---|---|---|
| Group on demand | Yes | Full scan |
| Index-only scan + GroupAggregate | Yes | Bigger index |
| Materialized view | As old as the last refresh | `REFRESH ... CONCURRENTLY` needs a unique index |
| Summary table, updated by a job per day | Minutes | Own code, late data |
| Column store (ClickHouse, BigQuery) | Seconds to minutes | Another system, 10 to 100 times faster |

**Late data:** an order from yesterday comes today. Do not add to the sums. Calculate the last three days again and replace them. This is idempotent.

## What breaks in production
- `date_trunc('day', ts)` cuts at midnight of the **session** time zone. Write it: `date_trunc('day', ts, 'Europe/Berlin')`.
- Days without sales are missing. Join with `generate_series`.
- One hot row for a live counter: all writers wait for one lock. Use 16 counter rows and sum them, or append and aggregate later.

## Interview questions
Q: count(DISTINCT user) over a billion rows is too slow.
A: HyperLogLog: about 1 to 2% error, some KB per group, and the parts can be merged. So I store one sketch per day and combine them for a month. The exact numbers per day cannot be added, because users come on several days.
Q: The plan shows HashAggregate with Batches: 65. What do you do?
A: It spills. Check the guess for the number of groups, use extended statistics, more `work_mem` for this query, or fewer rows before grouping.
Q: Why aggregate before the join?
A: Fewer rows go into the join, and nothing gets multiplied.

## Remember
Memory is per group. Pre-aggregate, replace whole days, name the time zone, sketches for distinct counts.

# having | HAVING
> HAVING answers questions about whole groups: all, none, at least, exactly. That is where interviews get interesting.

## Bought all of them
@anim 1

## A set of questions with one pattern
| Question | HAVING |
|---|---|
| Has all of (pen, ink) | `count(DISTINCT prod) FILTER (WHERE prod IN ('pen','ink')) = 2` |
| Has pen, but never ink | `bool_or(prod = 'pen') AND NOT bool_or(prod = 'ink')` |
| Only paid orders | `bool_and(status = 'PAID')` |
| Double e-mails | `count(*) > 1` |
| Active in every month of the year | `count(DISTINCT date_trunc('month', day)) = 12` |
| Share of refunds over 20% | `avg((status = 'REFUND')::int) > 0.2` |

Without `bool_or`, use `max(CASE WHEN ... THEN 1 ELSE 0 END) = 1`. This works in every database.

## Compare a group with all groups
```sql Customers with more than double the average
WITH per_cust AS (
    SELECT customer_id, sum(total) AS eur
    FROM orders WHERE day >= now() - interval '1 year'
    GROUP BY customer_id
)
SELECT * FROM (SELECT *, avg(eur) OVER () AS mean FROM per_cust) x
WHERE eur > 2 * mean;
```

HAVING cannot use window functions, because they are calculated later. So you need one more level.

## The real order of the steps
FROM and JOIN → WHERE → GROUP BY → HAVING → window functions → SELECT → DISTINCT → ORDER BY → LIMIT.

This explains nearly everything: why an alias from SELECT is not known in WHERE, why ORDER BY knows it, and why windows see the groups that are left after HAVING.

## Interview questions
Q: Find double customers and delete all but the oldest.
A: `ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY created_at, id)`, delete where it is bigger than 1. First I point the foreign keys to the one that stays. Then I add a unique index on `lower(email)`, otherwise it comes back.
Q: Does the optimizer move a HAVING condition into WHERE?
A: Postgres does it when the condition has no aggregate and is on grouped columns. I still write it in WHERE, so the reader sees the intention.
Q: HAVING without GROUP BY?
A: The whole table is one group. It gives one row or none. Useful as a check in a data quality test: `SELECT 1 FROM t HAVING count(*) = 0`.

## Remember
`bool_and`, `bool_or`, `FILTER`. Row conditions in WHERE. One more level for windows.

# distinct | DISTINCT
> A DISTINCT that "repairs" a result is a warning light. Find out first where the double rows come from.

## The hidden fan-out
@anim 1

## Ways to say it better
| Intention | Write | Plan |
|---|---|---|
| Customers with an order | `EXISTS` | Semi join, stops early |
| Customers without | `NOT EXISTS` | Anti join |
| Newest per group | `DISTINCT ON` or `ROW_NUMBER` | Index on (group, time DESC) |
| Merge two lists | `UNION ALL`, if they cannot overlap | No sort. `UNION` removes doubles and costs |
| All different values, few of them | Loose index scan | See below |

## 200 million rows, 5 different values
`SELECT DISTINCT country` reads everything, or the whole index. Postgres has an index **skip scan** since version 18 for some conditions, but for this question the recursive trick is still useful:

```sql Jump from value to value: 6 index lookups
WITH RECURSIVE c AS (
    (SELECT country FROM orders ORDER BY country LIMIT 1)
    UNION ALL
    SELECT (SELECT o.country FROM orders o WHERE o.country > c.country ORDER BY o.country LIMIT 1)
    FROM c WHERE c.country IS NOT NULL
)
SELECT country FROM c WHERE country IS NOT NULL;
```

Better still: a small table `country` with a foreign key.

## What breaks in production
- **JPA `join fetch`** on two lists multiplies the rows. Hibernate removes double parents in memory, but the network and the database paid. Two lists as `List` give `MultipleBagFetchException`. Use batch fetching or two queries.
- `DISTINCT` with a `json` column fails (`jsonb` works), and with wide rows it sorts megabytes.
- `SELECT DISTINCT a, b` with `ORDER BY c` is an error in Postgres, and random in old MySQL.

## Interview questions
Q: How are NULLs treated by DISTINCT?
A: As equal, so one NULL stays. The same in GROUP BY and UNION. But in a UNIQUE constraint NULLs are different, so many are allowed. Since Postgres 15, there is `NULLS NOT DISTINCT`.
Q: DISTINCT or GROUP BY without aggregates, which is faster?
A: The same work in modern databases. I use DISTINCT, because it says what I want.
Q: `count(DISTINCT x)` is slower than expected. Why?
A: Classic Postgres sorts the values for each group in one process. Rewriting it as `count(*)` over a `SELECT DISTINCT` subquery allows hashing and parallel workers.

## Remember
EXISTS and not JOIN plus DISTINCT. UNION ALL as the default. DISTINCT ON for the newest one.

# limit-offset | LIMIT / OFFSET
> LIMIT is not only for pages. It is also the core of job queues, batches and "stop early" plans.

## Workers that do not disturb each other
@anim 1

## The queue query
```sql Take 10 jobs, safe with many workers
UPDATE job SET state = 'RUNNING', locked_until = now() + interval '5 min', tries = tries + 1
WHERE id IN (
    SELECT id FROM job
    WHERE state = 'OPEN' OR (state = 'RUNNING' AND locked_until < now())
    ORDER BY priority DESC, id
    LIMIT 10
    FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

The transaction is short. If a worker dies, the job is free again after 5 minutes. So a job can run twice, and the work must be **idempotent**. After 5 tries, put it into state FAILED.

## Database queue or broker?
| | Table | Kafka, RabbitMQ |
|---|---|---|
| Same transaction as the business data | **Yes** | No, needs an outbox |
| Rate | Some thousand per second | 100,000 and more |
| See and repair jobs | Simple SQL | Tools |
| Danger | Bloat, polling | One more system |

## Deep pages
`OFFSET 1000000` reads and throws away a million rows. **Keyset:** `WHERE (day, id) < (:day, :id) ORDER BY day DESC, id DESC LIMIT 20`. This row comparison can use the index `(day, id)`. If you write it with OR, it often cannot.

When jumping to page 5,000 is a must: a **deferred join**. First get only the 20 ids with an index-only scan, then join the wide rows.

## Interview questions
Q: "Showing 1 to 20 of 8,324,112". The count is slow.
A: I ask if somebody needs the exact number. Options: "more than 1,000" with a limited count, the guess from `EXPLAIN` or `pg_class.reltuples`, or a cached value. `count(*)` in Postgres must check the visibility of each row.
Q: You export 100 million rows with pages of 10,000. How?
A: Keyset over the primary key, with the last id saved, so I can go on after a crash. Or one cursor with a fetch size, but then the transaction is open for an hour, which stops vacuum. On a replica it can be cancelled by a conflict.
Q: What does LIMIT do to the plan?
A: It prefers plans that give the first rows fast, like nested loops. If the guess is wrong, this is much slower than without LIMIT. A known strange case, where a smaller limit is slower.

## Remember
`FOR UPDATE SKIP LOCKED`, a lease with a time, keyset with row comparison, no exact counts.

# inner-join | INNER JOIN
> You write what to join. The planner decides the order and the method, based on guesses. Slow joins are mostly wrong guesses.

## Three methods
@anim 1

## When each one is right
| Method | Best | Bad | Needs |
|---|---|---|---|
| Nested loop | Few outer rows | Many outer rows | Index on the inner side |
| Hash join | Big and unsorted, `=` only | Hash table bigger than memory | `work_mem` |
| Merge join | Both big and sorted | Sort first | Fitting indexes |

Order of joins: 10 tables have over 3 million orders. Postgres tries all useful ones up to `join_collapse_limit = 8`. For more tables, the way you write it matters.

## Repair a wrong guess
1. `ANALYZE orders;` after large loads.
2. `ALTER TABLE orders ALTER status SET STATISTICS 1000;` for skewed values.
3. `CREATE STATISTICS s (dependencies, mcv) ON city, zip FROM address;`
4. Rewrite conditions on expressions, or create an index on the expression. It has its own statistics.
5. Only as the last step hints (`pg_hint_plan`).

## What breaks in production
- **Missing index on the foreign key.** Postgres does **not** create it. Joins from parent to child and deletes scan everything.
- **Types that do not fit:** `bigint = varchar` joins cannot use the index.
- **Fan-out:** joins over two different 1:n relations multiply. See the lesson on COUNT.
- **N+1 in Hibernate** is a nested loop over the network: 1,000 × 1 ms = 1 second. Use `join fetch`, `@EntityGraph` or `default_batch_fetch_size`.

## Interview questions
Q: The query was fast yesterday, and today it takes minutes. Nothing was deployed.
A: The plan changed. More data, old statistics, or a parameter with many more rows. I compare the plans (`auto_explain`), look for the first node where guess and actual differ much, and repair this one. An ANALYZE is often enough for now.
Q: Can a hash join be used for `a.x < b.y`?
A: No, a hash only knows equality. Then it is a nested loop, or for ranges a GiST index. For "price valid at the time" a LATERAL join with LIMIT 1 is good.
Q: Is a join slower than two queries from the application?
A: Mostly not. One round trip, and the database is made for it. Exception: a big 1:n fetch, where the wide parent row is repeated a thousand times.

## Remember
Guess against actual, index the foreign keys, correct types, statistics before hints.

# left-join | LEFT JOIN
> ON decides what fits. WHERE decides what stays. Most LEFT JOIN bugs mix these two.

## The filter in the wrong place
@anim 1

## Same words, other result
| Query | Result |
|---|---|
| `LEFT JOIN o ON o.cust = c.id AND o.state = 'PAID'` | All customers, with paid orders if any |
| `LEFT JOIN o ON ... WHERE o.state = 'PAID'` | Only customers with paid orders |
| `LEFT JOIN o ON ... WHERE o.id IS NULL` | Customers without orders |
| `LEFT JOIN o ON o.cust = c.id AND c.active` | **All** customers, inactive ones without orders |

The last one surprises many people: a condition on the left table in ON does not filter the left table.

## A join chain
`a LEFT JOIN b ... JOIN c ON c.b_id = b.id` — the INNER JOIN at the end removes all rows where `b` is NULL. Your LEFT is gone. Use LEFT for the rest of the chain, or brackets: `a LEFT JOIN (b JOIN c ON ...) ON ...`.

```sql One row per customer with the newest order
SELECT c.id, c.name, o.total
FROM customer c
LEFT JOIN LATERAL (
    SELECT total FROM orders WHERE customer_id = c.id
    ORDER BY created_at DESC LIMIT 1
) o ON true;                                -- index: orders (customer_id, created_at DESC)
```

## Counting
`count(*)` counts the row with the NULLs, so customers without orders get 1. Use `count(o.id)`.

## Performance
- The planner can turn a LEFT JOIN into an INNER JOIN if a WHERE makes NULL impossible. Then it is free to change the order.
- **Join removal:** if the right side is unique and no column is used, Postgres drops the join. So views with many LEFT JOINs can be cheap.
- FULL JOIN is good for comparing two tables: rows only left, only right, and different.

## Interview questions
Q: Compare two tables with 100 million rows after a migration.
A: Counts and sums per block first. Then hashes per id range, and only for blocks that differ a FULL JOIN with `IS DISTINCT FROM`. So I do not move all rows.
Q: LEFT JOIN with IS NULL, or NOT EXISTS?
A: In Postgres, both can become an anti join. NOT EXISTS is safer: I cannot pick a wrong column to test, and it reads like the question.
Q: Why does Hibernate make a LEFT JOIN here and not an INNER JOIN?
A: Because the relation is optional. With `@ManyToOne(optional = false)` or a NOT NULL join column it can use an INNER JOIN.

## Remember
Right table filters into ON. One INNER JOIN behind it kills the LEFT. `count(o.id)`.

# count-sum-avg | COUNT, SUM, AVG
> A wrong sum gives no error. Before every aggregate ask: what is one row here, and can it come twice?

## Every payment three times
@anim 1

## One row per order, then join
```sql Aggregate each side first
SELECT o.id, o.total, i.items, p.paid
FROM orders o
LEFT JOIN (SELECT order_id, count(*)  AS items FROM item    GROUP BY order_id) i ON i.order_id = o.id
LEFT JOIN (SELECT order_id, sum(eur)  AS paid  FROM payment GROUP BY order_id) p ON p.order_id = o.id;
```

For only some orders, LATERAL subqueries are better, because the version above groups the complete tables.

## NULL and types
| Expression | Trap |
|---|---|
| `avg(rating)` | Ignores NULL. 5 and NULL gives 5, not 2.5 |
| `sum(x)` over no rows | NULL, not 0 |
| `sum(a + b)` | A row with one NULL is lost completely |
| `count(a) / count(*)` | Integer division gives 0. Write `* 1.0` or `::numeric` |
| `sum(real)` | Rounding errors. Money is `numeric` or cents in `bigint` |
| Average of averages | Wrong when the groups have different sizes. Store sum **and** count |

## Average hides the truth
The mean response time is 80 ms, but one of 100 users waits 4 seconds. Use percentiles: `percentile_cont(0.99) WITHIN GROUP (ORDER BY ms)`. And you **cannot** average percentiles of several servers. Merge histograms or t-digests.

## Fast counting
`count(*)`, `count(1)` and `count(id)` with NOT NULL: no useful difference. For huge tables: an index-only scan after VACUUM, a guess, or counters that are updated by events.

## Interview questions
Q: Finance says the revenue report is 3% too high. How do you search?
A: I check the grain: number of rows against number of distinct orders after each join. The first join where they differ is the guilty one. Then I look at refunds, time zones at the end of the month, and currencies. In the end I write a test that compares the report with the sum of the base table.
Q: Running balance over 50 million transactions?
A: Not each time from the beginning. A snapshot per account and day, plus the transactions since then. The window function `sum() OVER (PARTITION BY account ORDER BY id)` only for the shown page.
Q: Is `sum(numeric)` slow?
A: Slower than bigint, because it is calculated in software. For heavy reports, I store cents as bigint.

## Remember
Know the grain. Aggregate before joining. coalesce the sum. Never average averages or percentiles.

# case-when | CASE WHEN
> CASE inside an aggregate turns ten queries into one scan. CASE inside WHERE turns off your index.

## Pivot in one scan
@anim 1

## Useful forms
```sql Funnel, custom order, conditional update
SELECT count(*)                                   AS visits,
       count(*) FILTER (WHERE cart)               AS carts,
       count(*) FILTER (WHERE paid)               AS paid,
       round(100.0 * count(*) FILTER (WHERE paid) / nullif(count(*), 0), 1) AS pct
FROM session;

SELECT * FROM ticket
ORDER BY CASE prio WHEN 'HIGH' THEN 1 WHEN 'MID' THEN 2 ELSE 3 END, id;

UPDATE product SET price = CASE WHEN stock > 100 THEN price * 0.9 ELSE price END
WHERE stock > 100;               -- otherwise you write every row again for nothing
```

## Details that cause bugs
| Code | Problem |
|---|---|
| `CASE x WHEN NULL THEN` | Never true. Write `CASE WHEN x IS NULL` |
| No ELSE | Gives NULL without a warning |
| Overlapping conditions | The first match wins, so order matters |
| Different types in the branches | Implicit cast or error |
| `CASE WHEN n > 0 THEN sum(x)/n END` | Aggregates are calculated **before** CASE, so it can still divide by zero |

## Rules in SQL or in Java?
A price rule with 12 CASE branches, copied into 5 reports, is a danger. One place is better: a **mapping table** to join with, a generated column, or a view. Rules that change often belong into data and not into code.

## Dynamic pivot
The number of columns must be known when the query is planned. For unknown columns: give rows to the application and pivot there, or return one JSON per row with `jsonb_object_agg(month, eur)`.

## Interview questions
Q: Swap the values 'm' and 'f' in one statement.
A: One UPDATE with CASE. All rows are calculated from the old values, so nothing gets mixed. With two UPDATEs, the second one would also hit the rows from the first.
Q: Does CASE always stop at the first match?
A: For normal expressions yes. Exceptions: constant parts can be calculated while planning, like `1/0`, and aggregates are calculated before. So I use `nullif`.
Q: One statement to update 1,000 rows with different values?
A: Not a giant CASE. I join: `UPDATE t SET x = v.x FROM (VALUES (1,'a'), (2,'b')) AS v(id, x) WHERE t.id = v.id`, or `unnest` with two arrays.

## Remember
FILTER or CASE without ELSE 0 in COUNT. `nullif` against division by zero. Mapping tables for rules.

# with-cte | WITH (CTE)
> A CTE gives a name to a step. A recursive CTE gives SQL a loop. Know when it is a wall for the optimizer.

## Walk through a tree
@anim 1

## The code, safe against cycles
```sql All employees below one person
WITH RECURSIVE team AS (
    SELECT id, name, manager_id, 1 AS depth FROM employee WHERE id = :boss
    UNION ALL
    SELECT e.id, e.name, e.manager_id, t.depth + 1
    FROM team t JOIN employee e ON e.manager_id = t.id
    WHERE t.depth < 20
) CYCLE id SET looped USING path
SELECT * FROM team WHERE NOT looped;        -- index on employee (manager_id)
```

## Store trees: four models
| Model | Read a sub-tree | Move a sub-tree |
|---|---|---|
| Parent id | Recursive | **1 row** |
| Path `1.4.9` (`ltree`) | Prefix search, fast | All rows below |
| Closure table | Simple join | Many rows |
| Nested sets | Very fast | Very expensive |

For most systems: parent id plus recursion. With some thousand nodes this takes a few milliseconds.

## Wall or no wall?
- **Postgres 12 and newer:** used once → merged into the main query. Used twice → calculated once and stored.
- `MATERIALIZED`: force it, for example to calculate an expensive function only once.
- `NOT MATERIALIZED`: allow filters to go in, although it is used twice.
- Old code before version 12 used CTEs as an optimizer wall. After the upgrade plans can change.
- A stored CTE has **no index and no statistics**. For large steps use a temporary table with ANALYZE.

## Write in a CTE
`WITH moved AS (DELETE FROM job WHERE ... RETURNING *) INSERT INTO job_archive SELECT * FROM moved;` One atomic step. All parts see the same snapshot, so they do not see each other's changes in the tables, only by RETURNING.

## Interview questions
Q: CTE, subquery, view or temporary table?
A: CTE for readable steps in one query. View for logic that many share. Temporary table for a large result that is used several times and needs an index. Subqueries for something short.
Q: Bill of materials: total cost of a product with nested parts?
A: Recursive, and multiply the amount on the way down. A part may come by several ways, so I sum at the end and must not remove doubles with UNION.
Q: How do you test a query with 8 CTEs?
A: Step by step, each one selected alone with a small data set. In dbt, each step is its own model with tests. More than about five steps in one query is a sign that I should split.

## Remember
Start, step, stop. A cycle guard always. Large steps into a temporary table.

# row-number | ROW_NUMBER() OVER
> Window functions let a row see its neighbours without losing itself. They replace self joins and loops in Java.

## Islands of days
@anim 1

## The code
```sql Longest login streak per user
WITH d AS (SELECT DISTINCT user_id, day FROM login),
     g AS (SELECT user_id, day,
                  day - (row_number() OVER (PARTITION BY user_id ORDER BY day))::int AS island
           FROM d)
SELECT user_id, min(day) AS from_day, max(day) AS to_day, count(*) AS days
FROM g GROUP BY user_id, island
ORDER BY days DESC LIMIT 10;
```

The DISTINCT is important: two logins on one day would break the trick.

## Which function?
| Function | On equal values 90, 90, 80 |
|---|---|
| `row_number` | 1, 2, 3 (random between equal ones) |
| `rank` | 1, 1, 3 |
| `dense_rank` | 1, 1, 2 |
| `lag`, `lead` | Neighbour row: difference, time since the last event |
| `ntile(4)` | Quarters |

## Frames: ROWS, RANGE, GROUPS
- Default with ORDER BY: `RANGE UNBOUNDED PRECEDING`. Rows with equal values count together, and it is slower.
- `last_value` seems broken, because the frame ends at the current row. Use `first_value` with the opposite order.
- Moving average over 7 **days** and not 7 rows: `RANGE BETWEEN interval '6 days' PRECEDING AND CURRENT ROW`.

## Performance
Each different `OVER` needs its own sort. Use the same order for several functions (`WINDOW w AS (...)`). An index `(user_id, day)` removes the sort. For "top 1 per group" with `rn = 1`, Postgres 15 and newer stop early inside each group.

## Interview questions
Q: Build sessions: a new one starts after 30 minutes without a click.
A: `lag` gives the time before. A flag is 1 if the gap is over 30 minutes. A running `sum` of the flags is the session number. The same idea as islands.
Q: The second highest salary per department?
A: `dense_rank() = 2`, because two people can share the first place. I ask what to show when there is no second one.
Q: 500 million rows, but only the newest per device is needed, all the time.
A: Not calculate it each time. A table `device_latest` with an upsert at insert, that only takes newer times. Reading is then one lookup.

## Remember
`rn` for the newest, date minus `rn` for islands, `lag` plus running sum for sessions, ROWS for running totals.

# insert-into | INSERT INTO
> One insert is easy. The senior questions are: two at the same time, a million at once, and the same one twice.

## Two sessions, one key
@anim 1

## How fast is it?
| Way (1 million rows) | Time, about |
|---|---|
| Single inserts, commit each | 10 to 20 min (each commit waits for the disk) |
| Single inserts, one transaction | 1 to 2 min, mostly round trips |
| JDBC batch with `reWriteBatchedInserts=true` | 10 to 20 s |
| `COPY` | 2 to 5 s |

For big first loads: load without indexes and foreign keys, then build them. Then `ANALYZE`.

## Upsert, exactly
```sql Only write when something is new
INSERT INTO product (sku, name, price, src_version)
VALUES (:sku, :name, :price, :v)
ON CONFLICT (sku) DO UPDATE
SET name = excluded.name, price = excluded.price, src_version = excluded.src_version
WHERE product.src_version < excluded.src_version     -- older events are ignored
RETURNING id, (xmax = 0) AS inserted;
```

- It needs a **unique index** on exactly these columns.
- `DO NOTHING RETURNING id` returns **no row** on a conflict. Read it afterwards.
- The sequence counts up on conflicts too. Gaps in ids are normal. Do not use it for invoice numbers without gaps.
- `MERGE` exists since Postgres 15, but under parallel load it can still give a unique violation. For upserts, ON CONFLICT is safer.

## Hibernate
`GenerationType.IDENTITY` switches insert batching off, because the id is only known after each insert. Use `SEQUENCE` with `allocationSize = 50`, `hibernate.jdbc.batch_size = 50`, `order_inserts = true`, and `flush()` plus `clear()` every 50 rows. For real masses use JdbcTemplate or COPY.

## Interview questions
Q: A client sends the same payment twice. How do you make it safe?
A: An idempotency key with a unique constraint, inserted in the same transaction as the payment. On a conflict, I return the stored answer. The database decides, not a check in Java.
Q: Invoice numbers without gaps?
A: A counter row per year, `UPDATE ... SET n = n + 1 RETURNING n`, in the same transaction as the invoice. It makes all invoices wait for one lock, so I do it as the last step and keep it short.
Q: Save an order and send a Kafka message, both or none?
A: Outbox: insert the message into a table in the same transaction. A relay or Debezium sends it. At least once, so the reader must handle doubles.

## Remember
Unique constraint plus ON CONFLICT, COPY for masses, SEQUENCE for batching, outbox for messages.

# update | UPDATE
> In Postgres an UPDATE is an insert plus a mark on the old row. This explains bloat, vacuum and most lock stories.

## Row versions
@anim 1

## Vacuum and HOT
- **HOT update:** if no indexed column changes and the page has space, the indexes are not touched. So do not index columns that change all the time, and set `fillfactor = 85` for hot tables.
- **Autovacuum** starts when 20% of the rows are dead. For 500 million rows this is 100 million. Set `autovacuum_vacuum_scale_factor = 0.01` for large tables.
- What stops vacuum: long transactions, `idle in transaction`, forgotten replication slots.

```sql Find the guilty one
SELECT pid, state, now() - xact_start AS age, left(query, 60)
FROM pg_stat_activity WHERE xact_start < now() - interval '5 min' ORDER BY xact_start;
ALTER SYSTEM SET idle_in_transaction_session_timeout = '60s';
```

InnoDB and Oracle change the row in place and keep the old version in undo. There, long reads are the problem: "snapshot too old".

## Four ways against lost updates
| Way | Good for |
|---|---|
| `SET x = x - 1 WHERE x > 0` | Counters, stock. The best one |
| `@Version` (optimistic) | People edit forms, few conflicts |
| `SELECT ... FOR UPDATE` | Many conflicts, short work |
| `SERIALIZABLE` with retry | Rules over several rows |

**Write skew:** two doctors are on duty, each one sees two and signs off. Nobody is left. Repeatable read does not catch this, only SERIALIZABLE or a lock on a common row.

## What breaks in production
- An HTTP call inside `@Transactional`: the row lock and the connection wait for a foreign server.
- `UPDATE` with a join that finds two source rows: one wins by chance.
- Updating all rows with the same value: every row is written new. Add `AND x IS DISTINCT FROM :x`.

## Interview questions
Q: Tell me about a deadlock and how you fixed it.
A: A typical one: two batch jobs updated accounts in different orders. The database killed one after a second. Fix: sort by id before locking, smaller transactions, and a retry on SQLState 40P01, with the whole transaction from the start.
Q: What does an update to one hot row cost?
A: All wait in a line for its lock. With 5 ms per transaction, the limit is 200 per second. Solutions: several counter rows, collect and write once per second, or append only.
Q: READ COMMITTED: the UPDATE waits for a lock. Which data does it use then?
A: The newest version after the other commit, and it checks the WHERE again. So `x = x - 1` is right, but a value that I read before in Java is old.

## Remember
Update = new row. Short transactions, atomic SQL or a version, sorted locks, retry on deadlock.

# delete | DELETE
> Deleting is a data design question. Decide on the first day how old data will leave the table.

## From one big DELETE to partitions
@anim 1

## Batches, done right
```sql Repeat until 0 rows, with a commit each time
DELETE FROM event
WHERE ctid = ANY (ARRAY(
    SELECT ctid FROM event WHERE day < date '2026-12-01'
    LIMIT 5000 FOR UPDATE SKIP LOCKED
));
```

Watch the replica lag between the batches and pause when it grows. Then `VACUUM`. To give space back to the disk: `pg_repack` (online) or `VACUUM FULL` (locks everything).

If you delete **more than half** of the table: copy the rows to keep into a new table and swap the names.

## Ways to delete
| Way | Speed | Notes |
|---|---|---|
| `DELETE` | Per row | Triggers, foreign keys, WAL |
| `TRUNCATE` | Instant | Full lock, no WHERE, in Postgres it can be rolled back |
| `DROP PARTITION` | Instant | Needs planning. `DETACH ... CONCURRENTLY` first |
| Soft delete | One update | See below |

## Soft delete is not free
`deleted_at` looks harmless. But every query needs the filter, unique constraints must become partial (`WHERE deleted_at IS NULL`), foreign keys point to "deleted" rows, and the table grows forever. An **archive table** is often cleaner. In Hibernate: `@SoftDelete` or `@SQLRestriction`.

## GDPR: "delete my data"
- Know all the places: replicas, search index, events, logs, exports, backups.
- Invoices must be kept by law. So make the person anonymous and keep the invoice.
- **Crypto shredding:** one key per person. Delete the key, and all copies are unreadable, also in Kafka and in backups.

## Interview questions
Q: DELETE of one customer takes 40 seconds. Why?
A: Foreign keys without an index in the child tables. For each deleted parent the database searches the complete child table. EXPLAIN ANALYZE shows the time per trigger constraint. An index solves it.
Q: You ran DELETE without WHERE in production. What now?
A: Stop the application from writing more. Point-in-time recovery into a **second** instance, up to one second before, and copy the rows back. A replica with a delay of an hour is even faster. Afterwards: no write access by hand, or only with a review.
Q: Does a deleted row free space?
A: In the file, for new rows, after vacuum. The file itself gets smaller only if the last pages are empty.

## Remember
Partition by time, small batches, index the foreign keys, and practise the recovery.

# create-table | CREATE TABLE
> A schema lives longer than the code. Choose keys and types for the next ten years, and let the database protect the rules.

## The primary key decides about the writes
@anim 1

## Which key?
| Key | Size | Insert | Notes |
|---|---|---|---|
| `bigint identity` | 8 bytes | At the end | Shows how many orders you have, needs the database |
| UUID v4 | 16 bytes | Random | Can be made anywhere, bad for the cache |
| **UUID v7** | 16 bytes | At the end | Shows the time. `uuidv7()` is built into Postgres 18 |
| Natural key (e-mail) | Varies | – | It changes one day. Use it as UNIQUE, not as the key |

`int` ends at 2.1 billion. Many companies had an outage from this. Take `bigint`, also for foreign keys.

## A table that defends itself
```sql Rules belong here
CREATE TABLE booking (
    id         uuid PRIMARY KEY DEFAULT uuidv7(),
    room_id    bigint      NOT NULL REFERENCES room(id),
    during     tstzrange   NOT NULL CHECK (NOT isempty(during)),
    price      numeric(12,2) NOT NULL CHECK (price >= 0),
    currency   char(3)     NOT NULL,
    status     text        NOT NULL CHECK (status IN ('NEW','PAID','CANCELLED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    EXCLUDE USING gist (room_id WITH =, during WITH &&) WHERE (status <> 'CANCELLED')
);
```

The EXCLUDE makes double bookings impossible, also with 100 servers (it needs the extension `btree_gist`).

## Decisions with long effects
- **`timestamptz`** stores a moment in UTC. For future local appointments, also store the time zone name, because laws change.
- **JSONB** is good for attributes that nobody filters. Fields that are in every query get columns.
- **Partition** from about 100 GB or when old data must go. The partition key must be part of every unique key.
- **Tenant id** in every table and first in every index, if you have tenants.
- **Text and CHECK** is easier to change than `ENUM`.

## Interview questions
Q: Normalise or not?
A: Normalise first, because writes are then right by design. Copies only for a measured reading problem, and with a clear way how they are updated. A price in an order line is not a copy. It is a fact from this moment.
Q: Foreign keys in a system with much load?
A: Yes, as the default. They cost one index lookup per insert. I leave them out only across services or shards, and then I need a job that searches for orphans.
Q: How do you store the history of a price?
A: `valid_from`, `valid_to` as a range with an exclusion constraint against overlaps. For audits, an extra append-only table filled by a trigger or by CDC.

## Remember
bigint or UUID v7, timestamptz, numeric, NOT NULL and CHECK. The database is the last guard.

# alter-table | ALTER TABLE
> The change takes a millisecond. The waiting for the lock takes the shop down. Plan for the lock, not for the change.

## The queue in front of the table
@anim 1

## What is safe?
| Change (Postgres) | Effect |
|---|---|
| Add a nullable column | Instant |
| Add a column with a constant default | Instant since version 11 |
| Default with `random()` or `clock_timestamp()` | **Full rewrite** |
| `varchar(50)` → `varchar(100)` or `text` | Instant |
| `int` → `bigint` | **Full rewrite** |
| Add a foreign key | Checks all rows, use `NOT VALID` |
| `SET NOT NULL` | Scan, but instant if a valid CHECK exists |
| Add a UNIQUE constraint | Build the index CONCURRENTLY first |

All need a short exclusive lock, so all need the timeout.

```sql NOT NULL without an outage
SET lock_timeout = '2s';                                   -- retry in a loop when it fails
ALTER TABLE orders ADD CONSTRAINT c_nn CHECK (country IS NOT NULL) NOT VALID;   -- instant
ALTER TABLE orders VALIDATE CONSTRAINT c_nn;               -- long, but readers and writers go on
ALTER TABLE orders ALTER country SET NOT NULL;             -- instant, uses the CHECK
ALTER TABLE orders DROP CONSTRAINT c_nn;
```

## Expand and contract
1. **Expand:** new column, nullable.
2. Code writes **both**, reads the old one.
3. **Backfill** in batches of 5,000, with pauses.
4. Compare. Code reads the new one.
5. Code writes only the new one.
6. **Contract:** drop the old one, one release later.

Each step can be rolled back. It is slow on purpose.

## What breaks in production
- Flyway runs at the start of 20 pods. 19 wait, and the readiness probe kills them. Run migrations as an own job before the rollout.
- MySQL: `ALGORITHM=INSTANT` where possible, otherwise `gh-ost` or `pt-online-schema-change`.
- `SELECT *` with prepared statements: "cached plan must not change result type" after the change.

## Interview questions
Q: `id` is an int and will be full in 3 months. 2 billion rows. Plan?
A: New bigint column, trigger for new rows, backfill for days, unique index CONCURRENTLY, the same for all foreign keys. Then in one short transaction switch the names and the sequence. As an emergency: use negative ids, that gives the same space again.
Q: How do you know that nobody waits for your lock?
A: `lock_timeout` for me, and I look at `pg_blocking_pids()`. I also check for long transactions before I start.
Q: Should a migration have a "down" script?
A: Rarely useful, because data written since then is lost. I go forward with a small new migration, and expand/contract keeps the old code working.

## Remember
`lock_timeout`, NOT VALID then VALIDATE, expand and contract, backfill in batches.

# create-index | CREATE INDEX
> An index is a second table that every write must keep up to date. Build it online, choose it from real queries, and delete the unused ones.

## Online, in phases
@anim 1

## Design one index
1. Columns with `=` first.
2. Then the ORDER BY column or **one** range.
3. Then `INCLUDE (...)` for columns that are only shown → index-only scan.
4. `WHERE` for a partial index, if the query has a fixed condition.

```sql One index for one important query
-- WHERE tenant = ? AND status = 'OPEN' ORDER BY due LIMIT 50, shows id and title
CREATE INDEX CONCURRENTLY ix_ticket_open
ON ticket (tenant, due) INCLUDE (id, title) WHERE status = 'OPEN';
```

`(a, b)` also serves queries on `a` alone. So an extra index on `(a)` is mostly waste.

## Which type?
| Type | For |
|---|---|
| B-tree | `=`, `<`, `BETWEEN`, order, prefix |
| GIN | JSONB, arrays, full text, trigrams. Slow to write |
| GiST | Ranges, geometry, exclusion |
| BRIN | Huge tables in time order. 1,000 times smaller, less exact |
| HNSW (`pgvector`) | Similar vectors, approximate |

## The bill
- Each index makes an insert slower, uses cache memory and stops HOT updates on its columns.
- Find unused ones: `pg_stat_user_indexes` with `idx_scan = 0`. Look at **replicas** too, and at monthly jobs.
- Bloated after many updates: `REINDEX INDEX CONCURRENTLY`.
- In MySQL: make it `INVISIBLE` first, then drop it.

## Interview questions
Q: How does a B-tree with 100 million rows answer in 4 steps?
A: Some hundred keys per 8 KB page. 300 to the power of 3 is 27 million, so 4 levels are enough. The upper levels are always in memory, so in fact there is one disk read, plus one for the row.
Q: The column has only two values. Is an index useful?
A: Not for the common value. For the rare one, a partial index is perfect: small and exact.
Q: The write rate dropped by half after a release. What do you check?
A: New indexes, first of all GIN or indexes on random UUIDs. Then locks and triggers. I measure the WAL per insert and the number of indexes on the table.

## Remember
Equal, order, include, partial. CONCURRENTLY, look for invalid ones, remove the unused.

# drop-table | DROP TABLE
> Dropping takes milliseconds. Being sure takes two releases. Rename first, drop later.

## Old code still runs
@anim 1

## Checklist before the drop
| Question | How to check |
|---|---|
| Does code still read it? | Search in **all** repositories, reports, ETL jobs |
| Does something really read it? | `pg_stat_user_tables`: `seq_scan`, `idx_scan`, last times |
| Who depends on it? | `pg_depend`, or DROP without CASCADE and read the error |
| Is there an export? | `pg_dump -t table`, restored once as a test |
| Does the law need the data? | Ask, and write the answer down |

```sql The slow, safe way
SET lock_timeout = '2s';
ALTER TABLE invoice_old RENAME TO zz_drop_2027_01_invoice_old;   -- day 0: loud errors, easy way back
REVOKE ALL ON zz_drop_2027_01_invoice_old FROM app, reporting;
-- two weeks later, after the end of the month
DROP TABLE zz_drop_2027_01_invoice_old;
```

Wait for a **month end** and a **quarter end**, because that is when forgotten jobs run.

## Details
- `DROP TABLE` needs the same exclusive lock as ALTER, on the tables of its foreign keys too. So the lock queue problem is the same.
- Dropping a column does not make the table smaller. Old rows keep the bytes until they are rewritten.
- In a normal transaction (Postgres) you can test it: `BEGIN; DROP ...; \d; ROLLBACK;`. The lock is held as long as you look.
- Never drop and create again for tests. `TRUNCATE` or a template database is faster.

## Protect production
- The application user has **no** DDL rights. Only the migration user has.
- `spring.jpa.hibernate.ddl-auto` is `validate` or `none`. The value `create` in production has deleted real companies' data.
- `flyway.cleanDisabled=true`.
- Different colours for the consoles of test and production.
- Deletion protection in the cloud, and backups in a **second account**, so that a stolen admin login cannot delete both.

## Interview questions
Q: DROP, TRUNCATE, DELETE: the difference in the internals?
A: DELETE marks rows, writes WAL for each and leaves the file as it is. TRUNCATE gives the table a new empty file. DROP also removes the entry in the catalogue. All three can be rolled back in Postgres. In Oracle and MySQL only DELETE.
Q: How fast can you restore a 2 TB database?
A: From a dump: many hours, with all index builds. From a snapshot: minutes, but the first reads are slow because blocks are loaded on demand. I know the number only if we practise. RPO and RTO must be tested values.
Q: A partitioned table: drop one partition without locking the parent?
A: `DETACH PARTITION ... CONCURRENTLY`, then drop the detached table.

## Remember
Stop using it, rename, wait a quarter end, drop. No DDL rights for the app, and test the restore.
