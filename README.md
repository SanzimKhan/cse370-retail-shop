# Retail Shop Management System — CSE370 Project

**Stack:** React (Vite) frontend · Flask (Python) backend · MySQL (XAMPP) · **raw SQL only, no ORM**

```
backend/
  schema.sql        all CREATE TABLE statements (matches our relational schema)
  seed.py           builds the database + creates admin/cashier logins
  db.py             get_db() -> PyMySQL connection
  app.py            starts Flask, registers each feature's routes
  routes/           one file per feature (see owners below)
frontend/src/
  api.js            api() helper used by every page to call Flask
  App.jsx           login check + sidebar menu
  pages/            one React page per feature
```

## How to run (every member should do this on their own laptop)

> MySQL setup, phpMyAdmin, demo queries and common errors: see **[MYSQL_GUIDE.md](MYSQL_GUIDE.md)**.

1. Open **XAMPP Control Panel** → Start **MySQL**.
2. Backend (first terminal):
   ```powershell
   cd backend
   pip install -r requirements.txt
   python seed.py
   python app.py
   ```
   `python seed.py` **deletes and rebuilds** the database, so run it again whenever you want a clean start.
3. Frontend (second terminal):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
4. Open http://localhost:5173 and log in with **admin / admin123** or **cashier / cashier123**.

Demo order: Purchases (create, then *Mark received*) → New Sale → Staff.

## Who owns what (each person demos one feature)

| Member | Feature | Backend file | Frontend page | Tables |
|---|---|---|---|---|
| **Mahir** (24101680) | Purchases: order stock, mark received, stock goes up | `routes/purchases.py` | `Purchases.jsx` | PURCHASE, PURCHASE_ITEM, PRODUCT_VARIANT |
| **Mafi** (23216001) | New Sale: cart, discount, payment, stock goes down | `routes/sales.py` | `NewSale.jsx` | SALE, SALE_ITEM, PAYMENT, PRODUCT_VARIANT |
| **Sanzim** (21301114) | Login + adding staff (Admin / Cashier) | `routes/auth.py` | `Login.jsx`, `Staff.jsx` | STAFF, ROLE, ADMIN, CASHIER |

`routes/products.py` only lists products with their stock, for the dropdowns on both pages.
The full approved schema is created in `schema.sql`; tables for later features (returns, expenses) are ready but not used yet.

## What each person must be able to explain

**Everyone**
- How a request travels: React page → `api('/sales', 'POST', ...)` → Vite proxy → Flask route → SQL → JSON back.
- Why we use `%s` placeholders instead of putting values into the SQL string (it stops SQL injection).
- `conn.commit()` / `conn.rollback()`: several INSERT/UPDATEs either all save or none do (a transaction).

**Mahir**: `create_purchase` (header, then items, then total) and the `UPDATE ... JOIN` in `receive_purchase` that adds stock; why receiving twice is blocked.

**Mafi**: `UPDATE ... SET quantity = quantity - %s WHERE quantity >= %s` plus checking `rowcount` to stop overselling; why `unit_cost_at_sale` is stored.

**Sanzim**: hashed passwords, Flask `session`, the `login_required` / `admin_required` decorators, and why a new staff goes into exactly one of ADMIN or CASHIER.
