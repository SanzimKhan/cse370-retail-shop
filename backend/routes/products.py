from flask import Blueprint, jsonify, request

from db import get_db
from routes.auth import admin_required, login_required

products_bp = Blueprint("products", __name__)

LOW_STOCK = 5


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


def read_product_form(d):
    size, color = (d.get("size") or "").strip(), (d.get("color") or "").strip()
    if not size or not color:
        raise ValueError("Size and color are required")
    try:
        price = float(d.get("selling_price"))
    except (ValueError, TypeError):
        price = 0
    if not 0 < price < 100000000:
        raise ValueError("Selling price must be a positive number")
    return size, color, price


@products_bp.post("/products")
@login_required
@admin_required
def add_product():
    d = request.get_json()
    sku = (d.get("sku") or "").strip().upper()
    if not sku or "/" in sku:
        return jsonify(error="SKU is required and cannot contain /"), 400
    try:
        size, color, price = read_product_form(d)
    except ValueError as e:
        return jsonify(error=str(e)), 400

    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT sku FROM product_variant WHERE sku = %s", (sku,))
        if cur.fetchone():
            return jsonify(error="That SKU already exists"), 400
        cur.execute(
            """INSERT INTO product_variant (sku, size, color, quantity, selling_price)
               VALUES (%s, %s, %s, 0, %s)""",
            (sku, size, color, price),
        )
        conn.commit()
    return jsonify(ok=True), 201


@products_bp.put("/products/<sku>")
@login_required
@admin_required
def update_product(sku):
    try:
        size, color, price = read_product_form(request.get_json())
    except ValueError as e:
        return jsonify(error=str(e)), 400
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """UPDATE product_variant
               SET size = %s, color = %s, selling_price = %s
               WHERE sku = %s""",
            (size, color, price, sku),
        )
        conn.commit()
    return jsonify(ok=True)


@products_bp.delete("/products/<sku>")
@login_required
@admin_required
def delete_product(sku):
    with get_db() as conn, conn.cursor() as cur:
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
