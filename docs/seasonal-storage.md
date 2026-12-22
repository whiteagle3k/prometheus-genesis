# How much food survives until winter?

In the 365-day gathering trials, the same basket can have different consequences tomorrow and in two months. People can eat raspberries straight away. They can also spend fuel and effort to keep part of a surplus at a particular site. A group that moves may have to leave that cache behind.

The storage treatment applies when the trial factory calls `startStorage(w)` with `w.foraging.storage` enabled. The ordinary island and the cold control retain their original perishable stocks. The initial ration has no species record. We classify its plant portion as roots, with exactly the original energy. This assumption affects the first few days and should be varied in an opening-stock sensitivity test.

## Empirical constraints

These experiments support a broad ordering of perishability and the importance of temperature, moisture and handling. They measured different endpoints including sensory quality, weight loss and oxidation. None measured the decay of edible calories in a Late Pleistocene camp.

- [Nunes, Emond and Brecht (2003), red raspberries](https://ishs.org/ishs-article/628_76/) followed ripe fruit for seven days at five temperatures between 0 and 20 °C. The factors limiting marketability changed with temperature. We apply a short storage life to the whole fresh fruit group, including apples, a simplification that can exaggerate their losses.
- [Danilčenko et al. (2008), tuber storage](https://doi.org/10.15835/nbha36262) compared Jerusalem artichokes kept in sand, peat or net bags in a cold chamber over four months. Covering the tubers changed weight loss. Water loss alone cannot establish a loss of food energy. This cultivated species is an analogy for underground foods.
- [Ghirardello et al. (2013), hazelnut quality](https://www.sciencedirect.com/science/article/pii/S0925521413000586) found that in-shell nuts kept at ambient temperature remained below their acidity and oxidation thresholds for up to eight months. Acorns, walnuts and hazelnuts share one rate here. Fresh acorns may behave quite differently.
- [Ge et al. (2010), sunflower seeds](https://www.spkx.net.cn/EN/abstract/article/1002-6630/9999) found slower oxidation with lower temperature and protection from light. Sunflower seeds are a modern comparison for dry seeds. Their inclusion in the literature implies no historical presence on this island.
- [Aykın-Dinçer and Erbaş (2020), dried beef](https://www.sciencedirect.com/science/article/abs/pii/S0023643820301596) measured changes over 90 days at two temperatures. The samples had been pasteurized and packaged, so this study only informs the direction of the temperature effect.
- [Guevara et al., Philippine Journal of Fisheries 19, Table 3](https://www.nfrdi.da.gov.ph/tpjf/vol19/The%20Shelf-Life%20of%20Round%20Scad%20Dried%20by%20Using%20Different%20Drying%20Methods.pdf#page=9) compared fish drying methods and tracked changes over weeks. These marine fish are a comparison for processed fish. Their exact storage conditions do not apply to trout on the island.

## Parameters to test

The table gives **assumed half-lives of recoverable energy in days** at reference exposure. These values are experimental inputs, with no implications for real food safety. They cover deterioration, handling and loss of access within a store. An entry of 35 means that about half a large lot remains after 35 reference days without withdrawals.

| Food | At the hearth | In a prepared cache |
| --- | ---: | ---: |
| Fresh fruit and berries | 3 | Dried on entry |
| Fresh meat | 2 | Dried on entry |
| Fresh fish | 1 | Dried on entry |
| Roots, tubers and rhizomes | 18 | 55 |
| Nuts | 80 | 160 |
| Seeds | 100 | 180 |
| Dried meat | 35 | 60 |
| Dried fruit | 21 | 35 |
| Dried fish | 21 | 35 |

The daily loss in each group is `ceil(kcal × (1 − 2^(−exposure / halfLife)))`. Rounding up clears the last few kcal and shortens the life of very small amounts. At the hearth, exposure is the existing seasonal spoilage rate divided by 0.10. Under the ordinary temperate schedule, spring, summer, autumn and winter have exposures of 0.60, 1.20, 0.70 and 0.25. For caches the existing winter adjustment gives 0.40 in winter and 1 otherwise. Scenario spoilage modifiers affect both. This is a fixed daily hazard. The simulation does not track the age of individual nuts, and moving a batch never restores lost kcal.

The normal access rules still apply. A keeper needs fuel, fire and time to process a surplus. Preparing a cache costs one wood and five energy points. Ten percent of new material is lost per group, rounded up to whole kcal. Fruit, fish and meat enter the cache dried. Retrieval requires a keeper at the same site and preserves this drying status. Already dried food incurs no second drying loss. Roots, nuts and seeds benefit from the shelter only while cached and incur handling costs on each deposit. Existing hearth meat drying still requires enough surplus and its own fuel and effort. The drying process represents a batch within the daily storage step. It has no separate temperature, humidity or equipment simulation.

## Ledger and replay

Only positions 0–2 in the stock, provisions or loot array count towards total energy. They hold plant, meat and fish kcal. In this treatment positions 3–8 partition those same totals into roots, nuts, seeds, dried meat, dried fruit and dried fish. The unmatched portions are fresh. Always use `totalKcal`. Adding every array position counts food twice.

Within each food category, withdrawals take fresh food first. Vegetal withdrawals then use roots, dried fruit, nuts and seeds in that order. The same allocation travels with visitors, porters and stolen food, survives JSON reloads and divides between camps. People can eat from carried provisions. Travel rations retain their composition but do not incur a separate daily spoilage charge while in transit. This is a limitation on long trips.

Camp waste includes processing losses. Cache deterioration is recorded in `region.rot` and excluded from camp waste. A cache must satisfy `saved = retrieved + rot + remaining` across the island. The independent `energyBalance(w)` includes meals, storage, waste and all travellers. A transfer is internal and never credits the receiving group's harvest.

Run `node --test tests/seasonalStorage.test.mjs` to check integer splits, transfers, spoilage, fuel use, old snapshots and replay. A bundled trial also changes harvesting rules. To isolate storage, compare otherwise identical worlds with the storage switch set before the first tick.
