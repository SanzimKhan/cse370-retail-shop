# Retail Shop Management System

CSE370 Database Systems project.

**Stack:** React (Vite), Flask (Python), MySQL (XAMPP). All queries are raw SQL, no ORM.

## Members and features

| Member | ID | Features |
|---|---|---|
| Mahir Labib Chowdhury | 24101680 | Products, Purchases, Stock report |
| Dewan Mafinaz Zannat Mafi | 23216001 | New sale and payment, Sales history and invoice, Returns |
| Md. Sanzim Rahman Khan | 21301114 | Login and staff, Expenses, Dashboard |

## Folders

```
backend/
  schema.sql     tables
  seed.py        builds the database and the two logins
  db.py          MySQL connection
  app.py         starts Flask
  routes/        SQL queries, one file per feature
frontend/src/
  api.js         calls the backend
  App.jsx        menu and login check
  pages/         one file per page
```

## How to run

You need XAMPP, Python 3, Node.js 22.12 or newer, and Git.

1. Start **MySQL** in the XAMPP Control Panel.
2. Install the packages (first time only):
   ```
   python -m pip install -r backend/requirements.txt
   npm install --prefix frontend
   ```
3. Create the database (first time only, it deletes old data):
   ```
   npm run seed
   ```
4. Start the backend and the frontend in two terminals:
   ```
   npm run backend
   ```
   ```
   npm run dev
   ```
5. Open http://localhost:5173 and log in with `admin / admin123` or `cashier / cashier123`.

MySQL settings and common errors are in [MYSQL_GUIDE.md](MYSQL_GUIDE.md).

## Roles

| | Admin | Cashier |
|---|---|---|
| Sales, returns, add expense, view products and stock | Yes | Yes |
| Manage products, purchases, categories, delete expenses | Yes | No |
| Dashboard and staff | Yes | No |
