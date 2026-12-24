"""Build compact, filterable BI assets from the existing synthetic SQLite facts.

The database and original generated files are read only. Sales are summed from
the stored, rounded line revenue; dispatch status is derived from dates.
"""
import gzip
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def build():
    order_details = {row['id']: row for row in json.loads(
        (ROOT / 'public/order-details.json').read_text(encoding='utf8'))}
    db_uri = (ROOT / 'database/northwind.db').resolve().as_uri() + '?mode=ro'
    with sqlite3.connect(db_uri, uri=True) as db:
        db.row_factory = sqlite3.Row
        orders = []
        for row in db.execute('SELECT * FROM FactOrders ORDER BY order_id'):
            info = order_details[row['order_id']]
            orders.append([row['order_id'], row['order_date'], row['required_date'],
                           row['shipped_date'], row['customer_id'], info['customer'],
                           info['country'], row['shipper'], row['shipping_days'], row['shipment_status'], row['delivered_date']])
        categories = [r[0] for r in db.execute('SELECT DISTINCT category FROM FactSales ORDER BY category')]
        products = [list(r) for r in db.execute('SELECT DISTINCT product, category FROM FactSales ORDER BY product')]
        cat_index = {name: i for i, name in enumerate(categories)}
        product_index = {name: i for i, (name, _) in enumerate(products)}
        # Rows preserve order/category/discount filter grain without duplicating orders.
        facts = [[r['order_id'], cat_index[r['category']], round(r['discount'] * 100),
                  round(r['revenue'] * 100), round(r['gross'] * 100), r['quantity'], r['lines'],
                  round(r['discount_amount'] * 100), round(r['cost'] * 100)]
                 for r in db.execute('''SELECT order_id, category, discount,
                    SUM(revenue) AS revenue, SUM(quantity*unit_price) AS gross,
                    SUM(quantity) AS quantity, COUNT(*) AS lines,
                    SUM(quantity*unit_price*discount) AS discount_amount,
                    SUM(quantity*unit_cost) AS cost
                    FROM FactSales GROUP BY order_id, category, discount
                    ORDER BY order_id, category, discount''')]
        output = {'orders': orders, 'categories': categories, 'products': products, 'facts': facts}
        with gzip.open(ROOT / 'public/bi-data.json.gz', 'wt', encoding='utf8', compresslevel=9) as f:
            json.dump(output, f, ensure_ascii=False, separators=(',', ':'))
        # This separate asset is fetched only for the detailed line-level page.
        with gzip.open(ROOT / 'public/bi-lines.json.gz', 'wt', encoding='utf8', compresslevel=9) as f:
            f.write('[')
            first = True
            for row in db.execute('SELECT order_id, product, quantity, unit_price, discount, revenue, unit_cost FROM FactSales ORDER BY rowid'):
                if not first:
                    f.write(',')
                first = False
                json.dump([row['order_id'], product_index[row['product']], row['quantity'],
                           round(row['unit_price'] * 100), round(row['discount'] * 100),
                           round(row['revenue'] * 100), round(row['unit_cost'] * 100)], f, separators=(',', ':'))
            f.write(']')
        print(f'Built {len(orders):,} orders and {len(facts):,} filterable aggregates.')


if __name__ == '__main__':
    build()
