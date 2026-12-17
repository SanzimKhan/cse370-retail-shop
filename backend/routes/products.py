"""
Product list with current stock. Used by the Purchases and New Sale pages.

Tables used: PRODUCT_VARIANT
"""
from flask import Blueprint, jsonify

from db import get_db
from routes.auth import login_required

products_bp = Blueprint("products", __name__)


@products_bp.get("/products")
@login_required
def list_products():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT sku, size, color, quantity, selling_price FROM product_variant ORDER BY sku")
        return jsonify(cur.fetchall())
