# Data validation report

Run `python tests/validate_data.py` and `python tests/validate_bi_data.py` after generating the data. The checks reconcile the website assets to the local SQLite facts, check chronology and dispatch status, and verify the scenario targets.

| Metric | Calculated synthetic value |
|---|---:|
| Order lines | 631,400 |
| Orders | 16,400 |
| Stored line revenue | $435,727,546.32 |
| Customers / countries / carriers | 93 / 21 / 3 |
| Late dispatch | 4,313 orders (26.3%) |
| Federal Shipping late dispatch | 1,622 / 5,408 (30.0%) |
| Speedy Express late dispatch | 1,047 / 5,511 (19.0%) |
| Mean simulated transit | 4.5 days |

The category trends, discount distribution, unit costs, customer risk variation, carrier rates and delivery durations were deliberately engineered as synthetic scenario assumptions. They are not evidence of real-world performance.
