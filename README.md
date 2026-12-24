# Northwind Traders Sales Performance Analysis

[View the interactive dashboard](https://northwind-sales-performance-analysi.vercel.app/)

![Executive Summary dashboard](docs/screenshots/executive-summary.png)

## 🌟 Highlights

- Explore sales, products, customers and fulfillment across five interactive pages.
- Filter results, review KPI trends and navigate from the map or action watchlist.
- Search order lines, export filtered data and review KPI definitions and quality checks.

## ℹ️ Overview

This BI project analyzes 631,400 order lines and 16,400 orders across 93 customers and 21 countries from 2012–2023. The Northwind-style dataset is **synthetic** and does not represent real business performance.

## 🛠️ Skills Showcased

- **SQL & modeling:** SQLite fact tables and derived dimensions.
- **Data preparation & validation:** Python generation and reconciliation checks.
- **Visualization & analysis:** KPI trends, maps, customer and fulfillment insights.
- **Interactive reporting:** filters, detail navigation and CSV export.
- **Power BI concepts:** DAX-style measure examples; the dashboard is a web application, not a PBIX report.

## 🚀 Usage

1. Open the [live dashboard](https://northwind-sales-performance-analysi.vercel.app/).
2. Start with **Executive Summary** to review headline KPIs, yearly trends and priority exceptions.
3. Use the filters or select a country on the map to focus the analysis.
4. Explore **Sales & Products**, **Fulfillment & Logistics** and **Customer Insights** for a deeper view.
5. Open **Data Model & Details** to inspect the model, search order lines, review measure definitions or export filtered rows.

## 📊 Dashboard Structure

### Executive Summary

An executive view of revenue, orders, average order value, market reach and late dispatch, with annual trends, category comparisons, a country map and an action watchlist.

### Sales & Products

Compare category revenue and markets, inspect yearly category trends, and explore the relationship between weighted discounts, volume and modeled margin.

![Sales and Products dashboard](docs/screenshots/sales-products.png)

### Fulfillment & Logistics

Analyze carrier dispatch performance, simulated order-to-delivery timing, late dispatch by country and the distribution of dispatch delays.

![Fulfillment and Logistics dashboard](docs/screenshots/fulfillment-logistics.png)

### Customer Insights

Explore customer revenue tiers, leading accounts, cohort activity, late-dispatch exposure and an illustrative VIP watchlist.

![Customer Insights dashboard](docs/screenshots/customer-insights.png)

### Data Model & Details

Inspect the physical SQLite relationship and proposed dimensions, search and export order lines, and review the KPI dictionary and snapshot-wide data-quality checks. An order ID can appear on multiple rows because each row represents one order line.

![Data Model and Details dashboard](docs/screenshots/data-model-details.png)

## 📌 Data Definitions & Limitations

- **Revenue:** sum of stored line revenue after discount. **Average order value:** revenue divided by distinct orders.
- **Late dispatch:** shipped date after required date; it is a dispatch proxy, not verified delivery lateness or a contractual SLA breach.
- **Margin:** revenue less simulated product costs, divided by revenue; it is not actual profitability.
- **Warehouse processing:** separate picking and packing timestamps are unavailable. Delivery dates and transit times are simulated.
- **Customer tiers:** ranked by selected revenue; the VIP watchlist uses illustrative review thresholds. Retention requires a selected year.
- **Source:** the [Microsoft Northwind sample schema](https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs) inspired the structure. Records are generated, not an upstream extract; map boundaries come from [Natural Earth](https://www.naturalearthdata.com/).

These simulated results should not be used to infer real operational performance, causation or customer behavior.

## 👤 Author

**Dac Kha Nguyen**

An individual portfolio project focused on business intelligence, data modeling and interactive dashboard design.
