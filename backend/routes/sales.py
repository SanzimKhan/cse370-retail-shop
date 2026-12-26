"""
FEATURE: Sales (point of sale) + payments    (owner: Mafi)

Tables used: SALE, SALE_ITEM, PAYMENT, PRODUCT_VARIANT, PURCHASE_ITEM
Flow: cashier picks items -> we check stock -> save sale + items + payment
      -> stock goes down.  All inside ONE transaction.
"""
from datetime import datetime

from flask import Blueprint, jsonify, request, session

from db import get_db
from routes.auth import login_required

sales_bp = Blueprint("sales", __name__)

PAYMENT_METHODS = ("cash", "card", "bkash")


def latest_unit_cost(cur, sku):
    """What did we last pay for this SKU? Used to fill unit_cost_at_sale (for profit)."""
    cur.execute(
        """SELECT pi.unit_cost
           FROM purchase_item pi JOIN purchase p ON pi.p_id = p.p_id
           WHERE pi.sku = %s AND p.status = 'received'
           ORDER BY p.purchase_date DESC, p.p_id DESC
           LIMIT 1""",
        (sku,),
    )
    row = cur.fetchone()
    return row["unit_cost"] if row else 0


@sales_bp.post("/sales")
@login_required
def create_sale():
    """Body: { "items": [{"sku": "TSH-BLK-M", "quantity": 2}], "discount": 50, "method": "cash" }"""
    d = request.get_json()
    items = d.get("items", [])
    discount = float(d.get("discount") or 0)
    method = d.get("method", "cash")

    if not items:
        return jsonify(error="The cart is empty"), 400
    if method not in PAYMENT_METHODS:
        return jsonify(error="Unknown payment method"), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            now = datetime.now()
            # 1) sale header first (total is updated at the end)
            cur.execute(
                "INSERT INTO sale (sale_date, discount, total, status, staff_id) VALUES (%s, %s, 0, 'completed', %s)",
                (now, discount, session["staff_id"]),
            )
            invoice_no = cur.lastrowid

            gross = 0
            for it in items:
                sku, qty = it["sku"], int(it["quantity"])
                if qty <= 0:
                    raise ValueError("Quantity must be at least 1")

                cur.execute("SELECT selling_price FROM product_variant WHERE sku = %s", (sku,))
                product = cur.fetchone()
                if product is None:
                    raise ValueError(f"SKU {sku} does not exist")

                # 2) take the stock out. The "quantity >= %s" condition means the
                #    UPDATE changes 0 rows when there is not enough stock.
                cur.execute(
                    "UPDATE product_variant SET quantity = quantity - %s WHERE sku = %s AND quantity >= %s",
                    (qty, sku, qty),
                )
                if cur.rowcount == 0:
                    raise ValueError(f"Not enough stock for {sku}")

                price = float(product["selling_price"])
                subtotal = price * qty
                gross += subtotal
                cur.execute(
                    """INSERT INTO sale_item (invoice_no, sku, quantity, unit_price, unit_cost_at_sale, subtotal)
                       VALUES (%s, %s, %s, %s, %s, %s)""",
                    (invoice_no, sku, qty, price, latest_unit_cost(cur, sku), subtotal),
                )

            if discount < 0 or discount > gross:
                raise ValueError("Discount must be between 0 and the bill amount")
            total = gross - discount

            # 3) final total + the payment record
            cur.execute("UPDATE sale SET total = %s WHERE invoice_no = %s", (total, invoice_no))
            cur.execute(
                "INSERT INTO payment (invoice_no, method, amount, pay_date) VALUES (%s, %s, %s, %s)",
                (invoice_no, method, total, now),
            )
        conn.commit()
        return jsonify(invoice_no=invoice_no, total=total), 201
    except Exception as e:
        conn.rollback()   # stock changes are undone too
        return jsonify(error=str(e)), 400
    finally:
        conn.close()


@sales_bp.get("/sales")
@login_required
def list_sales():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT s.invoice_no, s.sale_date, s.discount, s.total, s.status,
                      st.full_name AS staff_name, p.method
               FROM sale s
               JOIN staff st ON s.staff_id = st.staff_id
               LEFT JOIN payment p ON p.invoice_no = s.invoice_no
               ORDER BY s.invoice_no DESC
               LIMIT 100"""
        )
        return jsonify(cur.fetchall())


@sales_bp.get("/sales/<int:invoice_no>")
@login_required
def get_invoice(invoice_no):
    """One invoice with its items. Also says how many of each item were already returned."""
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT s.invoice_no, s.sale_date, s.discount, s.total, s.status, st.full_name AS staff_name
               FROM sale s JOIN staff st ON s.staff_id = st.staff_id
               WHERE s.invoice_no = %s""",
            (invoice_no,),
        )
        sale = cur.fetchone()
        if sale is None:
            return jsonify(error="Invoice not found"), 404

        cur.execute(
            """SELECT si.sku, pv.size, pv.color, si.quantity, si.unit_price, si.subtotal,
                      COALESCE(SUM(ri.quantity), 0) AS returned_qty
               FROM sale_item si
               JOIN product_variant pv ON si.sku = pv.sku
               LEFT JOIN return_item ri ON ri.invoice_no = si.invoice_no AND ri.sku = si.sku
               WHERE si.invoice_no = %s
               GROUP BY si.sku, pv.size, pv.color, si.quantity, si.unit_price, si.subtotal""",
            (invoice_no,),
        )
        sale["items"] = cur.fetchall()

        cur.execute("SELECT method, amount, pay_date FROM payment WHERE invoice_no = %s", (invoice_no,))
        sale["payments"] = cur.fetchall()
    return jsonify(sale)
