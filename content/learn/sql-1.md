# select | SELECT
> SELECT asks the database a question. You say which columns you want, and from which table.

## Think of it like this
A table is a big list on paper. SELECT is a stencil that you put over it: you see only the columns you cut out. The paper itself does not change.

@anim 1

## How it works
You write SELECT first, but the database works in another order. This order explains many errors:

| Step | Part | What happens |
|---|---|---|
| 1 | FROM / JOIN | Take the rows |
| 2 | WHERE | Throw away rows |
| 3 | GROUP BY | Make groups |
| 4 | HAVING | Throw away groups |
| 5 | SELECT | Choose and calculate columns |
| 6 | ORDER BY | Sort |
| 7 | LIMIT | Cut |

That is why you cannot use the alias `yearly` in WHERE: WHERE runs before SELECT, so the name does not exist yet. In ORDER BY it works.

```sql Useful small things
SELECT name || ' (' || dept || ')' AS label,   -- join texts
       salary * 12                 AS yearly,  -- calculate
       COALESCE(phone, 'none')     AS phone    -- replace NULL
FROM employees;
```

## Common mistakes
- `SELECT *` in an app. It loads columns you do not need, and it can break when somebody adds a column. Name the columns.
- Forgetting a comma: `SELECT name salary` gives **one** column called "salary" with the names inside.

## Interview questions
Q: In which order does a database execute a query?
A: FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. This is the logical order. The optimizer can change the real steps, but the result is the same.
Q: Why should you avoid SELECT * in production code?
A: It reads and sends more data than needed, it can prevent an index-only scan, and the code can break when the table changes.
Q: Why can't I use a column alias in WHERE?
A: WHERE is evaluated before SELECT, so the alias does not exist yet. I repeat the expression, or use a subquery or a CTE.

## Remember
Write: SELECT … FROM. Think: FROM first, SELECT nearly last.

# where | WHERE
> WHERE keeps only the rows for which the condition is true.

## Think of it like this
A guard at the door with a list of rules. Each row comes to the door alone, and the guard says yes or no.

@anim 1

## The conditions you need
| Condition | Meaning |
|---|---|
| `=`, `<>`, `<`, `>=` | Compare |
| `BETWEEN 10 AND 20` | 10 and 20 are included |
| `IN ('IT', 'HR')` | One of these |
| `LIKE 'A%'` | Starts with A. `%` = any text, `_` = one character |
| `IS NULL`, `IS NOT NULL` | Empty or not |
| `AND`, `OR`, `NOT` | Combine |

## AND is stronger than OR
```sql Use brackets
-- wrong: gives all HR people, plus the IT people over 80
WHERE dept = 'HR' OR dept = 'IT' AND salary > 80

-- right
WHERE (dept = 'HR' OR dept = 'IT') AND salary > 80
```

## NULL is special
NULL means "I do not know". Is an unknown value equal to 5? Unknown. Is it different from 5? Also unknown. So `dept <> 'IT'` does **not** return the rows where dept is NULL. If you want them: `WHERE dept <> 'IT' OR dept IS NULL`.

## Make it fast
- An index on the column helps: `WHERE email = '…'`.
- A function hides the column from the index: `WHERE YEAR(created) = 2026` is slow. Better: `WHERE created >= '2026-01-01' AND created < '2027-01-01'`.

## Common mistakes
- `NOT IN (subquery)` when the subquery contains a NULL: you get **no rows at all**. Use `NOT EXISTS`.
- Building the condition with string concatenation in Java. This opens the door for SQL injection. Always use `?` parameters (PreparedStatement).

## Interview questions
Q: Why does WHERE column = NULL return nothing?
A: NULL is unknown, so the comparison is unknown and not true. WHERE keeps only rows where the condition is true. The correct test is IS NULL.
Q: What is SQL injection and how do you prevent it?
A: An attacker puts SQL code into an input field, and the app puts it into the query text. I prevent it with prepared statements and parameters, so input is always treated as a value and never as code.
Q: Why can a function in WHERE make a query slow?
A: The index contains the column values, not the results of the function. The database must calculate the function for each row. I rewrite the condition as a range, or create an index on the expression.

## Remember
WHERE looks at one row at a time. NULL needs `IS NULL`. Use brackets with OR.

# order-by | ORDER BY
> ORDER BY sorts the result. Without it, the order is never guaranteed.

## Think of it like this
You sort your contacts by last name, and people with the same last name by first name. The second rule is used only when the first one is equal.

@anim 1

## How it works
```sql Typical sorting
ORDER BY salary DESC                  -- biggest first
ORDER BY dept, salary DESC            -- dept A→Z, inside: biggest salary first
ORDER BY dept DESC NULLS LAST         -- empty values at the end (PostgreSQL, Oracle)
ORDER BY created_at DESC, id DESC     -- id makes the order unique
```

Each column has its own direction. `ORDER BY dept, salary DESC` sorts dept **ascending**, and only salary descending.

## Why the last line is important
Two orders can have the same `created_at`. Then their order can change from one query to the next. With paging, a row could appear on page 1 **and** page 2, or on neither. Add a unique column at the end, usually the id.

## Is sorting slow?
Sorting many rows costs time, O(n log n), and memory. If an index already has this order, the database just reads along the index and does not sort at all. For `WHERE user_id = ? ORDER BY created_at DESC LIMIT 10`, an index on `(user_id, created_at)` is perfect.

## Common mistakes
- Believing that rows come back in insert order. It often looks like this in tests, and then it changes in production.
- Sorting numbers that are stored as text: '10' comes before '9'.

## Interview questions
Q: Is the order of rows guaranteed without ORDER BY?
A: No. The database can return them in any order, and it can change with a new plan, an index or an update.
Q: How do you make ORDER BY faster?
A: With an index that has the filter columns first and then the sort columns. Then the database reads the rows in the right order and can stop after LIMIT rows.
Q: How do you get the second highest salary?
A: With DENSE_RANK() OVER (ORDER BY salary DESC) and then the rows with rank 2. Or simply: SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees).

## Remember
No ORDER BY = no promise. Add a unique column at the end when you use pages.

# group-by | GROUP BY
> GROUP BY puts equal rows together, so you get one result line for each group.

## Think of it like this
You have a bag of coins. You make piles: all 1s, all 2s, all 5s. Then you write one line for each pile: "2-rupee coins: 14 pieces".

@anim 1

## The one rule
Every column in SELECT must be **in GROUP BY** or **inside a function** like COUNT, SUM, AVG, MIN, MAX.

```sql Right and wrong
SELECT dept, COUNT(*) FROM employees GROUP BY dept;            -- right
SELECT dept, name, COUNT(*) FROM employees GROUP BY dept;      -- error: which name?
SELECT dept, MAX(salary) FROM employees GROUP BY dept;         -- right
```

## More examples
```sql Real questions
-- Orders per day
SELECT DATE(created_at) AS day, COUNT(*) AS orders, SUM(total) AS money
FROM orders
GROUP BY DATE(created_at)
ORDER BY day;

-- Two columns: one line for each pair of dept and city
SELECT dept, city, COUNT(*) FROM employees GROUP BY dept, city;

-- Emails that exist more than once
SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;
```

The last one, "find duplicates", is a very common interview task.

## Common mistakes
- Groups with zero rows do not appear. "Orders per day" has no line for a day without orders. Join with a list of all days if you need them.
- All NULL values are put into **one** group together.

## Interview questions
Q: What does GROUP BY do?
A: It combines rows with the same values into one group and returns one row per group. Aggregate functions calculate a value for each group.
Q: How do you find duplicate emails?
A: GROUP BY email, and then HAVING COUNT(*) > 1.
Q: What is the difference between GROUP BY and PARTITION BY?
A: GROUP BY merges the rows: one row for each group. PARTITION BY in a window function keeps all rows and only adds a calculated value to each one.

## Remember
One group = one line. Every selected column is in GROUP BY or in a function.

# having | HAVING
> WHERE filters single rows before the grouping. HAVING filters whole groups after it.

## Think of it like this
A school trip. First check: "Children without a ticket stay home" (WHERE, single children). Then the children form teams. Second check: "Teams with fewer than 3 children cannot play" (HAVING, whole teams).

@anim 1

## Side by side
| | WHERE | HAVING |
|---|---|---|
| Works on | Single rows | Groups |
| Runs | Before GROUP BY | After GROUP BY |
| Can use COUNT, SUM … | No | Yes |
| Can use an index | Yes | No |

```sql Both together
SELECT cust_id, SUM(total) AS spent
FROM orders
WHERE status = 'PAID'            -- rows: only paid orders
GROUP BY cust_id
HAVING SUM(total) > 1000         -- groups: only good customers
ORDER BY spent DESC;
```

## Put it in WHERE if you can
`HAVING dept = 'IT'` often works, but it is slower: the database first groups **all** departments and then throws most of them away. `WHERE dept = 'IT'` removes the rows at the start.

## Common mistakes
- `WHERE COUNT(*) > 1`: error. At this moment there are no groups yet.
- Using an alias in HAVING, like `HAVING spent > 1000`. MySQL accepts it, PostgreSQL does not. Repeating the function always works.

## Interview questions
Q: What is the difference between WHERE and HAVING?
A: WHERE filters rows before grouping and cannot use aggregate functions. HAVING filters groups after grouping and can use them.
Q: Can you use HAVING without GROUP BY?
A: Yes. Then the whole table is one group. SELECT COUNT(*) FROM t HAVING COUNT(*) > 5 returns one row or nothing. It is rare.
Q: Which departments have more than 10 people with a salary over 50?
A: WHERE salary > 50, GROUP BY dept, HAVING COUNT(*) > 10. The salary condition is about rows, the count is about groups.

## Remember
Rows → WHERE. Groups → HAVING. Filter as early as you can.

# distinct | DISTINCT
> DISTINCT removes repeated rows from the result.

## Think of it like this
You ask the class, "From which cities are you?" 30 children answer, but you write each city only once on the board.

@anim 1

## How it works
DISTINCT looks at the **complete row** of the result, not only at the first column.

```sql What counts as equal?
SELECT DISTINCT city FROM customers;            -- each city once
SELECT DISTINCT city, name FROM customers;      -- each PAIR of city and name once
SELECT COUNT(DISTINCT city) FROM customers;     -- how many different cities?
```

Two NULLs count as equal here, so you get NULL once.

## DISTINCT or GROUP BY?
`SELECT DISTINCT city` and `SELECT city … GROUP BY city` give the same rows. Use DISTINCT for "only the different values". Use GROUP BY when you also want to count or add something.

## A warning sign
Many people add DISTINCT because a query suddenly shows double rows. Usually the real problem is a **JOIN**: one customer with three orders gives three rows. DISTINCT hides the problem and costs time for sorting or hashing. Often `EXISTS` is the right tool:

```sql Customers who ordered something
-- works, but creates many rows and then removes them
SELECT DISTINCT c.name FROM customers c JOIN orders o ON o.cust_id = c.id;

-- better: stops at the first order. Two customers named Asha stay two rows
SELECT c.name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.cust_id = c.id);
```

## Interview questions
Q: What does DISTINCT do with several columns?
A: It removes rows where all selected columns are equal. It does not work for only the first column.
Q: What is the difference between COUNT(city) and COUNT(DISTINCT city)?
A: COUNT(city) counts all rows with a city. COUNT(DISTINCT city) counts how many different cities there are.
Q: Why can DISTINCT be slow?
A: The database must compare all rows, usually by sorting or with a hash table. This needs time and memory for big results.

## Remember
DISTINCT = the whole row is different. Double rows after a JOIN? Look at the join first.

# limit-offset | LIMIT / OFFSET
> LIMIT says how many rows you want. OFFSET says how many to skip before that.

## Think of it like this
A search result with pages. Page 3 with 10 results means: skip 20, show 10.

@anim 1

## How it works
The formula: `OFFSET = (page - 1) * size`. Always use it **together with ORDER BY**, or the pages are random.

```sql In other databases
SELECT * FROM t ORDER BY id LIMIT 10 OFFSET 20;                            -- PostgreSQL, MySQL
SELECT * FROM t ORDER BY id OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY;        -- Oracle, SQL Server
```

## The two problems of OFFSET
1. **Slow for deep pages.** The database must read all skipped rows. Page 100,000 is a lot of work for 10 rows.
2. **Moving data.** You look at page 1. Meanwhile somebody adds a new row at the top. Now the last row of page 1 is also the first row of page 2.

## Keyset pagination
Remember the last row that you showed, and ask for the next ones:

```sql No skipping, always fast
SELECT * FROM orders
WHERE (created_at, id) < ('2026-05-01 10:00', 912)   -- last row of the page before
ORDER BY created_at DESC, id DESC
LIMIT 10;
```

| | OFFSET | Keyset |
|---|---|---|
| Jump to page 57 | Yes | No, only next and previous |
| Deep pages | Slow | Fast with an index |
| New rows in between | Doubles or gaps | Stable |
| Good for | Small admin tables | Feeds, endless scrolling, APIs |

## Interview questions
Q: Why is a big OFFSET slow?
A: The database cannot jump to row 1,000,000. It produces all rows before it and throws them away, so the time grows with the page number.
Q: What is keyset pagination?
A: Instead of skipping rows, I use the last seen key in WHERE, for example id > 912, with ORDER BY id and LIMIT. With an index the database jumps directly to the place, so each page is equally fast.
Q: How does Spring Data do paging?
A: With Pageable it uses LIMIT and OFFSET. A Page also runs a COUNT query for the total number. A Slice does not, so it is cheaper. For keyset paging there are Window and ScrollPosition.

## Remember
Always with ORDER BY. OFFSET reads what it skips. For big lists: keyset.

# inner-join | INNER JOIN
> INNER JOIN connects two tables and keeps only the rows that have a partner on both sides.

## Think of it like this
A dance evening. Everybody has a number. Only pairs with the same number may dance. If your number has no partner, you stay out.

@anim 1

## How it works
`ON` says which rows belong together, usually **foreign key = primary key**. `JOIN` alone means `INNER JOIN`.

One customer with three orders gives **three** result rows. The customer data is repeated. This is correct, but keep it in mind when you add numbers.

```sql Three tables
SELECT c.name, o.id, p.title, i.qty
FROM customers c
JOIN orders o      ON o.cust_id  = c.id
JOIN order_items i ON i.order_id = o.id
JOIN products p    ON p.id       = i.product_id
WHERE o.created_at >= DATE '2026-01-01';
```

Short names (`c`, `o`) are called aliases. They make the query readable.

## How does the database do it?
| Method | Idea | Good when |
|---|---|---|
| Nested loop | For each row, look up the partner in an index | One side is small |
| Hash join | Put one table into a hash map, then check the other | Both big, no useful index |
| Merge join | Walk through two sorted lists together | Both already sorted |

You do not choose it. The optimizer does. You can see it with `EXPLAIN`.

## Common mistakes
- Forgetting the `ON` condition or writing it wrong. Every row is combined with every row: 1000 × 1000 = one million rows (a **cross join**).
- No index on the foreign key. PostgreSQL does not create it for you.
- Adding `SUM(o.total)` after joining order_items: each order is counted once per item, so the sum is too big.

## Interview questions
Q: What is the difference between INNER JOIN and LEFT JOIN?
A: INNER JOIN returns only rows with a match in both tables. LEFT JOIN returns all rows of the left table, and NULL for the right side if there is no match.
Q: What is a self join?
A: A table joined with itself, with two aliases. Example: employees e JOIN employees m ON m.id = e.manager_id shows each employee with their manager.
Q: Which index helps a join?
A: An index on the join columns, usually the foreign key. The primary key on the other side has an index already.

## Remember
Only pairs survive. One-to-many repeats the "one" side. Index your foreign keys.

# left-join | LEFT JOIN
> LEFT JOIN keeps every row of the left table, even when the right table has no partner for it.

## Think of it like this
A teacher has a class list (left) and a pile of homework (right). The teacher reads the whole list. If there is no homework for a child, the child is still on the list, with "nothing" next to the name.

@anim 1

## All joins in one table
| Join | Keeps |
|---|---|
| INNER | Only matches |
| LEFT | All from the left + matches |
| RIGHT | All from the right + matches (rare, just swap the tables) |
| FULL | Everything from both sides |
| CROSS | Every combination |

## Trap 1: a WHERE that destroys your LEFT JOIN
```sql ON or WHERE?
-- wrong: customers without orders disappear, because NULL = 'PAID' is not true
SELECT c.name, o.id
FROM customers c LEFT JOIN orders o ON o.cust_id = c.id
WHERE o.status = 'PAID';

-- right: the condition belongs to the join
SELECT c.name, o.id
FROM customers c LEFT JOIN orders o ON o.cust_id = c.id AND o.status = 'PAID';
```

## Trap 2: counting
```sql Orders per customer, including zero
SELECT c.name, COUNT(o.id) AS orders      -- not COUNT(*)!
FROM customers c LEFT JOIN orders o ON o.cust_id = c.id
GROUP BY c.id, c.name;
```

`COUNT(*)` would give 1 for customers without orders, because the row with NULL is also a row.

## Interview questions
Q: How do you find customers without any order?
A: LEFT JOIN orders and keep the rows WHERE o.id IS NULL. Or use NOT EXISTS, which says it more directly.
Q: What happens if you put a condition on the right table into WHERE?
A: The rows with NULL are removed, so the LEFT JOIN acts like an INNER JOIN. The condition must be in the ON part.
Q: Why COUNT(o.id) and not COUNT(*)?
A: COUNT(*) counts rows, also the row that LEFT JOIN created with NULLs. COUNT(o.id) ignores NULL, so the result is 0 for customers without orders.

## Remember
Left side stays complete. Conditions on the right table go into ON. Count a column of the right table, not `*`.

# count-sum-avg | COUNT, SUM, AVG
> Aggregate functions take many values and give back one.

## Think of it like this
At the end of the day, a shop owner does not read every receipt again. They want three numbers: how many receipts, how much money, and the average.

@anim 1

## The functions
| Function | Gives | With NULL |
|---|---|---|
| `COUNT(*)` | Number of rows | Counts all rows |
| `COUNT(col)` | Number of values | Skips NULL |
| `COUNT(DISTINCT col)` | Number of different values | Skips NULL |
| `SUM(col)` | Total | Skips NULL |
| `AVG(col)` | Average | Skips NULL |
| `MIN`, `MAX` | Smallest, biggest | Skip NULL |

If there are **no rows at all**, COUNT gives 0, but SUM, AVG, MIN and MAX give **NULL**. In a report write `COALESCE(SUM(total), 0)`.

## Count with a condition
```sql Several counts in one query
SELECT COUNT(*)                                        AS all_orders,
       COUNT(CASE WHEN status = 'PAID' THEN 1 END)     AS paid,
       COUNT(*) FILTER (WHERE status = 'CANCELLED')    AS cancelled,  -- PostgreSQL
       ROUND(AVG(total), 2)                            AS average
FROM orders;
```

One pass over the table instead of three queries. This is a good trick to show in an interview.

## Common mistakes
- Mixing a normal column and an aggregate without GROUP BY: `SELECT name, MAX(salary) FROM employees` is an error in most databases.
- Whole number division: in PostgreSQL `SUM(a) / COUNT(*)` with integers cuts the decimals: 7 / 2 = 3. Write `SUM(a) * 1.0 / COUNT(*)` or use AVG.

## Interview questions
Q: What is the difference between COUNT(*), COUNT(1) and COUNT(column)?
A: COUNT(*) and COUNT(1) both count rows, with the same speed. COUNT(column) counts only the rows where the column is not NULL.
Q: What does SUM return for an empty table?
A: NULL, not 0. I use COALESCE(SUM(x), 0) if I need a number.
Q: How do you show the employee with the highest salary?
A: SELECT * FROM employees WHERE salary = (SELECT MAX(salary) FROM employees). This also returns several people if they share the highest salary.

## Remember
`COUNT(*)` counts rows, everything else skips NULL. An empty SUM is NULL.
