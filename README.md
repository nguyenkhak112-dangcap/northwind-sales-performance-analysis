# Northwind Traders Sales Performance Analysis

An end-to-end BI portfolio project by **Dac Kha Nguyen**. It uses a reproducible **Synthetic Extended Northwind Dataset**: an open Northwind-style schema extended with a fixed seed. It is not historical Northwind company data.

## Verified results
|Metric|Calculated|
|---|---:|
|Net sales revenue|$452.9M|
|Order lines|616,000|
|Orders|16,000|
|Customers / countries / carriers|93 / 21 / 3|
|Late dispatch rate|22.8%|
|Beverages revenue share|17.1%|

The resume’s $448M, 16K+, 20.6% category share, and 23% values must be treated as targets, not assertions. Run the pipeline for exact figures. The current strict 16K+ statement does not pass because the generator produces exactly 16,000 orders.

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
The live dashboard has dedicated Executive, Sales, Product, Customer, Geographic, Shipping, Recommendations, and Methodology views. It supports Year/Country/Category filtering, reset, product search, CSV export, and a responsive mobile navigation drawer. Geographic Analysis uses a country-boundary choropleth based on the World Atlas/Natural Earth dataset, with generated revenue encoded by color.

Live URL: https://northwind-sales-performance-analysi.vercel.app/

## Run locally
Node.js is installed, but this environment did not have npm available on PATH during build verification. Install Node.js LTS (which includes npm), reopen the terminal, then run:

```powershell
npm install
python scripts/generate_data.py
python tests/validate_data.py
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
Revenue is `Quantity × UnitPrice × (1 − Discount)`. Orders are distinct order IDs. Average order value is revenue/orders. Late dispatch is shipped date later than required date, among shipped orders only. It does not measure final customer delivery.

## Source and license
The public Microsoft Northwind sample schema is the structural inspiration: https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs. This repository distributes generated data rather than an upstream extract. Review the upstream license before reusing any source assets.

## Data limitations
The data has simulated prices, demand, timing, and relationships. It cannot support claims about Northwind’s real operations, profitability, causality, customer behavior, inventory, returns, or delivery performance.

## QA
`tests/validate_data.py` validates identifiers, dates, quantities, discounts, revenue and reconciliation. Playwright checks sidebar navigation, product search and filter reset. Install the test browser once with `npx playwright install chromium` before running the UI suite.
