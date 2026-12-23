"""Build product/year/country aggregates from the generated order facts."""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def write_product_country_data():
    orders = json.loads((ROOT / 'public/order-details.json').read_text(encoding='utf8'))
    uri = (ROOT / 'database/northwind.db').resolve().as_uri() + '?mode=ro'
    with sqlite3.connect(uri, uri=True) as db:
        db.execute('CREATE TEMP TABLE order_location (id INTEGER PRIMARY KEY, year INTEGER, country TEXT)')
        db.executemany('INSERT INTO order_location VALUES (?, ?, ?)',
                       ((o['id'], int(o['date'][:4]), o['country']) for o in orders))
        rows = db.execute('''SELECT o.year, o.country, s.product, ROUND(SUM(s.revenue), 2)
                             FROM FactSales s JOIN order_location o ON s.order_id = o.id
                             GROUP BY o.year, o.country, s.product
                             ORDER BY o.year, o.country, s.product''').fetchall()
    (ROOT / 'public/product-country-year.json').write_text(
        json.dumps(rows, ensure_ascii=False, separators=(',', ':')), encoding='utf8')


if __name__ == '__main__':
    write_product_country_data()
