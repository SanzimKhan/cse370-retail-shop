"""
Builds the database from schema.sql and adds two staff accounts.

    python seed.py

Logins created:
    admin   / admin123   (Admin)
    cashier / cashier123 (Cashier)
"""
import pymysql
from werkzeug.security import generate_password_hash

from db import DB_CONFIG

# 1) Run schema.sql. Connect WITHOUT a database, because schema.sql creates it.
config = dict(DB_CONFIG)
config.pop("database")
config["cursorclass"] = pymysql.cursors.Cursor  # do not print all the CREATE TABLE text
conn = pymysql.connect(**config)

with open("schema.sql", encoding="utf-8") as f:
    lines = [line for line in f if not line.strip().startswith("--")]
statements = "".join(lines).split(";")

with conn.cursor() as cur:
    for stmt in statements:
        if stmt.strip():
            cur.execute(stmt)
conn.commit()
conn.close()

# 2) Staff accounts. Passwords are stored hashed, never as plain text.
conn = pymysql.connect(**DB_CONFIG)
with conn.cursor() as cur:
    accounts = [
        ("admin", "Shop Admin", "admin123", "Admin", "admin"),
        ("cashier", "Front Cashier", "cashier123", "Cashier", "cashier"),
    ]
    for username, full_name, password, role_name, sub_table in accounts:
        cur.execute(
            """INSERT INTO staff (username, full_name, password_hash, role_id)
               VALUES (%s, %s, %s, (SELECT role_id FROM role WHERE role_name = %s))""",
            (username, full_name, generate_password_hash(password), role_name),
        )
        # sub_table is our own fixed text ("admin" / "cashier"), never user input
        cur.execute(f"INSERT INTO {sub_table} (staff_id) VALUES (%s)", (cur.lastrowid,))
conn.commit()
conn.close()

print("Database retail_shop is ready. Log in with admin/admin123 or cashier/cashier123.")
