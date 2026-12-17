"""
FEATURE: Product variants / stock           (owner: Mahir)

Tables used: PRODUCT_VARIANT
"""
from flask import Blueprint, jsonify, request

from db import get_db
from routes.auth import admin_required, login_required

products_bp = Blueprint("products", __name__)

LOW_STOCK = 5  # show a warning when quantity is at or below this


@products_bp.get("/products")
@login_required
def list_products():
    search = request.args.get("q", "")
    like = f"%{search}%"
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT sku, size, color, quantity, selling_price,
                      (quantity <= %s) AS low_stock
               FROM product_variant
               WHERE sku LIKE %s OR color LIKE %s OR size LIKE %s
               ORDER BY sku""",
            (LOW_STOCK, like, like, like),
        )
        return jsonify(cur.fetchall())


@products_bp.post("/products")
@login_required
@admin_required
def add_product():
    d = request.get_json()
    try:
        price = float(d["selling_price"])
        if price <= 0:
            raise ValueError
    except (KeyError, ValueError, TypeError):
        return jsonify(error="Selling price must be a positive number"), 400

    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT sku FROM product_variant WHERE sku = %s", (d["sku"],))
        if cur.fetchone():
            return jsonify(error="That SKU already exists"), 400
        # New products start with 0 stock; stock only comes in through a purchase.
        cur.execute(
            """INSERT INTO product_variant (sku, size, color, quantity, selling_price)
               VALUES (%s, %s, %s, 0, %s)""",
            (d["sku"].strip().upper(), d["size"], d["color"], price),
        )
        conn.commit()
    return jsonify(ok=True), 201


@products_bp.put("/products/<sku>")
@login_required
@admin_required
def update_product(sku):
    d = request.get_json()
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """UPDATE product_variant
               SET size = %s, color = %s, selling_price = %s
               WHERE sku = %s""",
            (d["size"], d["color"], d["selling_price"], sku),
        )
        conn.commit()
    return jsonify(ok=True)


@products_bp.delete("/products/<sku>")
@login_required
@admin_required
def delete_product(sku):
    with get_db() as conn, conn.cursor() as cur:
        # Do not delete a product that already appears in a purchase or a sale
        cur.execute(
            """SELECT (SELECT COUNT(*) FROM purchase_item WHERE sku = %s)
                    + (SELECT COUNT(*) FROM sale_item     WHERE sku = %s) AS used""",
            (sku, sku),
        )
        if cur.fetchone()["used"] > 0:
            return jsonify(error="This SKU has purchase/sale history and cannot be deleted"), 400
        cur.execute("DELETE FROM product_variant WHERE sku = %s", (sku,))
        conn.commit()
    return jsonify(ok=True)
