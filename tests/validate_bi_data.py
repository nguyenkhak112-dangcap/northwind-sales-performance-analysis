"""Reconcile the website's compressed assets to the generated SQLite source."""
import gzip
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
with gzip.open(ROOT / 'public/bi-data.json.gz', 'rt', encoding='utf8') as f:
    data = json.load(f)
with gzip.open(ROOT / 'public/bi-lines.json.gz', 'rt', encoding='utf8') as f:
    lines = json.load(f)
with sqlite3.connect(ROOT / 'database/northwind.db') as db:
    count, revenue = db.execute('SELECT COUNT(*), ROUND(SUM(revenue)*100) FROM FactSales').fetchone()
    orders, late, mismatched = db.execute('''SELECT COUNT(*),
        SUM(shipped_date > required_date),
        SUM((shipment_status = 'Late') <> (shipped_date > required_date))
        FROM FactOrders''').fetchone()
    assert len(lines) == count == sum(f[6] for f in data['facts'])
    assert sum(line[5] for line in lines) == revenue == sum(f[3] for f in data['facts'])
    assert len(data['orders']) == orders
    assert orders == 16400
    original_count,original_revenue=db.execute('SELECT COUNT(DISTINCT order_id), ROUND(SUM(revenue)*100) FROM FactSales WHERE order_id <= 26000').fetchone()
    assert original_count == 16000 and original_revenue == 44413125052
    assert sum(o[3] > o[2] for o in data['orders']) == late
    assert sum((o[9] == 'Late') != (o[3] > o[2]) for o in data['orders']) == mismatched
    assert mismatched == 0
    assert db.execute('SELECT COUNT(*) FROM FactOrders WHERE shipped_date < order_date OR delivered_date < shipped_date OR delivered_date IS NULL').fetchone()[0] == 0
    assert db.execute('SELECT AVG(julianday(delivered_date)-julianday(shipped_date)) FROM FactOrders').fetchone()[0] == 4.5
    for carrier,target in [('Federal Shipping', .30), ('Speedy Express', .19)]:
        rate=db.execute('SELECT AVG(shipped_date > required_date) FROM FactOrders WHERE shipper=?',(carrier,)).fetchone()[0]
        assert abs(rate-target)<.0002, (carrier,rate)
    assert all(o[10] for o in data['orders'])
    print(f'PASS {count:,} lines; ${revenue/100:,.2f} revenue; {orders:,} orders; {late:,} late; {mismatched:,} status differences')
