# Why did the wolves disappear so quickly?

## What the previous experiment showed

The [seasonal trial records](seasonal-trials/annual.csv) separate wolf deaths by cause. By year five the twelve mild islands had lost all 96 founders and 87 pups. Of the 183 deaths, 154 were attributed to depleted energy and 29 to early pup mortality. The twelve colder islands lost 163 wolves to energy depletion, 41 to early mortality and six to orphaning. The median time to the last wolf was 1.97 years in mild conditions and 1.73 years in colder conditions.

Prey disappeared quickly. The mild islands together started with 3,528 red deer and 3,780 wild boar. At year two there were 172 deer and 649 boar. During the first year wolves created 206,598 kg of edible carcasses but 103,691 kg had already spoiled in the field. The energy ledger records what wolves actually eat. It also distinguishes stolen meat, leftovers and the share still available when a census is taken.

The region is relatively poor in deer. The island begins with about 0.45 red deer per km². [Jędrzejewski and colleagues](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) studied winter densities of 3–6 red deer per km² in Białowieża. Directly importing their observed kill rates would put heavy pressure on the island's smaller prey base.

## What changes in the experiment

The [wolf treatment](../src/wolfResilience.js) is enabled by `w.resilience.wolves`. It keeps the same eight founders, two packs, competitors, reproductive calendar, mating restrictions and finite body reserves. No animals enter from outside.

**Use a large kill over several meals.** [Vucetich et al. (2012)](https://doi.org/10.2981/11-061) observed wolves revisiting kills after feeding elsewhere. [Cunningham et al. (2025)](https://doi.org/10.1002/ecy.70090) estimated median wolf-kill persistence of 4.7 days in Washington and described potential overestimation. Other consumers and decomposition both influence that time. The observation does not measure storage life in a prehistoric forest.

For wolf kills of at least 20 edible kg, the model tests maximum access windows of five days in spring, three in summer, six in autumn and ten in winter. These upper limits are assumptions. Consumers can finish the kill much sooner. A hunting party records the site of its last large kill and a scout keeps an independent record. Each record links to one carcass. The party must return within 1.5 map units and have a clear route to check the stock. Nearby pack members can feed under the existing daily intake limit. Every consumer takes from the same amount, including humans and other scavengers.

**Spend energy on travel.** [Bryce et al. (2022)](https://link.springer.com/article/10.1186/s40317-021-00272-w) recorded a mean of 17.8 km per day in five male wolves in Denali. Their movement-based energy estimate averaged 15.8 MJ per day. Accelerometry gave a higher mean of 21.8 MJ per day, with individual days as low as 9.9 MJ. The treatment retains the previous lower reference as a sensitivity case.

For wolves at least one year old we multiply the previous hourly charge by

```text
(9.9 + (15.8 − 9.9) × 24 × km travelled in the previous hour / 17.8) / 15.8
```

An animal travelling 17.8 km over a day pays the reference cost, with the same seasonal and size adjustments as before. Each additional kilometre costs energy. The 9.9 MJ anchor is an exploratory low-activity day. The study did not measure a universal resting rate or fit this linear function. Straight-line distance between successive hourly positions misses turns within the hour. Pups retain their existing growth and provisioning model.

**Leave time for rest and patrol.** [Theuerkauf et al. (2003)](https://ibs.bialowieza.pl/publications/1396.pdf) found activity peaks around dawn and dusk, with 11 tracked wolves active about 45% of the time. Here a leader defers ordinary search from 08:00 to 16:00. Remembered kills, disturbances, mating and family movements can still occupy those hours. A leader in good condition at a kill can take a short patrol at 05:00 and 18:00. These fixed hours approximate the two peaks. A stationary GPS fix can also represent feeding or waiting.

## A six-island check with only the wolf changes

We replayed the first six mild seeds of the previous experiment, leaving the human rules unchanged. This check helped choose a patrol schedule. These seeds also occur in the main comparison and cannot serve as independent validation.

| Total through the first year | Earlier wolves | Revised wolves |
| --- | ---: | ---: |
| Edible kg created by wolf kills | 104,862 | 67,328 |
| Of those kg, eaten by wolves | 48,484 | 47,292 |
| Fraction eaten by wolves | 46.2% | 70.2% |
| Of those kg, collected by humans | 2,736 | 2,717 |
| Of those kg, spoiled in the field | 53,420 | 17,143 |
| Wolves alive | 72 | 72 |
| Red deer alive | 476 | 609 |
| Boar alive | 1,020 | 1,000 |

Mean daily distance per island under the new rules ranged from 13.79 to 15.58 km during year one. Long gaps between meals and rapid prey depletion persisted. Two of six islands still had wolves at year three. Four lost them by then. Wolves can exhaust local resources even with prey elsewhere on the island. A census of surviving prey cannot establish what an individual could have reached before starvation.

| Island | Earlier years with wolves | Revised years observed | Wolves at year three |
| --- | ---: | ---: | ---: |
| 6648 | 2.00 | 1.71 | 0 |
| 731 | 1.83 | 2.13 | 0 |
| 2089 | 1.93 | ≥3 | 4 |
| 3701 | 2.65 | 1.66 | 0 |
| 4943 | 2.31 | ≥3 | 5 |
| 5869 | 1.77 | 2.47 | 0 |

## Reading the counters

* `revisits` counts party-hours when the leader's group took additional meat at a remembered kill. The party may have waited there between meals.
* `recoveredKg` counts all later wolf withdrawals from marked kills after the first hour, including individual followers. This mass is already in the ordinary consumption ledger.
* `trailHours` and `restingHours` count hours with and without displacement for wolves at least one year old. The first observation has no earlier position.
* `ungulateKills` excludes hares and mice. The older aggregate kill count includes hares.

Run `node --test tests/wolfResilience.test.mjs tests/wolves.test.mjs` to check energy, movement, physical access, expiry, competing consumers and replay. To repeat the short comparison, use `annualIsland(seed,'seasonal')` from `src/annualPersistence.js` for both arms. In the revised arm set `w.resilience={wolves:true, stats:{}}` and call `startWolfResilience(w)` before the first tick. Follow the world hourly until the last wolf dies or 26,280 hours elapse. At 8,760 hours read `w.packs.meat.wolf` and calculate km per day as `24 * w.access.pathKm / w.access.walkHours`. Apply these instructions only to the six-seed check. The longer resilience comparison changes human behaviour as well.
