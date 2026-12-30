from datetime import date, datetime
from decimal import Decimal

from flask import Flask
from flask.json.provider import DefaultJSONProvider

from routes.auth import auth_bp
from routes.expenses import expenses_bp
from routes.reports import reports_bp
from routes.products import products_bp
from routes.purchases import purchases_bp
from routes.stock import stock_bp
from routes.sales import sales_bp
from routes.returns import returns_bp


class JSONProvider(DefaultJSONProvider):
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
app.secret_key = "cse370-retail-shop-secret"

for bp in [auth_bp, expenses_bp, reports_bp, products_bp, purchases_bp, stock_bp, sales_bp, returns_bp]:
    app.register_blueprint(bp, url_prefix="/api")

if __name__ == "__main__":
    app.run(debug=True, port=5000)
