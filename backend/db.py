import pymysql
from pymysql.cursors import DictCursor

SHOW_SQL = True


class ShopCursor(DictCursor):

    def execute(self, query, args=None):
        if SHOW_SQL:
            print("SQL>", " ".join(query.split()), flush=True)
        return super().execute(query, args)


DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "user": "root",
    "password": "",
    "database": "retail_shop",
    "cursorclass": ShopCursor,
    "autocommit": False,
}


def get_db():
    return pymysql.connect(**DB_CONFIG)
