# V297 — arena preparation and weekly records

The approved white marble, burgundy and gold preparation layout now shares one implementation across team arena, Solo20 and Survival. Existing 3D characters, owned inventory, availability rules and battle-start tickets remain the source of truth. Six portraits, eight item tiles, touch/wheel paging, mirrored equipment slots and a centered laurel statistics icon replace the earlier preparation arrangement. Item inspection and removal remain available.

Weekly records are read from newly committed battle archives, separated by mode and gladiator. The table shows twenty rows, identities, matches, victories, defeats, kills, deaths, assists, K/D, K/D/A and average damage dealt/taken. Search, column sorting, historical weeks and Excel-compatible UTF-8 CSV export operate on real data. CSV cells that could execute formulas are escaped. Sorting the view does not change reward ranks.

Ranking is victories descending, then average damage descending. Exact equality shares the same rank and prize, using competition ranks (1,2,2,4). Zero deaths uses denominator one; missing telemetry remains unknown. Existing endless Survival has no victory result, so its weekly comparison falls through to average damage; no artificial champion mechanic was added.

Week boundary is Monday 00:01 Europe/Istanbul. A private trigger records post-activation receipts only. The private minute scheduler archives closed weeks and credits prizes transactionally, retaining permanent career records. A per-week/mode archive and unique award ledger prevent repeated credits; account lock contention rolls back for retry. No past weeks are paid retroactively. Gem variants follow the existing random stone-catalog reward convention.

| Rank | Diamonds | Sapphires | Emeralds | Rubies | Denarius |
|---|---:|---:|---:|---:|---:|
|1|10|20|20|5|1000|
|2|8|16|16|4|500|
|3|6|12|12|3|250|

Campaign encounters and their equipment assignments have not yet been designed. The season tab explicitly reports that the season 2 statistics connection is not active; it never supplies invented progress or rewards. This release does not implement the 26 campaign battles.

Validation: tests/preparation-v297.cjs checks the real 3D preparation page, selections/paging, icon geometry and 1536×706,844×390,667×375 landscapes; tests/weekly-sql-v297.cjs runs actual migration SQL on isolated PGlite, including boundaries, ties, payouts, rollback, permissions and deduplication. Client weekly tests cover sorting/export. Production deploy remains gated by repository CI.

Background: generated for this release; optimized WebP at 422 KB. Existing rendered item icons and class portraits reused.
