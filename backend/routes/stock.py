"""
FEATURE: Stock report                        (owner: Mahir)

Tables used: PRODUCT_VARIANT, PURCHASE, PURCHASE_ITEM, SALE_ITEM, RETURN_ITEM
For every SKU:  in stock = purchased - sold + returned
"""
from flask import Blueprint, jsonify

from db import get_db
from routes.auth import login_required

stock_bp = Blueprint("stock", __name__)


@stock_bp.get("/stock")
@login_required
def stock_report():
    with get_db() as conn, conn.cursor() as cur:
        # One small subquery per number. (Joining all the item tables together
        # would repeat rows and make the SUMs too big.)
        cur.execute(
            """SELECT pv.sku, pv.size, pv.color, pv.quantity AS in_stock,
                      (SELECT COALESCE(SUM(pi.quantity), 0)
                       FROM purchase_item pi JOIN purchase p ON pi.p_id = p.p_id
                       WHERE pi.sku = pv.sku AND p.status = 'received') AS purchased,
                      (SELECT COALESCE(SUM(si.quantity), 0)
                       FROM sale_item si WHERE si.sku = pv.sku) AS sold,
                      (SELECT COALESCE(SUM(ri.quantity), 0)
                       FROM return_item ri WHERE ri.sku = pv.sku) AS returned
               FROM product_variant pv
               ORDER BY pv.quantity, pv.sku"""
        )
        return jsonify(cur.fetchall())
