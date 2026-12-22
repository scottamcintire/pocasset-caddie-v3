# Hole 8 — automated check (2026-12-22)

Result: **OK to continue (flags need review)** · 11 pass · 3 flag · 0 stop

| Level | Check | Detail |
|---|---|---|
| PASS | required class: hole |  |
| PASS | required class: green |  |
| PASS | required class: tee |  |
| PASS | required class: fairway |  |
| PASS | layer source: terrain | lidar (flown 20 Mar - 24 Apr 2021 (leaf-off)); hole area must lie inside the locked grid (tools/terrain.py grid stops if not) |
| FLAG | layer source: trees | illustrative woods from imagery canopy (not surveyed trees); label as illustrative; hole area must lie inside the locked grid (tools/terrain.py grid stops if not) |
| FLAG | tee sets without a mapped tee | White, Bronze, Silver |
| PASS | green area | 437 m² |
| PASS | centerline ends on the green |  |
| PASS | tee H08-TE-01 vs scorecard | 397 yd → Gold |
| PASS | tee H08-TE-02 vs scorecard | 384 yd → Blue, Green |
| PASS | tee H08-TE-03 vs scorecard | 372 yd → Green |
| FLAG | features awaiting verification | 12 of 13 |
| PASS | approved green asset recorded | Pocasset_AI_Master/03_greens/hole_08/approved/ |

## Distances from mapped tees (unverified data; for review)

| Tee | Feature | Yards |
|---|---|---|
| H08-TE-01 | green F/C/B (production method) | 362 / 377 / 390 |
| H08-TE-01 | H08-BK-01 (L) | reach 119 · carry 122  (line through hazard) |
| H08-TE-01 | H08-BK-02 (L) | reach 209 · carry 232  (line through hazard) |
| H08-TE-01 | H08-WA-01 (across) | reach 62 · carry 69  (along playing line from the tee) |
| H08-TE-02 | green F/C/B (production method) | 349 / 364 / 377 |
| H08-TE-02 | H08-BK-01 (L) | reach 106 · carry 109  (line through hazard) |
| H08-TE-02 | H08-BK-02 (L) | reach 195 · carry 219  (line through hazard) |
| H08-TE-02 | H08-WA-01 (across) | reach 39 · carry 67  (along playing line from the tee) |
| H08-TE-03 | green F/C/B (production method) | 338 / 352 / 365 |
| H08-TE-03 | H08-BK-01 (L) | reach 116 · carry 120  (line through hazard) |
| H08-TE-03 | H08-BK-02 (L) | reach 183 · carry 207  (line through hazard) |
| H08-TE-03 | H08-WA-01 (across) | reach 31 · carry 50  (along playing line from the tee) |
