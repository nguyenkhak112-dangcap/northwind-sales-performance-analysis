SELECT CustomerID,SUM(Revenue) revenue,RANK() OVER(ORDER BY SUM(Revenue) DESC) revenue_rank FROM FactSales GROUP BY 1;
