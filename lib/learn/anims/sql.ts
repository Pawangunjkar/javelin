import { scene, type Anim, type Scene } from '../stage';

type Row = Array<string | number>;

const EMP: Row[] = [
  [1, 'Asha', 'IT', 90],
  [2, 'Ravi', 'HR', 50],
  [3, 'Meena', 'IT', 70],
  [4, 'Karan', 'Sales', 60],
  [5, 'Zoya', 'HR', 65],
];
const CW = [28, 52, 52, 50];
const HEAD = ['id', 'name', 'dept', 'salary'];

const employees = (s: Scene, x = 14, rows = EMP, y = 32) => s.table('t', x, y, CW, HEAD, rows, { name: 'employees' });
/** Header of an (empty) result table on the right side. */
const result = (s: Scene, x: number, cw: number[], head: string[], y = 32, name = 'result') => {
  s.table('r', x, y, cw, head, [], { name });
};
/** Centre of row n in a table that starts at `top`. */
const ry = (n: number, top = 32) => top + 12 + (n + 1) * 27;
const sql = (code: string) => ({ code, lang: 'sql' });

const CUSTOMERS: Row[] = [[1, 'Asha'], [2, 'Ravi'], [3, 'Meena']];
const ORDERS: Row[] = [[71, 1, 'Phone'], [72, 1, 'Case'], [73, 2, 'Lamp'], [74, 9, 'Desk']];

const joinStage = (s: Scene) => {
  s.table('c', 14, 32, [30, 56], ['id', 'name'], CUSTOMERS, { name: 'customers' });
  s.table('o', 196, 32, [36, 70, 58], ['id', 'cust_id', 'item'], ORDERS, { name: 'orders' });
};

export const sql_: Record<string, Anim[]> = {
  select: [
    scene('SELECT chooses the columns', 200, (s) => {
      employees(s);
      result(s, 262, [56, 80], ['name', 'yearly']);
      s.step('A table has rows and columns. This one has 5 employees with 4 columns.');
      s.hl = 2;
      s.step('The database reads FROM first: which table? It takes all rows of employees.', { 't0,t1,t2,t3,t4': 'cyan' });
      s.hl = 1;
      s.step('Now SELECT: for each row, take only the name and calculate salary × 12.');
      EMP.forEach((r, i) => s.row(`r${i}`, 262, ry(i), [56, 80], [r[1], Number(r[3]) * 12], { from: `t${i}`, tone: 'green' }));
      s.step('Every row gives one row in the result. "AS yearly" is the name of the new column.');
      s.set('t0', 'plain');
      s.setAll(['t0', 't1', 't2', 't3', 't4'], 'plain');
      s.step('The table itself did not change. SELECT only reads.');
    }, sql(`SELECT name, salary * 12 AS yearly
FROM employees;`)),
  ],

  where: [
    scene('WHERE checks every row', 200, (s) => {
      const rows: Row[] = [[1, 'Asha', 'IT', 90], [2, 'Ravi', 'HR', 50], [3, 'Meena', 'IT', 70], [4, 'Karan', 'NULL', 60], [5, 'Zoya', 'IT', 95]];
      employees(s, 14, rows);
      result(s, 262, [56, 60], ['name', 'salary']);
      s.hl = 2;
      s.step('FROM brings all rows. Then WHERE asks a yes/no question for each one.');
      let n = 0;
      s.hl = 3;
      const reasons = ['IT: yes. 90 is more than 80: yes. The row stays.', 'HR is not IT. The row is out.', 'IT: yes. But 70 is not more than 80. Out.', 'NULL means "unknown". Unknown = IT is not true, so the row is out.', 'IT and 95: the row stays.'];
      rows.forEach((r, i) => {
        const ok = r[2] === 'IT' && Number(r[3]) > 80;
        s.set(`t${i}`, 'amber');
        if (ok) {
          s.step(`${r[1]}: ${reasons[i]}`, { [`t${i}`]: 'green' });
          s.row(`r${n}`, 262, ry(n), [56, 60], [r[1], r[3]], { from: `t${i}`, tone: 'green' });
          n += 1;
        } else s.step(`${r[1]}: ${reasons[i]}`, { [`t${i}`]: 'red' }, { [`t${i}`]: 'dim' });
      });
      s.hl = 1;
      s.step('Two rows passed. To find rows without a department, write "dept IS NULL". "dept = NULL" never finds anything.');
    }, sql(`SELECT name, salary
FROM employees
WHERE dept = 'IT' AND salary > 80;`)),
  ],

  'order-by': [
    scene('ORDER BY moves the rows', 200, (s) => {
      employees(s, 119);
      s.step('Without ORDER BY, a table has no promised order. The database may return the rows in any order.');
      const place = (order: number[]) => order.forEach((row, pos) => s.set(`t${row}`, { y: ry(pos) }));
      const by = (f: (a: Row, b: Row) => number) => EMP.map((_, i) => i).sort((a, b) => f(EMP[a], EMP[b]));
      s.hl = 3;
      place(by((a, b) => Number(b[3]) - Number(a[3])));
      s.step('ORDER BY salary DESC: the biggest salary first. DESC = down, ASC = up. ASC is the default.');
      s.hl = 4;
      const order = by((a, b) => String(a[2]).localeCompare(String(b[2])) || Number(b[3]) - Number(a[3]));
      place(order);
      const tones: Record<string, string> = { HR: 'blue', IT: 'amber', Sales: 'violet' };
      EMP.forEach((r, i) => s.set(`t${i}`, tones[String(r[2])]));
      s.step('ORDER BY dept, salary DESC: first by department, HR, IT, Sales. Inside the same department, by salary.');
      s.step('The second column only matters when the first one is equal: Zoya (65) before Ravi (50), because both are HR.', { t4: 'green', t1: 'green' });
    }, sql(`SELECT * FROM employees
-- try 1, then try 2:
ORDER BY salary DESC;
ORDER BY dept, salary DESC;`)),
  ],

  'group-by': [
    scene('GROUP BY: many rows become one', 210, (s) => {
      employees(s);
      result(s, 232, [54, 54, 62], ['dept', 'count', 'avg']);
      const tones: Record<string, string> = { HR: 'blue', IT: 'amber', Sales: 'violet' };
      s.hl = 2;
      s.step('We want one line for each department: how many people, and the average salary.');
      s.hl = 3;
      [1, 4, 0, 2, 3].forEach((row, pos) => {
        const dept = String(EMP[row][2]);
        s.set(`t${row}`, { y: ry(pos) + (dept === 'HR' ? 0 : dept === 'IT' ? 8 : 16) });
        s.set(`t${row}`, tones[dept]);
      });
      s.step('GROUP BY dept puts the rows with the same department together. We get three small piles.');
      s.hl = 1;
      const groups: Array<[string, number[], number]> = [['HR', [1, 4], 0], ['IT', [0, 2], 1], ['Sales', [3], 2]];
      for (const [dept, rows, pos] of groups) {
        const sum = rows.reduce((a, r) => a + Number(EMP[r][3]), 0);
        s.row(`r${pos}`, 232, ry(pos), [54, 54, 62], [dept, rows.length, sum / rows.length], { from: `t${rows[0]}`, tone: tones[dept] as 'blue' });
        s.step(`${dept}: ${rows.length === 1 ? 'one row' : `${rows.length} rows`}. ${rows.length === 1 ? `The average is ${sum}.` : `The average is ${sum} / ${rows.length} = ${sum / rows.length}.`} This pile becomes ONE row.`);
      }
      s.step('So you cannot SELECT name here: a group has several names. Which one should the database show?');
    }, sql(`SELECT dept, COUNT(*), AVG(salary)
FROM employees
GROUP BY dept;`)),
  ],

  having: [
    scene('WHERE filters rows, HAVING filters groups', 235, (s) => {
      const rows: Row[] = [...EMP, [6, 'Tara', 'IT', 40]];
      employees(s, 14, rows);
      result(s, 250, [60, 60], ['dept', 'count'], 32, 'groups');
      s.hl = 2;
      s.step('Question: which departments have at least 2 people who earn 50 or more?');
      s.hl = 3;
      s.step('WHERE comes first. It looks at single rows: Tara earns 40, so this row is out before any grouping.', { t5: 'red' }, { t5: 'dim' });
      s.hl = 4;
      const groups: Array<[string, number[], 'blue' | 'amber' | 'violet']> = [['HR', [1, 4], 'blue'], ['IT', [0, 2], 'amber'], ['Sales', [3], 'violet']];
      groups.forEach(([dept, ids, tone], i) => {
        s.setAll(ids.map((r) => `t${r}`), tone);
        s.row(`r${i}`, 250, ry(i), [60, 60], [dept, ids.length], { from: `t${ids[0]}`, tone });
      });
      s.step('GROUP BY makes the groups, and COUNT counts them: HR 2, IT 2, Sales 1.');
      s.hl = 5;
      s.step('HAVING comes after the grouping. It looks at the groups: Sales has only 1, so the group is out.', { r2: 'red' }, { r2: 'dim' });
      s.hl = 1;
      s.step('Result: HR and IT. The order of work is: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.', { r0: 'green', r1: 'green' });
    }, sql(`SELECT dept, COUNT(*)
FROM employees
WHERE salary >= 50
GROUP BY dept
HAVING COUNT(*) >= 2;`)),
  ],

  distinct: [
    scene('DISTINCT removes repeated rows', 230, (s) => {
      const rows: Row[] = [['Asha', 'Pune'], ['Ravi', 'Delhi'], ['Meena', 'Pune'], ['Karan', 'Mumbai'], ['Zoya', 'Delhi'], ['Tara', 'Pune']];
      s.table('t', 30, 32, [60, 70], ['name', 'city'], rows, { name: 'customers' });
      result(s, 270, [90], ['city']);
      s.hl = 1;
      s.step('In which cities do we have customers? Six rows, but some cities come several times.');
      const seen: string[] = [];
      rows.forEach(([name, city], i) => {
        const c = String(city);
        if (seen.includes(c)) {
          s.step(`${name}: ${c} is already in the result. Skip it.`, { [`t${i}`]: 'red' }, { [`t${i}`]: 'dim' });
        } else {
          s.row(`r${seen.length}`, 270, ry(seen.length), [90], [c], { from: `t${i}`, tone: 'green' });
          s.set(`t${i}`, 'green');
          s.step(`${name}: ${c} is new. Keep it.`);
          seen.push(c);
        }
      });
      s.step('Three different cities. DISTINCT compares the complete result row: with SELECT DISTINCT name, city, all six rows would stay.');
    }, sql(`SELECT DISTINCT city
FROM customers;`)),
  ],

  'limit-offset': [
    scene('Page 1, page 2, page 3', 310, (s) => {
      const names = ['Asha', 'Ravi', 'Meena', 'Karan', 'Zoya', 'Tara', 'Dev', 'Isha', 'Amit'];
      s.table('t', 40, 32, [40, 80], ['id', 'name'], names.map((n, i) => [i + 1, n]), { name: 'customers' });
      const all = names.map((_, i) => `t${i}`);
      s.hl = 1;
      s.step('Nine rows, sorted by id. We want to show 3 per page.');
      s.zone('w', 32, 57, 136, 84, '', { tone: 'green' });
      s.text('p', 290, 100, 'page 1', { fs: 18, tone: 'green' });
      s.setAll(all.slice(0, 3), 'green');
      s.hl = 2;
      s.step('Page 1: LIMIT 3 OFFSET 0. Skip nothing, take 3 rows.');
      s.setAll(all.slice(0, 3), 'red');
      s.setAll(all.slice(3, 6), 'green');
      s.set('w', { y: 180 });
      s.set('p', { t: 'page 2' });
      s.step('Page 2: LIMIT 3 OFFSET 3. The database reads the first 3 rows, throws them away, and takes the next 3.');
      s.setAll(all.slice(3, 6), 'red');
      s.setAll(all.slice(6, 9), 'green');
      s.set('w', { y: 261 });
      s.set('p', { t: 'page 3' });
      s.step('Page 3: OFFSET 6. Now 6 rows are read for nothing (red). With OFFSET 1000000 this becomes very slow.');
      s.setAll(all.slice(0, 6), 'dim plain');
      s.set('p', { t: 'WHERE id > 6' });
      s.hl = 5;
      s.step('Better for big tables: remember the last id you showed, and ask for the rows after it. With an index, the database jumps there directly.');
    }, sql(`SELECT * FROM customers ORDER BY id
LIMIT 3 OFFSET 6;

-- faster for deep pages (keyset):
SELECT * FROM customers WHERE id > 6
ORDER BY id LIMIT 3;`)),
  ],

  'inner-join': [
    scene('INNER JOIN: only the matches', 300, (s) => {
      joinStage(s);
      s.hl = [2, 3];
      s.step('Two tables. orders.cust_id says which customer made the order. We want the name next to the item.');
      s.table('r', 130, 184, [70, 80], ['name', 'item'], [], { name: 'result' });
      s.hl = 3;
      let n = 0;
      ORDERS.forEach(([id, cust, item], i) => {
        const c = CUSTOMERS.findIndex((x) => x[0] === cust);
        s.set(`o${i}`, 'amber');
        if (c >= 0) {
          s.link(`c${c}-o${i}`);
          s.set(`c${c}`, 'green');
          s.row(`r${n}`, 130, ry(n, 184), [70, 80], [CUSTOMERS[c][1], item], { from: `o${i}`, tone: 'green' });
          s.step(`Order ${id} has cust_id ${cust}. Customer ${cust} is ${CUSTOMERS[c][1]}. Match! Both rows are glued together.`, { [`o${i}`]: 'green' });
          n += 1;
        } else s.step(`Order ${id} has cust_id ${cust}, but there is no customer ${cust}. No match, so it is not in the result.`, { [`o${i}`]: 'red' });
      });
      s.hl = 1;
      s.step('Asha appears twice, because Asha has two orders. Meena is missing, because Meena has none.', { c2: 'red' });
    }, sql(`SELECT c.name, o.item
FROM customers c
JOIN orders o ON o.cust_id = c.id;`)),
  ],

  'left-join': [
    scene('LEFT JOIN: keep everybody from the left', 320, (s) => {
      joinStage(s);
      s.table('r', 130, 184, [70, 80], ['name', 'item'], [], { name: 'result' });
      s.hl = 2;
      s.step('Question: show ALL customers, with their orders if they have some. customers is the left table.');
      s.hl = 3;
      let n = 0;
      CUSTOMERS.forEach(([id, name], c) => {
        const found = ORDERS.map((o, i) => [o, i] as const).filter(([o]) => o[1] === id);
        s.set(`c${c}`, 'green');
        for (const [o, i] of found) {
          s.link(`c${c}-o${i}`);
          s.set(`o${i}`, 'green');
          s.row(`r${n}`, 130, ry(n, 184), [70, 80], [name, o[2]], { from: `o${i}`, tone: 'green' });
          n += 1;
        }
        if (!found.length) {
          s.row(`r${n}`, 130, ry(n, 184), [70, 80], [name, 'NULL'], { from: `c${c}`, tone: 'amber' });
          n += 1;
        }
        s.step(found.length ? `${name} has ${found.length} order${found.length > 1 ? 's' : ''}, so ${found.length} row${found.length > 1 ? 's' : ''} in the result.` : `${name} has no order. With an INNER JOIN this row would be lost. LEFT JOIN keeps it and fills the other side with NULL.`);
      });
      s.set('o3', 'dim');
      s.step('Order 74 has no customer. It is on the right side, so it is not kept.');
      s.hl = 5;
      s.setAll(['r0', 'r1', 'r2'], 'dim plain');
      s.step('Very useful: add WHERE o.id IS NULL, and you find all customers who never ordered.', { r3: 'green' });
    }, sql(`SELECT c.name, o.item
FROM customers c
LEFT JOIN orders o ON o.cust_id = c.id
-- customers without orders:
WHERE o.id IS NULL;`)),
  ],

  'count-sum-avg': [
    scene('Many values in, one value out', 210, (s) => {
      const rows: Row[] = [['Asha', 10], ['Ravi', 'NULL'], ['Meena', 20], ['Karan', 30]];
      s.table('t', 20, 32, [60, 60], ['name', 'bonus'], rows, { name: 'employees' });
      const line = (id: string, i: number, t: string, sub: string) => s.node(id, 305, 38 + i * 48, t, undefined, { s: sub, w: 190, h: 42, tone: 'green' });
      s.hl = 6;
      s.step('Four employees. Ravi has no bonus value: NULL. NULL means unknown, not zero.');
      s.hl = 1;
      line('a', 0, 'COUNT(*) = 4', 'counts rows');
      s.step('COUNT(*) counts the rows. It does not care what is inside.', { 't0,t1,t2,t3': 'cyan' });
      s.hl = 2;
      line('b', 1, 'COUNT(bonus) = 3', 'NULL is not counted');
      s.set('t1', 'red');
      s.step('COUNT(bonus) counts only the rows where bonus has a value.');
      s.hl = 3;
      line('c', 2, 'SUM(bonus) = 60', '10 + 20 + 30');
      s.step('SUM ignores NULL too: 10 + 20 + 30 = 60.');
      s.hl = 4;
      line('d', 3, 'AVG(bonus) = 20', '60 / 3, not 60 / 4');
      s.step('A trap: AVG divides by 3, not by 4. If "no bonus" should count as 0, write AVG(COALESCE(bonus, 0)). That gives 15.');
    }, sql(`SELECT COUNT(*),
       COUNT(bonus),
       SUM(bonus),
       AVG(bonus),
       MIN(bonus), MAX(bonus)
FROM employees;`)),
  ],

  'case-when': [
    scene('CASE: if / else inside a query', 200, (s) => {
      const rows: Row[] = [['Phone', 900], ['Mouse', 20], ['Lamp', 60], ['Desk', 250]];
      const band = (p: number): [string, 'red' | 'amber' | 'green', number] => (p >= 200 ? ['expensive', 'red', 3] : p >= 50 ? ['normal', 'amber', 4] : ['cheap', 'green', 5]);
      s.table('t', 14, 32, [60, 56], ['item', 'price'], rows, { name: 'products' });
      result(s, 230, [60, 100], ['item', 'band']);
      s.hl = [2, 6];
      s.step('We want a word next to each price. CASE goes through the conditions from top to bottom and takes the first one that is true.');
      rows.forEach(([item, price], i) => {
        const [label, tone, line] = band(Number(price));
        s.hl = line;
        s.set(`t${i}`, tone);
        s.row(`r${i}`, 230, ry(i), [60, 100], [item, label], { from: `t${i}`, tone });
        const why = line === 3 ? `${price} >= 200 is true. Stop here: "expensive".` : line === 4 ? `${price} >= 200? No. ${price} >= 50? Yes: "normal".` : `Nothing is true, so ELSE: "cheap".`;
        s.step(`${item}: ${why}`);
      });
      s.hl = [3, 4, 5];
      s.step('The order matters. If ">= 50" came first, the Phone would be "normal". Without ELSE, the result would be NULL.');
    }, sql(`SELECT item,
  CASE
    WHEN price >= 200 THEN 'expensive'
    WHEN price >= 50  THEN 'normal'
    ELSE 'cheap'
  END AS band
FROM products;`)),
  ],

  'with-cte': [
    scene('A query in clear steps', 235, (s) => {
      const rows: Row[] = [['Asha', 300], ['Ravi', 50], ['Asha', 400], ['Meena', 600], ['Ravi', 80]];
      s.table('t', 10, 40, [50, 46], ['name', 'total'], rows, { name: 'orders' });
      s.hl = 1;
      s.step('Question: which customers spent more than 500 in total? In one big query this is hard to read. WITH cuts it into steps.');
      s.table('u', 160, 40, [50, 46], ['name', 'spent'], [], { name: 'totals (step 1)' });
      const groups: Array<[string, number[], number, 'blue' | 'amber' | 'violet']> = [['Asha', [0, 2], 700, 'blue'], ['Ravi', [1, 4], 130, 'amber'], ['Meena', [3], 600, 'violet']];
      groups.forEach(([name, ids, sum, tone], i) => {
        s.setAll(ids.map((r) => `t${r}`), tone);
        s.row(`u${i}`, 160, ry(i, 40), [50, 46], [name, sum], { from: `t${ids[0]}`, tone });
      });
      s.hl = [1, 2, 3, 4, 5];
      s.step('Step 1 has a name: totals. It adds the orders of each customer. Think of it as a small table that exists only during this query.');
      s.table('r', 310, 40, [50, 46], ['name', 'spent'], [], { name: 'result' });
      s.hl = [6, 7];
      s.row('r0', 310, ry(0, 40), [50, 46], ['Asha', 700], { from: 'u0', tone: 'green' });
      s.row('r1', 310, ry(1, 40), [50, 46], ['Meena', 600], { from: 'u2', tone: 'green' });
      s.set('u1', 'dim');
      s.step('Step 2 reads from totals like from a normal table and keeps only sums over 500.');
      s.hl = undefined;
      s.step('You can put several steps after WITH, with a comma between them. Each step can use the earlier ones.');
    }, sql(`WITH totals AS (
  SELECT name, SUM(total) AS spent
  FROM orders
  GROUP BY name
)
SELECT name, spent FROM totals
WHERE spent > 500;`)),
  ],

  'row-number': [
    scene('Number the rows inside each group', 245, (s) => {
      const rows: Row[] = [[1, 'Asha', 'IT', 90], [2, 'Ravi', 'HR', 50], [3, 'Meena', 'IT', 70], [4, 'Tara', 'IT', 95], [5, 'Zoya', 'HR', 65]];
      employees(s, 80, rows, 40);
      s.hl = 7;
      s.step('Question: who earns the most in each department? GROUP BY gives the biggest salary, but it loses the name.');
      const place = [4, 1, 3, 0, 2];
      const move = (order: number[]) => order.forEach((row, pos) => s.set(`t${row}`, { y: ry(pos, 40) + (pos > 1 ? 14 : 0) }));
      move([1, 4, 0, 2, 3]);
      rows.forEach((r, i) => s.set(`t${i}`, r[2] === 'HR' ? 'blue' : 'amber'));
      s.hl = 5;
      s.step('PARTITION BY dept: put the rows of each department together. But all rows stay! Nothing is merged.');
      s.hl = 6;
      move(place);
      s.step('ORDER BY salary DESC: inside each group, the highest salary comes first.');
      s.hl = 4;
      s.cell('h', 296, 52, 'rn', { w: 40, h: 24, tone: 'cyan' });
      place.forEach((row, pos) => {
        s.cell(`n${pos}`, 296, ry(pos, 40) + (pos > 1 ? 14 : 0), String(pos < 2 ? pos + 1 : pos - 1), { w: 40, h: 24, tone: 'green' });
      });
      s.step('ROW_NUMBER() counts 1, 2, 3… and starts again at 1 for each group.');
      s.hl = 8;
      for (const pos of [1, 3, 4]) {
        s.set(`t${place[pos]}`, 'dim');
        s.set(`n${pos}`, 'dim');
      }
      s.step('Keep only rn = 1: Zoya for HR and Tara for IT. For the top 3 of each group, write rn <= 3.', { [`t${place[0]}`]: 'green', [`t${place[2]}`]: 'green' });
    }, sql(`SELECT name, dept, salary
FROM (
  SELECT e.*,
    ROW_NUMBER() OVER (
      PARTITION BY dept
      ORDER BY salary DESC) AS rn
  FROM employees e) x
WHERE rn = 1;`)),
  ],

  'insert-into': [
    scene('A new row must follow the rules', 250, (s) => {
      const cw = [34, 60, 130];
      s.table('t', 98, 32, cw, ['id', 'name', 'email'], [[1, 'Asha', 'asha@mail.com'], [2, 'Ravi', 'ravi@mail.com']], { name: 'users (email is UNIQUE)' });
      s.hl = 1;
      s.step('INSERT adds rows. We name the columns and give the values in the same order.');
      s.row('n', 98, 220, cw, ['?', 'Meena', 'meena@mail.com'], { tone: 'amber' });
      s.step('The new row comes without an id. The database will create it.');
      s.set('n', { y: ry(2), c: ['3', 'Meena', 'meena@mail.com'], tone: 'green' });
      s.hl = [1, 2];
      s.step('The rules are checked: the email is new, nothing required is missing. The row goes in with the id 3.');
      s.row('m', 98, 220, cw, ['?', 'Ravi B', 'ravi@mail.com'], { tone: 'amber' });
      s.hl = [4, 5];
      s.step('Another insert, with an email that exists already.');
      s.step('The UNIQUE rule says no. The complete statement fails, and nothing is saved.', { m: 'red', t1: 'red' }, { m: 'dim' });
      s.hl = [4, 5, 6, 7];
      s.set('t1', { c: ['2', 'Ravi B', 'ravi@mail.com'], tone: 'green' });
      s.set('m', 'hide');
      s.step('With ON CONFLICT … DO UPDATE (an "upsert"), the existing row is updated instead of an error.');
    }, sql(`INSERT INTO users (name, email)
VALUES ('Meena', 'meena@mail.com');

INSERT INTO users (name, email)
VALUES ('Ravi B', 'ravi@mail.com')
ON CONFLICT (email)
DO UPDATE SET name = EXCLUDED.name;`)),
  ],

  update: [
    scene('The most dangerous missing word', 210, (s) => {
      employees(s, 119);
      s.hl = 2;
      s.step('Asha gets a raise to 95. First the database finds the rows with WHERE id = 1.', { t0: 'amber' });
      s.set('t0', { c: ['1', 'Asha', 'IT', '95'], tone: 'green' });
      s.hl = 1;
      s.step('Then SET changes the value. One row changed.');
      s.set('t0', 'plain');
      s.hl = 5;
      s.step('Now somebody forgets the WHERE…');
      EMP.forEach((r, i) => s.set(`t${i}`, { c: [String(r[0]), String(r[1]), String(r[2]), '95'], tone: 'red' }));
      s.step('…and EVERY employee has 95. The database does not ask "are you sure?".');
      EMP.forEach((r, i) => s.set(`t${i}`, { c: [String(r[0]), String(r[1]), String(r[2]), i === 0 ? '95' : String(r[3])], tone: 'green' }));
      s.hl = [4, 6];
      s.step('If you started a transaction with BEGIN, a ROLLBACK brings everything back. After COMMIT it is too late.');
    }, sql(`UPDATE employees SET salary = 95
WHERE id = 1;

BEGIN;
UPDATE employees SET salary = 95;  -- oops!
ROLLBACK;`)),
  ],

  delete: [
    scene('DELETE and the foreign key', 210, (s) => {
      s.table('c', 14, 32, [30, 60], ['id', 'name'], CUSTOMERS, { name: 'customers' });
      s.table('o', 220, 32, [40, 76, 64], ['id', 'cust_id', 'item'], ORDERS.slice(0, 3), { name: 'orders' });
      s.link('o0>c0', 'o1>c0', 'o2>c1');
      s.step('Each order points to a customer. This pointer is a foreign key: it must always lead to a real customer.');
      s.hl = 1;
      s.step('Delete Meena (id 3). No order points to this row, so it works.', { c2: 'red' }, { c2: 'hide' });
      s.hl = 2;
      s.step('Delete Asha (id 1). Two orders point here. The database says no: these orders would have no owner.', { c0: 'red', o0: 'amber', o1: 'amber' });
      s.hl = 5;
      s.step('With ON DELETE CASCADE, the orders are deleted together with the customer. Useful, but be careful: it can delete a lot.', { 'c0,o0,o1': 'red' }, { 'c0,o0,o1': 'hide' });
      s.step('Many systems never really delete. They set a column like deleted_at and hide the row. That is a "soft delete".');
    }, sql(`DELETE FROM customers WHERE id = 3;
DELETE FROM customers WHERE id = 1;  -- error

-- rule in the orders table:
cust_id BIGINT REFERENCES customers(id) ON DELETE CASCADE`)),
  ],

  'create-table': [
    scene('Building a table with rules', 255, (s) => {
      const cw = [64, 74, 80, 82];
      s.zone('z', 45, 16, 330, 150, 'orders', { tone: 'cyan' });
      s.hl = 1;
      s.step('CREATE TABLE makes an empty table. Now we describe each column: name, type and rules.');
      const col = (id: string, x: number, w: number, t: string, sub: string) => s.cell(id, x, 60, t, { w, h: 40, s: sub, tone: 'blue' });
      col('a', 85, 64, 'id', 'PRIMARY KEY');
      s.hl = 2;
      s.step('id is the primary key: unique, never empty. It identifies one row. The database creates the numbers.');
      col('b', 158, 72, 'cust_id', 'NOT NULL + FK');
      s.hl = 3;
      s.step('cust_id must have a value (NOT NULL), and this customer must exist (REFERENCES).');
      col('c', 236, 72, 'total', 'CHECK >= 0');
      s.hl = 4;
      s.step('total is an exact decimal number. For money never use FLOAT, because 0.1 + 0.2 is not exactly 0.3 there.');
      col('d', 316, 78, 'status', "DEFAULT 'NEW'");
      s.hl = 5;
      s.step('If nobody gives a status, the database writes NEW.');
      s.row('r', 55, 230, cw, ['', 'cust 1', '50', '(none)'], { tone: 'amber' });
      s.step('A new row arrives: customer 1, total 50, no status.');
      s.set('r', { y: 110, c: ['1', 'cust 1', '50', 'NEW'], tone: 'green' });
      s.step('All rules are fine. It gets the id 1 and the status NEW.');
      s.row('q', 55, 230, cw, ['', 'cust 1', '-5', '(none)'], { tone: 'amber' });
      s.hl = 4;
      s.step('A total of −5? The CHECK rule stops it. The rules protect your data, even if the app has a bug.', { q: 'red' });
    }, sql(`CREATE TABLE orders (
  id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cust_id BIGINT NOT NULL REFERENCES customers(id),
  total   NUMERIC(10,2) NOT NULL CHECK (total >= 0),
  status  TEXT NOT NULL DEFAULT 'NEW'
);`)),
  ],

  'alter-table': [
    scene('Change a table that already has data', 200, (s) => {
      const names = ['Asha', 'Ravi', 'Meena'];
      s.table('t', 40, 40, [40, 70], ['id', 'name'], names.map((n, i) => [i + 1, n]), { name: 'users' });
      s.step('The table is full of data, and the app is running. Now we need a new column: phone.');
      const phone = (values: string[], tone: 'amber' | 'green' | 'red') => values.forEach((v, i) => s.set(`p${i}`, { t: v, tone }));
      s.hl = 1;
      s.cell('ph', 206, 52, 'phone', { w: 100, h: 24, tone: 'cyan' });
      names.forEach((_, i) => s.cell(`p${i}`, 206, ry(i, 40), 'NULL', { w: 100, h: 24, tone: 'amber' }));
      s.step('ADD COLUMN phone: the column appears. The old rows get NULL, because nobody knows their phone.');
      s.hl = 6;
      phone(['NULL', 'NULL', 'NULL'], 'red');
      s.step('Make it NOT NULL now? That fails: the old rows break the rule.');
      s.hl = [3, 4];
      phone(['unknown', 'unknown', 'unknown'], 'green');
      s.step('First fill the old rows (backfill). For a big table, do it in small parts.');
      s.hl = 6;
      s.step('Now NOT NULL works. The order is: add the column, fill it, then add the rule.', { ph: 'green' });
      s.hl = undefined;
      s.step('On big live tables, some changes lock the table and stop the app. Test the change first, and use a tool like Flyway or Liquibase.');
    }, sql(`ALTER TABLE users ADD COLUMN phone TEXT;

UPDATE users SET phone = 'unknown'
WHERE phone IS NULL;

ALTER TABLE users ALTER COLUMN phone SET NOT NULL;`)),
  ],

  'create-index': [
    scene('Search with and without an index', 235, (s) => {
      const people = ['Meena', 'Asha', 'Zoya', 'Karan', 'Ravi', 'Dev'];
      s.table('t', 250, 32, [40, 90], ['row', 'name'], people.map((n, i) => [i + 1, n]), { name: 'users (not sorted)' });
      s.hl = 1;
      s.step('Find Ravi. The table is not sorted by name, so the database must read row after row.');
      s.step('It checks rows 1, 2, 3, 4 and finds Ravi in row 5. And it must read row 6 too: maybe there is a second Ravi.', { t0: 'red' }, { t1: 'red' }, { t2: 'red' }, { t3: 'red' }, { t4: 'green' }, { t5: 'red' });
      s.setAll(people.map((_, i) => `t${i}`), 'plain');
      const sorted = people.map((n, i) => [n, i] as const).sort((a, b) => a[0].localeCompare(b[0]));
      s.table('x', 40, 32, [80, 44], ['name', 'row'], sorted.map(([n, i]) => [n, i + 1]), { name: 'index (sorted)' });
      s.hl = 3;
      s.step('CREATE INDEX makes a second, small structure: only the names, sorted, with the place of the row.');
      const at = sorted.findIndex(([n]) => n === 'Ravi');
      s.hl = 1;
      s.step('The index is sorted, so the database jumps near the middle and then to Ravi. "Ravi is in row 5."', { x2: 'amber' }, { [`x${at}`]: 'green' });
      s.link(`x${at}>t4`);
      s.step('It reads exactly one row of the table. With a million rows: about 4 page reads instead of thousands.', { t4: 'green' });
      s.hl = 5;
      s.step('The price: every INSERT, UPDATE of the name, and DELETE must change the index too. So create only the indexes you need.');
    }, sql(`SELECT * FROM users WHERE name = 'Ravi';

CREATE INDEX idx_users_name ON users (name);

INSERT INTO users (name) VALUES ('Isha');`)),
  ],

  'drop-table': [
    scene('DELETE, TRUNCATE, DROP', 190, (s) => {
      const make = (id: string, x: number, name: string) => {
        s.table(id, x, 40, [30, 70], ['id', 'name'], [[1, 'Asha'], [2, 'Ravi'], [3, 'Meena']], { name });
      };
      make('a', 14, 'table A');
      make('b', 160, 'table B');
      make('c', 306, 'table C');
      s.step('Three equal tables. We remove data in three different ways.');
      s.hl = 1;
      s.step('DELETE removes row by row. You can use WHERE. For many rows it is slow.', { a0: 'red' }, { a0: 'hide' }, { a1: 'red' }, { a1: 'hide' }, { a2: 'red' }, { a2: 'hide' });
      s.hl = 2;
      s.step('TRUNCATE empties the complete table at once. Very fast, but no WHERE. The table still exists.', { 'b0,b1,b2': 'red' }, { 'b0,b1,b2': 'hide' });
      s.hl = 3;
      s.step('DROP removes everything: the rows, the columns, the indexes, the rules. The table does not exist any more.', { 'c0,c1,c2,c.h': 'red' }, { 'c0,c1,c2,c.h,c.n': 'hide' });
      s.step('Before a DROP: do you have a backup? Is some view or app still using the table? DROP TABLE IF EXISTS avoids an error if it is already gone.');
    }, sql(`DELETE FROM a;
TRUNCATE TABLE b;
DROP TABLE c;`)),
  ],
};

export { sql_ as sql };
