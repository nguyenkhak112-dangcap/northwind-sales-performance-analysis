"""Append a daily batch of *synthetic* orders to the published BI overlay.

The SQLite-derived historical snapshot stays intact.  The tracked overlay is the
durable source for these simulated orders, including their evolving milestones.
"""
import argparse
import gzip
import json
import random
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OVERLAY = ROOT / 'public/daily-orders.json'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--date', help='Local YYYY-MM-DD, for testing or manual backfill')
    args = parser.parse_args()
    today = date.fromisoformat(args.date) if args.date else datetime.now(ZoneInfo('America/New_York')).date()
    with gzip.open(ROOT / 'public/bi-data.json.gz', 'rt', encoding='utf-8') as f:
        baseline = json.load(f)
    daily = json.loads(OVERLAY.read_text(encoding='utf-8')) if OVERLAY.exists() else {'version': 1, 'batches': []}
    if daily.get('version') != 1:
        raise ValueError('Unrecognized daily order format')
    if any(b['date'] > today.isoformat() for b in daily['batches']):
        raise ValueError('Refusing to modify a dataset that already contains a later batch')

    changed = False
    # Advance simulated milestones only after their planned day has arrived.
    for batch in daily['batches']:
        plans = {p['id']: p for p in batch['plans']}
        for order in batch['orders']:
            plan = plans[order[0]]
            if not order[3] and plan['ship'] <= today.isoformat():
                order[3] = plan['ship']
                order[8] = (date.fromisoformat(order[3]) - date.fromisoformat(order[1])).days
                order[9] = 'Late' if order[3] > order[2] else 'On time'
                changed = True
            if order[3] and not order[10] and plan['deliver'] <= today.isoformat():
                order[10] = plan['deliver']
                changed = True

    if not any(b['date'] == today.isoformat() for b in daily['batches']):
        rng = random.Random(f'northwind-daily-v1-{today.isoformat()}')
        existing_ids = {o[0] for o in baseline['orders']}
        for batch in daily['batches']:
            existing_ids.update(o[0] for o in batch['orders'])
        next_id = max(existing_ids, default=10000) + 1
        customers = list({o[4]: (o[4], o[5], o[6]) for o in baseline['orders']}.values())
        carriers = sorted({o[7] for o in baseline['orders']})
        cats = {c: i for i, c in enumerate(baseline['categories'])}
        batch = {'date': today.isoformat(), 'createdAt': datetime.now(timezone.utc).isoformat(),
                 'orders': [], 'facts': [], 'lines': [], 'plans': []}
        for index in range(rng.randint(10, 20)):
            oid = next_id + index
            customer, name, country = rng.choice(customers)
            due = today + timedelta(days=rng.randint(5, 9))
            ship = today + timedelta(days=rng.randint(2, 12))
            deliver = ship + timedelta(days=rng.randint(3, 6))
            batch['orders'].append([oid, today.isoformat(), due.isoformat(), '', customer, name, country,
                                    rng.choice(carriers), None, 'Pending', ''])
            batch['plans'].append({'id': oid, 'ship': ship.isoformat(), 'deliver': deliver.isoformat()})
            groups = defaultdict(lambda: [0, 0, 0, 0, 0, 0])
            for product_index in rng.sample(range(len(baseline['products'])), rng.randint(2, 6)):
                product, category = baseline['products'][product_index]
                quantity, price, discount = rng.randint(1, 40), rng.randint(800, 9500), rng.choice([0, 5, 10, 15, 20, 25])
                unit_cost = round(price * rng.uniform(.52, .80))
                gross = quantity * price
                revenue = round(gross * (100 - discount) / 100)
                batch['lines'].append([oid, product_index, quantity, price, discount, revenue, unit_cost])
                g = groups[(cats[category], discount)]
                g[0] += revenue; g[1] += gross; g[2] += quantity; g[3] += 1
                g[4] += gross - revenue; g[5] += quantity * unit_cost
            for (category, discount), values in groups.items():
                batch['facts'].append([oid, category, discount, *values])
        daily['batches'].append(batch)
        changed = True
        print(f"Added {len(batch['orders'])} simulated pending orders for {today}.")
    else:
        print(f'Batch {today} already exists; no duplicate orders added.')
    if changed:
        temp = OVERLAY.with_suffix('.tmp')
        temp.write_text(json.dumps(daily, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
        temp.replace(OVERLAY)


if __name__ == '__main__':
    main()
