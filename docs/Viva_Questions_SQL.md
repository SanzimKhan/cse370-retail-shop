# Viva Questions: SQL and Database

Use this with **Viva_Guide.pdf**. The guide explains the whole project; this sheet shows **where each SQL query runs**, **how we manage the database**, and what you may be asked.

> Cover the answers and say them in your own words. Open the file named beside each question while you practise.

## 1. Where does the SQL run?

```
React page  ->  api()  ->  Vite proxy  ->  Flask route  ->  cur.execute(SQL)  ->  MySQL
(browser)      api.js     port 5173       port 5000         PyMySQL             port 3306
```

1. The React page calls `api('/sales', 'POST', {...})`. **No SQL is in the frontend.**
2. Flask runs the matching function in `backend/routes/`.
3. `get_db()` in `backend/db.py` opens a connection, and `cur.execute(sql, values)` sends the query.
4. **MySQL processes the query**, not Python. Python only receives the rows.
5. `conn.commit()` saves changes, and Flask returns JSON to the page.

### Find the query quickly

| Action on screen | File | Function | Main SQL | Owner |
|---|---|---|---|---|
| Log in | `auth.py` | `login` | `SELECT ... staff JOIN role` | Sanzim |
| Add staff | `auth.py` | `add_staff` | `INSERT` into `staff`, then `admin` or `cashier` | Sanzim |
| Activate / deactivate | `auth.py` | `toggle_staff_status` | `UPDATE ... SET status = IF(...)` | Sanzim |
| Add / list expenses | `expenses.py` | `add_expense`, `list_expenses` | `INSERT`; `SUM ... GROUP BY` category | Sanzim |
| Dashboard | `reports.py` | `dashboard` | `SUM`, `COUNT`, `GROUP BY`, `LIMIT 5` | Sanzim |
| Search products | `products.py` | `list_products` | `SELECT ... LIKE` | Mahir |
| Add / edit / delete product | `products.py` | `add_product`, `update_product`, `delete_product` | `INSERT` / `UPDATE` / `DELETE` | Mahir |
| Create purchase | `purchases.py` | `create_purchase` | `INSERT` header and items, `UPDATE` amount | Mahir |
| Mark received | `purchases.py` | `receive_purchase` | `UPDATE ... JOIN` (stock goes up) | Mahir |
| Complete sale | `sales.py` | `create_sale` | Conditional `UPDATE` (stock goes down), `INSERT`s | Mafi |
| Sales history / invoice | `sales.py` | `list_sales`, `get_invoice` | `JOIN`, `LEFT JOIN`, `COALESCE(SUM())` | Mafi |
| Process return | `returns.py` | `create_return` | Subquery, `INSERT`s, `UPDATE` (stock goes up) | Mafi |

## 2. How do we manage the database?

**Q. How is the database created?**
`backend/schema.sql` has the `CREATE DATABASE`, 14 `CREATE TABLE` statements and starting data. `seed.py` runs that file, then adds the admin and cashier logins with hashed passwords.

**Q. What happens if you run `seed.py` again?**
It starts with `DROP DATABASE IF EXISTS`, so **all data is deleted** and the database is rebuilt. Never run it in the middle of a demo.

**Q. How does Python connect to MySQL?**
`get_db()` in `db.py` calls `pymysql.connect()` with the host, port, user, password and database name. Each request opens its own connection and closes it at the end.

**Q. Why is `autocommit` False?**
So we decide when to save. A sale needs several queries, and we commit only after all of them succeed.

**Q. How do you keep the data correct?**
Primary keys, foreign keys, `NOT NULL`, `UNIQUE` and `DEFAULT` in the schema; validation in Flask; and transactions for steps that must happen together.

**Q. Where is stock stored, and what changes it?**
In `product_variant.quantity`. Only three events change it: purchase received (+), sale (-), and return (+). Nobody types a stock number by hand.

**Q. How can you prove the data was saved?**
Open phpMyAdmin, choose `retail_shop`, and browse the table before and after the action.

## 3. Queries you must be able to explain

### Mahir: receiving a purchase

```sql
UPDATE product_variant pv
JOIN purchase_item pi ON pv.sku = pi.sku
SET pv.quantity = pv.quantity + pi.quantity
WHERE pi.p_id = %s
```

**Q. What does it do?** It matches each line of one purchase with its product and adds the purchased quantity to stock.
**Q. What if there were no `WHERE`?** It would match the lines of every purchase, so the stock would be wrong.
**Q. What stops stock being added twice?** We check the status first. If it is already `received`, we return an error.
**Q. Why can't a used SKU be deleted?** `purchase_item` and `sale_item` refer to it by foreign key, so its history would break.

### Mafi: selling an item

```sql
UPDATE product_variant
SET quantity = quantity - %s
WHERE sku = %s AND quantity >= %s
```

**Q. How does this stop overselling?** If stock is too low, the `WHERE` is false and 0 rows change. We check `cur.rowcount == 0` and raise an error.
**Q. What happens to items already processed in that sale?** `rollback()` undoes them, so no half-finished sale is saved.
**Q. Why store `unit_price` and `unit_cost_at_sale`?** Prices change later, but old invoices and profit must not.
**Q. How is a refund calculated?** `quantity x unit_price x (total / (total + discount))`, so the customer gets back only what they paid.
**Q. How do you stop someone returning too many?** A subquery adds up earlier returns, and we compare it with the quantity sold.

### Sanzim: login and dashboard

```sql
SELECT s.staff_id, s.username, s.full_name, s.password_hash, s.status, r.role_name
FROM staff s JOIN role r ON s.role_id = r.role_id
WHERE s.username = %s
```

**Q. Why the `JOIN`?** `staff` stores only `role_id`; the role name is in `role`.
**Q. Why isn't the password in the `WHERE`?** The database has only a salted hash. Python compares it using `check_password_hash`.

```sql
SELECT COUNT(*) AS sale_count, COALESCE(SUM(total), 0) AS revenue
FROM sale WHERE DATE_FORMAT(sale_date, '%Y-%m') = '2026-12'
```

**Q. Why `COALESCE`?** `SUM` over no rows gives `NULL`; `COALESCE` turns it into 0.
**Q. What is the profit formula?** Revenue - refunds - cost of goods (after returns) - expenses.
**Q. Why does the Python file say `%%Y-%%m`?** PyMySQL uses `%s` for values, so a normal percent sign must be written `%%`.

## 4. Basic viva questions for everyone

1. **What is a DBMS?** Software that stores, organises and controls access to data. Ours is MySQL (MariaDB in XAMPP).
2. **DDL or DML?** DDL defines structure (`CREATE`, `DROP`). DML works with data (`INSERT`, `UPDATE`, `DELETE`; `SELECT` is often included).
3. **Primary key?** It uniquely identifies a row and cannot be `NULL`. Example: `product_variant.sku`.
4. **Foreign key?** A column that must match a key in another table. Example: `sale.staff_id -> staff.staff_id`.
5. **Composite key?** A key made of several columns. Example: `sale_item (invoice_no, sku)`.
6. **`INNER JOIN` or `LEFT JOIN`?** `INNER` keeps only matching rows. `LEFT` keeps every left row and fills missing values with `NULL`.
7. **`WHERE` or `HAVING`?** `WHERE` filters rows before grouping. `HAVING` filters groups after `GROUP BY`.
8. **What is a transaction?** A group of queries that all succeed or all fail.
9. **What is ACID?** Atomicity, Consistency, Isolation, Durability.
10. **`COMMIT` or `ROLLBACK`?** `COMMIT` saves the transaction. `ROLLBACK` cancels it.
11. **What is SQL injection, and how do you prevent it?** User text being run as SQL. We pass values separately using `%s` placeholders.
12. **What is normalization?** Splitting data into tables to avoid repetition and update problems. Our design is in 3NF, with totals stored deliberately as history.
13. **Why `DECIMAL` for money?** It is exact; `FLOAT` can have rounding errors.
14. **What does `ON DELETE CASCADE` do?** Deleting a header, such as a sale, also deletes its lines.
15. **What is a disjoint specialization?** Each staff member is either an admin or a cashier, never both.
16. **Did you use an ORM?** No. PyMySQL is only a driver; every query is written by hand.
17. **401 or 403?** 401 means not logged in. 403 means logged in but not allowed.

## 5. Try these live in phpMyAdmin

Write each query yourself before looking at the answer.

**Products with 5 or fewer in stock**
```sql
SELECT sku, quantity FROM product_variant WHERE quantity <= 5;
```

**Total sales made by each staff member, including those with none**
```sql
SELECT s.full_name, COALESCE(SUM(sa.total), 0) AS total_sales
FROM staff s LEFT JOIN sale sa ON sa.staff_id = s.staff_id
GROUP BY s.staff_id, s.full_name;
```

**Products that were never sold**
```sql
SELECT pv.sku
FROM product_variant pv LEFT JOIN sale_item si ON si.sku = pv.sku
WHERE si.sku IS NULL;
```

**Expense categories that cost more than 1000 in total**
```sql
SELECT c.name, SUM(e.amount) AS total
FROM expense e JOIN expense_category c ON e.cat_id = c.cat_id
GROUP BY c.cat_id, c.name
HAVING SUM(e.amount) > 1000;
```
