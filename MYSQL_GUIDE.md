# MySQL Guide

We use the MySQL (MariaDB) server that comes with **XAMPP**. The backend connects to it with the settings in `backend/db.py`:

| Setting | Value |
|---|---|
| Host / port | `127.0.0.1` (this PC) / `3306` |
| User | `root` |
| Password | *(empty: the XAMPP default)* |
| Database | `retail_shop` |

## 1. Start MySQL

1. Open **XAMPP Control Panel**.
2. Click **Start** next to **MySQL**. It turns green and shows port 3306.
3. You do **not** need Apache, unless you want phpMyAdmin (step 4).

## 2. Create the database (first time, or to reset)

```powershell
npm run seed
```

(or `cd backend` then `python seed.py`)

This runs `backend/schema.sql`, which **deletes and recreates** `retail_shop` with all 14 tables, 6 products (stock 0) and 2 logins:
`admin / admin123` and `cashier / cashier123`.

## 3. Start the app

Two terminals in the project folder:

```powershell
npm run backend
```
```powershell
npm run dev
```

Open http://localhost:5173.

## 4. Look at the data (phpMyAdmin)

1. In XAMPP, also **Start** Apache.
2. Open http://localhost/phpmyadmin and click `retail_shop` on the left.
3. After doing something in the app, click a table → **Browse** to see the new rows.

Or use the command line:

```powershell
C:\xampp\mysql\bin\mysql.exe -u root retail_shop
```

## Useful queries for the demo

```sql
-- stock of every product
SELECT sku, quantity FROM product_variant;

-- Mahir: purchases and their items
SELECT * FROM purchase;
SELECT * FROM purchase_item;

-- Mafi: sales, their items and payments
SELECT * FROM sale;
SELECT * FROM sale_item;
SELECT * FROM payment;

-- Mafi: returns and the refund for each item
SELECT * FROM prod_return;
SELECT * FROM return_item;

-- Sanzim: expenses with their category
SELECT e.expense_date, c.name, e.amount, e.description
FROM expense e JOIN expense_category c ON e.cat_id = c.cat_id;

-- Sanzim: staff with their role, and which sub-table they are in
SELECT s.staff_id, s.username, r.role_name,
       (s.staff_id IN (SELECT staff_id FROM admin))   AS in_admin,
       (s.staff_id IN (SELECT staff_id FROM cashier)) AS in_cashier
FROM staff s JOIN role r ON s.role_id = r.role_id;
```

## Common problems

| Error | Cause | Fix |
|---|---|---|
| `Can't connect to MySQL server on 'localhost' (10061)` | MySQL is not running | Start MySQL in XAMPP |
| `Unknown database 'retail_shop'` | Database not created yet | `npm run seed` |
| `Access denied for user 'root'` | Your MySQL root has a password | Put it in `backend/db.py` → `"password": "..."` |
| XAMPP: *Port 3306 in use* | Another MySQL is already running | Close the other MySQL (Task Manager → `mysqld.exe`), or change `"port"` in `db.py` to match it |
| Login says "Wrong username or password" on a fresh laptop | Seed not run | `npm run seed` |
| `npm run dev` error: *Found another Vite dev process* | The app is already running in another terminal | Use that one, or press Ctrl+C there first |
