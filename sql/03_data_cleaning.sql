-- Normalize blanks and retain completed shipment logic; execute in a staging copy.
UPDATE FactOrders SET ShipmentStatus=CASE WHEN ShippedDate IS NULL THEN 'Unshipped' WHEN ShippedDate>RequiredDate THEN 'Late' ELSE 'On time' END;
