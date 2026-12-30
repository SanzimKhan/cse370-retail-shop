"""
Database helper.  Every route file imports get_db() from here.

We use PyMySQL, which only sends the SQL text we write to MySQL.
There is NO ORM: every query in this project is plain SQL.
"""
import pymysql
from pymysql.cursors import DictCursor

SHOW_SQL = True  # print every query in the backend terminal (useful for the demo)


class ShopCursor(DictCursor):
    """Rows come back as dicts: {"sku": ..., "size": ...}. Also prints the SQL it runs."""

    def execute(self, query, args=None):
        if SHOW_SQL:
            # Only the query text is printed, not the values, so no password hash is shown
            print("SQL>", " ".join(query.split()), flush=True)
        return super().execute(query, args)


# Change these if your MySQL (XAMPP) uses a password or another port.
DB_CONFIG = {
    "host": "127.0.0.1",   # this PC (faster than "localhost" on Windows)
    "port": 3306,
    "user": "root",
    "password": "",
    "database": "retail_shop",
    "cursorclass": ShopCursor,
    "autocommit": False,   # we call commit() ourselves
}


def get_db():
    """Open a new connection. The caller must close it (use `with get_db() as conn:`)."""
    return pymysql.connect(**DB_CONFIG)
