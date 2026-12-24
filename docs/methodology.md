# Methodology
## Data source and disclosure
The public Microsoft Northwind sample database is the structural inspiration. This project generates a **Synthetic Extended Northwind Dataset**, not historical Northwind records. No claim is made that the simulated patterns occurred in the real business. Seed: `20261221`. Its public sample source is https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs . Verify license terms at source before redistributing source extracts.

## Assumptions
93 customers, 21 countries, 3 carriers, 87 products, 12 years and 16,400 orders are generated. Month weights create seasonality; category selection weights Beverages at 20.6%. Each order has 38–39 simulated lines. A separate seeded scenario step deliberately adjusts synthetic shipped dates to achieve approximately 30% late dispatch for Federal Shipping and 19% for Speedy Express, and reconciles status flags to those dates. Simulated delivery dates are assigned four or five days after dispatch, with an overall mean of exactly 4.5 days. These targets were requested for the scenario and must not be presented as observed results.

## Model
FactSales grain is one order-product line. FactOrders grain is one order. Dimensions are Date, Product, Category, Customer, Shipper, and Employee. Relationship direction is dimension (1) to fact (many). Order measures use FactOrders or distinct OrderID.

## Limitations
No actual cost, actual delivery confirmation, returns, inventory, or warehouse event timestamps exist. Delivered dates and transit times are synthetic. Late dispatch is not delivery lateness; differences between carriers in this calibrated simulation do not establish an internal cause.

## Geographic visualization
The web choropleth uses country boundaries from World Atlas (Natural Earth-derived). Country color encodes generated revenue; it is a visual aid rather than a precise point-location dataset.
