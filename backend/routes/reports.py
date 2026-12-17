"""
FEATURE: Dashboard / profit report           (owner: Sanzim)

Reads from almost every table with aggregate queries (SUM, COUNT, GROUP BY).
Profit = sales - refunds - cost of goods actually kept by customers - expenses
"""
from flask import Blueprint, jsonify, request

from db import get_db
from routes.auth import admin_required, login_required

reports_bp = Blueprint("reports", __name__)


@reports_bp.get("/dashboard")
@login_required
@admin_required
def dashboard():
    """?month=2026-12  (defaults to the current month)"""
    month = request.args.get("month")  # 'YYYY-MM'
    with get_db() as conn, conn.cursor() as cur:
        if not month:
            cur.execute("SELECT DATE_FORMAT(CURDATE(), '%Y-%m') AS m")
            month = cur.fetchone()["m"]

        cur.execute(
            """SELECT COUNT(*) AS sale_count, COALESCE(SUM(total), 0) AS revenue
               FROM sale WHERE DATE_FORMAT(sale_date, '%%Y-%%m') = %s""",
            (month,),
        )
        sales = cur.fetchone()

        # cost of the goods we sold, using the cost remembered at sale time
        cur.execute(
            """SELECT COALESCE(SUM(si.quantity * si.unit_cost_at_sale), 0) AS cogs
               FROM sale_item si JOIN sale s ON si.invoice_no = s.invoice_no
               WHERE DATE_FORMAT(s.sale_date, '%%Y-%%m') = %s""",
            (month,),
        )
        cogs = cur.fetchone()["cogs"]

        # refunds given, and the cost of those items (they came back to stock)
        cur.execute(
            """SELECT COALESCE(SUM(ri.refund_amount), 0) AS refunds,
                      COALESCE(SUM(ri.quantity * si.unit_cost_at_sale), 0) AS returned_cost
               FROM return_item ri
               JOIN prod_return r ON ri.return_id = r.return_id
               JOIN sale_item si ON si.invoice_no = ri.invoice_no AND si.sku = ri.sku
               WHERE DATE_FORMAT(r.return_date, '%%Y-%%m') = %s""",
            (month,),
        )
        ret = cur.fetchone()

        cur.execute(
            """SELECT COALESCE(SUM(amount), 0) AS expenses
               FROM expense WHERE DATE_FORMAT(expense_date, '%%Y-%%m') = %s""",
            (month,),
        )
        expenses = cur.fetchone()["expenses"]

        cur.execute(
            """SELECT si.sku, SUM(si.quantity) AS units, SUM(si.subtotal) AS amount
               FROM sale_item si JOIN sale s ON si.invoice_no = s.invoice_no
               WHERE DATE_FORMAT(s.sale_date, '%%Y-%%m') = %s
               GROUP BY si.sku ORDER BY units DESC LIMIT 5""",
            (month,),
        )
        top_products = cur.fetchall()

        cur.execute("SELECT sku, quantity FROM product_variant WHERE quantity <= 5 ORDER BY quantity")
        low_stock = cur.fetchall()

    revenue = float(sales["revenue"])
    refunds = float(ret["refunds"])
    net_cogs = float(cogs) - float(ret["returned_cost"])
    profit = revenue - refunds - net_cogs - float(expenses)

    return jsonify(
        month=month,
        sale_count=sales["sale_count"],
        revenue=revenue,
        refunds=refunds,
        cogs=net_cogs,
        expenses=float(expenses),
        profit=round(profit, 2),
        top_products=top_products,
        low_stock=low_stock,
    )
