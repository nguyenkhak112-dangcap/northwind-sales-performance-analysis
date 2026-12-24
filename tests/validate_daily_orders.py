"""Validate the tracked synthetic overlay against the immutable BI snapshot."""
import gzip
import json
from collections import defaultdict
from datetime import date
from pathlib import Path

root = Path(__file__).resolve().parents[1]
with gzip.open(root / 'public/bi-data.json.gz', 'rt', encoding='utf-8') as f:
    base = json.load(f)
data = json.loads((root / 'public/daily-orders.json').read_text(encoding='utf-8'))
seen = {o[0] for o in base['orders']}
dates = set()
for batch in data['batches']:
    assert batch['date'] not in dates
    dates.add(batch['date'])
    assert 10 <= len(batch['orders']) <= 20
    ids = {o[0] for o in batch['orders']}
    assert len(ids) == len(batch['orders']) and not ids.intersection(seen)
    seen.update(ids)
    assert ids == {p['id'] for p in batch['plans']}
    assert ids == {row[0] for row in batch['lines']} == {row[0] for row in batch['facts']}
    lines = defaultdict(lambda: [0, 0, 0, 0, 0, 0])
    for oid, product, qty, price, discount, revenue, cost in batch['lines']:
        assert 0 <= product < len(base['products'])
        category = base['categories'].index(base['products'][product][1])
        group = lines[(oid, category, discount)]
        group[0] += revenue; group[1] += qty * price; group[2] += qty; group[3] += 1
        group[4] += qty * price - revenue; group[5] += qty * cost
    assert {(r[0], r[1], r[2]): r[3:] for r in batch['facts']} == dict(lines)
    for o in batch['orders']:
        assert o[1] == batch['date'] and o[2] >= o[1]
        assert o[9] == ('Pending' if not o[3] else 'Late' if o[3] > o[2] else 'On time')
        assert not o[10] or o[3] <= o[10]
        assert o[8] == (None if not o[3] else (date.fromisoformat(o[3])-date.fromisoformat(o[1])).days)
print(f"Daily overlay valid: {len(dates)} batches, {len(seen)-len(base['orders'])} unique orders.")
