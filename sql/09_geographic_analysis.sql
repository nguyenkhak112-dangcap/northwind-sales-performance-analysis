-- LEFT JOIN preserves customers with no sales.
SELECT c.Country,SUM(f.Revenue) revenue,COUNT(DISTINCT f.OrderID) orders FROM DimCustomer c LEFT JOIN FactSales f USING(CustomerID) GROUP BY 1;
