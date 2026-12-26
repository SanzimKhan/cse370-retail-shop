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
> Viva preparation: **[Viva_Guide.pdf](docs/Viva_Guide.pdf)** and **[SQL and database questions](docs/Viva_Questions_SQL.md)**.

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

Demo order that shows everything: Products → Purchases (create, then *Mark received*) → New Sale → Sales History → Returns → Expenses → Dashboard.

## Who owns what (each person demos their own feature)

| Member | Feature | Backend file | Frontend page | Tables |
|---|---|---|---|---|
| **Mahir** (24101680) | Products and stock | `routes/products.py` | `Products.jsx` | PRODUCT_VARIANT |
| | Purchases (stock in) | `routes/purchases.py` | `Purchases.jsx` | PURCHASE, PURCHASE_ITEM, ADMIN |
| **Mafi** (23216001) | Point of sale + payment | `routes/sales.py` | `NewSale.jsx`, `Sales.jsx` | SALE, SALE_ITEM, PAYMENT |
| | Returns | `routes/returns.py` | `Returns.jsx` | PROD_RETURN, RETURN_ITEM |
| **Sanzim** (21301114) | Login + staff (Admin/Cashier) | `routes/auth.py` | `Login.jsx`, `Staff.jsx` | STAFF, ROLE, ADMIN, CASHIER |
| | Expenses | `routes/expenses.py` | `Expenses.jsx` | EXPENSE, EXPENSE_CATEGORY |
| | Dashboard (profit report) | `routes/reports.py` | `Dashboard.jsx` | reads all tables |

## What each person must be able to explain

**Everyone**
- How a request travels: React page → `api('/sales', 'POST', ...)` → Vite proxy → Flask route → SQL → JSON back.
- Why we use `%s` placeholders instead of putting values into the SQL string (it stops SQL injection).
- `conn.commit()` / `conn.rollback()`: several INSERT/UPDATEs either all save or none do (a transaction).

**Mahir**
- `purchases.py → receive_purchase`: the `UPDATE ... JOIN` that adds every purchased quantity to stock in one query.
- Why a new product starts at quantity 0 (stock only comes in through a purchase).
- Why a SKU with purchase/sale history cannot be deleted (foreign keys).

**Mafi**
- `sales.py → create_sale`: `UPDATE ... SET quantity = quantity - %s WHERE quantity >= %s` and checking `rowcount` to stop selling more than we have.
- Why `unit_cost_at_sale` is stored (the cost price can change later; profit must use the cost at the time of sale).
- `returns.py`: the composite foreign key `(invoice_no, sku) → sale_item`, the check that you cannot return more than you bought, and the discount-share refund.

**Sanzim**
- Passwords are stored hashed (`generate_password_hash` / `check_password_hash`), never as plain text.
- Disjoint specialization: a new staff row goes into exactly one of ADMIN or CASHIER.
- Flask `session` (signed cookie) and the `login_required` / `admin_required` decorators.
- `reports.py`: the SUM/COUNT/GROUP BY queries and the profit formula.

## What each role can do

| | Admin | Cashier |
|---|---|---|
| New sale, sales history, returns, add expense, view products | ✅ | ✅ |
| Add/edit/delete products, purchases, delete expenses, categories | ✅ | ❌ |
| Dashboard, staff management | ✅ | ❌ |
