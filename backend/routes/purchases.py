"""
FEATURE: Purchases - buying stock from suppliers   (owner: Mahir)

Tables used: PURCHASE, PURCHASE_ITEM, PRODUCT_VARIANT, ADMIN
Flow: admin creates a purchase (status 'ordered') -> when goods arrive,
      admin marks it 'received' -> stock quantity goes up.
"""
from datetime import date

from flask import Blueprint, jsonify, request, session

from db import get_db
from routes.auth import admin_required, login_required

purchases_bp = Blueprint("purchases", __name__)


@purchases_bp.get("/purchases")
@login_required
@admin_required
def list_purchases():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT p.p_id, p.purchase_date, p.amount, p.status, s.full_name AS admin_name,
                      COUNT(pi.sku) AS item_count
               FROM purchase p
               JOIN staff s ON p.admin_id = s.staff_id
               LEFT JOIN purchase_item pi ON pi.p_id = p.p_id
               GROUP BY p.p_id, p.purchase_date, p.amount, p.status, s.full_name
               ORDER BY p.p_id DESC"""
        )
        return jsonify(cur.fetchall())


@purchases_bp.get("/purchases/<int:p_id>")
@login_required
@admin_required
def purchase_items(p_id):
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT pi.sku, pv.size, pv.color, pi.quantity, pi.unit_cost, pi.subtotal
               FROM purchase_item pi JOIN product_variant pv ON pi.sku = pv.sku
               WHERE pi.p_id = %s""",
            (p_id,),
        )
        return jsonify(cur.fetchall())


@purchases_bp.post("/purchases")
@login_required
@admin_required
def create_purchase():
    """Body: { "items": [ {"sku": "TSH-BLK-M", "quantity": 10, "unit_cost": 250}, ... ] }"""
    items = request.get_json().get("items", [])
    if not items:
        return jsonify(error="Add at least one item"), 400
    skus = [it["sku"] for it in items]
    if len(set(skus)) != len(skus):   # the primary key is (p_id, sku)
        return jsonify(error="The same SKU is on two lines. Put it on one line."), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            # 1) the purchase header (amount filled in after we add the items)
            cur.execute(
                "INSERT INTO purchase (purchase_date, amount, status, admin_id) VALUES (%s, 0, 'ordered', %s)",
                (date.today(), session["staff_id"]),
            )
            p_id = cur.lastrowid

            # 2) one row per item
            total = 0
            for it in items:
                qty, cost = int(it["quantity"]), float(it["unit_cost"])
                if qty <= 0 or cost < 0:
                    raise ValueError("Quantity must be > 0 and cost cannot be negative")
                subtotal = qty * cost
                total += subtotal
                cur.execute(
                    """INSERT INTO purchase_item (p_id, sku, quantity, unit_cost, subtotal)
                       VALUES (%s, %s, %s, %s, %s)""",
                    (p_id, it["sku"], qty, cost, subtotal),
                )

            # 3) store the total
            cur.execute("UPDATE purchase SET amount = %s WHERE p_id = %s", (total, p_id))
        conn.commit()          # all three steps succeed together ...
        return jsonify(p_id=p_id), 201
    except Exception as e:
        conn.rollback()        # ... or none of them are saved
        return jsonify(error=str(e)), 400
    finally:
        conn.close()


@purchases_bp.put("/purchases/<int:p_id>/receive")
@login_required
@admin_required
def receive_purchase(p_id):
    conn = get_db()
    try:
        with conn.cursor() as cur:
            # FOR UPDATE locks this row, so a double click cannot add the stock twice
            cur.execute("SELECT status FROM purchase WHERE p_id = %s FOR UPDATE", (p_id,))
            row = cur.fetchone()
            if row is None:
                return jsonify(error="Purchase not found"), 404
            if row["status"] == "received":
                return jsonify(error="Already received"), 400

            # Add every purchased quantity onto the product stock (UPDATE with JOIN)
            cur.execute(
                """UPDATE product_variant pv
                   JOIN purchase_item pi ON pv.sku = pi.sku
                   SET pv.quantity = pv.quantity + pi.quantity
                   WHERE pi.p_id = %s""",
                (p_id,),
            )
            cur.execute("UPDATE purchase SET status = 'received' WHERE p_id = %s", (p_id,))
        conn.commit()
        return jsonify(ok=True)
    except Exception as e:
        conn.rollback()
        return jsonify(error=str(e)), 400
    finally:
        conn.close()
