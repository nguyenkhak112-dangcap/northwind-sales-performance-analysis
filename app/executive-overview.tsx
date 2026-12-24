'use client';

import {Line,LineChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {calculate,money,number,pct} from '../lib/bi';

type View=ReturnType<typeof calculate>;
type Point={year:string;value:number|null};
type Metric={label:string;value:string;detail:string;points:Point[];format:(n:number)=>string;risk?:boolean};

function Trend({label,points,format}:{label:string;points:Point[];format:(n:number)=>string}){
 const rows=points.filter((p):p is {year:string;value:number}=>p.value!==null&&Number.isFinite(p.value));
 if(!rows.length)return <div className="bi-kpi-trend-empty">No yearly data</div>;
 const low=Math.min(...rows.map(p=>p.value)),high=Math.max(...rows.map(p=>p.value));
 const padding=high===low?Math.max(Math.abs(high)*.05,.01):(high-low)*.12;
 return <div className="bi-kpi-trend" role="img" aria-label={`${label} yearly trend, ${rows[0].year} to ${rows[rows.length-1].year}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={rows} margin={{top:5,right:5,bottom:5,left:5}}><XAxis dataKey="year" hide/><YAxis hide domain={[low-padding,high+padding]}/><Tooltip content={({active,payload}:any)=>{const p=payload?.[0]?.payload;return active&&p?<div className="bi-chart-tooltip">{p.year}<br/><b>{format(p.value)}</b></div>:null}}/><Line dataKey="value" type="monotone" stroke="#9ba9b6" strokeWidth={2} dot={rows.length===1?{r:3}:false} activeDot={{r:3,fill:'#1c5278'}} isAnimationActive={false}/></LineChart></ResponsiveContainer></div>;
}

export function ExecutiveKpis({view,trend,selectedYear}:{view:View;trend:View;selectedYear:string}){
 const years=trend.year.filter(y=>selectedYear==='All'||y.name<=selectedYear);
 const points=(fn:(y:View['year'][number])=>number|null)=>years.map(y=>({year:y.name,value:fn(y)}));
 const metrics:Metric[]=[
  {label:'Total Revenue',value:money(view.revenue),detail:`${number(view.lineCount)} order lines`,points:points(y=>y.revenue),format:money},
  {label:'Total Orders',value:number(view.orderCount),detail:'Distinct orders',points:points(y=>y.orders),format:number},
  {label:'Average Order Value',value:view.orderCount?money(view.revenue/view.orderCount):'—',detail:'Revenue per selected order',points:points(y=>y.orders?y.revenue/y.orders:null),format:money},
  {label:'Global Reach',value:`${view.country.length} countries`,detail:`${number(view.customers.length)} active customers`,points:points(y=>y.activeCountries),format:n=>`${number(n)} countries`},
  {label:'Late Dispatch Rate',value:view.shippedCount?pct(view.lateRate):'—',detail:`${number(view.late)} orders dispatched late`,points:points(y=>y.shipped?y.rate:null),format:n=>pct(n),risk:true},
 ];
 return <div className="bi-kpis five">{metrics.map(m=><article key={m.label} className={'bi-kpi bi-kpi-with-trend'+(m.risk?' risk':'')}><span>{m.label}</span><div className="bi-kpi-metric"><strong className={m.label==='Global Reach'?'bi-kpi-reach-value':undefined}>{m.value}</strong><Trend label={m.label} points={m.points} format={m.format}/></div><small>{m.detail}</small></article>)}</div>;
}

export function ActionWatchlist({view,navigate}:{view:View;navigate:(page:'Fulfillment & Logistics'|'Sales & Products'|'Business Insights')=>void}){
 const carrier=(name:string)=>{const c=view.carrier.find(c=>c.name===name);return c&&c.shipped?pct(c.rate):'—'};
 const market=view.country[0],beverages=view.category.find(c=>c.name==='Beverages');
 const categoryRevenue=(name:string)=>{const c=view.category.find(c=>c.name===name);return c?money(c.revenue):'—'};
 const maxRate=Math.max(0,...view.carrier.filter(c=>c.shipped).map(c=>c.rate));
 const marketShare=market&&view.revenue?market.revenue/view.revenue:null,beverageShare=beverages&&view.revenue?beverages.revenue/view.revenue:null;
 const rows=[
  {title:'Carrier dispatch risk',priority:maxRate>.22?'HIGH':'MEDIUM',description:`Federal Shipping ${carrier('Federal Shipping')} · United Package ${carrier('United Package')} · Speedy Express ${carrier('Speedy Express')} late`,action:'Review carrier SLA and warehouse handoff.',link:'View Fulfillment',page:'Fulfillment & Logistics' as const},
  {title:'Top market concentration',priority:marketShare!==null&&marketShare>.20?'HIGH':'MEDIUM',description:market?`${market.name} · ${money(market.revenue)} · ${pct(marketShare)} of revenue`:'No market data for this selection.',action:'Monitor sales in leading markets.',link:'View Sales & Products',page:'Sales & Products' as const},
  {title:'Beverages dependency',priority:beverageShare!==null&&beverageShare>.20?'HIGH':'MEDIUM',description:`Beverages ${pct(beverageShare)} of revenue · Dairy Products ${categoryRevenue('Dairy Products')} · Confections ${categoryRevenue('Confections')}`,action:'Evaluate cross-sell opportunities.',link:'View Business Insights',page:'Business Insights' as const},
 ];
 return <section className="bi-panel bi-action-watchlist"><div className="bi-panel-heading"><h2>Top Priority Exceptions / Action Watchlist</h2></div><div className="bi-actions">{rows.map(row=><article key={row.title} className="bi-action-row"><div className="bi-action-top"><b>{row.title}</b><span className={'bi-priority '+(row.priority==='HIGH'?'high':'review')}>{row.priority}</span></div><p>{row.description}</p><small>{row.action}</small><button onClick={()=>navigate(row.page)}>{row.link} →</button></article>)}</div></section>;
}
