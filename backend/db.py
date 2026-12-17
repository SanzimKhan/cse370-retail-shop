"""
Database helper.  Every route file imports get_db() from here.

We use PyMySQL, which only sends the SQL text we write to MySQL.
There is NO ORM: every query in this project is plain SQL.
"""
import pymysql

# Change these if your MySQL (XAMPP) uses a password or another port.
DB_CONFIG = {
    "host": "localhost",
    "port": 3306,
    "user": "root",
    "password": "",
    "database": "retail_shop",
    "cursorclass": pymysql.cursors.DictCursor,  # rows come back as dicts: {"sku": ..., "size": ...}
    "autocommit": False,                       # we call commit() ourselves
}


def get_db():
    """Open a new connection. The caller must close it (use `with get_db() as conn:`)."""
    return pymysql.connect(**DB_CONFIG)
