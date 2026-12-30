# Viva Preparation: Mafi
Dewan Mafinaz Zannat Mafi, 23216001. Your part: **sales** (selling, invoices and returns).

| Feature | Page (frontend/src/pages) | Backend (backend/routes) | Tables |
|---|---|---|---|
| 1. New sale + payment | `NewSale.jsx` | `sales.py` | sale, sale_item, payment, product_variant |
| 2. Sales history + invoice | `Sales.jsx` | `sales.py` | sale, sale_item, payment, staff, return_item |
| 3. Returns + refund | `Returns.jsx` | `returns.py` | prod_return, return_item, sale, product_variant |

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


## 2. Feature 1: New sale

**What it does:** the cashier builds a cart, gives a discount, chooses a payment method and completes the sale. Stock goes down.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Open the page | `loadProducts` | `list_products` | `SELECT` products |
| **Add to cart** | `addToCart` | none | **No SQL at all** |
| Change quantity / Remove | `setQty` / `setCart` | none | **No SQL at all** |
| **Complete sale** | `checkout` | `create_sale` | All the sale queries, in one transaction |

**The question sir is most likely to ask: "When I add to cart, where is the SQL processed?"**
Nowhere yet. The cart is a React state variable (`const [cart, setCart] = useState([])`) in the browser's memory. The product list was already loaded by a `SELECT` when the page opened. SQL runs only on *Complete sale*: `checkout()` sends the cart to `POST /api/sales`, and `create_sale()` at `sales.py` line 36 runs the queries. To prove it, click *Add to cart*: nothing new prints in the backend terminal. Click *Complete sale*: the queries appear.

> Banglay: cart e add korle database e kichu jay na, cart ta browser er memory te thake. Complete sale e click korle tobei backend e jay ar SQL chole. Tai page refresh korle cart khali hoye jay.

What `create_sale` does, in order:

1. `INSERT INTO sale` with total 0, to get the new `invoice_no`.
2. For each item: `SELECT selling_price` from the database.
3. For each item: take the stock out with the `UPDATE` below.
4. For each item: find the latest purchase cost, then `INSERT INTO sale_item`.
5. `UPDATE sale SET total`, then `INSERT INTO payment`.
6. `conn.commit()`. If anything failed, `conn.rollback()` instead.

**Your most important query**, at `sales.py` line 73:

```sql
UPDATE product_variant
SET quantity = quantity - %s
WHERE sku = %s AND quantity >= %s
```

- It checks the stock and reduces it in **one** query.
- If there is not enough stock, the `WHERE` is false and 0 rows change.
- We then see `cur.rowcount == 0`, raise an error, and the whole sale is rolled back.

## 3. Feature 2: Sales history and invoice

**What it does:** lists the latest 100 sales. *View* opens one invoice with its items, payment and returned quantity.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Open the page | `useEffect` | `list_sales` | `SELECT` with `JOIN staff` and `LEFT JOIN payment` |
| View | `open` | `get_invoice` | 3 `SELECT`s: the sale, its items, its payment |

The items query, at `sales.py` line 140 (shortened):

```sql
SELECT si.sku, si.quantity, si.unit_price, si.subtotal,
       COALESCE(SUM(ri.quantity), 0) AS returned_qty
FROM sale_item si
LEFT JOIN return_item ri ON ri.invoice_no = si.invoice_no AND ri.sku = si.sku
WHERE si.invoice_no = %s
GROUP BY si.sku, si.quantity, si.unit_price, si.subtotal
```

- `LEFT JOIN` keeps items that were never returned. A normal `JOIN` would hide them.
- One item can be returned in parts, so `SUM` with `GROUP BY` adds the parts together.
- `COALESCE` turns NULL (no returns) into 0.

## 4. Feature 3: Returns

**What it does:** find an invoice, choose how many of each item come back, refund the customer, and put the stock back.

| Click | React function | Flask function | SQL |
|---|---|---|---|
| Find | `findInvoice` | `get_invoice` | The same 3 `SELECT`s as above |
| Process return | `submitReturn` | `create_return` | `INSERT prod_return`, `INSERT return_item`, `UPDATE` stock, `UPDATE sale` status |

The check that stops too many returns, at `returns.py` line 52:

```sql
SELECT si.quantity, si.unit_price,
       (SELECT COALESCE(SUM(ri.quantity), 0) FROM return_item ri
        WHERE ri.invoice_no = si.invoice_no AND ri.sku = si.sku) AS returned
FROM sale_item si
WHERE si.invoice_no = %s AND si.sku = %s
```

It gives the quantity sold and the quantity already returned. The new return must not be more than sold - returned.

**Refund with a discount:** the customer gets back only the share they paid.
Example: the bill is 1000 and the discount is 100, so they paid 900, which is 90%. Returning one item of 200 refunds 200 x 0.90 = **180**.

> Banglay: discount diye kinle full dam ferot dile dokaner loss. Tai joto percent taka diyeche, toto percent ferot pabe.

## 5. Questions about your part

**Q. Why is the cart not in the database?**
It is temporary. The customer may change their mind, so we save only finished sales. A cart table is not in our schema either.

**Q. Does adding to cart reserve the stock?**
No. Stock is checked and reduced only on *Complete sale*. If another cashier sold the last piece first, our sale shows "Not enough stock".

**Q. What if two cashiers sell the last piece at the same moment?**
MySQL locks the row during `UPDATE`. The first sale takes it. The second then finds `quantity >= 1` is false, changes 0 rows and is rolled back.

**Q. Can someone change the price in the browser?**
It would not matter. React sends only the SKU, quantity, discount and method. `create_sale` reads the price from the database.

**Q. Why is this a transaction?**
A sale changes four tables. If the payment failed after stock went down, the data would be wrong. So all of it saves or none of it does.

**Q. How many queries for a sale with 2 products?**
Eleven: 1 `INSERT sale`, 4 for each product (price, stock, cost, sale_item), 1 `UPDATE` total and 1 `INSERT payment`.

**Q. Why save `unit_price` when the product already has a price?**
The price can change next month. The old invoice must still show what the customer paid.

**Q. What is `unit_cost_at_sale`?**
What the shop paid for that item, from the latest received purchase. Sanzim's dashboard uses it for profit.

**Q. Why is payment a separate table?**
It is a separate entity in our ER diagram. The table allows several payments for one sale, but our page makes one.

**Q. Why did an invoice number get skipped?**
A failed sale already used that `AUTO_INCREMENT` number. Rollback removes the row but does not give the number back. This is normal in MySQL.

**Q. Why is the key of sale_item (invoice_no, sku)?**
One sale has many products, and one product is in many sales (M:N). The pair identifies one line.

**Q. What is special about the foreign key in return_item?**
It has two columns: `(invoice_no, sku)` points to `sale_item`. So the database itself refuses a return of something that was not sold on that invoice.

**Q. What does `FOR UPDATE` do in create_return?**
It locks that sale until commit. Two people cannot return the same item at the same moment.

**Q. When is the status `partially_returned`?**
After each return we compare the total sold with the total returned. All back means `returned`, otherwise `partially_returned`.

## 6. Small changes sir may ask you to make

**Add Nagad as a payment method.** Two places:
- `sales.py`: `PAYMENT_METHODS = ("cash", "card", "bkash", "nagad")`
- `NewSale.jsx`: add `<option value="nagad">Nagad</option>` in the payment select

**Show only the last 10 sales.** In `list_sales`, change `LIMIT 100` to `LIMIT 10`.

**Write a query: total sales by each staff member.**
```sql
SELECT st.full_name, COUNT(s.invoice_no) AS sales, COALESCE(SUM(s.total), 0) AS amount
FROM staff st LEFT JOIN sale s ON s.staff_id = st.staff_id
GROUP BY st.staff_id, st.full_name;
```

**Write a query: total received by each payment method.**
```sql
SELECT method, COUNT(*) AS payments, SUM(amount) AS total
FROM payment
GROUP BY method;
```

**Your demo (3 minutes):** make sure some stock exists. Add 2 items to the cart and show that the terminal prints nothing. Give a discount, click *Complete sale* and point at the queries. Open Sales History and *View* the invoice. Return 1 item and show the refund, the status and the stock. Then try to sell 9999 pieces and show the error.

**About your teammates:** Mahir's purchases bring in the stock you sell. Sanzim's login gives the `staff_id` saved on each sale, and the dashboard reads your sales and returns.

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

