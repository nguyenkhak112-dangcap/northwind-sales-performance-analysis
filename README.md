# Northwind Traders Sales Performance Analysis

An end-to-end BI portfolio project by **Dac Kha Nguyen**. It uses a reproducible **Synthetic Extended Northwind Dataset**: an open Northwind-style schema extended with a fixed seed. It is not historical Northwind company data.

## Verified results
|Metric|Calculated|
|---|---:|
|Stored line revenue|$435.7M|
|Order lines|631,400|
|Orders|16,400|
|Customers / countries / carriers|93 / 21 / 3|
|Late dispatch rate, date-derived|26.3% (4,313 orders)|
|Synthetic transit time|4.5 days on average|

The design mockup and resume figures are not authoritative. Run the pipeline and validations for exact synthetic values.

## Architecture
```mermaid
flowchart LR
  A[Synthetic Northwind generator\nfixed seed] --> B[Python quality validation]
  B --> C[SQLite: FactOrders + FactSales]
  C --> D[Pre-aggregated dashboard JSON]
  D --> E[Next.js dashboard on Vercel]
  C --> F[Power BI import + DAX]
  E --> G[Business recommendations]
```

## Dashboard
The website has five views: Executive Summary, Sales & Products, Fulfillment & Logistics, Customer Insights, and Data Model & Details. Shared filters cover year, country, category, carrier, discount and dispatch status. Charts and the map support filtering or drill-through; the details view searches, paginates and exports filtered order lines. The choropleth uses Natural Earth country boundaries.

The synthetic SQLite database contains 631,400 lines across 16,400 orders. At the user's request, the scenario deliberately varies order counts by year, category growth, seasonality and discount profiles, calibrates carrier late-dispatch rates, and generates delivery dates with an overall 4.5-day mean transit time. It also adds modeled unit costs, so the margin chart is a simulation rather than actual profitability. Customer risk weights are intentionally varied to demonstrate the customer distribution. These are engineered assumptions, not measured performance or evidence of causation; revenue changed when the synthetic sales scenario was regenerated. Separate warehouse event timestamps are unavailable. Revenue tiers rank customers by selected revenue, and year-over-year retention requires a year selection. The detail file is loaded only when that page is opened.

Live URL: https://northwind-sales-performance-analysi.vercel.app/

## Run locally
Install Node.js LTS and Python, then run:

```powershell
npm install
python scripts/generate_data.py
python tests/validate_data.py
python tests/validate_bi_data.py
npm run dev
npm run build
npm start
npm run test:e2e
```

Open `http://localhost:3000`. Use `npm run generate:data` and `npm run validate:data` as shortcuts. Vercel can deploy this repository without secrets after the npm build passes.

## Project contents
- `scripts/`: deterministic generation and SQLite population
- `sql/`: documented SQL-analysis sequence
- `data/processed/`: dashboard aggregates and KPI output
- `powerbi/`: import query and DAX measures (no fake PBIX)
- `app/`: responsive dashboard with filters, reset, product search, and CSV export
- `docs/`: method, model, validation, Power BI setup, findings, and interview guide

## KPI definitions
Revenue is `Quantity × UnitPrice × (1 − Discount)`. Modeled product margin is `(revenue − quantity × simulated unit cost) / revenue`. Orders are distinct order IDs. Average order value is revenue/orders. Late dispatch is shipped date later than required date, among shipped orders only. It does not measure final customer delivery.

## Source and license
The public Microsoft Northwind sample schema is the structural inspiration: https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs. This repository distributes generated data rather than an upstream extract. Review the upstream license before reusing any source assets.

## Data limitations
The data has simulated prices, demand, timing, and relationships. It cannot support claims about Northwind’s real operations, profitability, causality, customer behavior, inventory, returns, or delivery performance.

## QA
`tests/validate_data.py` validates identifiers, dates, quantities, discounts, revenue and reconciliation. Playwright checks navigation, combined filter reconciliation, data limitations and detailed CSV export. Install the test browser once with `npx playwright install chromium` before running the UI suite.
