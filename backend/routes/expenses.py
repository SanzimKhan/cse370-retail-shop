"""
FEATURE: Shop expenses                       (owner: Sanzim)

Tables used: EXPENSE, EXPENSE_CATEGORY, STAFF
"""
from datetime import date

from flask import Blueprint, jsonify, request, session

from db import get_db
from routes.auth import admin_required, login_required

expenses_bp = Blueprint("expenses", __name__)


@expenses_bp.get("/expense-categories")
@login_required
def list_categories():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT cat_id, name FROM expense_category ORDER BY name")
        return jsonify(cur.fetchall())


@expenses_bp.post("/expense-categories")
@login_required
@admin_required
def add_category():
    name = (request.get_json().get("name") or "").strip()
    if not name:
        return jsonify(error="Name is required"), 400
    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT cat_id FROM expense_category WHERE name = %s", (name,))
        if cur.fetchone():
            return jsonify(error="Category already exists"), 400
        cur.execute("INSERT INTO expense_category (name) VALUES (%s)", (name,))
        conn.commit()
    return jsonify(ok=True), 201


@expenses_bp.get("/expenses")
@login_required
def list_expenses():
    """Optional filter: ?month=2026-12"""
    month = request.args.get("month")
    sql = """SELECT e.expense_id, e.amount, e.expense_date, e.description,
                    c.name AS category, s.full_name AS staff_name
             FROM expense e
             JOIN expense_category c ON e.cat_id = c.cat_id
             JOIN staff s ON e.staff_id = s.staff_id"""
    params = []
    if month:
        sql += " WHERE DATE_FORMAT(e.expense_date, '%%Y-%%m') = %s"
        params.append(month)
    sql += " ORDER BY e.expense_date DESC, e.expense_id DESC"

    with get_db() as conn, conn.cursor() as cur:
        cur.execute(sql, params)
        expenses = cur.fetchall()
        # total per category for the same period (GROUP BY)
        cur.execute(
            """SELECT c.name AS category, SUM(e.amount) AS total
               FROM expense e JOIN expense_category c ON e.cat_id = c.cat_id
               """ + ("WHERE DATE_FORMAT(e.expense_date, '%%Y-%%m') = %s " if month else "")
            + "GROUP BY c.name ORDER BY total DESC",
            params,
        )
        by_category = cur.fetchall()
    return jsonify(expenses=expenses, by_category=by_category)


@expenses_bp.post("/expenses")
@login_required
def add_expense():
    d = request.get_json()
    try:
        amount = float(d["amount"])
        if amount <= 0:
            raise ValueError
    except (KeyError, ValueError, TypeError):
        return jsonify(error="Amount must be a positive number"), 400
    try:
        expense_date = date.fromisoformat(d.get("expense_date") or "")
    except ValueError:
        return jsonify(error="Choose a valid date"), 400

    with get_db() as conn, conn.cursor() as cur:
        cur.execute("SELECT cat_id FROM expense_category WHERE cat_id = %s", (d.get("cat_id"),))
        if cur.fetchone() is None:
            return jsonify(error="Choose a valid category"), 400
        cur.execute(
            """INSERT INTO expense (amount, expense_date, description, cat_id, staff_id)
               VALUES (%s, %s, %s, %s, %s)""",
            (amount, expense_date, d.get("description", ""), d.get("cat_id"), session["staff_id"]),
        )
        conn.commit()
    return jsonify(ok=True), 201


@expenses_bp.delete("/expenses/<int:expense_id>")
@login_required
@admin_required
def delete_expense(expense_id):
    with get_db() as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM expense WHERE expense_id = %s", (expense_id,))
        conn.commit()
    return jsonify(ok=True)
