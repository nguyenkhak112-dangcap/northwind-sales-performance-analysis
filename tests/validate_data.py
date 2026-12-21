import json,sqlite3,sys
from pathlib import Path
root=Path(__file__).parents[1]; db=sqlite3.connect(root/'database/northwind.db');c=db.cursor();k=json.loads((root/'data/processed/kpi_summary.json').read_text())
checks=[('unique order keys','SELECT COUNT(*)=COUNT(DISTINCT order_id) FROM FactOrders'),('valid quantities','SELECT COUNT(*)=0 FROM FactSales WHERE quantity<=0'),('valid discounts','SELECT COUNT(*)=0 FROM FactSales WHERE discount<0 OR discount>1'),('valid dates','SELECT COUNT(*)=0 FROM FactOrders WHERE shipped_date<order_date'),('revenue positive','SELECT SUM(revenue)>0 FROM FactSales'),('line reconciliation',None)]
failed=[]
for name,q in checks:
    ok=round(c.execute('SELECT SUM(revenue) FROM FactSales').fetchone()[0],2)==k['total_revenue'] if q is None else bool(c.execute(q).fetchone()[0])
    print(('PASS' if ok else 'FAIL'),name);failed+=[] if ok else [name]
sys.exit(bool(failed))
