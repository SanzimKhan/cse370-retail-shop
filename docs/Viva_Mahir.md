# Viva Preparation: Mahir
Mahir Labib Chowdhury, 24101680. Your part: **inventory** (what we have, and how stock comes in).

| Feature | Page (frontend/src/pages) | Backend (backend/routes) | Tables |
|---|---|---|---|
| 1. Products: add, edit, delete, search | `Products.jsx` | `products.py` | product_variant |
| 2. Purchases: order, then receive | `Purchases.jsx` | `purchases.py` | purchase, purchase_item, product_variant |
| 3. Stock report | `Stock.jsx` | `stock.py` | product_variant and all three item tables |

> This sheet explains how the code works, so that you can explain it yourself. Do not memorise it. Open each file, find the line, run it, change something small and run it again. If sir asks whether you had help or used AI, tell the truth and then show that you understand the code.

## 1. How every click works (all three of us must know this)

```
React page  ->  api()   ->  Vite proxy  ->  Flask route  ->  cur.execute(SQL)  ->  MySQL
(browser)       api.js      port 5173       port 5000         PyMySQL              port 3306
```

1. You click a button. A function in the React page runs.
2. It calls `api('/something', 'POST', data)`. This sends an HTTP request. **There is no SQL in React.**
3. The Vite proxy passes every `/api` address to Flask.
4. Flask finds the function with the matching route in `backend/routes/`.
5. That function calls `cur.execute(sql, values)`. PyMySQL sends the SQL text to MySQL.
6. **MySQL runs the query** and sends rows back. Flask returns them as JSON and React shows them.

> Banglay: React shudhu request pathay. SQL lekha thake backend/routes er Python file e, ar query ta chole MySQL er bhitore.

**Best proof for sir:** keep the backend terminal visible. `db.py` prints every query as `SQL> ...` at the moment it runs. Click a button and point at the terminal.


## 2. Feature 1: Products

**What it does:** the admin adds, edits and deletes products. Everyone can search. Stock of 5 or fewer shows as low.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Open page / type in search | `load` | `list_products` | `SELECT ... LIKE` |
| Add product | `save` | `add_product` | `SELECT` (duplicate check), then `INSERT` |
| Edit, then save | `save` | `update_product` | `UPDATE ... WHERE sku` |
| Delete | `remove` | `delete_product` | `SELECT COUNT`, then `DELETE` |

The search query is at `products.py` line 26:

```sql
SELECT sku, size, color, quantity, selling_price, (quantity <= %s) AS low_stock
FROM product_variant
WHERE sku LIKE %s OR color LIKE %s OR size LIKE %s
ORDER BY sku
```

- `LIKE '%red%'` finds "red" anywhere in the text. Python adds the two percent signs.
- `(quantity <= 5) AS low_stock` gives 1 for true and 0 for false.

> Banglay: search box e ja likhi, setar age pore % boshiye LIKE diye khoja hoy.

## 3. Feature 2: Purchases

**What it does:** the admin records an order to a supplier (status `ordered`). When the goods arrive, *Mark received* adds them to stock.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| + Add line | none | none | **No SQL.** The lines are only in React state |
| Save purchase | `create` | `create_purchase` | `INSERT purchase`, `INSERT purchase_item` per line, `UPDATE` amount |
| Mark received | `receive` | `receive_purchase` | `UPDATE ... JOIN` on stock, `UPDATE` status |
| View | `view` | `purchase_items` | `SELECT ... JOIN` |

**Your most important query**, at `purchases.py` line 113:

```sql
UPDATE product_variant pv
JOIN purchase_item pi ON pv.sku = pi.sku
SET pv.quantity = pv.quantity + pi.quantity
WHERE pi.p_id = %s
```

- `JOIN` matches each line of the purchase with its product.
- `SET` adds the bought quantity to the present stock.
- `WHERE` limits it to this one purchase.
- One query updates every product in the purchase, so no loop is needed.

> Banglay: purchase save korle stock bare na. Mark received e click korle tokhon bare, karon tokhon mal dokane eshe poucheche.

## 4. Feature 3: Stock report

**What it does:** for every SKU it shows purchased, sold, returned and in stock. It lets us check the stock number: **in stock = purchased - sold + returned**.

Opening the page calls `stock_report` at `stock.py` line 17. It only reads data:

```sql
SELECT pv.sku, pv.quantity AS in_stock,
       (SELECT COALESCE(SUM(pi.quantity), 0)
        FROM purchase_item pi JOIN purchase p ON pi.p_id = p.p_id
        WHERE pi.sku = pv.sku AND p.status = 'received') AS purchased,
       (SELECT COALESCE(SUM(si.quantity), 0)
        FROM sale_item si WHERE si.sku = pv.sku) AS sold,
       (SELECT COALESCE(SUM(ri.quantity), 0)
        FROM return_item ri WHERE ri.sku = pv.sku) AS returned
FROM product_variant pv
ORDER BY pv.quantity, pv.sku
```

- Each inner `SELECT` runs for the current product (`pv.sku`). This is a **correlated subquery**.
- `COALESCE(..., 0)` shows 0 instead of NULL when a product has no rows.
- Only `received` purchases count, because `ordered` goods are not in the shop yet.

## 5. Questions about your part

**Q. When you click + Add line, where does the SQL run?**
Nowhere. The line is kept in the browser. SQL runs only on *Save purchase*, in `create_purchase`.

**Q. How many queries does saving a purchase with 3 products run?**
Five: 1 `INSERT` into purchase, 3 into purchase_item, and 1 `UPDATE` for the total amount.

**Q. Why do you insert the purchase before its items?**
Each item needs `p_id`. MySQL creates it with `AUTO_INCREMENT`, and we read it from `cur.lastrowid`.

**Q. Why is the amount 0 at first?**
We only know the total after adding all the lines, so we update it at the end. It is one transaction, so nobody else sees the 0.

**Q. What if the second item fails?**
`conn.rollback()` cancels everything, including the purchase row. No half-saved purchase remains.

**Q. What stops stock being added twice?**
We read the status first and stop if it is `received`. `SELECT ... FOR UPDATE` at `purchases.py` line 104 also locks the row, so two quick clicks must wait for each other.

**Q. Why does a new product have 0 stock?**
Stock must come from a purchase. If someone could type any number, the stock report would not match.

**Q. Why can't you delete a sold or purchased product?**
`purchase_item` and `sale_item` have foreign keys to it. We count those rows first to show a clear message, and MySQL would block the delete anyway.

**Q. Why is SKU the primary key and not a number?**
Every size and colour has its own SKU, and it never repeats. That is also how our ER diagram has it.

**Q. Why is the key of purchase_item (p_id, sku)?**
One purchase has many products, and one product is in many purchases (M:N). The pair is unique. That is why the same SKU cannot be on two lines.

**Q. Why does purchase point to admin and not staff?**
In our diagram only an admin makes purchases. The foreign key to `admin` means a cashier's ID is rejected by the database itself.

**Q. Why not join all the item tables in the stock report?**
Joining several one-to-many tables repeats rows, so `SUM` becomes too big. A separate subquery for each number avoids that.

**Q. Can quantity go wrong if someone edits it in phpMyAdmin?**
Yes. Then the report shows it, because purchased - sold + returned will not equal in stock.

## 6. Small changes sir may ask you to make

**Show the most expensive product first.** In `list_products`, change `ORDER BY sku` to `ORDER BY selling_price DESC`.

**Change the low stock limit to 10.** Change `LOW_STOCK = 5` in `products.py` and in `Stock.jsx`. The dashboard has its own 5 in `reports.py`.

**Write a query: total money spent on each product.**
```sql
SELECT pi.sku, SUM(pi.subtotal) AS total_cost
FROM purchase_item pi JOIN purchase p ON pi.p_id = p.p_id
WHERE p.status = 'received'
GROUP BY pi.sku
ORDER BY total_cost DESC;
```

**Write a query: products never purchased.**
```sql
SELECT pv.sku
FROM product_variant pv LEFT JOIN purchase_item pi ON pi.sku = pv.sku
WHERE pi.sku IS NULL;
```

**Your demo (3 minutes):** log in as admin. Add product `CAP-BLK-M` and search "cap". Create a purchase of 10 at cost 100. Show that stock is still 0. Click *Mark received* and point at the `UPDATE` in the terminal. Open Stock Report: 10 purchased, 10 in stock.

**About your teammates:** Mafi's sales take stock out and returns put it back. Sanzim's login decides who is an admin, and the dashboard uses your purchase cost to calculate profit.

## 7. Basic questions sir can ask anyone

**Q. Did you use an ORM?**
No. PyMySQL is only a driver: it carries our SQL text to MySQL. Every query is written in `backend/routes/`.

**Q. Where is the database connection?**
In `backend/db.py`. `get_db()` calls `pymysql.connect()` with the host, port, user, password and database name. Each request opens a connection and closes it at the end.

**Q. What is `%s`? Why not put the value inside the string?**
It is a placeholder. PyMySQL escapes the value before it goes into the query, so text typed by a user cannot become SQL. This prevents SQL injection.

**Q. What are commit and rollback?**
`commit()` saves the changes permanently. `rollback()` cancels everything since the last commit. We set `autocommit` to False so that we decide when to save.

**Q. Primary key, foreign key, composite key?**
A primary key identifies one row, like `sku`. A foreign key must match a key in another table, like `sale.staff_id`. A composite key uses two or more columns together, like `(invoice_no, sku)` in `sale_item`.

**Q. JOIN or LEFT JOIN?**
`JOIN` keeps only rows that match in both tables. `LEFT JOIN` keeps every row of the left table and gives NULL where there is no match.

**Q. WHERE or HAVING?**
`WHERE` filters rows before grouping. `HAVING` filters the groups after `GROUP BY`.

**Q. Which entities are weak or bridge tables?**
`purchase_item`, `sale_item` and `return_item`. Each needs its parent, so its primary key contains the parent's key.

**Q. Is the design in 3NF?**
The main tables are. `subtotal` can be calculated from quantity and price, so storing it is a small, deliberate repetition. It is in our approved schema, and it keeps old invoices easy to read.

**Q. Why does a query sometimes print twice when a page opens?**
React StrictMode runs `useEffect` twice in development mode to help find bugs. Button clicks run once.

**Q. What do 400, 401, 403 and 404 mean?**
400: the data is wrong. 401: not logged in. 403: logged in but not allowed. 404: not found.

## 8. Before the viva

1. Start **MySQL** in XAMPP. Run `npm run backend` in one terminal and `npm run dev` in another.
2. Do a full practice run the night before. `npm run seed` gives a clean database, but it **deletes all data**, so never run it during the demo.
3. Stock starts at 0. Receive a purchase first, or nothing can be sold.
4. Keep open: the browser, the backend terminal, your route file, and phpMyAdmin.
5. If you do not know an answer, say so and open the file. Finding it in the code is better than guessing.

