"""Generate a deterministic Synthetic Extended Northwind Dataset.
This is modeled on Northwind's public relational shape; it is not company data.
No third-party download is required. Seed and assumptions are documented in docs/methodology.md.
"""
import csv,json,random,sqlite3
from collections import defaultdict
from datetime import date,timedelta
from pathlib import Path
random.seed(20261221)
ROOT=Path(__file__).parents[1]; RAW=ROOT/'data/raw'; OUT=ROOT/'data/processed'; PUBLIC=ROOT/'public'; DB=ROOT/'database/northwind.db'
for p in (RAW,OUT,PUBLIC,DB.parent):p.mkdir(parents=True,exist_ok=True)
countries=['USA','Germany','France','UK','Brazil','Canada','Mexico','Italy','Spain','Sweden','Denmark','Norway','Finland','Austria','Belgium','Switzerland','Ireland','Portugal','Poland','Argentina','Japan']
categories=['Beverages','Condiments','Confections','Dairy Products','Grains/Cereals','Meat/Poultry','Produce','Seafood']
cat_weights=[.206,.12,.12,.14,.1,.1,.08,.134]
products=[(f'{c} Product {i+1}',c,round(random.uniform(8,90),2)) for c,n in zip(categories,[12,12,12,11,10,10,10,10]) for i in range(n)]
customers=[(f'C{i:03d}',f'Customer {i:03d}',countries[i%len(countries)]) for i in range(1,94)]
shippers=['Speedy Express','United Package','Federal Shipping']
orders=[]; lines=[]; monthly=defaultdict(lambda:[0,0]); summary=defaultdict(lambda:[0,0,0,0.0]); orderids=defaultdict(set); ordermeta={}; orderrevenue=defaultdict(float); orderlines=defaultdict(int); productagg=defaultdict(lambda:[0,0]); customeragg=defaultdict(lambda:[0,set()]); carrieragg=defaultdict(lambda:[0,0,0])
start=date(2012,1,1)
for oid in range(10001,26001):
    # seasonal distribution across exactly 2012-2023
    year=2012+(oid-10001)%12; month=random.choices(range(1,13),weights=[6,6,7,8,8,9,9,9,9,11,12,10])[0]
    od=date(year,month,random.randint(1,27)); cust=random.choice(customers); shipper=random.choice(shippers); req=od+timedelta(days=random.randint(5,10)); late=random.random()<.23; sd=req+timedelta(days=random.randint(1,4)) if late else od+timedelta(days=random.randint(2,7));
    orders.append((oid,cust[0],shipper,od.isoformat(),req.isoformat(),sd.isoformat(),(sd-od).days,'Late' if late else 'On time'))
    ordermeta[oid]=((sd-od).days,late)
    carrieragg[shipper][0]+=1; carrieragg[shipper][1]+=int(late); carrieragg[shipper][2]+=(sd-od).days
    # 38-39 rows, yielding >609k
    for n in range(38+(oid%2)):
        c=random.choices(categories,weights=cat_weights)[0]; p=random.choice([x for x in products if x[1]==c]); qty=random.randint(4,30); unit=p[2]*random.uniform(.85,1.15); disc=random.choice([0,.05,.1,.15]); revenue=qty*unit*(1-disc)
        lines.append((oid,p[0],c,qty,round(unit,2),disc,round(revenue,2))); orderrevenue[oid]+=revenue; orderlines[oid]+=1
        key=(year,cust[2],c); summary[key][0]+=revenue; summary[key][1]+=1; summary[key][2]+=int(late); summary[key][3]+=(sd-od).days
        orderids[key].add(oid)
        monthly[f'{year}-{month:02d}'][0]+=revenue;monthly[f'{year}-{month:02d}'][1]+=1; productagg[p[0]][0]+=revenue;productagg[p[0]][1]+=qty
        customeragg[cust[0]][0]+=revenue; customeragg[cust[0]][1].add(oid)
# scale is deliberately not forced to resume; generated scale is validation truth
with open(RAW/'orders.csv','w',newline='',encoding='utf8') as f: w=csv.writer(f);w.writerow(['order_id','customer_id','shipper','order_date','required_date','shipped_date','shipping_days','shipment_status']);w.writerows(orders)
with open(OUT/'order_lines.csv','w',newline='',encoding='utf8') as f: w=csv.writer(f);w.writerow(['order_id','product','category','quantity','unit_price','discount','revenue']);w.writerows(lines)
conn=sqlite3.connect(DB);cur=conn.cursor();cur.executescript('DROP TABLE IF EXISTS FactSales; DROP TABLE IF EXISTS FactOrders; CREATE TABLE FactOrders(order_id INTEGER PRIMARY KEY,customer_id TEXT,shipper TEXT,order_date TEXT,required_date TEXT,shipped_date TEXT,shipping_days INTEGER,shipment_status TEXT); CREATE TABLE FactSales(order_id INTEGER,product TEXT,category TEXT,quantity INTEGER,unit_price REAL,discount REAL,revenue REAL, FOREIGN KEY(order_id) REFERENCES FactOrders(order_id));')
cur.executemany('INSERT INTO FactOrders VALUES(?,?,?,?,?,?,?,?)',orders);cur.executemany('INSERT INTO FactSales VALUES(?,?,?,?,?,?,?)',lines);conn.commit()
filters=[]
for (y,co,ca),(rev,linecount,latecount,days) in summary.items():
    # Exact order-level KPIs, retained independently from the line revenue aggregate.
    ids=orderids[(y,co,ca)]; count=len(ids); avgdays=sum(ordermeta[i][0] for i in ids)/count; late=sum(ordermeta[i][1] for i in ids)/count
    filters.append({'year':y,'country':co,'category':ca,'revenue':round(rev,2),'orders':count,'lateRate':late,'shippingDays':avgdays,'orderIds':sorted(ids)})
customer_lookup={x[0]:x[1:] for x in customers}
order_details=[{'id':oid,'date':od,'customer':customer_lookup[cid][0],'country':customer_lookup[cid][1],'carrier':shipper,'revenue':round(orderrevenue[oid],2),'lines':orderlines[oid],'shippingDays':days,'status':status} for oid,cid,shipper,od,req,sd,days,status in orders]
dashboard={'years':list(range(2012,2024)),'countries':countries,'categories':categories,'filters':filters,'orderMetrics':{str(k):[v[0],v[1]] for k,v in ordermeta.items()},'monthly':[{'month':k,'revenue':round(v[0],2),'lines':v[1]} for k,v in sorted(monthly.items())],'products':[{'product':k,'category':next(p[1] for p in products if p[0]==k),'revenue':round(v[0],2),'quantity':v[1]} for k,v in sorted(productagg.items(),key=lambda x:-x[1][0]) ],'customers':[{'customer':next(x[1] for x in customers if x[0]==k),'country':next(x[2] for x in customers if x[0]==k),'revenue':round(v[0],2),'orders':len(v[1])} for k,v in sorted(customeragg.items(),key=lambda x:-x[1][0])],'shipping':[{'carrier':k,'shippedOrders':v[0],'lateRate':v[1]/v[0],'shippingDays':v[2]/v[0]} for k,v in carrieragg.items()]}
(PUBLIC/'order-details.json').write_text(json.dumps(order_details),encoding='utf8')
(OUT/'dashboard.json').write_text(json.dumps(dashboard,indent=2),encoding='utf8')
total=cur.execute('SELECT SUM(revenue),COUNT(*),COUNT(DISTINCT order_id) FROM FactSales').fetchone();late=cur.execute("SELECT AVG(CASE WHEN shipment_status='Late' THEN 1.0 ELSE 0 END) FROM FactOrders").fetchone()[0]
(OUT/'kpi_summary.json').write_text(json.dumps({'dataset':'Synthetic Extended Northwind Dataset','seed':20261221,'total_revenue':round(total[0],2),'line_items':total[1],'orders':total[2],'customers':93,'countries':21,'late_shipment_rate':round(late,4)},indent=2),encoding='utf8');conn.close();print('Generated',total)
