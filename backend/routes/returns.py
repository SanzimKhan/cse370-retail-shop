"""
FEATURE: Product returns                     (owner: Mafi)

Tables used: PROD_RETURN, RETURN_ITEM, SALE, SALE_ITEM, PRODUCT_VARIANT
Flow: look up an invoice -> choose how many of each item come back ->
      save the return, put the stock back, update the sale status.
"""
from datetime import datetime

from flask import Blueprint, jsonify, request, session

from db import get_db
from routes.auth import login_required

returns_bp = Blueprint("returns", __name__)


@returns_bp.post("/returns")
@login_required
def create_return():
    """Body: { "invoice_no": 5, "items": [{"sku": "TSH-BLK-M", "quantity": 1}] }"""
    d = request.get_json()
    invoice_no = int(d["invoice_no"])
    items = [it for it in d.get("items", []) if int(it.get("quantity") or 0) > 0]
    if not items:
        return jsonify(error="Choose at least one item to return"), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            # FOR UPDATE locks this sale until commit, so two returns cannot run at once
            cur.execute("SELECT discount, total FROM sale WHERE invoice_no = %s FOR UPDATE", (invoice_no,))
            sale = cur.fetchone()
            if sale is None:
                raise ValueError("Invoice not found")
            # If the customer got a discount, refund the same share of discount.
            # e.g. bill 1000, discount 100 -> customer paid 90%, so refund 90% of the price.
            gross = float(sale["total"]) + float(sale["discount"])
            paid_ratio = float(sale["total"]) / gross if gross else 0

            cur.execute(
                "INSERT INTO prod_return (invoice_no, staff_id, return_date, status) VALUES (%s, %s, %s, 'completed')",
                (invoice_no, session["staff_id"], datetime.now()),
            )
            return_id = cur.lastrowid

            for it in items:
                sku, qty = it["sku"], int(it["quantity"])

                # How many were sold, and how many already came back earlier?
                cur.execute(
                    """SELECT si.quantity, si.unit_price,
                              (SELECT COALESCE(SUM(ri.quantity), 0) FROM return_item ri
                               WHERE ri.invoice_no = si.invoice_no AND ri.sku = si.sku) AS returned
                       FROM sale_item si
                       WHERE si.invoice_no = %s AND si.sku = %s""",
                    (invoice_no, sku),
                )
                line = cur.fetchone()
                if line is None:
                    raise ValueError(f"{sku} was not sold on this invoice")
                if qty > line["quantity"] - line["returned"]:
                    raise ValueError(f"Cannot return more {sku} than were bought")

                refund = round(qty * float(line["unit_price"]) * paid_ratio, 2)
                cur.execute(
                    """INSERT INTO return_item (return_id, sku, invoice_no, quantity, refund_amount)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (return_id, sku, invoice_no, qty, refund),
                )
                # Item goes back on the shelf
                cur.execute("UPDATE product_variant SET quantity = quantity + %s WHERE sku = %s", (qty, sku))

            # Everything returned? -> 'returned', otherwise 'partially_returned'
            cur.execute(
                """SELECT SUM(si.quantity) AS sold,
                          (SELECT SUM(quantity) FROM return_item WHERE invoice_no = %s) AS back
                   FROM sale_item si WHERE si.invoice_no = %s""",
                (invoice_no, invoice_no),
            )
            r = cur.fetchone()
            new_status = "returned" if r["back"] >= r["sold"] else "partially_returned"
            cur.execute("UPDATE sale SET status = %s WHERE invoice_no = %s", (new_status, invoice_no))
        conn.commit()
        return jsonify(return_id=return_id), 201
    except Exception as e:
        conn.rollback()
        return jsonify(error=str(e)), 400
    finally:
        conn.close()


@returns_bp.get("/returns")
@login_required
def list_returns():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT r.return_id, r.invoice_no, r.return_date, r.status, st.full_name AS staff_name,
                      SUM(ri.quantity) AS items, SUM(ri.refund_amount) AS refund_total
               FROM prod_return r
               JOIN staff st ON r.staff_id = st.staff_id
               JOIN return_item ri ON ri.return_id = r.return_id
               GROUP BY r.return_id, r.invoice_no, r.return_date, r.status, st.full_name
               ORDER BY r.return_id DESC"""
        )
        return jsonify(cur.fetchall())
