# Methodology
## Data source and disclosure
The public Microsoft Northwind sample database is the structural inspiration. This project generates a **Synthetic Extended Northwind Dataset**, not historical Northwind records. No claim is made that the simulated patterns occurred in the real business. Seed: `20261221`. Its public sample source is https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs . Verify license terms at source before redistributing source extracts.

## Assumptions
93 customers, 21 countries, 3 carriers, 87 products, 12 years and 16,400 orders are generated. A seeded weighted assignment produces unequal order counts across years. Category-specific growth and seasonal factors vary unit quantities over time; category/year discount profiles span approximately 0–25%. Each line receives a synthetic unit cost based on its price and category. Margin uses those modeled costs and is not actual profitability. A separately seeded scenario varies customer dispatch risks and adjusts synthetic shipped dates to achieve approximately 30% late dispatch for Federal Shipping and 19% for Speedy Express. Status flags match those dates. Simulated delivery dates are assigned four or five days after dispatch, with an overall mean of exactly 4.5 days. These targets were requested for the scenario and must not be presented as observed results.

Customers are assigned simulated first-active years from 2012 through 2017. Orders are allocated only after the customer's assigned first-active year, creating multiple cohorts for the cohort visualization. The year used in the chart is calculated from the customer's first generated order, not hardcoded chart values.

## Model
FactSales grain is one order-product line. FactOrders grain is one order. Dimensions are Date, Product, Category, Customer, Shipper, and Employee. Relationship direction is dimension (1) to fact (many). Order measures use FactOrders or distinct OrderID.

## Limitations
No actual cost, actual delivery confirmation, returns, inventory, or warehouse event timestamps exist. Unit costs, margins, delivered dates and transit times are synthetic. Late dispatch is not delivery lateness; differences between carriers and customers in this calibrated simulation do not establish an internal cause.

## Geographic visualization
The web choropleth uses country boundaries from World Atlas (Natural Earth-derived). Country color encodes generated revenue; it is a visual aid rather than a precise point-location dataset.
