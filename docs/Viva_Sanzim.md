# Viva Preparation: Sanzim
Md. Sanzim Rahman Khan, 21301114. Your part: **people and money** (who can use the system, expenses, and profit).

| Feature | Page (frontend/src/pages) | Backend (backend/routes) | Tables |
|---|---|---|---|
| 1. Login, roles and staff | `Login.jsx`, `Staff.jsx` | `auth.py` | staff, role, admin, cashier |
| 2. Expenses | `Expenses.jsx` | `expenses.py` | expense, expense_category, staff |
| 3. Dashboard (profit) | `Dashboard.jsx` | `reports.py` | sale, sale_item, return_item, prod_return, expense, product_variant |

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


## 2. Feature 1: Login, roles and staff

**What it does:** staff log in as Admin or Cashier. An admin can add staff and activate or deactivate them.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Log in | `submit` | `login` | `SELECT ... staff JOIN role` |
| Log out | `logout` (App.jsx) | `logout` | No SQL, it only clears the session |
| Add staff | `add` | `add_staff` | `INSERT staff`, then `INSERT admin` **or** `cashier` |
| Activate / Deactivate | `toggle` | `toggle_staff_status` | `UPDATE ... SET status = IF(...)` |

The login query, at `auth.py` line 44:

```sql
SELECT s.staff_id, s.username, s.full_name, s.password_hash, s.status, r.role_name
FROM staff s JOIN role r ON s.role_id = r.role_id
WHERE s.username = %s
```

What happens after the query:

1. No row, or the password does not match the hash: "Wrong username or password" (401).
2. Status is not `active`: "This account is inactive" (403).
3. Otherwise `staff_id`, `role` and `full_name` are saved in the Flask `session`.

**How other pages are protected:** `@login_required` checks that the session has a `staff_id`. `@admin_required` checks that the role is Admin. They are at `auth.py` line 18 and `auth.py` line 27, and all route files use them.

> Banglay: login er por Flask browser ke ekta signed cookie dey. Porer proti request e oi cookie jay, tai Flask bujhte pare ke request korche ar she Admin na Cashier.

## 3. Feature 2: Expenses

**What it does:** staff record shop costs such as rent and electricity. The page filters by month and shows a total for each category.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Open page / change month | `load` | `list_expenses` | 2 `SELECT`s: the list, and totals with `GROUP BY` |
| Add expense | `add` | `add_expense` | `SELECT` (category check), then `INSERT` |
| Add category (admin) | `addCategory` | `add_category` | `SELECT` (duplicate check), then `INSERT` |
| Delete (admin) | `remove` | `delete_expense` | `DELETE` |

The total for each category, at `expenses.py` line 61:

```sql
SELECT c.name AS category, SUM(e.amount) AS total
FROM expense e JOIN expense_category c ON e.cat_id = c.cat_id
WHERE DATE_FORMAT(e.expense_date, '%Y-%m') = '2026-12'
GROUP BY c.name
ORDER BY total DESC
```

- `DATE_FORMAT` turns 2026-12-30 into `2026-12`, so we can compare the month.
- `GROUP BY c.name` makes one group for each category, and `SUM` adds the amounts in it.
- The Python file has `%%Y-%%m`. PyMySQL uses `%s` for values, so a real percent sign is written twice.

## 4. Feature 3: Dashboard

**What it does:** shows the profit of one month, the top 5 products and low stock. It only reads data. Everything is in `dashboard()` at `reports.py` line 18.

**Profit = Revenue - Refunds - Cost of goods - Expenses**

| Number | Where it comes from |
|---|---|
| Revenue | `SUM(total)` from sale (after discount) |
| Refunds | `SUM(refund_amount)` from return_item |
| Cost of goods | `SUM(quantity * unit_cost_at_sale)` from sale_item, minus the cost of returned items |
| Expenses | `SUM(amount)` from expense |

**Example you can calculate for sir:** sold 3 T-shirts (450 each, cost 250) and 1 pair of jeans (1200, cost 700) with a discount of 50. Revenue is 1350 + 1200 - 50 = 2500. One T-shirt is returned, so the refund is 450 x 2500/2550 = 441.18. The cost of goods is 1450 - 250 = 1200. Expenses are 500. **Profit = 2500 - 441.18 - 1200 - 500 = 358.82.**

The top 5 query, at `reports.py` line 62:

```sql
SELECT si.sku, SUM(si.quantity) AS units, SUM(si.subtotal) AS amount
FROM sale_item si JOIN sale s ON si.invoice_no = s.invoice_no
WHERE DATE_FORMAT(s.sale_date, '%Y-%m') = '2026-12'
GROUP BY si.sku
ORDER BY units DESC
LIMIT 5
```

> Banglay: mal kinle shathe shathe khoroch dhori na. Jeta bikri hoyeche shudhu setar kena dam ta cost of goods e dhori.

## 5. Questions about your part

**Q. How is the password stored?**
As a salted hash, made by `generate_password_hash`. A hash cannot be turned back into the password, so even we cannot read it from the table.

**Q. Then how do you check it at login?**
`check_password_hash` hashes the typed password with the same salt and compares the results. That is done in Python, not in SQL.

**Q. Why not write `WHERE username = ... AND password = ...`?**
The database has only the hash, and every hash has a different salt. So we find the row by username and check the password in Python.

**Q. What is a session?**
A small signed cookie holding the staff ID, role and name. Signed means that if someone edits it, Flask rejects it, because they do not know our secret key.

**Q. A cashier cannot see the Staff menu. Is that enough?**
No, hiding a button is not security. The real check is `@admin_required` in Flask. If a cashier calls the address directly, they get 403.

**Q. Show the specialization from the ER diagram.**
STAFF is the parent, ADMIN and CASHIER are the children. Each child table uses `staff_id` as both primary key and foreign key. It is disjoint and total: every staff member is exactly one of them.

**Q. Where do you enforce disjoint?**
In `add_staff`, where an `if / else` inserts into only one child table. Be honest here: MySQL alone does not stop someone adding both rows by hand. A trigger could.

**Q. Why does add_staff need a transaction?**
It inserts into two tables. If the second insert fails, the first must be cancelled, or we would have a staff member with no type.

**Q. Why deactivate staff instead of deleting them?**
Old sales and expenses point to `staff_id`. Deleting would break that history, and the foreign key would block it.

**Q. If I deactivate someone who is logged in, are they logged out at once?**
No. Status is checked only at login, so they can continue until they log out. To fix it, `login_required` would also check the status in the database.

**Q. Why is expense_category a separate table?**
So a category name is stored once. With free text we would get "Rent", "rent" and "house rent", and `GROUP BY` would split them.

**Q. Why use COALESCE?**
`SUM` of no rows is NULL. `COALESCE(SUM(...), 0)` gives 0, so the profit calculation still works in an empty month.

**Q. Why don't you subtract the whole purchase amount?**
Unsold goods are still in the shop, so they still have value. We count only the cost of what was sold.

**Q. Why use `unit_cost_at_sale` and not the latest cost?**
The buying cost can change later. Last month's profit must not change because of that.

**Q. A sale in November is returned in December. Which month?**
The sale counts in November and the refund in December, because we filter returns by `return_date`.

**Q. Is profit stored in a table?**
No. It is derived from other data, so we calculate it each time. A stored value could become out of date.

## 6. Small changes sir may ask you to make

**Show the top 3 products, not 5.** In `reports.py`, change `LIMIT 5` to `LIMIT 3`. The heading is in `Dashboard.jsx`.

**Require a password of at least 6 characters.** In `add_staff`, after the role check:
```
if len(data["password"]) < 6:
    return jsonify(error="Password must be at least 6 characters"), 400
```

**Write a query: how many staff in each role.**
```sql
SELECT r.role_name, COUNT(s.staff_id) AS total
FROM role r LEFT JOIN staff s ON s.role_id = r.role_id
GROUP BY r.role_id, r.role_name;
```

**Write a query: categories with more than 1000 spent.**
```sql
SELECT c.name, SUM(e.amount) AS total
FROM expense e JOIN expense_category c ON e.cat_id = c.cat_id
GROUP BY c.cat_id, c.name
HAVING SUM(e.amount) > 1000;
```

**Your demo (3 minutes):** try a wrong password, then log in as admin and point at the `SELECT` in the terminal. Add a cashier and show the new rows in `staff` and `cashier` in phpMyAdmin. Log in as that cashier: three menus are gone. Log in as admin again, add an expense, and show that the profit on the dashboard falls by that amount.

**About your teammates:** Mahir's purchases give the cost price. Mafi's sales and returns give the revenue and refunds. Your dashboard joins their data together.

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

