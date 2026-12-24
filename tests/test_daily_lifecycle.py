"""Exercise new batches, lifecycle changes and retry safety in an isolated copy."""
import json
import shutil
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

root = Path(__file__).resolve().parents[1]
original = json.loads((root / 'public/daily-orders.json').read_text(encoding='utf-8'))
future = (date.fromisoformat(original['batches'][-1]['date']) + timedelta(days=30)).isoformat()
with tempfile.TemporaryDirectory() as temp:
    trial = Path(temp)
    for directory in ('public', 'scripts', 'tests'):
        (trial / directory).mkdir()
    for file in ('public/bi-data.json.gz', 'public/daily-orders.json', 'scripts/daily_orders.py', 'tests/validate_daily_orders.py'):
        shutil.copy2(root / file, trial / file)
    run = [sys.executable, str(trial / 'scripts/daily_orders.py'), '--date', future]
    subprocess.run(run, check=True)
    result = (trial / 'public/daily-orders.json').read_bytes()
    data = json.loads(result)
    assert len(data['batches']) == len(original['batches']) + 1
    assert all(o[3] and o[10] for o in data['batches'][0]['orders'])
    assert all(not o[3] and not o[10] and o[9] == 'Pending' for o in data['batches'][-1]['orders'])
    subprocess.run(run, check=True)
    assert (trial / 'public/daily-orders.json').read_bytes() == result
    subprocess.run([sys.executable, str(trial / 'tests/validate_daily_orders.py')], check=True)
print('Lifecycle, future dates and same-day retry verified.')
