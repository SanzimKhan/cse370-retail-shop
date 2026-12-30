# Common Viva Questions: for all three of us
CSE370, Retail Shop Management System. Sir can ask any member these questions. Your own features are in your personal sheet.

> Say the answers in your own words. Keep the project open and point at the file while you answer. If sir asks who wrote something or whether you used AI, tell the truth, then explain the code.

## 1. About the project

**Q. What is your project?**
A management system for a clothing shop. It handles products, buying stock, selling, returns, expenses, staff and monthly profit.

**Q. Who uses it?**
Admin and Cashier. A cashier can sell, take returns, add expenses, and see products and stock. An admin can also manage products, purchases and staff, delete expenses, and see the dashboard.

**Q. Who has which features?**

| Member | Features |
|---|---|
| Mahir | Products, Purchases, Stock report |
| Mafi | New sale + payment, Sales history + invoice, Returns |
| Sanzim | Login + staff, Expenses, Dashboard |

**Q. What technology did you use, and why?**
React for the pages, Flask (Python) for the backend, and MySQL from XAMPP for the database. Flask is small and lets us write SQL directly. We did not use an ORM.

**Q. How do the features connect?**
A purchase brings stock in. A sale takes stock out. A return puts it back. Expenses and all of these feed the dashboard. Each purchase, sale, return and expense also saves which staff member did it.

**Q. What are the limits of your project?**
It has one shop, one payment for each sale, and no customer accounts or receipt printing. It runs on our own computers, not online.

## 2. How the code is connected

```
React page  ->  api()   ->  Vite proxy  ->  Flask route  ->  cur.execute(SQL)  ->  MySQL
(browser)       api.js      port 5173       port 5000         PyMySQL              port 3306
```

| To find this | Open this |
|---|---|
| All tables | `backend/schema.sql` |
| Database connection | `backend/db.py` |
| All SQL queries | `backend/routes/` (one file for each feature) |
| Start of the backend | `backend/app.py` |
| Pages | `frontend/src/pages/` |
| Menu and login check | `frontend/src/App.jsx` |
| Function that calls the backend | `frontend/src/api.js` |

**Q. Where is the SQL processed?**
Inside MySQL. Our Python code sends the SQL text with `cur.execute()`, MySQL runs it, and Python receives the rows. There is no SQL in React.

**Q. When I add an item to the cart, which SQL runs?**
None. The cart is only in the browser's memory. SQL runs when we click *Complete sale*, in `create_sale()` in `backend/routes/sales.py`.

**Q. How can you prove that a query runs?**
The backend terminal prints every query as `SQL> ...`. We can also open phpMyAdmin and see the new row.

**Q. What is an API? What is JSON?**
Our API is the set of Flask addresses the page can call, like `/api/products`. JSON is the text format used to send the data.

**Q. What are GET, POST, PUT and DELETE?**
GET reads, POST adds, PUT changes and DELETE removes. In SQL these are usually SELECT, INSERT, UPDATE and DELETE.

**Q. What is a Blueprint in Flask?**
A way to keep the routes of one feature in one file. `app.py` registers all of them.

## 3. ER diagram and schema

**Q. How many tables are there?**
Fourteen: role, staff, admin, cashier, product_variant, purchase, purchase_item, sale, sale_item, payment, prod_return, return_item, expense_category and expense.

**Q. Explain the relationships.**

| Relationship | Type | How it is stored |
|---|---|---|
| role and staff | 1:N | `role_id` in staff |
| admin and purchase | 1:N | `admin_id` in purchase |
| staff and sale | 1:N | `staff_id` in sale |
| purchase and product | M:N | the `purchase_item` table |
| sale and product | M:N | the `sale_item` table |
| sale and payment | 1:N | `invoice_no` in payment |
| sale and return | 1:N | `invoice_no` in prod_return |
| category and expense | 1:N | `cat_id` in expense |

**Q. How do you store an M:N relationship?**
With a separate table holding both keys. `sale_item` has `invoice_no` and `sku`, and together they are its primary key.

**Q. Where is the specialization?**
STAFF is divided into ADMIN and CASHIER. It is disjoint (never both) and total (always one of them). Both child tables use `staff_id` as primary key and foreign key.

**Q. If admin is a table, why do you also have a role table?**
`role` gives the role name used at login. The `admin` table lets `purchase` point only to admins. Both are in our approved schema, and `add_staff` fills them together.

**Q. What is a derived attribute here?**
Profit. It is calculated from other data and never stored.

**Q. What is ON DELETE CASCADE?**
When the parent row is deleted, its child rows are deleted too. For example, deleting a purchase would delete its purchase_item rows.

**Q. Why DECIMAL for money and not FLOAT?**
DECIMAL is exact. FLOAT can give small rounding errors.

**Q. Why is the table called prod_return and not return?**
`RETURN` is a reserved word in MySQL, so using it as a name causes trouble.

## 4. SQL and database basics

**Q. DDL and DML?**
DDL defines the structure: CREATE, ALTER, DROP. DML works with the data: INSERT, UPDATE, DELETE, and usually SELECT.

**Q. DELETE, TRUNCATE and DROP?**
DELETE removes chosen rows. TRUNCATE empties the whole table. DROP removes the table itself.

**Q. Primary key and UNIQUE?**
Both stop repeated values. A table has one primary key and it cannot be NULL. UNIQUE is for other columns, like `username`.

**Q. What is a foreign key for?**
It keeps the data valid. A sale cannot be saved with a staff ID that does not exist.

**Q. What are aggregate functions?**
COUNT, SUM, AVG, MIN and MAX. They turn many rows into one value, for each group if we use GROUP BY.

**Q. What is a subquery?**
A SELECT inside another query. The stock report uses one to add up the quantity sold for each product.

**Q. What is a transaction? What is ACID?**
Several queries that all succeed or all fail. ACID is Atomicity (all or nothing), Consistency (rules stay true), Isolation (users do not disturb each other) and Durability (saved data stays saved).

**Q. Where do you use transactions?**
In saving a purchase, receiving it, completing a sale, processing a return and adding staff. Each changes more than one table.

**Q. What is normalization?**
Dividing data into tables so that facts are not repeated. 1NF: single values only. 2NF: no dependence on part of a key. 3NF: no dependence on a non-key column.

**Q. What is SQL injection, and how do you stop it?**
A user types SQL into a form to attack the database. We never join user text into the query. We use `%s`, and PyMySQL escapes the value.

**Q. What is an index?**
A structure that makes searching faster. MySQL makes one automatically for primary keys and unique columns, and InnoDB also needs one for foreign keys.

## 5. Queries to practise

Write each one yourself in phpMyAdmin first, then check.

**Products that are low in stock**
```sql
SELECT sku, quantity FROM product_variant WHERE quantity <= 5 ORDER BY quantity;
```

**The most expensive product**
```sql
SELECT sku, selling_price FROM product_variant
WHERE selling_price = (SELECT MAX(selling_price) FROM product_variant);
```

**Every sale with the name of the staff member**
```sql
SELECT s.invoice_no, s.total, st.full_name
FROM sale s JOIN staff st ON s.staff_id = st.staff_id;
```

**Number of sales and total for each day**
```sql
SELECT DATE(sale_date) AS day, COUNT(*) AS sales, SUM(total) AS amount
FROM sale GROUP BY DATE(sale_date);
```

**Products that were never sold**
```sql
SELECT pv.sku FROM product_variant pv
LEFT JOIN sale_item si ON si.sku = pv.sku
WHERE si.sku IS NULL;
```

**Products that sold more than 2 pieces**
```sql
SELECT sku, SUM(quantity) AS sold FROM sale_item
GROUP BY sku HAVING SUM(quantity) > 2;
```

## 6. Order for the group demo

1. **Sanzim** logs in as admin and shows the staff page.
2. **Mahir** adds a product, saves a purchase and marks it received. Stock goes up.
3. **Mafi** sells some of it with a discount, opens the invoice and returns one item.
4. **Mahir** opens the stock report. Purchased - sold + returned equals in stock.
5. **Sanzim** adds an expense and shows the profit on the dashboard.

Practise this once together. Everyone should be able to describe all five steps in simple words.
