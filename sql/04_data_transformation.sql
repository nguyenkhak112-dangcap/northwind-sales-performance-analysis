-- Revenue is net sales, not profit.
UPDATE FactSales SET Revenue=ROUND(Quantity*UnitPrice*(1-Discount),2);
