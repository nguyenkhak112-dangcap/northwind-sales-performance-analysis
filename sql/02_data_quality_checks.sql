-- Business purpose: block invalid records before reporting.
SELECT COUNT(*) AS duplicate_orders FROM (SELECT OrderID FROM FactOrders GROUP BY 1 HAVING COUNT(*)>1);
SELECT COUNT(*) AS invalid_lines FROM FactSales WHERE Quantity<=0 OR Discount NOT BETWEEN 0 AND 1;
