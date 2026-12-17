"""
FEATURE: Login + staff management          (owner: Sanzim)

Tables used: STAFF, ROLE, ADMIN, CASHIER
"""
from functools import wraps

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from db import get_db

auth_bp = Blueprint("auth", __name__)


# ---------- helpers other files use to protect their routes ----------

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if "staff_id" not in session:
            return jsonify(error="Please log in first"), 401
        return fn(*args, **kwargs)
    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if session.get("role") != "Admin":
            return jsonify(error="Only an admin can do this"), 403
        return fn(*args, **kwargs)
    return wrapper


# ---------- login / logout ----------

@auth_bp.post("/login")
def login():
    data = request.get_json()
    with get_db() as conn, conn.cursor() as cur:
        # JOIN staff with role so we know if this person is an Admin or Cashier
        cur.execute(
            """SELECT s.staff_id, s.username, s.full_name, s.password_hash, s.status, r.role_name
               FROM staff s JOIN role r ON s.role_id = r.role_id
               WHERE s.username = %s""",
            (data.get("username"),),
        )
        user = cur.fetchone()

    if user is None or not check_password_hash(user["password_hash"], data.get("password", "")):
        return jsonify(error="Wrong username or password"), 401
    if user["status"] != "active":
        return jsonify(error="This account is inactive"), 403

    # Flask remembers these in a signed cookie for later requests
    session["staff_id"] = user["staff_id"]
    session["role"] = user["role_name"]
    session["full_name"] = user["full_name"]
    return jsonify(staff_id=user["staff_id"], full_name=user["full_name"], role=user["role_name"])


@auth_bp.post("/logout")
def logout():
    session.clear()
    return jsonify(ok=True)


@auth_bp.get("/me")
def me():
    if "staff_id" not in session:
        return jsonify(error="not logged in"), 401
    return jsonify(staff_id=session["staff_id"], full_name=session["full_name"], role=session["role"])


# ---------- staff management (admin only) ----------

@auth_bp.get("/staff")
@login_required
@admin_required
def list_staff():
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """SELECT s.staff_id, s.username, s.full_name, s.status, r.role_name
               FROM staff s JOIN role r ON s.role_id = r.role_id
               ORDER BY s.staff_id"""
        )
        return jsonify(cur.fetchall())


@auth_bp.post("/staff")
@login_required
@admin_required
def add_staff():
    data = request.get_json()
    role = data.get("role")
    if role not in ("Admin", "Cashier"):
        return jsonify(error="Role must be Admin or Cashier"), 400

    conn = get_db()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT staff_id FROM staff WHERE username = %s", (data["username"],))
            if cur.fetchone():
                return jsonify(error="Username already taken"), 400

            cur.execute(
                """INSERT INTO staff (username, full_name, password_hash, role_id)
                   VALUES (%s, %s, %s, (SELECT role_id FROM role WHERE role_name = %s))""",
                (data["username"], data["full_name"], generate_password_hash(data["password"]), role),
            )
            new_id = cur.lastrowid
            # Disjoint specialization: put the new staff in exactly ONE sub-table
            if role == "Admin":
                cur.execute("INSERT INTO admin (staff_id) VALUES (%s)", (new_id,))
            else:
                cur.execute("INSERT INTO cashier (staff_id) VALUES (%s)", (new_id,))
        conn.commit()
        return jsonify(staff_id=new_id), 201
    except Exception as e:
        conn.rollback()
        return jsonify(error=str(e)), 400
    finally:
        conn.close()


@auth_bp.put("/staff/<int:staff_id>/status")
@login_required
@admin_required
def toggle_staff_status(staff_id):
    if staff_id == session["staff_id"]:
        return jsonify(error="You cannot deactivate yourself"), 400
    with get_db() as conn, conn.cursor() as cur:
        cur.execute(
            """UPDATE staff
               SET status = IF(status = 'active', 'inactive', 'active')
               WHERE staff_id = %s""",
            (staff_id,),
        )
        conn.commit()
    return jsonify(ok=True)
