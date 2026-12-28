# case-when | CASE WHEN
> CASE is the if / else of SQL. It returns a different value depending on a condition.

## Think of it like this
A machine sorts apples. Bigger than 9 cm → box A. If not, bigger than 6 cm → box B. Everything else → box C. Each apple goes into the first box that fits.

@anim 1

## Where can you use it?
Everywhere a value can stand: in SELECT, in ORDER BY, inside SUM and COUNT, in UPDATE.

```sql Three useful patterns
-- 1. Own sort order
ORDER BY CASE status WHEN 'URGENT' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END

-- 2. Rows to columns (pivot)
SELECT dept,
       SUM(CASE WHEN year = 2025 THEN amount ELSE 0 END) AS y2025,
       SUM(CASE WHEN year = 2026 THEN amount ELSE 0 END) AS y2026
FROM sales GROUP BY dept;

-- 3. Different changes in one UPDATE
UPDATE employees
SET salary = CASE WHEN dept = 'IT' THEN salary * 1.10 ELSE salary * 1.05 END;
```

A classic interview task: "Swap all 'M' and 'F' with one statement." The answer is pattern 3: `SET sex = CASE WHEN sex = 'M' THEN 'F' ELSE 'M' END`.

## Common mistakes
- Conditions in the wrong order. The first true one wins, so put the strictest condition first.
- No ELSE. Then the value is NULL, and nobody notices.
- Mixing types: `THEN 'none' ELSE 5` is an error in most databases. All results need the same type.

## Interview questions
Q: What does CASE return if no condition is true and there is no ELSE?
A: NULL.
Q: How do you turn rows into columns?
A: With conditional aggregation: SUM(CASE WHEN month = 1 THEN amount END) for each column, together with GROUP BY.
Q: What is the difference between COALESCE and CASE?
A: COALESCE(a, b) is a short form for: if a is not NULL then a, else b. CASE can test any condition.

## Remember
First true condition wins. Always write ELSE. Together with SUM it makes pivot tables.

# with-cte | WITH (CTE)
> A CTE gives a name to a part of your query, so you can read a big query step by step.

## Think of it like this
A recipe. "First make the dough. Then make the sauce. Then put the sauce on the dough." Nobody writes this in one single sentence.

@anim 1

## How it works
CTE means *common table expression*. It exists only during this one query.

```sql Several steps
WITH paid AS (
  SELECT * FROM orders WHERE status = 'PAID'
),
per_customer AS (
  SELECT cust_id, SUM(total) AS spent, COUNT(*) AS cnt
  FROM paid
  GROUP BY cust_id
)
SELECT c.name, p.spent
FROM per_customer p
JOIN customers c ON c.id = p.cust_id
WHERE p.cnt >= 3
ORDER BY p.spent DESC;
```

You can read it from top to bottom. You can also test each step alone, which helps a lot when the result is wrong.

## Recursive CTE
It can call itself. This is how you read a tree, for example "all people below this boss":

```sql All employees under manager 1
WITH RECURSIVE team AS (
  SELECT id, name, 1 AS level FROM employees WHERE id = 1      -- start
  UNION ALL
  SELECT e.id, e.name, t.level + 1
  FROM employees e JOIN team t ON e.manager_id = t.id          -- next level
)
SELECT * FROM team;
```

It starts with one row, finds the people below, then the people below them, until nobody is left.

## CTE, subquery, view or temp table?
| | Lives | Good for |
|---|---|---|
| CTE | One query | Readable steps, recursion |
| Subquery | One query | Short things |
| View | Until you drop it | A query that many people use |
| Temp table | One session | Big intermediate results used many times |

## Interview questions
Q: What is a CTE and why use it?
A: A named result inside one query, written with WITH. It makes long queries readable, can be used several times in the same query, and it can be recursive.
Q: Is a CTE faster than a subquery?
A: Usually it is the same. PostgreSQL since version 12 puts a simple CTE that is used once directly into the main query. If it is used several times, it is normally calculated once and saved.
Q: When do you need a recursive CTE?
A: For hierarchies with unknown depth, like an organisation chart, folders, categories or comments with replies.

## Remember
WITH name AS (…) = one clear step. RECURSIVE for trees.

# row-number | ROW_NUMBER() OVER
> A window function looks at a group of rows, but it keeps every row and just adds a value.

## Think of it like this
After a race, each runner gets a place number. The runners do not disappear, they only get a number. With several age groups, the counting starts at 1 in each group.

@anim 1

## How to read it
```sql The parts
ROW_NUMBER() OVER (
  PARTITION BY dept        -- start again for each dept
  ORDER BY salary DESC     -- count in this order
)
```

## Three ways to number, when values are equal
| Salary | ROW_NUMBER | RANK | DENSE_RANK |
|---|---|---|---|
| 95 | 1 | 1 | 1 |
| 90 | 2 | 2 | 2 |
| 90 | 3 | 2 | 2 |
| 70 | 4 | **4** | **3** |

- `ROW_NUMBER`: always different numbers.
- `RANK`: the same place for equals, then a gap.
- `DENSE_RANK`: the same place for equals, no gap. Use this for "the second highest salary".

## More window functions
```sql Running total and comparison with the day before
SELECT day, amount,
       SUM(amount) OVER (ORDER BY day)          AS running_total,
       amount - LAG(amount) OVER (ORDER BY day) AS change,
       AVG(amount) OVER (PARTITION BY shop)     AS shop_average
FROM sales;
```

`LAG` reads the row before, `LEAD` the row after.

## Delete duplicates
```sql Keep the oldest row of each email (PostgreSQL)
DELETE FROM users WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn FROM users
  ) x WHERE rn > 1
);
```

## Common mistakes
- `WHERE ROW_NUMBER() OVER (…) = 1`: error. Window functions run after WHERE. Put them in a CTE or a subquery first.

## Interview questions
Q: What is the difference between ROW_NUMBER, RANK and DENSE_RANK?
A: ROW_NUMBER gives each row a unique number. RANK gives equal rows the same number and then leaves a gap. DENSE_RANK does the same without a gap.
Q: How do you get the top 3 earners in each department?
A: Number the rows with DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) in a CTE, and select the rows with rank <= 3.
Q: What is the difference between a window function and GROUP BY?
A: GROUP BY returns one row for each group. A window function returns all rows and adds a value calculated over the group.

## Remember
PARTITION = groups, ORDER = counting order, all rows stay. "Top N per group" → this.

# insert-into | INSERT INTO
> INSERT adds new rows. The database checks all rules before it accepts them.

## Think of it like this
You fill in a form at an office. If a required field is empty, or your number is already used by somebody, the form comes back.

@anim 1

## The forms you need
```sql Insert in different ways
-- several rows at once: much faster than many single inserts
INSERT INTO users (name, email) VALUES
  ('Asha', 'asha@mail.com'),
  ('Ravi', 'ravi@mail.com');

-- copy from another table
INSERT INTO archive (id, total)
SELECT id, total FROM orders WHERE created_at < DATE '2025-01-01';

-- get the new id back (PostgreSQL)
INSERT INTO users (name, email) VALUES ('Zoya', 'zoya@mail.com') RETURNING id;
```

## Upsert: insert or update
| Database | Syntax |
|---|---|
| PostgreSQL | `ON CONFLICT (email) DO UPDATE SET …` |
| MySQL | `ON DUPLICATE KEY UPDATE …` |
| Oracle, SQL Server, PostgreSQL 15+ | `MERGE` |

Why not "first SELECT, then INSERT or UPDATE" in Java? Because two requests can run at the same moment. Both see "not there", both insert. With an upsert the database decides, and it is safe.

## From Java
Always use parameters, and batches for many rows:

```java JDBC batch
try (var ps = con.prepareStatement("INSERT INTO users (name, email) VALUES (?, ?)")) {
    for (User u : users) {
        ps.setString(1, u.name());
        ps.setString(2, u.email());
        ps.addBatch();
    }
    ps.executeBatch();        // one trip to the database instead of thousands
}
```

## Common mistakes
- `INSERT INTO users VALUES (…)` without column names. It breaks when somebody adds a column.
- Inserting 100,000 rows one by one, each in its own transaction.

## Interview questions
Q: How do you insert many rows quickly?
A: Multi-row inserts or JDBC batches inside one transaction. For very big files I use the bulk tool of the database, like COPY in PostgreSQL.
Q: What is an upsert?
A: One statement that inserts a row, or updates it if the unique key exists already. It is atomic, so it is safe with parallel requests.
Q: How do you get the generated id after an insert?
A: With RETURNING in PostgreSQL, or with Statement.RETURN_GENERATED_KEYS and getGeneratedKeys() in JDBC. JPA puts it into the entity for you.

## Remember
Name the columns. Many rows = batch. Insert or update = upsert.

# update | UPDATE
> UPDATE changes values in rows that already exist. WHERE decides which rows.

## Think of it like this
You correct names with a pen in a list. WHERE is your finger that points to the right line. Without the finger, you write the same name on every line.

@anim 1

## Safe habits
1. Write the same WHERE as a **SELECT first** and look at the rows.
2. Start a transaction: `BEGIN;`
3. Run the UPDATE and check the number of changed rows.
4. `COMMIT;` if it is right, `ROLLBACK;` if not.

```sql Typical updates
UPDATE accounts SET balance = balance - 100 WHERE id = 1;     -- uses the current value

UPDATE orders o SET cust_name = c.name                         -- with another table (PostgreSQL)
FROM customers c WHERE c.id = o.cust_id;
```

## Two users at the same time: the lost update
Two people read stock = 5. Both calculate 5 − 1 in Java, and both write 4. Two items are sold, but the stock went down only by one.

Three solutions:

```sql Protect against lost updates
-- 1. Let the database calculate, with a condition
UPDATE products SET stock = stock - 1 WHERE id = 7 AND stock > 0;     -- 0 rows changed = sold out

-- 2. Pessimistic: lock the row while you work
SELECT * FROM products WHERE id = 7 FOR UPDATE;

-- 3. Optimistic: a version column
UPDATE products SET stock = 4, version = 9 WHERE id = 7 AND version = 8;   -- 0 rows = somebody was faster
```

Number 3 is what `@Version` does in JPA.

## Interview questions
Q: You ran an UPDATE without WHERE in production. What now?
A: If the transaction is still open, ROLLBACK. If it is committed, I need a backup or point-in-time recovery, or an audit table. To avoid it: transactions, a SELECT first, and limited rights in production.
Q: What is the difference between optimistic and pessimistic locking?
A: Pessimistic locks the row, so others wait. It is good when conflicts are frequent. Optimistic does not lock, but checks a version at the end and fails if somebody changed the row. It is good when conflicts are rare.
Q: How do you prevent selling the last item twice?
A: With one atomic statement: UPDATE … SET stock = stock - 1 WHERE id = ? AND stock > 0. If zero rows changed, the item is sold out.

## Remember
SELECT first, then UPDATE. Never without WHERE. Let the database do the arithmetic.

# delete | DELETE
> DELETE removes rows. Foreign keys protect you from leaving broken links behind.

## Think of it like this
You want to remove a folder from the office, but other papers say "see folder 12". If you throw it away, these notes lead to nothing.

@anim 1

## What happens to the children?
| Rule on the foreign key | When the parent is deleted |
|---|---|
| `NO ACTION` / `RESTRICT` (default) | Error, nothing is deleted |
| `ON DELETE CASCADE` | The children are deleted too |
| `ON DELETE SET NULL` | The children stay, their link becomes NULL |

Use CASCADE for parts that make no sense alone, like the lines of an order. Do not use it for important data, like the invoices of a customer.

## Soft delete
```sql Hide instead of delete
UPDATE users SET deleted_at = NOW() WHERE id = 5;
SELECT * FROM users WHERE deleted_at IS NULL;          -- you need this in every query
```

Good: you can restore it, and you keep the history. Bad: every query needs the condition, and unique rules become harder. Also, privacy laws can require a real delete.

## Deleting millions of rows
One huge DELETE holds locks for a long time and fills the log. Delete in small parts:

```sql Small parts (PostgreSQL)
DELETE FROM logs WHERE id IN (
  SELECT id FROM logs WHERE created_at < DATE '2025-01-01' LIMIT 5000
);  -- repeat until 0 rows
```

If you remove old data every month, split the table into monthly **partitions**. Then you just drop an old partition, which takes a moment.

## Interview questions
Q: What is the difference between DELETE and TRUNCATE?
A: DELETE removes rows one by one, can have a WHERE and fires triggers. TRUNCATE empties the whole table at once, is much faster and has no WHERE.
Q: What does ON DELETE CASCADE do?
A: When the parent row is deleted, the database automatically deletes all child rows that point to it.
Q: What are the pros and cons of soft delete?
A: Pros: restore and history. Cons: the table grows, each query must filter the deleted rows, and unique constraints need to ignore them, for example with a partial index.

## Remember
WHERE first. Children: RESTRICT, CASCADE or SET NULL. Big deletes in small parts.

# create-table | CREATE TABLE
> CREATE TABLE defines the columns, their types, and the rules that keep your data clean.

## Think of it like this
You design a paper form. You decide which fields exist, which must be filled in, and what is allowed in each field. A good form stops mistakes before they happen.

@anim 1

## The rules (constraints)
| Rule | Meaning |
|---|---|
| `PRIMARY KEY` | Identifies the row: unique and not NULL |
| `FOREIGN KEY` / `REFERENCES` | Must exist in the other table |
| `NOT NULL` | Must have a value |
| `UNIQUE` | No two rows with the same value |
| `CHECK (…)` | Your own condition |
| `DEFAULT` | Used when no value is given |

## Which type?
- **Money**: `NUMERIC(10,2)`, never FLOAT.
- **Text**: `TEXT` or `VARCHAR(n)`. Phone numbers and postal codes are text too, because "0171" loses its zero as a number.
- **Time**: `TIMESTAMPTZ` (with time zone) in PostgreSQL.
- **Yes/no**: `BOOLEAN`.

## Normalization in one minute
Store each fact only **once**.

- **1NF**: one value per field. Not "red, blue, green" in one column.
- **2NF**: each column depends on the **whole** key, not on a part of it.
- **3NF**: columns depend only on the key. Do not store the city name in each order when it belongs to the customer.

If a customer moves and you must change 500 rows, the design is wrong. Sometimes you break the rule on purpose to read faster. That is **denormalization**.

## A many-to-many relation needs a third table
```sql Students and courses
CREATE TABLE enrollment (
  student_id BIGINT REFERENCES students(id),
  course_id  BIGINT REFERENCES courses(id),
  PRIMARY KEY (student_id, course_id)     -- the same pair only once
);
```

## Interview questions
Q: What is the difference between a primary key and a unique key?
A: Both make values unique. A table has only one primary key, and it can never be NULL. A table can have several unique keys, and they usually allow NULL.
Q: Why not use FLOAT for money?
A: FLOAT stores binary approximations. 0.1 + 0.2 gives 0.30000000000000004. NUMERIC is exact.
Q: Auto-increment id or UUID?
A: Auto-increment is small and fast, but it needs one central counter and shows how many rows you have. A UUID can be created anywhere, which is good for distributed systems, but it is bigger. Random UUIDs also make inserts into the index slower. UUIDv7 is sorted by time and solves this.

## Remember
Types + rules = clean data. Each fact only once. Money is NUMERIC.

# alter-table | ALTER TABLE
> ALTER TABLE changes the structure of a table that already exists and has data in it.

## Think of it like this
You change a house while people live in it. A new room is easy. Moving a wall needs a plan, because nobody may get hurt.

@anim 1

## The usual changes
```sql Examples (PostgreSQL)
ALTER TABLE users ADD COLUMN phone TEXT;
ALTER TABLE users DROP COLUMN phone;
ALTER TABLE users RENAME COLUMN name TO full_name;
ALTER TABLE users ALTER COLUMN age TYPE BIGINT;
ALTER TABLE users ADD CONSTRAINT uq_email UNIQUE (email);
```

## Change a live system without downtime
Imagine you rename `name` to `full_name`. During the deployment, the old and the new version of your app run at the same time. The old one still asks for `name` and crashes.

The safe way is called **expand and contract**:
1. **Expand**: add the new column `full_name`. The old app does not care.
2. The new app writes to **both** columns.
3. Fill the old rows in small parts (backfill).
4. The new app reads only from `full_name`.
5. **Contract**: when no old version is running, drop `name`.

## Migrations as code
Never change a production table by hand. Write a file, and a tool runs each file exactly once on every system:

```sql V7__add_phone_to_users.sql (Flyway)
ALTER TABLE users ADD COLUMN phone TEXT;
```

Flyway and Liquibase remember in a table which files already ran. So your laptop, the test system and production have the same structure.

## Common mistakes
- Adding a `NOT NULL` column without a default to a table with rows: error.
- A change that rewrites the complete table (like some type changes) blocks all users for minutes.
- Editing a migration file that already ran. Write a new one.

## Interview questions
Q: How do you rename a column without downtime?
A: With expand and contract: add the new column, write to both, backfill, switch the reads, and drop the old column in a later release.
Q: What are Flyway and Liquibase for?
A: They version database changes. Each change is a file in Git, and the tool runs the missing ones in order and only once.
Q: Why can ALTER TABLE be dangerous on a big table?
A: It needs an exclusive lock. Some changes also rewrite the whole table, so all other queries wait. I set a lock timeout, choose changes that do not rewrite, and test with real data sizes.

## Remember
Add → fill → switch → remove. Every change is a migration file.

# create-index | CREATE INDEX
> CREATE INDEX builds a sorted helper list, so the database can jump to the right rows.

## Think of it like this
The index at the end of a book: sorted words with page numbers. You do not read the book to find a word.

@anim 1

## Kinds of indexes
```sql Useful indexes (PostgreSQL)
CREATE INDEX idx_orders_user_date ON orders (user_id, created_at DESC);  -- several columns
CREATE UNIQUE INDEX uq_users_email ON users (email);                     -- fast and unique
CREATE INDEX idx_users_lower ON users (LOWER(email));                    -- for a function
CREATE INDEX idx_open ON orders (created_at) WHERE status = 'OPEN';      -- only a part
CREATE INDEX CONCURRENTLY idx_big ON logs (created_at);                  -- does not block writes
```

## The rule for several columns
An index on `(user_id, created_at)` is like a phone book: last name, then first name.

| Query | Does the index help? |
|---|---|
| `WHERE user_id = 5` | Yes |
| `WHERE user_id = 5 AND created_at > …` | Yes, very well |
| `WHERE created_at > …` | Not really: the first column is missing |
| `WHERE user_id = 5 ORDER BY created_at` | Yes, no extra sorting |

Good order: columns with `=` first, then the column with a range or ORDER BY.

## Is it really used?
```sql Ask the database
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 5;
-- Seq Scan   = reads the complete table
-- Index Scan = uses the index
-- "rows=" estimated and real far apart? Run ANALYZE orders;
```

A Seq Scan is not always bad. For a small table, or when you need most rows, it is faster than jumping around.

## The price
Each index needs disk space and makes INSERT, UPDATE and DELETE slower. Remove indexes that nobody uses. In PostgreSQL you see them in `pg_stat_user_indexes` with `idx_scan = 0`.

## Interview questions
Q: What is the difference between a clustered and a non-clustered index?
A: With a clustered index the table rows themselves are stored in index order, so there can be only one. In MySQL InnoDB this is the primary key. A non-clustered index is a separate structure that points to the rows.
Q: How do you find out why a query is slow?
A: I run EXPLAIN ANALYZE and look for full scans of big tables, wrong row estimates and expensive sorts. Then I add or change an index, or rewrite the query, and measure again.
Q: Which columns should get an index?
A: Columns in WHERE, JOIN and ORDER BY of frequent queries, with many different values. Foreign keys too. Not columns with only a few values, like a boolean, except as a partial index.

## Remember
Index for WHERE, JOIN, ORDER BY. "=" columns first. Check with EXPLAIN.

# drop-table | DROP TABLE
> DROP TABLE removes the table completely: the data, the structure, the indexes.

## Think of it like this
**DELETE** takes books out of a shelf, one by one. **TRUNCATE** empties the shelf in one go. **DROP** burns the shelf.

@anim 1

## The famous comparison
| | DELETE | TRUNCATE | DROP |
|---|---|---|---|
| Removes | Rows you choose | All rows | The whole table |
| WHERE | Yes | No | No |
| Speed | Slow for many rows | Very fast | Very fast |
| Structure stays | Yes | Yes | No |
| Row triggers | Fire | Do not fire | Do not fire |
| Type | DML | DDL | DDL |
| Rollback | Yes | PostgreSQL, SQL Server: yes. Oracle, MySQL: no | PostgreSQL, SQL Server: yes. Oracle, MySQL: no |

## The families of SQL commands
- **DDL** (structure): CREATE, ALTER, DROP, TRUNCATE
- **DML** (data): INSERT, UPDATE, DELETE (many also count SELECT)
- **DCL** (rights): GRANT, REVOKE
- **TCL** (transactions): COMMIT, ROLLBACK, SAVEPOINT

## Safe habits
```sql Think before you drop
DROP TABLE IF EXISTS temp_import;          -- no error if it is gone already

ALTER TABLE old_orders RENAME TO old_orders_2026_12;   -- first rename and wait some weeks
DROP TABLE old_orders_2026_12;                         -- then really drop
```

- `CASCADE` also removes views and foreign keys that depend on the table. Read the list first.
- The database user of your app should not have the right to drop tables. Then a bug or an SQL injection cannot do it either.

## Interview questions
Q: What is the difference between DELETE, TRUNCATE and DROP?
A: DELETE removes chosen rows and can be rolled back. TRUNCATE quickly removes all rows but keeps the table. DROP removes the table itself with its data, indexes and rules.
Q: Can you roll back a DROP TABLE?
A: It depends on the database. In PostgreSQL and SQL Server, DDL is part of the transaction, so yes, before the commit. In MySQL and Oracle, DDL commits automatically. After that only a backup helps, or the recycle bin in Oracle.
Q: What is the difference between DDL and DML?
A: DDL changes the structure, like CREATE, ALTER and DROP. DML changes the data, like INSERT, UPDATE and DELETE.

## Remember
DELETE = rows. TRUNCATE = all rows. DROP = everything. Backup first.
