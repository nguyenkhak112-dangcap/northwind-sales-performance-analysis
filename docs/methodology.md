# Methodology
## Data source and disclosure
The public Microsoft Northwind sample database is the structural inspiration. This project generates a **Synthetic Extended Northwind Dataset**, not historical Northwind records. No claim is made that the simulated patterns occurred in the real business. Seed: `20261221`. Its public sample source is https://github.com/microsoft/sql-server-samples/tree/master/samples/databases/northwind-pubs . Verify license terms at source before redistributing source extracts.

## Assumptions
93 customers, 21 countries, 3 carriers, 87 products, 12 years and approximately 16K orders are generated. Month weights create plausible seasonality; category selection weights Beverages at 20.6%. Each order has 38-39 simulated lines. Required and shipped dates are generated independently subject to valid chronology. Late dispatch probability is 23%.

## Model
FactSales grain is one order-product line. FactOrders grain is one order. Dimensions are Date, Product, Category, Customer, Shipper, and Employee. Relationship direction is dimension (1) to fact (many). Order measures use FactOrders or distinct OrderID.

## Limitations
No cost, delivery confirmation, returns, inventory, or operational event timestamps exist. Late dispatch is not delivery lateness; association across carriers does not establish an internal cause.

## Geographic visualization
The web choropleth uses country boundaries from World Atlas (Natural Earth-derived). Country color encodes generated revenue; small dark markers are approximate country centroids. It is a visual aid, not a precise point-location dataset.
