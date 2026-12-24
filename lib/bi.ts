export type OrderRow = [number,string,string,string,string,string,string,string,number|null,string,string];
export type FactRow = [number,number,number,number,number,number,number,number,number];
export type LineRow = [number,number,number,number,number,number,number];
export type DailyData = {version:number;batches:{date:string;createdAt:string;orders:OrderRow[];facts:FactRow[];lines:LineRow[];plans:{id:number;ship:string;deliver:string}[]}[]};
export type RawBI = {orders:OrderRow[]; categories:string[]; products:[string,string][]; facts:FactRow[]; daily?:DailyData;dailySource?:'live'|'snapshot'};
export type Filters = {year:string; country:string; category:string; carrier:string; discount:string; status:string; segment:string; customer:string; riskTier:string; marketGroup:string};
export const defaultFilters:Filters={year:'All',country:'All',category:'All',carrier:'All',discount:'All',status:'All',segment:'All',customer:'',riskTier:'All',marketGroup:'All'};
export const coreMarkets=['USA','Germany','France'];
export type SelectedOrder={order:OrderRow; revenue:number;gross:number;discount:number;cost:number;units:number;lines:number;late:boolean};
type Group={name:string;revenue:number;gross:number;discount:number;cost:number;units:number;lines:number;days:number;ids:Set<number>;shippedIds:Set<number>;lateIds:Set<number>;customerIds:Set<string>};
const makeGroup=(name:string):Group=>({name,revenue:0,gross:0,discount:0,cost:0,units:0,lines:0,days:0,ids:new Set(),shippedIds:new Set(),lateIds:new Set(),customerIds:new Set()});
export const money=(n:number)=>!Number.isFinite(n)?'—':n>=1e6?'$'+(n/1e6).toFixed(1)+'M':n>=1e3?'$'+(n/1e3).toFixed(1)+'K':'$'+n.toFixed(0);
export const pct=(n:number|null)=>n===null||!Number.isFinite(n)?'—':(Math.round(n*1000+1e-9)/10).toFixed(1)+'%';
export const number=(n:number)=>n.toLocaleString('en-US');
export async function fetchGzipJSON<T>(url:string):Promise<T>{
 const response=await fetch(url);if(!response.ok)throw new Error(`Unable to load ${url} (${response.status})`);
 if(!response.body||typeof DecompressionStream==='undefined')throw new Error('This browser does not support compressed data. Please update your browser.');
 return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
function selectOrders(raw:RawBI,filters:Filters,year=filters.year){
 const eligible=new Map<number,OrderRow>();
 for(const o of raw.orders){const late=!!o[2]&&!!o[3]&&o[3]>o[2];
  if((year==='All'||o[1].slice(0,4)===year)&&(filters.country==='All'||o[6]===filters.country)&&
     (filters.marketGroup==='All'||(filters.marketGroup==='Core markets'?coreMarkets.includes(o[6]):!coreMarkets.includes(o[6])))&&
     (filters.carrier==='All'||o[7]===filters.carrier)&&(!filters.customer||o[4]===filters.customer)&&
     (filters.status==='All'||(filters.status==='Pending'?!o[3]:filters.status==='Late'?late:!!o[3]&&!!o[2]&&!late)))eligible.set(o[0],o);
 }
 const selected=new Map<number,SelectedOrder>();
 for(const [id,cat,discount,revenue,gross,units,lines,discAmount,cost] of raw.facts){
  const o=eligible.get(id);if(!o||(filters.category!=='All'&&raw.categories[cat]!==filters.category)||(filters.discount!=='All'&&String(discount)!==filters.discount))continue;
  let v=selected.get(id);if(!v){v={order:o,revenue:0,gross:0,discount:0,cost:0,units:0,lines:0,late:!!o[2]&&!!o[3]&&o[3]>o[2]};selected.set(id,v)}
  v.revenue+=revenue/100;v.gross+=gross/100;v.discount+=discAmount/100;v.cost+=cost/100;v.units+=units;v.lines+=lines;
 }
 return selected;
}
export function calculate(raw:RawBI,filters:Filters){
 let selected=selectOrders(raw,{...filters,customer:''});
 const customerTotals=new Map<string,number>();for(const v of selected.values())customerTotals.set(v.order[4],(customerTotals.get(v.order[4])||0)+v.revenue);
 const customerRank=[...customerTotals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const customerTier=new Map(customerRank.map(([id],i)=>[id,`Tier ${Math.min(3,Math.floor(i*3/customerRank.length)+1)}`]));
 if(filters.segment!=='All')selected=new Map([...selected].filter(([,v])=>customerTier.get(v.order[4])===filters.segment));
 const riskCounts=new Map<string,{total:number;late:number}>();for(const v of selected.values()){if(!v.order[3]||!v.order[2])continue;const r=riskCounts.get(v.order[4])||{total:0,late:0};r.total++;if(v.late)r.late++;riskCounts.set(v.order[4],r)}
 const riskCustomers=new Set([...riskCounts].filter(([,r])=>filters.riskTier==='All'||(filters.riskTier==='Higher (>22%)'?r.late/r.total>.22:r.late/r.total<=.22)).map(([id])=>id));
 if(filters.riskTier!=='All')selected=new Map([...selected].filter(([,v])=>riskCustomers.has(v.order[4])));
 if(filters.customer)selected=new Map([...selected].filter(([,v])=>v.order[4]===filters.customer));
 const categories=new Map<string,Group>(),countries=new Map<string,Group>(),years=new Map<string,Group>(),months=new Map<string,Group>(),carriers=new Map<string,Group>(),customers=new Map<string,Group>();
 const categoryYearly=new Map<string,Record<string,string|number>>();
 const scatterGroups=new Map<string,{name:string;year:string;gross:number;discount:number;units:number;revenue:number}>();
 const group=(map:Map<string,Group>,name:string)=>{let v=map.get(name);if(!v){v=makeGroup(name);map.set(name,v)}return v};
 for(const v of selected.values()){
  const o=v.order;
  for(const [map,name] of [[countries,o[6]],[years,o[1].slice(0,4)],[months,o[1].slice(0,7)],[carriers,o[7]],[customers,o[4]]] as [Map<string,Group>,string][]){
   const a=group(map,name);a.revenue+=v.revenue;a.gross+=v.gross;a.discount+=v.discount;a.cost+=v.cost;a.units+=v.units;a.lines+=v.lines;a.days+=o[8]??0;a.ids.add(o[0]);if(o[2]&&o[3])a.shippedIds.add(o[0]);a.customerIds.add(o[4]);if(v.late)a.lateIds.add(o[0]);
  }
 }
 for(const [id,cat,discount,revenue,gross,units,lines,discAmount,cost] of raw.facts){
  const v=selected.get(id);if(!v||(filters.category!=='All'&&raw.categories[cat]!==filters.category)||(filters.discount!=='All'&&String(discount)!==filters.discount))continue;
  const name=raw.categories[cat],a=group(categories,name);a.revenue+=revenue/100;a.gross+=gross/100;a.discount+=discAmount/100;a.cost+=cost/100;a.units+=units;a.lines+=lines;a.ids.add(id);if(v.order[2]&&v.order[3])a.shippedIds.add(id);if(v.late)a.lateIds.add(id);
  const year=v.order[1].slice(0,4),key=`${name}|${year}`,scatter=scatterGroups.get(key)||{name,year,gross:0,discount:0,units:0,revenue:0};scatter.gross+=gross/100;scatter.discount+=discAmount/100;scatter.units+=units;scatter.revenue+=revenue/100;scatterGroups.set(key,scatter);
  const annual=categoryYearly.get(year)||{name:year};annual[name]=Number(annual[name]||0)+revenue/100;categoryYearly.set(year,annual);
 }
 const values=(map:Map<string,Group>)=>[...map.values()].map(x=>({...x,orders:x.ids.size,shipped:x.shippedIds.size,late:x.lateIds.size,rate:x.shippedIds.size?x.lateIds.size/x.shippedIds.size:0,avgDays:x.shippedIds.size?x.days/x.shippedIds.size:0,activeCustomers:x.customerIds.size,margin:x.revenue?(x.revenue-x.cost)/x.revenue:0}));
 const total=[...selected.values()],revenue=total.reduce((s,x)=>s+x.revenue,0),gross=total.reduce((s,x)=>s+x.gross,0),discount=total.reduce((s,x)=>s+x.discount,0),cost=total.reduce((s,x)=>s+x.cost,0),late=total.filter(x=>x.late).length;
 const delivered=total.filter(v=>v.order[3]&&v.order[10]&&v.order[10]>=v.order[3]);
 const avgTransit=delivered.length?delivered.reduce((s,v)=>s+(Date.parse(v.order[10])-Date.parse(v.order[3]))/86400000,0)/delivered.length:null;
 const avgDispatchForDelivered=delivered.length?delivered.reduce((s,v)=>s+(v.order[8]??0),0)/delivered.length:null;
 const customerData=values(customers).map(x=>{const o=selected.get([...x.ids][0])!.order;return {...x,customer:o[5],country:o[6],tier:customerTier.get(x.name)||'—'}}).sort((a,b)=>b.revenue-a.revenue);
 const tiers=['Tier 1','Tier 2','Tier 3'].map(name=>({name,revenue:customerData.filter(c=>c.tier===name).reduce((s,c)=>s+c.revenue,0),customers:customerData.filter(c=>c.tier===name).length}));
 const bounds=[0,.10,.20,.25,.30,.40,1.001],labels=['<10%','10–20%','20–25%','25–30%','30–40%','40%+'];
 const hist=labels.map((name,i)=>({name,count:customerData.filter(c=>c.shipped>0&&c.rate>=bounds[i]&&c.rate<bounds[i+1]).length}));
 const frequency=[{name:'1',count:0},{name:'2–5',count:0},{name:'6–10',count:0},{name:'11–25',count:0},{name:'26+',count:0}];customerData.forEach(c=>frequency[c.orders===1?0:c.orders<=5?1:c.orders<=10?2:c.orders<=25?3:4].count++);
 const firstYear=new Map<string,string>();for(const o of raw.orders){const y=o[1].slice(0,4),old=firstYear.get(o[4]);if(!old||y<old)firstYear.set(o[4],y)}
 const cohortCells=new Map<string,Set<string>>();for(const v of total){const cohort=firstYear.get(v.order[4])!,year=v.order[1].slice(0,4),key=`${cohort}|${year}`;if(!cohortCells.has(key))cohortCells.set(key,new Set());cohortCells.get(key)!.add(v.order[4])}
 const cohortYears=[...new Set(total.map(v=>v.order[1].slice(0,4)))].sort(),cohortGroups=[...new Set([...cohortCells.keys()].map(k=>k.split('|')[0]))].sort();
 const cohorts=cohortGroups.map(cohort=>({cohort,counts:cohortYears.map(year=>cohortCells.get(`${cohort}|${year}`)?.size||0)}));
 let retention:number|null=null;
 if(filters.year!=='All'&&Number(filters.year)>Math.min(...raw.orders.map(o=>Number(o[1].slice(0,4))))){
  const previous=selectOrders(raw,{...filters,segment:'All'},String(Number(filters.year)-1));
  const priorCustomers=new Set([...previous.values()].map(v=>v.order[4]).filter(id=>(filters.segment==='All'||customerTier.get(id)===filters.segment)&&(filters.riskTier==='All'||riskCustomers.has(id)))),currentCustomers=new Set(customerData.map(c=>c.name));
  if(priorCustomers.size)retention=[...priorCustomers].filter(id=>currentCustomers.has(id)).length/priorCustomers.size;
 }
 const shipped=total.filter(x=>!!x.order[2]&&!!x.order[3]);
 return {selected,revenue,gross,discount,cost,units:total.reduce((s,x)=>s+x.units,0),lineCount:total.reduce((s,x)=>s+x.lines,0),orderCount:total.length,shippedCount:shipped.length,late,lateRate:shipped.length?late/shipped.length:0,statusMismatch:shipped.filter(x=>(x.order[9]==='Late')!==x.late).length,avgDays:shipped.length?shipped.reduce((s,x)=>s+(x.order[8]??0),0)/shipped.length:0,avgTransit,avgDispatchForDelivered,deliveredCount:delivered.length,category:values(categories).sort((a,b)=>b.revenue-a.revenue),country:values(countries).sort((a,b)=>b.revenue-a.revenue),year:values(years).sort((a,b)=>a.name.localeCompare(b.name)),month:values(months).sort((a,b)=>a.name.localeCompare(b.name)),carrier:values(carriers).sort((a,b)=>a.name.localeCompare(b.name)),customers:customerData,tiers,hist,frequency,cohortYears,cohorts,discountPoints:[...scatterGroups.values()].map(x=>({...x,discount:x.gross?x.discount/x.gross:0})),categoryYearly:[...categoryYearly.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name))),retention};
}
