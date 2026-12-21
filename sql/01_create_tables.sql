-- Relational staging and star-schema DDL. FactSales grain: one order line; FactOrders grain: one order.
CREATE TABLE FactOrders (OrderID INTEGER PRIMARY KEY, CustomerID TEXT, ShipperID TEXT, OrderDateKey DATE, RequiredDate DATE, ShippedDate DATE, ShippingDays INTEGER, ShipmentStatus TEXT);
CREATE TABLE FactSales (OrderID INTEGER, ProductID TEXT, CustomerID TEXT, ShipperID TEXT, OrderDateKey DATE, Quantity INTEGER, UnitPrice DECIMAL(12,2), Discount DECIMAL(5,4), Revenue DECIMAL(14,2));
