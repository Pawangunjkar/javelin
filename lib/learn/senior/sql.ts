import { scene, type Anim } from '../stage';

export const sql: Record<string, Anim[]> = {
  select: [
    scene('What SELECT * really reads', 310, (s) => {
      s.node('q', 60, 60, 'SELECT *', 'terminal', { s: '50 rows', tone: 'blue', w: 100 });
      s.node('i', 210, 60, 'Index', 'search', { s: 'status, id', tone: 'amber', w: 100 });
      s.node('h', 355, 60, 'Table', 'db', { s: '8 KB pages', tone: 'violet', w: 100 });
      s.node('t', 355, 220, 'TOAST', 'disk', { s: 'big values', tone: 'gray', w: 100 });
      s.node('n', 60, 220, 'App heap', 'cpu', { s: '-', w: 108 });
      s.link('q>i', 'i>h', 'h>t', 't>n~');
      s.text('x', 210, 285, '', { fs: 14 });
      s.step('The screen shows 50 order numbers. The code says SELECT star, because it is easy.', 'q>i');
      s.step('The index has the id already. But star needs all columns, so 50 random page reads in the table follow.', 'i>h !red *6', { h: 'red|50 page reads' });
      s.step('There is a column with a big JSON document. Values over 2 kilobytes are stored outside, in the TOAST table. So 50 more lookups, and unpacking.', 'h>t !red *6', { t: 'red|50 x 200 KB' });
      s.step('Then 10 megabytes travel over the network, and Hibernate makes objects from it. The garbage collector works for data that nobody sees.', 't>n 10 MB !red *4', { n: 'red|10 MB garbage', x: { t: '120 ms', tone: 'red' } });
      s.step('Ask only for what you need: SELECT id. An index-only scan reads 3 pages and never touches the table.', { q: 'green|50 rows|SELECT id', i: 'green|3 pages', 'h,t': 'dim gray', n: 'green|2 KB', x: { t: '0.3 ms', tone: 'green' } }, 'q>i !green', 'i>n 2 KB !green');
      s.step('It works only when the visibility map is fresh. Vacuum marks pages where all rows are visible. After many updates, the scan must look into the table again.', { h: 'show amber|heap fetches', x: { t: 'watch "Heap Fetches"', tone: 'amber' } });
    }),
  ],

  where: [
    scene('NOT IN, one NULL, and zero rows', 320, (s) => {
      s.table('c', 20, 45, [40, 70], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi'], [3, 'Meera']], { name: 'customers' });
      s.table('o', 285, 45, [50, 64], ['id', 'cust'], [[10, 1], [11, 'NULL']], { name: 'orders' });
      s.text('q', 210, 195, 'id NOT IN (SELECT cust FROM orders)', { fs: 13.5 });
      s.text('r', 210, 235, '', { fs: 14 });
      s.text('u', 210, 275, '', { fs: 13.5 });
      s.step('Which customers have no order? Everybody writes NOT IN. We expect Ravi and Meera.');
      s.step('Look at Ravi, id 2. NOT IN means: 2 is not 1, AND 2 is not NULL.', { c1: 'amber', r: { t: '2 <> 1 AND 2 <> NULL' } });
      s.step('A comparison with NULL is not true and not false. It is unknown. True AND unknown is unknown.', { o1: 'red', r: { t: 'true AND unknown = unknown', tone: 'red' } });
      s.step('WHERE keeps only true. So Ravi is out, Meera is out, and the result is empty. No error, just wrong.', { 'c0,c1,c2': 'dim red', u: { t: '0 rows', tone: 'red' } });
      s.step('NOT EXISTS asks another question: is there a row that fits? For Ravi there is none, so Ravi stays.', { 'c0,c1,c2': 'show plain', q: { t: 'WHERE NOT EXISTS (... o.cust = c.id)', tone: 'green', fs: 13 }, r: { t: '' } }, { 'c1,c2': 'green', c0: 'dim', u: { t: '2 rows: Ravi, Meera', tone: 'green' } });
      s.step('It is also faster: the planner makes a hash anti join. NOT IN often runs the subquery as a list for every row.', { r: { t: 'Hash Anti Join', tone: 'cyan' } });
      s.step('To compare two columns that may be NULL, use IS DISTINCT FROM. It gives only true or false.', { q: { t: 'old.vat IS DISTINCT FROM new.vat', tone: 'cyan' }, 'r,u': { t: '' } });
    }),
  ],

  'order-by': [
    scene('Top 3 without sorting everything', 300, (s) => {
      const v = [7, 2, 9, 4, 1, 8];
      v.forEach((n, i) => s.cell(`v${i}`, 45 + i * 66, 50, String(n), { w: 48, h: 38 }));
      s.zone('h', 60, 115, 300, 70, 'heap of 3', { tone: 'amber' });
      s.text('t', 210, 220, 'ORDER BY x LIMIT 3', { fs: 14.5 });
      s.text('u', 210, 260, '', { fs: 14 });
      s.step('A million rows, sorted by x, but only the first 3 are needed. A full sort needs memory for all rows.');
      s.step('Postgres keeps only a heap with the best 3 so far. The first three go in.', { v0: { x: 120, y: 155, tone: 'amber' }, v1: { x: 210, y: 155, tone: 'amber' }, v2: { x: 300, y: 155, tone: 'amber' } });
      s.step('4 is smaller than the worst one, 9. So 9 goes out and 4 comes in.', { v2: { y: 30, o: 0 } }, { v3: { x: 300, y: 155, tone: 'amber' } });
      s.step('1 throws out the 7. 8 is not good enough and is dropped at once. Memory: always 3 rows.', { v0: { y: 30, o: 0 } }, { v4: { x: 120, y: 155, tone: 'amber' } }, { v5: { tone: 'red', o: 0.3 }, u: { t: 'top-N heapsort, Memory: 25 kB', tone: 'green' } });
      s.step('Without LIMIT, all rows are sorted. When they need more than work_mem, 4 megabytes by default, the sort goes to disk.', { t: { t: 'ORDER BY x' }, u: { t: 'external merge, Disk: 850 MB', tone: 'red' } });
      s.step('More work_mem helps, but it counts per sort and per connection. 200 connections times 256 megabytes is 50 gigabytes.', { u: { t: 'SET LOCAL work_mem = 256MB', tone: 'amber' } });
      s.step('Best of all: an index in the right order. Then there is no sort. The database reads the first 3 entries and stops.', { t: { t: 'Index Scan, LIMIT 3' }, u: { t: '4 pages, 0.05 ms', tone: 'green' } });
    }),
  ],

  'group-by': [
    scene('Hash or sort: two ways to make groups', 320, (s) => {
      s.table('r', 15, 40, [44, 46], ['city', 'eur'], [['PUN', 5], ['BER', 7], ['PUN', 3], ['BER', 1], ['ROM', 4]], { name: 'rows' });
      s.node('h', 235, 75, 'HashAggregate', 'cpu', { s: 'one entry per group', tone: 'blue', w: 150 });
      s.node('g', 235, 195, 'GroupAggregate', 'queue', { s: 'needs sorted input', tone: 'violet', w: 150 });
      s.node('d', 370, 75, 'Disk', 'disk', { tone: 'gray', w: 70 });
      s.link('r2>h', 'r3>g', 'h-d~');
      s.text('t', 240, 285, '', { fs: 14 });
      s.step('Hash: read each row once, find its group in a hash table, add the number. No sorting.', 'r2>h *5', { h: '|BER 8, PUN 8, ROM 4' });
      s.step('Great with few groups. The memory is for the number of groups, not for the number of rows.', { t: { t: '100M rows, 200 groups: fast', tone: 'green' } });
      s.step('With 50 million groups the table is too big for memory and is written to disk in parts. The plan shows Batches and Disk Usage.', { h: 'red|50M groups', d: 'red|spill' }, 'h>d !red *5', { t: { t: 'Batches: 65, Disk: 3 GB', tone: 'red' } });
      s.step('The other way: rows come sorted, for example from an index. Then only one group is open at a time. Nearly no memory.', { h: 'gray', d: 'gray' }, 'r3>g BER | r3>g PUN *2', { g: 'green|one group at a time', t: { t: 'Index Scan + GroupAggregate', tone: 'green' } });
      s.step('The planner guesses the number of groups from statistics. For two columns that belong together, like city and zip, it multiplies and is far too high.', { t: { t: 'guess 90M groups, real 8,000', tone: 'red' } });
      s.step('CREATE STATISTICS tells it about the dependency. Then it chooses right again.', { t: { t: 'CREATE STATISTICS (ndistinct)', tone: 'green' } });
    }),
  ],

  having: [
    scene('Who bought ALL products of the list?', 320, (s) => {
      s.table('b', 15, 40, [60, 60], ['cust', 'prod'], [['Asha', 'pen'], ['Asha', 'ink'], ['Ravi', 'pen'], ['Ravi', 'pen'], ['Mia', 'ink']], { name: 'bought' });
      s.node('l', 330, 65, 'pen, ink', 'cart', { s: 'needed: 2', tone: 'amber', w: 110 });
      s.table('g', 230, 145, [60, 56, 64], ['cust', 'count', 'distinct'], [['Asha', 2, 2], ['Ravi', 2, 1], ['Mia', 1, 1]], { name: 'groups' });
      for (const id of ['g.h', 'g.n', 'g0', 'g1', 'g2']) s.set(id, 'hide');
      s.text('t', 210, 280, '', { fs: 14 });
      s.step('A classic interview question: which customers bought every product of a list? This is called relational division.');
      s.step('Step 1: keep only rows with the needed products. Step 2: make groups per customer and count.', { 'g.h,g.n,g0,g1,g2': 'show' }, 'b1>g0 | b3>g1 | b4>g2');
      s.step('HAVING count equals 2 gives Asha and Ravi. But Ravi bought two pens and no ink. Wrong.', { g0: 'amber', g1: 'red', t: { t: 'HAVING count(*) = 2  : wrong', tone: 'red' } });
      s.step('Count the different products. Now only Asha is left.', { g0: 'green', 'g1,g2': 'dim', t: { t: 'HAVING count(DISTINCT prod) = 2', tone: 'green' } });
      s.step('HAVING runs after the groups are built. A condition on a normal column belongs into WHERE, because then fewer rows are grouped.', { t: { t: 'WHERE = before, HAVING = after', tone: 'cyan' } });
      s.step('For a much bigger table: two EXISTS, one per product, can use an index and stop at the first hit. No grouping at all.', { t: { t: 'EXISTS (pen) AND EXISTS (ink)', tone: 'green' } });
    }),
  ],

  distinct: [
    scene('DISTINCT hides a join bug', 320, (s) => {
      s.table('c', 15, 45, [36, 60], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi']], { name: 'customers' });
      s.table('o', 165, 45, [44, 44], ['cust', 'eur'], [[1, 50], [1, 50], [1, 20], [2, 9]], { name: 'orders' });
      s.table('r', 305, 45, [60, 40], ['name', 'eur'], [['Asha', 50], ['Asha', 50], ['Asha', 20], ['Ravi', 9]], { name: 'join' });
      s.text('t', 210, 225, '', { fs: 14.5 });
      s.text('u', 210, 265, '', { fs: 14 });
      s.step('We want the customers that have an order. The join gives Asha three times, once per order.', 'c0>o0 | c0>o1 | c0>o2 | c1>o3', { 'r0,r1,r2': 'amber' });
      s.step('Somebody adds DISTINCT and it looks right. But the database built all rows first, and then sorted or hashed them away.', { t: { t: 'SELECT DISTINCT name', tone: 'amber' }, u: { t: '40M rows built, 2M left', tone: 'red' } });
      s.step('Worse, with a sum: DISTINCT on the amount removes one of the two real 50 euro orders. 70 and not 120.', { r1: 'dim red', t: { t: 'sum(DISTINCT eur) = 70', tone: 'red' }, u: { t: 'right answer: 120', tone: 'green' } });
      s.step('Say what you mean: EXISTS. It stops at the first order and never makes a double row. This is a semi join.', { 'r1,r2': 'hide', r0: 'green', r3: 'green', t: { t: 'WHERE EXISTS (SELECT 1 ...)', tone: 'green' }, u: { t: 'Semi Join: 2M rows built' } });
      s.step('Newest order per customer? In Postgres, DISTINCT ON with the right ORDER BY takes the first row of each group.', { t: { t: 'DISTINCT ON (cust) ... ORDER BY cust, day DESC', tone: 'cyan', fs: 13 }, u: { t: 'index (cust, day DESC): fast' } });
      s.step('With few customers and very many orders, a LATERAL join per customer with LIMIT 1 jumps through the index and is much faster.', { t: { t: 'JOIN LATERAL (... LIMIT 1)', tone: 'green', fs: 14 } });
    }),
  ],

  'limit-offset': [
    scene('A job queue with SKIP LOCKED', 320, (s) => {
      s.table('j', 130, 45, [40, 60, 70], ['id', 'type', 'state'], [[1, 'mail', 'open'], [2, 'pdf', 'open'], [3, 'mail', 'open'], [4, 'pdf', 'open']], { name: 'job' });
      s.node('a', 55, 130, 'Worker A', 'gear', { s: '-', tone: 'blue', w: 88 });
      s.node('b', 365, 130, 'Worker B', 'gear', { s: '-', tone: 'orange', w: 88 });
      s.text('t', 210, 230, 'SELECT ... ORDER BY id LIMIT 1', { fs: 14 });
      s.text('u', 210, 270, '', { fs: 14 });
      s.step('Workers take the next open job from a table. Both ask for the first one with LIMIT 1.', 'j0>a 1 | j0>b 1', { 'a,b': '|job 1' });
      s.step('Both got job 1. The customer gets two mails.', { 'a,b': 'red|job 1', u: { t: 'done twice', tone: 'red' } });
      s.step('FOR UPDATE locks the row. Worker B now waits until A is finished. Correct, but only one works at a time.', { a: 'blue|job 1', b: 'gray|waits', j0: 'blue', t: { t: '... LIMIT 1 FOR UPDATE' }, u: { t: 'one after another', tone: 'amber' } });
      s.step('SKIP LOCKED jumps over locked rows. B gets job 2 at once.', { t: { t: '... FOR UPDATE SKIP LOCKED', tone: 'green' }, u: { t: 'parallel, no double work', tone: 'green' } }, 'j1>b 2 !green', { j1: 'orange', b: 'orange|job 2' });
      s.step('A crashes. Its transaction ends, the lock is gone, and job 1 is open again. No timeout is needed.', { a: 'down|crashed' }, { j0: 'plain' }, 'j0>b 1 !green', { b: 'orange|job 1' });
      s.step('Do long jobs outside of the transaction. An open transaction for minutes stops vacuum, and the table grows. Then use a lease: state and locked_until.', { u: { t: 'locked_until = now() + 5 min', tone: 'cyan' } });
      s.step('This is good up to some thousand jobs per second. A partial index only on open jobs keeps it fast.', { t: { t: 'INDEX (id) WHERE state = open', tone: 'cyan' } });
    }),
  ],

  'inner-join': [
    scene('Nested loop, hash join, merge join', 330, (s) => {
      s.table('a', 15, 50, [44, 56], ['cust', 'eur'], [[3, 50], [1, 20], [2, 70]], { name: 'orders' });
      s.table('b', 300, 50, [40, 64], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi'], [3, 'Mia']], { name: 'customers' });
      s.node('m', 207, 95, 'Hash table', 'cpu', { s: 'work_mem', tone: 'gray', w: 104, o: 0 });
      s.text('t', 210, 205, '', { fs: 16 });
      s.text('u', 210, 245, '', { fs: 14 });
      s.text('w', 210, 285, '', { fs: 14 });
      s.step('The same INNER JOIN can run in three ways. The planner chooses by the number of rows that it expects.');
      s.step('Nested loop: for every order, one lookup in the index of customers. Perfect for a few rows.', { t: { t: 'Nested Loop', tone: 'green' }, u: { t: 'rows x index lookup' } }, 'a0>b2 | a1>b0 | a2>b1');
      s.step('For a million orders this is a million lookups. If the planner expects 10 rows and gets a million, the query runs for hours.', { t: { tone: 'red' }, w: { t: 'expected 10, real 1,000,000', tone: 'red' } });
      s.step('Hash join: read the smaller table once and build a hash table. Then read the big one once and look up each row.', { m: 'show amber', t: { t: 'Hash Join', tone: 'green' }, u: { t: 'read both once' }, w: { t: '' } }, 'b0>m | b1>m | b2>m', 'a0>m | a1>m | a2>m', { m: 'green|3 customers' });
      s.step('If the hash table does not fit into work_mem, both sides are split into batches on disk. It still works, but slower.', { m: 'red|Batches: 32', w: { t: 'Batches > 1: more work_mem', tone: 'amber' } });
      s.step('Merge join: both sides are sorted, and two pointers walk down together. Good for two big tables with fitting indexes.', { m: 'hide', t: { t: 'Merge Join', tone: 'green' }, u: { t: 'both sorted, two pointers' }, w: { t: '' } }, { a1: { y: 89 }, a2: { y: 116 }, a0: { y: 143 } }, 'a1>b0 | a2>b1 | a0>b2');
      s.step('So a slow join is nearly always a wrong estimate. Compare rows expected and actual in EXPLAIN ANALYZE, and repair the statistics first.', { t: { t: 'rows=10  actual rows=1000000', tone: 'red' }, u: { t: 'ANALYZE, CREATE STATISTICS', tone: 'green' } });
    }),
  ],

  'left-join': [
    scene('A filter in WHERE kills the LEFT JOIN', 320, (s) => {
      s.table('c', 15, 45, [36, 60], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi'], [3, 'Mia']], { name: 'customers' });
      s.table('o', 300, 45, [44, 60], ['cust', 'state'], [[1, 'PAID'], [2, 'NEW']], { name: 'orders' });
      s.table('r', 140, 175, [70, 70], ['name', 'state'], [['Asha', 'PAID'], ['Ravi', 'NEW'], ['Mia', 'NULL']], { name: 'result' });
      s.text('t', 210, 295, 'LEFT JOIN orders ON cust = id', { fs: 13.5 });
      s.step('All customers, with their order if there is one. Mia has none, so the state is NULL.', { r2: 'amber' });
      s.step('Now only paid orders are wanted. Somebody adds WHERE state equals PAID. Ravi and Mia disappear.', { t: { t: "... WHERE o.state = 'PAID'", tone: 'red' }, r1: 'dim red', r2: 'dim red' });
      s.step('For Mia the question is: NULL equals PAID? Unknown, so out. The LEFT JOIN has become an INNER JOIN without any warning.');
      s.step('The filter for the right table belongs into ON. It decides which orders fit, and never removes a customer.', { t: { t: "... ON cust = id AND state = 'PAID'", tone: 'green' }, r1: { c: ['Ravi', 'NULL'], tone: 'amber', o: 1 }, r2: 'show amber', r0: 'green' });
      s.step('The other useful form is wanted: who has no order? WHERE order id IS NULL. This is an anti join.', { t: { t: 'WHERE o.id IS NULL', tone: 'cyan' }, r0: 'dim', r1: 'dim', r2: 'show green' });
      s.step('Test a column that can never be NULL in the table itself, best the primary key. Otherwise you also find real rows with an empty field.', { t: { t: 'o.id (PK), not o.note', tone: 'amber' } });
    }),
  ],

  'count-sum-avg': [
    scene('Two joins, and the sum is wrong', 330, (s) => {
      s.table('o', 15, 45, [36, 50], ['id', 'eur'], [[7, 100]], { name: 'orders' });
      s.table('i', 150, 45, [50, 50], ['order', 'item'], [[7, 'pen'], [7, 'ink'], [7, 'cup']], { name: 'items' });
      s.table('p', 300, 45, [50, 50], ['order', 'paid'], [[7, 60], [7, 40]], { name: 'payments' });
      s.text('t', 210, 185, '1 order x 3 items x 2 payments', { fs: 14 });
      s.text('u', 210, 225, '', { fs: 15 });
      s.text('w', 210, 270, '', { fs: 13.5 });
      s.step('One order for 100 euros, with 3 items and 2 payments. We join all three tables and sum the payments.');
      s.step('Every item meets every payment. The join has 6 rows, and each payment comes 3 times.', { 'p0,p1': 'red' }, 'i0>p0 | i1>p0 | i2>p0', 'i0>p1 | i1>p1 | i2>p1', { t: { t: '6 rows', tone: 'red' } });
      s.step('The sum of payments is 300, and the revenue is 600. This is the fan-out trap. It is in many company reports.', { u: { t: 'sum(paid) = 300, sum(eur) = 600', tone: 'red' } });
      s.step('SUM DISTINCT is no solution. Two equal payments of 50 would become one.', { w: { t: 'sum(DISTINCT) : wrong too', tone: 'red' } });
      s.step('First make one row per order in each table, then join. One to one, and nothing is multiplied.', { 'i1,i2': 'hide', i0: { c: ['7', 'n=3'], tone: 'green' }, p1: 'hide', p0: { c: ['7', '100'], tone: 'green' }, t: { t: 'aggregate first, then join', tone: 'green' }, u: { t: 'sum(paid) = 100, sum(eur) = 100', tone: 'green' }, w: { t: '' } });
      s.step('Remember NULL as well. AVG ignores it, COUNT of a column ignores it, and SUM over no rows is NULL and not zero.', { w: { t: 'coalesce(sum(x), 0)', tone: 'cyan' } });
    }),
  ],

  'case-when': [
    scene('Many reports in one scan', 320, (s) => {
      s.table('o', 20, 45, [44, 56, 44], ['mon', 'state', 'eur'], [['Jan', 'PAID', 10], ['Jan', 'OPEN', 5], ['Feb', 'PAID', 7], ['Feb', 'PAID', 2]], { name: 'orders' });
      s.table('r', 240, 45, [44, 56, 56], ['mon', 'paid', 'open'], [['Jan', '', ''], ['Feb', '', '']], { name: 'report' });
      s.text('t', 210, 215, '', { fs: 13 });
      s.text('u', 210, 260, '', { fs: 14 });
      s.step('A report needs one row per month and one column per state. The slow way is one query per number.', { u: { t: '24 queries = 24 scans', tone: 'red' } });
      s.step('Put the condition into the aggregate. Each row goes only into the column where it fits.', { t: { t: "sum(eur) FILTER (WHERE state = 'PAID')", tone: 'cyan' } }, 'o0>r0 10 !green | o1>r0 5 !amber', { r0: { c: ['Jan', '10', '5'], tone: 'green' } });
      s.step('The same for February. The state OPEN has no rows here, so it is NULL. Use coalesce to show a zero.', 'o2>r1 7 !green | o3>r1 2 !green', { r1: { c: ['Feb', '9', 'NULL'], tone: 'green' }, u: { t: '1 scan for all numbers', tone: 'green' } });
      s.step('Databases without FILTER do it with CASE. Without ELSE it gives NULL, and SUM ignores this.', { t: { t: "sum(CASE WHEN state = 'PAID' THEN eur END)" } });
      s.step('Be careful with COUNT and ELSE 0. COUNT counts the zero too, so the number is always the number of all rows.', { t: { t: 'count(CASE WHEN .. THEN 1 ELSE 0 END)', tone: 'red' }, u: { t: 'always = all rows', tone: 'red' } });
      s.step('CASE in WHERE hides the column from the index. And the order of evaluation is not always safe for aggregates: a division by zero can still happen.', { t: { t: 'eur / nullif(n, 0)', tone: 'green' }, u: { t: 'nullif is safe', tone: 'green' } });
    }),
  ],

  'with-cte': [
    scene('A recursive CTE walks a tree', 330, (s) => {
      const p: Record<string, [number, number, string]> = { 1: [210, 35, 'CEO'], 2: [120, 105, 'CTO'], 3: [300, 105, 'CFO'], 4: [60, 175, 'Dev'], 5: [180, 175, 'Ops'] };
      for (const [id, [x, y, t]] of Object.entries(p)) s.node(`n${id}`, x, y, t, undefined, { w: 72, h: 38 });
      s.link('n1-n2', 'n1-n3', 'n2-n4', 'n2-n5');
      s.text('w', 210, 235, 'working table: empty', { fs: 14.5, tone: 'cyan' });
      s.text('r', 210, 270, 'result: 0 rows', { fs: 14.5, tone: 'green' });
      s.text('x', 210, 305, '', { fs: 13 });
      s.step('Employees have a manager id. We want everybody under the CTO, on all levels. A normal join knows only one level.');
      s.step('The first part gives the start: the CTO. This row goes into the working table and into the result.', { n2: 'amber', w: { t: 'working table: CTO' }, r: { t: 'result: 1 row' } });
      s.step('The second part joins only the working table with the employees. It finds Dev and Ops. They are the new working table.', { n2: 'green', 'n4,n5': 'amber' }, 'n2>n4 | n2>n5', { w: { t: 'working table: Dev, Ops' }, r: { t: 'result: 3 rows' } });
      s.step('Again: nobody has Dev or Ops as manager. No new rows, so it stops.', { 'n4,n5': 'green', w: { t: 'working table: empty' } });
      s.link('n4-n1~');
      s.step('Bad data: the CEO reports to Dev. Now there is a circle, and the query never ends. UNION without ALL helps only if the full row is the same.', { 'n4-n1': 'red', x: { t: 'endless', tone: 'red' } });
      s.step('Protect it with the CYCLE clause or a depth limit. Every recursive query in production needs one.', { x: { t: 'CYCLE id SET looped USING path', tone: 'green' }, 'n4-n1': 'amber' });
      s.step('Normal CTEs: since Postgres 12 they are built into the main query. With MATERIALIZED you force one single calculation, and filters are not pushed in.', { x: { t: 'WITH x AS MATERIALIZED (...)', tone: 'cyan' } });
    }),
  ],

  'row-number': [
    scene('Gaps and islands: login streaks', 330, (s) => {
      const d = [1, 2, 3, 6, 7, 9];
      s.table('l', 60, 45, [70, 60, 70, 90], ['day', 'rn', 'day - rn', 'island'], d.map((x) => [`${x} Dec`, '', '', '']), { name: 'logins of one user' });
      s.text('t', 210, 268, '', { fs: 14 });
      s.text('u', 210, 300, '', { fs: 14 });
      s.step('How long is the longest streak of login days? There is no column that says which days belong together.');
      s.step('ROW_NUMBER counts the rows without any gaps: 1, 2, 3 and so on.', Object.fromEntries(d.map((x, i) => [`l${i}`, { c: [`${x} Dec`, String(i + 1), '', ''] }])), { t: { t: 'row_number() OVER (ORDER BY day)', tone: 'cyan' } });
      s.step('Now the trick: day minus number. While the days follow each other, both grow by one, so the difference stays the same.', Object.fromEntries(d.map((x, i) => [`l${i}`, { c: [`${x} Dec`, String(i + 1), String(x - i - 1), ''] }])));
      s.step('After a gap the difference jumps. So this number is the name of the island.', Object.fromEntries(d.map((x, i) => [`l${i}`, { c: [`${x} Dec`, String(i + 1), String(x - i - 1), i < 3 ? 'A' : i < 5 ? 'B' : 'C'], tone: (i < 3 ? 'green' : i < 5 ? 'blue' : 'violet') as 'green' }])));
      s.step('Group by the difference and count. The longest streak has 3 days, from the 1st to the 3rd.', { t: { t: 'GROUP BY day - rn', tone: 'green' }, u: { t: 'longest streak: 3 days', tone: 'green' } });
      s.step('Other use: newest row per group. Number the rows inside each partition and keep number 1.', { t: { t: 'PARTITION BY cust ORDER BY day DESC', tone: 'cyan' }, u: { t: 'WHERE rn = 1' } });
      s.step('Watch the frame of running totals. The default is RANGE, so rows with the same day are added together. Write ROWS if you want one after another.', { t: { t: 'ROWS UNBOUNDED PRECEDING', tone: 'amber' }, u: { t: '' } });
    }),
  ],

  'insert-into': [
    scene('Upsert under parallel load', 320, (s) => {
      s.node('a', 60, 60, 'Session A', 'user', { s: '-', tone: 'blue', w: 100 });
      s.node('b', 60, 200, 'Session B', 'user', { s: '-', tone: 'orange', w: 100 });
      s.table('c', 230, 90, [80, 70], ['page', 'hits'], [['', '']], { name: 'counter (page is UNIQUE)' });
      s.link('a-c0', 'b-c0');
      s.text('t', 210, 285, 'SELECT, then INSERT or UPDATE', { fs: 14 });
      s.step('Count page hits. The code first asks: is there a row? If not, it inserts one. Two sessions do it at the same time.', 'a>c0 exists? | b>c0 exists?', 'c0>a no | c0>b no');
      s.step('Both saw nothing, and both insert. One gets a unique violation, and the hit is lost.', 'a>c0 INSERT !green', { c0: { c: ['/home', '1'], tone: 'blue' } }, 'b>c0 INSERT !red', { b: 'red|duplicate key' });
      s.step('ON CONFLICT makes one atomic step: insert, or if the key exists, update this row.', { c0: { c: ['', ''], tone: 'plain' }, b: 'orange|-', t: { t: 'ON CONFLICT (page) DO UPDATE', tone: 'green' } }, 'a>c0 +1 !green', { c0: { c: ['/home', '1'], tone: 'green' } }, 'b>c0 +1 !green', { c0: { c: ['/home', '2'] } });
      s.step('B waits for a moment until A commits, then it updates the new row. Nothing gets lost.');
      s.step('For masses: one INSERT with 1,000 rows, or COPY. One million single inserts with own commits need 20 minutes, COPY needs seconds.', { t: { t: 'COPY > batch > single rows', tone: 'cyan' } }, 'a>c0 !cyan *9');
      s.step('In Java, JDBC batches need reWriteBatchedInserts in the Postgres driver. And Hibernate switches batching off when the id is IDENTITY.', { t: { t: 'use SEQUENCE, allocationSize 50', tone: 'amber' } });
    }),
  ],

  update: [
    scene('MVCC: an UPDATE writes a new row', 330, (s) => {
      s.table('v', 60, 50, [60, 60, 80, 90], ['xmin', 'xmax', 'balance', 'version'], [[90, '-', 100, 'v1'], ['', '', '', '']], { name: 'table page' });
      s.set('v1', 'hide');
      s.node('r', 85, 200, 'Reader', 'eye', { s: 'snapshot 95', tone: 'blue', w: 112 });
      s.node('w', 330, 200, 'Writer', 'user', { s: 'transaction 100', tone: 'orange', w: 124 });
      s.link('r-v0', 'w-v1');
      s.text('t', 210, 290, '', { fs: 14 });
      s.step('Every row version stores who made it, xmin, and who ended it, xmax. Transaction 90 made this row.');
      s.step('An UPDATE does not change the row. It marks the old one with xmax 100 and writes a full new one.', { v0: { c: ['90', '100', '100', 'v1'], tone: 'amber' }, v1: { c: ['100', '-', '80', 'v2'], tone: 'green', o: 1 } }, 'w>v1 80 !green');
      s.step('The reader started before. In its snapshot, number 100 does not exist yet. So it still reads 100. Readers never wait for writers.', 'v0>r 100 !green', { t: { t: 'reader: 100, writer: 80', tone: 'cyan' } });
      s.step('Changing one small column copies the complete row. And if an index is touched, every index gets a new entry.', { t: { t: '1 column changed = 1 full row', tone: 'amber' } });
      s.step('When nobody needs version 1 any more, vacuum frees its place. A transaction that is open for hours stops this, and the table grows.', { r: 'red|open for 5 h', v0: 'red', t: { t: 'bloat: 50M dead rows', tone: 'red' } });
      s.step('Lost update: read 100 in Java, calculate, write 80. Two threads do it, and one change is gone. Calculate in SQL, or check a version.', { r: 'gray', v0: 'hide', t: { t: 'SET balance = balance - 20 WHERE balance >= 20', tone: 'green', fs: 13 } });
      s.step('Deadlock: A locks row 1 then 2, B locks 2 then 1. Postgres kills one after a second. Always update in the same order, for example sorted by id.', { t: { t: 'ORDER BY id before you lock', tone: 'green' } });
    }),
  ],

  delete: [
    scene('Delete 50 million old rows', 330, (s) => {
      s.node('t', 90, 60, 'log table', 'db', { s: '60M rows', tone: 'violet', w: 116 });
      s.node('w', 320, 60, 'WAL', 'file', { s: 'small', tone: 'gray', w: 100 });
      s.node('r', 320, 165, 'Replica', 'db', { s: 'lag 0 s', tone: 'green', w: 100 });
      s.link('t>w', 'w>r');
      const m = ['Sep', 'Oct', 'Nov', 'Dec'];
      m.forEach((x, i) => s.cell(`p${i}`, 75 + i * 90, 245, x, { w: 80, h: 38, tone: 'blue', o: 0 }));
      s.text('x', 210, 300, 'DELETE WHERE day < 1 Dec', { fs: 14 });
      s.step('One DELETE for 50 million rows. It runs for an hour, holds all row locks, and any error rolls back everything.', 't>w !red *8', { t: 'red|locks', w: 'red|30 GB' });
      s.step('The replica must do the same work and is 20 minutes behind. Users read old data.', 'w>r !red *8', { r: 'red|lag 20 min' });
      s.step('And the file does not get smaller. The rows are only dead. Vacuum makes the place free for new rows, but does not give it back to the disk.', { t: 'red|10M rows, 60 GB' });
      s.step('Better: batches of 5,000 with a commit each and a short pause. The locks are short, and the replica keeps up.', { t: 'amber|5,000 per batch', w: 'gray|small pieces', r: 'green|lag 0 s', x: { t: 'WHERE id IN (... LIMIT 5000)', tone: 'green' } }, 't>w *2', 'w>r *2');
      s.step('Best: plan for it. With one partition per month, old data goes with one command, in milliseconds.', { 'p0,p1,p2,p3': 'show', t: 'violet|partitioned', x: { t: 'DETACH PARTITION, then DROP', tone: 'green' } }, { 'p0,p1,p2': 'dim red', t: 'green|10M rows' });
      s.step('Check foreign keys: without an index on the child column, every deleted parent row scans the complete child table.', { x: { t: 'index the foreign key column!', tone: 'amber' } });
    }),
  ],

  'create-table': [
    scene('Random or sorted keys in the index', 320, (s) => {
      const base = [['10', '20', '30'], ['40', '50', '60'], ['70', '80', '90']];
      base.forEach((p, i) => {
        s.zone(`z${i}`, 14 + i * 134, 60, 124, 62, `page ${i + 1}`, { tone: 'gray' });
        p.forEach((v, j) => s.cell(`c${i}${j}`, 36 + i * 134 + j * 40, 100, v, { w: 34, h: 30 }));
      });
      s.node('n', 210, 195, 'New row', 'key', { s: 'UUID v4', tone: 'amber', w: 104 });
      s.text('t', 210, 265, '', { fs: 14.5 });
      s.text('u', 210, 298, '', { fs: 13.5 });
      s.step('A primary key is an index, sorted, with full pages. Now new rows come. The type of the key decides where they go.');
      s.step('UUID version 4 is random. Each insert hits another page. All pages must be in memory, and all of them are written again.', 'n>c01 !red | n>c11 !red | n>c21 !red', { 'z0,z1,z2': 'red', t: { t: 'every insert: another page', tone: 'red' } });
      s.step('The page is full, so it is split into two half full ones. The index gets bigger and the WAL too.', { c02: { y: 145 }, u: { t: 'pages about 70% full', tone: 'red' } });
      s.step('UUID version 7 starts with the time. New keys are always the biggest, so they go to the last page.', { n: 'green|UUID v7', c02: { y: 100 }, 'z0,z1': 'gray', z2: 'green', t: { t: 'always the last page', tone: 'green' }, u: { t: 'pages 90% full, few in RAM', tone: 'green' } }, 'n>c22 !green *4');
      s.step('A bigint is still smaller: 8 bytes and not 16, in every index and every foreign key. Many teams use bigint inside and a UUID outside.', { n: 'cyan|bigint identity', t: { t: '8 bytes, not 16', tone: 'cyan' } });
      s.step('The rest of the table: NOT NULL and CHECK as strict as possible, timestamptz, numeric for money. The database is the last guard, and also protects against bugs of tomorrow.', { u: { t: 'timestamptz, numeric, CHECK', tone: 'green' }, t: { t: '' } });
    }),
  ],

  'alter-table': [
    scene('The lock queue: 1 ms of DDL, 5 minutes of outage', 330, (s) => {
      s.node('t', 330, 130, 'orders', 'db', { s: 'table', tone: 'violet', w: 104 });
      const q: Array<[string, string, string]> = [['r', 'Report', 'runs 5 min'], ['a', 'ALTER', 'needs full lock'], ['u', 'Users', 'SELECT ...']];
      q.forEach(([id, n, sub], i) => s.node(id, 90, 50 + i * 90, n, id === 'r' ? 'chart' : id === 'a' ? 'gear' : 'users', { s: sub, w: 124, tone: (['blue', 'amber', 'green'] as const)[i] }));
      s.link('r>t', 'a>t', 'u>t');
      s.text('x', 210, 300, '', { fs: 14 });
      s.step('A long report reads the table. It holds a weak lock. Users can read and write as normal.', 'r>t *3', 'u>t *4');
      s.step('ALTER TABLE needs only a millisecond, but it needs the strongest lock. So it waits for the report.', { a: 'red|waits' }, 'a>t !red');
      s.step('Now the trap: locks are a queue. All new SELECTs wait behind the ALTER. The shop is down, because of a report.', { u: 'red|waits too', t: 'red|blocked' }, 'u>t !red *5', { x: { t: 'outage until the report ends', tone: 'red' } });
      s.step('So always set a lock timeout. After 2 seconds the ALTER gives up, the users go on, and you try again later.', { x: { t: "SET lock_timeout = '2s'", tone: 'green' }, a: 'gray|gave up', u: 'green|SELECT ...', t: 'violet|table' }, 'u>t !green *5');
      s.step('Second question: does it rewrite the table? A new column with a constant default is instant. Changing int to bigint copies everything, with the lock.', { a: 'red|int to bigint', x: { t: '500 GB rewrite', tone: 'red' } });
      s.step('Do it in steps: new column, a trigger that fills it, copy old rows in batches, switch the names in a short transaction.', { a: 'green|expand', x: { t: 'add, backfill, switch, drop', tone: 'green' } });
      s.step('NOT NULL on a big table: first a CHECK as NOT VALID, then VALIDATE with a weak lock, then SET NOT NULL. It is instant now.', { x: { t: 'NOT VALID, then VALIDATE', tone: 'green' } });
    }),
  ],

  'create-index': [
    scene('CREATE INDEX CONCURRENTLY, phase by phase', 320, (s) => {
      s.node('t', 90, 70, 'orders', 'db', { s: '200M rows', tone: 'violet', w: 110 });
      s.node('i', 320, 70, 'New index', 'search', { s: '-', tone: 'gray', w: 120 });
      s.node('w', 90, 210, 'Writers', 'users', { s: 'INSERT, UPDATE', tone: 'blue', w: 118 });
      s.link('t>i', 'w>t', 'w>i~');
      s.text('x', 210, 290, 'CREATE INDEX', { fs: 14.5 });
      s.step('A normal CREATE INDEX blocks all writes until it is done. For 200 million rows that can be 10 minutes.', { w: 'red|wait 10 min' }, 't>i *5');
      s.step('CONCURRENTLY works in phases. First the index is registered as invalid, and it waits for all older transactions.', { w: 'blue|INSERT, UPDATE', i: 'amber|invalid', x: { t: 'CREATE INDEX CONCURRENTLY', tone: 'cyan' } });
      s.step('First scan: build the index from a snapshot. Writers go on working, but their new rows are not in this index yet.', 't>i scan 1 !violet *5', 'w>t *3', { i: 'amber|building' });
      s.step('From now on, writes go into the new index too. A second scan finds the rows that were missed between, and adds them.', 'w>t | w>i', 't>i scan 2 !violet *2');
      s.step('It waits for old transactions once more. Then the index is valid, and queries may use it.', { i: 'green|valid' });
      s.step('If something fails, for example a duplicate in a unique index, a broken index stays. It is not used, but every write pays for it. Find it and drop it.', { i: 'red|INVALID', x: { t: 'WHERE NOT indisvalid', tone: 'red' } }, 'w>i !red *2');
      s.step('It cannot run inside a transaction. So in Flyway this one script needs executeInTransaction set to false.', { x: { t: 'executeInTransaction=false', tone: 'amber' } });
    }),
  ],

  'drop-table': [
    scene('Remove a column that is still in use', 330, (s) => {
      s.node('o', 75, 60, 'Pod v1', 'server', { s: 'reads old_name', tone: 'blue', w: 120 });
      s.node('n', 75, 200, 'Pod v2', 'server', { s: 'does not', tone: 'green', w: 120 });
      s.node('t', 320, 130, 'users', 'db', { s: 'old_name', tone: 'violet', w: 116 });
      s.link('o-t', 'n-t');
      s.text('x', 210, 290, '', { fs: 14.5 });
      s.step('Version 2 does not need the column old_name any more. The migration drops it, and then the new pods start.', { t: 'red|dropped' });
      s.step('But the old pods still run. Each of their queries fails: column does not exist. A rollback is also impossible now.', 'o>t SELECT old_name !red', 't>o ERROR !red', { o: 'red|500 errors' });
      s.step('Right order: first deploy code that does not use the column. In JPA too: an entity with the field still selects it.', { t: 'violet|old_name', o: 'gray|gone', n: 'green|v2 everywhere', x: { t: 'release 1: stop using it', tone: 'green' } });
      s.step('One release later, drop it. That is fast. The column is only hidden, and the space comes back when rows are written again.', { t: 'green|clean', x: { t: 'release 2: DROP COLUMN', tone: 'green' } });
      s.step('A full table? Rename it first and wait for a week. If a forgotten job needs it, you rename it back in one second.', { t: 'amber|users_old_2026', x: { t: 'RENAME, wait, DROP', tone: 'amber' } });
      s.step('In Postgres, DDL is transactional: BEGIN, DROP, look, ROLLBACK works. In MySQL and Oracle every DDL commits at once.', { x: { t: 'BEGIN; DROP ...; ROLLBACK;', tone: 'cyan' } });
      s.step('Never CASCADE without reading the list. It also drops views and foreign keys that belong to other teams. And a backup counts only if you have restored it once.', { x: { t: 'CASCADE: read the notice', tone: 'red' } });
    }),
  ],
};
