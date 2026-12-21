# Interview guide
## 30-second introduction
I built a reproducible sales analytics portfolio using a fixed-seed synthetic extension of the Northwind relational model. It validates data in SQLite, models order and line grains separately, publishes pre-aggregated dashboard data, and documents limitations.

## 60-second explanation
The pipeline generates deterministic customers, products, orders and lines; loads order and sales facts into SQLite; validates integrity; and exports compact dashboard aggregates. I separated FactOrders from FactSales so order metrics are not multiplied by line joins. Revenue is net sales after discount and the late metric is late dispatch among shipped orders.

## Technical walkthrough
Generation is `scripts/generate_data.py`; SQL is organized in `sql/`; Python tests reconcile the database with JSON; the Next dashboard filters pre-aggregated year-country-category data. Power Query and DAX are provided for Power BI Desktop.

## Interview questions (practice)
1. Why a star schema? Simple, fast analytical joins. 2. What is fact grain? Orders vs lines. 3. How prevent double-counting? DISTINCT orders. 4. Define revenue? Net sales. 5. Why synthetic? Public samples are small. 6. How reproduce? Fixed seed. 7. Why SQLite? Portable local relational database. 8. How validate keys? uniqueness check. 9. Why exclude unshipped? no dispatch outcome. 10. Is late dispatch delivery? No. 11. Does correlation prove cause? No. 12. Why pre-aggregate? Browser performance. 13. Filter limitation? aggregate grain. 14. What DAX risk? context changes. 15. How model dates? dimension. 16. What data is missing? costs/returns/events. 17. How test revenue? reconciliation. 18. What would you add? delivery events. 19. Why window functions? YoY/ranking. 20. How deploy? Vercel after build.
