# Data model
`DimCustomer 1—* FactOrders`, `DimShipper 1—* FactOrders`, `DimDate 1—* FactOrders`; `FactOrders 1—* FactSales`; `DimProduct 1—* FactSales`; `DimCategory 1—* DimProduct`. The dashboard uses pre-aggregated year/country/category values and cannot provide arbitrary product-customer cross-filtering; its visible filters accurately apply within that aggregate grain.
