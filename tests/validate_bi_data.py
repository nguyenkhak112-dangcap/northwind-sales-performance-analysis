"""Reconcile the website's compressed assets to the generated SQLite source."""
import gzip
import json
import sqlite3
from collections import defaultdict
from datetime import date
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
    order_year={o[0]:o[1][:4] for o in data['orders']}
    yearly=defaultdict(int)
    for fact in data['facts']:
        yearly[(order_year[fact[0]],data['categories'][fact[1]])]+=fact[3]
    expected={(year,category):amount for year,category,amount in db.execute('''
        SELECT substr(o.order_date,1,4),s.category,ROUND(SUM(s.revenue)*100)
        FROM FactSales s JOIN FactOrders o USING(order_id) GROUP BY 1,2''')}
    assert yearly == expected
    assert len(data['orders']) == orders
    assert orders == 16400
    year_counts=[n for _,n in db.execute('SELECT substr(order_date,1,4), COUNT(*) FROM FactOrders GROUP BY 1')]
    assert len(year_counts)==12 and len(set(year_counts))>=10 and max(year_counts)-min(year_counts)>400
    original_count=db.execute('SELECT COUNT(DISTINCT order_id) FROM FactSales WHERE order_id <= 26000').fetchone()[0]
    assert original_count == 16000
    cost=db.execute('SELECT ROUND(SUM(quantity*unit_cost)*100) FROM FactSales').fetchone()[0]
    assert sum(f[8] for f in data['facts']) == cost == sum(line[2]*line[6] for line in lines)
    assert db.execute('SELECT COUNT(*) FROM FactSales WHERE unit_cost < 0 OR unit_cost IS NULL').fetchone()[0] == 0
    assert db.execute('SELECT MIN(category_discount),MAX(category_discount) FROM (SELECT AVG(discount) category_discount FROM FactSales GROUP BY category)').fetchone()[0] < .05
    assert db.execute('SELECT MAX(category_discount) FROM (SELECT AVG(discount) category_discount FROM FactSales GROUP BY category)').fetchone()[0] > .20
    cohorts=db.execute('SELECT COUNT(DISTINCT first_year) FROM (SELECT MIN(substr(order_date,1,4)) first_year FROM FactOrders GROUP BY customer_id)').fetchone()[0]
    assert cohorts == 6
    assert sum(o[3] > o[2] for o in data['orders']) == late
    delay_buckets=[0,0,0]
    for o in data['orders']:
        if o[3] and o[2] and o[3]>o[2]:
            days=(date.fromisoformat(o[3])-date.fromisoformat(o[2])).days
            delay_buckets[0 if days<=2 else 1 if days<=5 else 2]+=1
    source_buckets=db.execute('''SELECT
        SUM(CASE WHEN julianday(shipped_date)-julianday(required_date) BETWEEN 1 AND 2 THEN 1 ELSE 0 END),
        SUM(CASE WHEN julianday(shipped_date)-julianday(required_date) BETWEEN 3 AND 5 THEN 1 ELSE 0 END),
        SUM(CASE WHEN julianday(shipped_date)-julianday(required_date)>5 THEN 1 ELSE 0 END)
        FROM FactOrders WHERE shipped_date>required_date''').fetchone()
    assert delay_buckets == list(source_buckets) == [3811,502,0]
    order_ids={o[0] for o in data['orders']}
    snapshot_orphans=sum(f[6] for f in data['facts'] if f[0] not in order_ids)
    db_orphans=db.execute('SELECT COUNT(*) FROM FactSales s LEFT JOIN FactOrders o ON s.order_id=o.order_id WHERE o.order_id IS NULL').fetchone()[0]
    assert snapshot_orphans == db_orphans == 0
    assert sum((o[9] == 'Late') != (o[3] > o[2]) for o in data['orders']) == mismatched
    assert mismatched == 0
    assert db.execute('SELECT COUNT(*) FROM FactOrders WHERE shipped_date < order_date OR delivered_date < shipped_date OR delivered_date IS NULL').fetchone()[0] == 0
    assert db.execute('SELECT AVG(julianday(delivered_date)-julianday(shipped_date)) FROM FactOrders').fetchone()[0] == 4.5
    for carrier,target in [('Federal Shipping', .30), ('Speedy Express', .19)]:
        rate=db.execute('SELECT AVG(shipped_date > required_date) FROM FactOrders WHERE shipper=?',(carrier,)).fetchone()[0]
        assert abs(rate-target)<.0002, (carrier,rate)
    assert all(o[10] for o in data['orders'])
    print(f'PASS {count:,} lines; ${revenue/100:,.2f} revenue; {orders:,} orders; {late:,} late; {mismatched:,} status differences')
