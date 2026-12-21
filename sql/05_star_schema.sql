-- Dimensions join one-to-many to FactSales. Do not sum order metrics after joining lines.
CREATE TABLE DimDate AS SELECT DISTINCT OrderDateKey AS DateKey FROM FactOrders;
