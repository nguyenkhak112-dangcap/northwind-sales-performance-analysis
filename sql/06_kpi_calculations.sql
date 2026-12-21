-- Order KPIs use DISTINCT OrderID to prevent line duplication.
SELECT SUM(Revenue) total_revenue,COUNT(DISTINCT OrderID) total_orders,SUM(Revenue)/COUNT(DISTINCT OrderID) average_order_value FROM FactSales;
