-- Compare computed outputs with resume targets; never overwrite actual values.
SELECT COUNT(*) order_lines,COUNT(DISTINCT OrderID) orders,SUM(Revenue) revenue FROM FactSales;
