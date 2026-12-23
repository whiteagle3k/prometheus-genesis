# Fetching food from a distant cache

The [earlier seasonal study](seasonal-trials/README.md#when-did-food-run-short) found 397 hunger deaths in the first three years of its mild treatment where the local store was empty and the same camp still owned food elsewhere. Several deaths could refer to the same supply. The retrieval experiment asks how much of that food someone can physically bring home in time.

## Evidence and limits

* [Morgan (2012)](https://doi.org/10.7183/0002-7316.77.4.714) compared Western Mono storage practices. Dispersed acorn caches could be close to a seasonally used camp and separate from the winter aggregation. This motivates remembering a former site after a move.
* [Soulier (2021)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0245213) examined faunal remains from eight Nunamiut campsites. The study distinguishes immediate consumption from later processing after cold storage and drying for storage. Preserved meat can travel with the same composition it had at withdrawal.
* [Pontzer et al. (2012)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040503) measured mean daily walking distances of 5.8 km for women and 11.4 km for men among Hadza foragers. The model uses a common upper planning distance of 8 km each way for a trip that can extend across days. The GPS means are a scale check. Actual island distances include detours.
* [Huang and Kuo (2014)](https://pubmed.ncbi.nlm.nih.gov/24198268/) measured the energetic cost of load carriage in eight adults at a fixed speed. Metabolic power rose by about 7.6 W per additional kilogram. The island retains its existing loaded walking cost and speed adjustments. They approximate a burden without reproducing the laboratory protocol.

These analogies come from different environments and time periods. The numerical decisions below are scenario assumptions. The study makes no claim that a particular Late Pleistocene community followed these rules.

## What happens at dawn?

The camp records a dated observation of its own cache at the current hearth. It discounts a report by half every 60 days and ignores reports a year old. The expected amount affects the choice of destination. Real food still spoils under the [storage model](seasonal-storage.md).

At 06:00, a settled camp considers one trip if its projected local supplies, including an on-site cache and the forecast shortfall, fall below two days. The camp must have water and a fit adult present. It avoids sending an expectant parent, the mother or recorded guardian of a child under three, an injured traveller, or someone on another trip. A camp with children below twelve needs a second local adult. The departure meal can use up to 1,200 kcal while leaving up to 1,200 kcal per child below twelve untouched at the hearth. The traveller takes two water portions for a shorter trip and three when estimated duration exceeds a day. There must be at least one portion left behind.

The traveller compares remembered sites within 48 traversable grid edges and 8 projected kilometres each way. Expected pickups below one reference ration of 2,400 kcal do not qualify. The food load is limited to 16% of the adult's body mass, capped at 12 kg, with an assumed mixed energy density of 1,400 kcal/kg. At 60 kg that permits 13,440 kcal. The quoted mass limit covers the picked-up food. Water, equipment and personal rations have no separate mass estimate.

The ranking subtracts estimated walking and maintenance costs from the feasible pickup and divides the result by estimated round-trip hours. The usual hourly metabolism charges the actual trip once. A slow or diverted walker turns back after 24 hours outbound. Returning takes additional time. The ordinary movement rules handle terrain, fatigue, sleep, thirst, hunger and danger. A remembered cache may be depleted or gone.

## How to audit a trip

[The retrieval code](../src/cacheTrips.js) withdraws only when the carrier reaches a cache owned by that camp. A withdrawal debits the cache immediately and the carrier may eat part of the load. Only arrival at home updates the group's report and the hearth inventory. New caching pauses for a day following delivery. The model counts all of this as internal movement. The previous reserve, any remaining cache, the route meal and the delivered food never add to harvest totals.

* `cacheTrips` counts departures. `cacheMissed` counts failures to pick up food, including deaths on the outbound leg. `cacheDeaths` includes deaths on either leg. `cacheDeliveries` requires a positive deposit.
* `cachePickedKcal` equals `cacheDeliveredKcal` plus `cacheEatenKcal`, `cacheLostKcal` and the load still in transit. Lost energy here covers overflow and abandoned cache cargo. Camp waste already includes these losses.
* `cacheDistanceKm` measures movement during the cache action. Evasion and other interruptions are excluded from this counter and still count in the world's overall walking and energy ledgers.
* Checkpoints retain the report date, destination, deadlines, supplies and food type. As in earlier exchange trips, carried stores have no extra transit spoilage.

Run `node --test tests/cacheTrips.test.mjs` to check physical travel, information delay, ownership, ration use, delivery, death, failed searches and checkpoint accounting.
