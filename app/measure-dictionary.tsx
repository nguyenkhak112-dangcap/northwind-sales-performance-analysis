'use client';

// Examples describe the published calculations; they are not measures installed
// in a Power BI model. Adapt table names and relationships before importing.
const measures:[string,string,string][]=[
 ['Revenue','Sum of selected line revenue after discount.','SUM(FactSales[revenue])'],
 ['Gross Sales','Line value before discount.','SUMX(FactSales, FactSales[quantity] * FactSales[unit_price])'],
 ['Discount Amount','Sum of modeled line discounts (rounded in published aggregates).','SUMX(FactSales, FactSales[quantity] * FactSales[unit_price] * FactSales[discount])'],
 ['Weighted Discount Rate','Discount amount divided by gross sales.','DIVIDE([Discount Amount], [Gross Sales])'],
 ['Total Orders','Distinct order IDs with selected lines.','DISTINCTCOUNT(FactSales[order_id])'],
 ['Order Lines','Selected line-item count.','COUNTROWS(FactSales)'],
 ['Units','Sum of selected quantities.','SUM(FactSales[quantity])'],
 ['Average Order Value','Revenue per distinct selected order.','DIVIDE([Revenue], [Total Orders])'],
 ['Simulated Cost','Synthetic unit cost multiplied by quantity.','SUMX(FactSales, FactSales[unit_cost] * FactSales[quantity])'],
 ['Modeled Gross Profit','Revenue less simulated product cost.','[Revenue] - [Simulated Cost]'],
 ['Modeled Gross Margin','Modeled gross profit as a share of revenue.','DIVIDE([Modeled Gross Profit], [Revenue])'],
 ['Eligible Shipped Orders','Distinct selected orders with dispatch and required dates.','COUNTROWS(FILTER(SelectedOrders, NOT ISBLANK([shipped_date]) && NOT ISBLANK([required_date])))'],
 ['Late Dispatch Orders','Eligible orders dispatched after the required date.','COUNTROWS(FILTER(SelectedOrders, [shipped_date] > [required_date] && NOT ISBLANK([shipped_date]) && NOT ISBLANK([required_date])))'],
 ['On-Time Dispatch Orders','Eligible shipped orders excluding late orders.','[Eligible Shipped Orders] - [Late Dispatch Orders]'],
 ['Late Dispatch Rate','Late orders divided by eligible shipped orders; pending orders excluded.','DIVIDE([Late Dispatch Orders], [Eligible Shipped Orders])'],
 ['Average Order-to-Dispatch','Average days from order date to dispatch for eligible shipped orders.','AVERAGEX(FILTER(SelectedOrders, NOT ISBLANK([shipped_date])), DATEDIFF([order_date], [shipped_date], DAY))'],
 ['Average Transit Time','Average dispatch-to-delivery days for delivered orders; simulated.','AVERAGEX(FILTER(SelectedOrders, NOT ISBLANK([delivered_date])), DATEDIFF([shipped_date], [delivered_date], DAY))'],
 ['Average Lead Time','Average order-to-delivery days for delivered orders; simulated.','AVERAGEX(FILTER(SelectedOrders, NOT ISBLANK([delivered_date])), DATEDIFF([order_date], [delivered_date], DAY))'],
 ['Active Customers','Distinct customers with selected orders.','COUNTROWS(SUMMARIZE(SelectedOrders, [customer_id]))'],
 ['Revenue per Customer','Selected revenue divided by active customers.','DIVIDE([Revenue], [Active Customers])'],
 ['Orders per Customer','Distinct orders divided by active customers.','DIVIDE([Total Orders], [Active Customers])'],
 ['Market Reach','Distinct countries represented in selected orders.','COUNTROWS(SUMMARIZE(SelectedOrders, [country]))'],
 ['Customer Retention','Customers active in both selected and preceding year / customers active in preceding year.','DIVIDE(COUNTROWS(INTERSECT(CurrentCustomers, PriorCustomers)), COUNTROWS(PriorCustomers))'],
];

export default function MeasureDictionary(){return <section className="bi-panel"><div className="bi-panel-heading"><h2>Measure &amp; KPI Dictionary</h2><span>{measures.length} definitions</span></div><p className="bi-note">DAX patterns for a Power BI model. SelectedOrders means distinct selected orders after applying the sales-line filters; CurrentCustomers and PriorCustomers are filtered customer sets. These are examples, not installed measures.</p><div className="bi-table-wrap bi-dictionary"><table className="bi-table"><thead><tr><th>Measure</th><th>Definition</th><th>DAX / calculation</th></tr></thead><tbody>{measures.map(([name,definition,formula])=><tr key={name}><td><b>{name}</b></td><td>{definition}</td><td><code>{formula}</code></td></tr>)}</tbody></table></div></section>}
