WITH annual AS (SELECT EXTRACT(YEAR FROM OrderDateKey) yr,SUM(Revenue) revenue FROM FactSales GROUP BY 1) SELECT yr,revenue,LAG(revenue) OVER(ORDER BY yr) previous_year_revenue FROM annual;
