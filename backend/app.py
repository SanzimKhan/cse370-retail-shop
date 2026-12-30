"""
Flask backend.  Start it with:   python app.py   (runs on http://localhost:5000)

Each feature lives in its own file inside routes/ (a Flask "Blueprint"),
so each group member owns their own file.
"""
from datetime import date, datetime
from decimal import Decimal

from flask import Flask
from flask.json.provider import DefaultJSONProvider

from routes.auth import auth_bp          # Sanzim  - login, staff
from routes.expenses import expenses_bp  # Sanzim  - expenses
from routes.reports import reports_bp    # Sanzim  - dashboard
from routes.products import products_bp  # Mahir   - products / stock
from routes.purchases import purchases_bp  # Mahir - purchases (stock in)
from routes.stock import stock_bp        # Mahir   - stock report
from routes.sales import sales_bp        # Mafi    - sales + payments
from routes.returns import returns_bp    # Mafi    - returns


class JSONProvider(DefaultJSONProvider):
    """MySQL gives DECIMAL and DATE values; turn them into plain numbers / 'YYYY-MM-DD' text."""
    def default(self, o):
        if isinstance(o, Decimal):
            return float(o)
        if isinstance(o, datetime):
            return o.strftime("%Y-%m-%d %H:%M")
        if isinstance(o, date):
            return o.isoformat()
        return super().default(o)


app = Flask(__name__)
app.json = JSONProvider(app)
app.secret_key = "cse370-retail-shop-secret"  # signs the login cookie (session)

for bp in [auth_bp, expenses_bp, reports_bp, products_bp, purchases_bp, stock_bp, sales_bp, returns_bp]:
    app.register_blueprint(bp, url_prefix="/api")

if __name__ == "__main__":
    app.run(debug=True, port=5000)
