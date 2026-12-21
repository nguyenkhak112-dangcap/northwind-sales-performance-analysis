# Data validation report
Run `python tests/validate_data.py` after generating the data. Checks cover order key uniqueness, positive quantities, discount range, date chronology, positive revenue, and reconciliation with `kpi_summary.json`.

|Resume target|Actual calculated value|Status|Explanation|
|---|---:|---|---|
|609K+ lines|616,000|Pass|Synthetic benchmark|
|16K+ orders|16,000|Fail (strictly not 16K+)|Use “16,000 orders”|
|$448M revenue|$452,899,497|Fail|Use $452.9M after reviewing generation|
|93 customers / 21 countries / 3 carriers|93 / 21 / 3|Pass|Generation parameters|
|20.6% Beverages / 23% late|17.05% Beverages / 22.79% late|Fail / informational|Use the calculated values; lateness is configured synthetic behavior|
