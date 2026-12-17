---
tags: [decision, ranking]
---

# "Highest rated" uses a weighted score

**Problem:** sort by plain average and a car with a single 5★ review beats one with twenty
4.5★ reviews.

**Decision:** rank by `rating_score = (rating_avg × rating_count + 6) / (rating_count + 2)`.
In words: every model-year is treated as if it started with **two extra 3★ ratings**. With
few real ratings the score stays near 3; with many, it approaches the real average.

| Ratings     | Plain average | Score |
| ----------- | ------------- | ----- |
| one 5★      | 5.00          | 3.67  |
| two 5★      | 5.00          | 4.00  |
| twenty 4.5★ | 4.50          | 4.36  |

This is a simple "Bayesian average". `rating_score` is a _generated column_: Postgres
computes and stores it automatically, and it has an index, so sorting by it is fast.
The home page also only shows model-years with at least 2 ratings.
