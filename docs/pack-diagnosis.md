# Why packs disappear while prey remain

A census can show hundreds of surviving ungulates on the same island where a pack just starved. Three questions help explain this. How much prey did the island replace? Could the wolves find it? Did they lose breeding partners early enough to explain the collapse?

## What changed in the full experiment?

The [main paired comparison](resilience-trials/annual.csv) includes human behaviour as well as wolf behaviour. The controls and the full treatment lost every wolf by year five. The timing and carcass balance changed substantially.

| Five-year measure | Mild A | Mild B | Cold A | Cold B |
|---|---:|---:|---:|---:|
| Median time to last wolf in years | 1.97 | 2.32 | 1.73 | 2.21 |
| Wolves alive after two years | 27 | 68 | 15 | 42 |
| Fraction of edible wolf kills consumed by wolves | 54.3% | 75.1% | 51.4% | 78.2% |
| Meat spoiled in the field in kg | 143,020 | 59,082 | 144,345 | 49,722 |
| Deaths from energy depletion | 154 | 171 | 163 | 164 |
| Pups born | 87 | 143 | 114 | 96 |
| Pups reaching age one | 34 | 36 | 27 | 55 |

More wolves were alive in B at year two even though more died of starvation over the full five years. Median paired gains in time to the last wolf were 111 days in mild conditions (eight islands longer, four shorter) and 249 in the cold (ten longer, two shorter).

In mild B the packs started with 3,528 deer and 3,780 boar on their islands. Two years later 416 deer and 1,287 boar remained. The first annual census recorded no starved wolves. The second recorded 87. These data point to pressure on prey followed by food shortages. Surviving prey can still be out of reach, as the detailed replays below show.

## Keep the two human stamina settings separate

The detailed replays below isolate search behaviour in the [hourly comparison](resilience-trials/hourly.csv) before the [protected sleep change](night-rest.md). The [main trial](resilience-trials/README.md) reports all settings separately.

Each mild series starts with the same twelve islands, 72 humans and eight wolves per island. Each simulation year begins in March and lasts 8,760 hours. The [wolf treatment](wolf-resilience.md) stays the same. In the **high-strain pilot**, human effort used scene distances and accumulated missed sleep without decay. **Hourly B** uses kilometres and gradually reduces the effect of lost sleep. This changes human hunting and subsequent events. The two sets of trajectories must be analysed separately.

| Across 12 mild islands | Start | Pilot year 1 | Hourly B year 1 |
| --- | ---: | ---: | ---: |
| Wolves | 96 | 121 | 123 |
| Wolf starvation deaths | 0 | 0 | 0 |
| Red deer | 3,528 | 1,556 | 1,340 |
| Wild boar | 3,780 | 2,379 | 2,182 |
| Edible kg produced by human kills | 0 | 108,505 | 148,169 |
| Edible kg produced by wolf kills | 0 | 132,114 | 127,975 |
| Of those kg, consumed by wolves | 0 | 87,186 | 85,418 |

**Hourly B had already lost much of its prey base before any wolf starved.** In year one, 281 deer were born and 2,469 disappeared across all causes. For boar the corresponding counts were 2,461 and 4,059. Losses include hunting, natural deaths and the consequences of losing a mother. These totals use opening count plus births minus closing count. A large founding herd can hide a low rate of replacement for several months.

[Jędrzejewski et al. (2000), table 4](https://ibs.bialowieza.pl/publications/1300.pdf) compared deer taken by wolves with annual calf production in Białowieża. Wolf kills accounted for 32–47% of annual production there. Combined losses to several predators and human hunters exceeded recruitment. These field estimates from denser forests motivate tracking each source of mortality separately. They do not set a target kill rate on this island.

## Did the wolves lose their mates first?

**In hourly B**, all twelve mild islands lost their wolves within five years. The population started with 96 founders and added 122 pups in 17 litters. Only 38 pups reached one year. Depleted energy accounted for 171 deaths and early pup mortality for the remaining 47. Mice supplied about 0.02% of wolf intake (65,352 of 327,249,132 kcal).

At least one mature pair with reciprocal bonds in the same pack and no shared ancestry through grandparents remained on 10,805 of 10,944 occupied daily censuses. The median time between the last observed pair and final death was 3.21 days. Island 8563 was an exception with a gap of nearly 87 days. On seven islands the last litter was more than a year before the last death.

**In the high-strain pilot** all 12 mild islands also lost their wolves within five years. The population started with 96 founders and added 108 pups in 18 litters. Only 41 pups reached one year. Of 204 deaths, 154 were attributed to depleted energy, 42 to early pup mortality, seven to orphaning and one to old age.

At daily censuses, at least one adult pair with reciprocal bonds in the same pack and no shared ancestry through grandparents remained on **10,991 of 11,051 occupied island-days**. On ten islands the last such observation preceded the final death by less than three days. Across all twelve the median gap was 2.15 days. This island-level test could miss the loss of one of two packs. It cannot establish how fertile the last pair was.

On eight of the twelve islands the last litter was more than a year before the last death. The [breeding code](../src/wolves.js) restricts conception to January–March. Island-born wolves reach breeding age at 22 months. A pack may have an adult pair and still miss its window through low condition, distance, weak prey supply or density pressure. The latter reaches its ceiling at 14 wolves including expected young across the island. That ceiling is a modelling choice and cannot prevent already conceived litters from being born.

[Borg et al. (2015)](https://pubmed.ncbi.nlm.nih.gov/25041127/) documented risks to individual packs after breeder loss in Denali. The two series suggest that a long period without any unrelated pair is unlikely to explain the immediate island-wide deaths. Longer-term inbreeding and successful recruitment remain open questions.

## Replaying hourly B

We picked two seeds with particularly early losses in the pilot, then replayed them under **hourly B**. These are selected examples. Their averages cannot estimate frequencies for the twelve islands.

[Martin et al. (2018)](https://qanr.usu.edu/wild/labs/macnulty-lab/files/martin-et-al-2018.pdf) separated encounters with elk from success after an encounter. Here we sample potential encounters every six hours for each wolf aged one year or more. A visible ungulate means a live deer, boar, ibex or moose within 13 cells (about 2.16 km), on a clear path and outside its evasion interval. These observations can repeat the same prey and include resting wolves. They measure potential access. Actual attacks are counted separately.

| Hourly B island and window | 13883 first 30 d | 13883 final 30 d | 3701 first 30 d | 3701 final 30 d |
| --- | ---: | ---: | ---: | ---: |
| Mean daily travel, km | 13.64 | 29.54 | 12.61 | 25.21 |
| Mean nominal search area, km² | 189 | 258 | 187 | 243 |
| Mean distance to nearest ungulate, km | 0.62 | 4.81 | 0.58 | 4.02 |
| Fixes with visible ungulate | 944/960 | 36/368 | 949/960 | 41/173 |
| Recorded attacks, including hares | 64 | 20 | 74 | 34 |
| Ungulates killed | 10 | 3 | 11 | 2 |
| Calories eaten / calories spent | 106.4% | 45.1% | 106.8% | 27.1% |

Travel uses hourly displacements and includes inactive hours for wolves aged at least one year. Energy covers **all** wolves, including pups. An intake over 100% can refill body stores. Windows differ in season, number of wolves and age structure. Counts of attacks and kills have different prey definitions, so dividing these rows would give a misleading success rate.

**Island 13883.** The last wolf died in July at hour 11,915. The island still held 81 deer and 166 boar. During the final month 358 of 368 sampled wolf positions belonged to a pack with at least one ungulate in its nominal search circle. Only 36 observations put a viable target in local view. The wolves became more mobile and consumed just 325,248 kcal against 720,925 spent.

**Island 3701.** The last wolf died in December at hour 15,429. There were 124 deer and 142 boar. The search circle contained ungulates at all 173 final-month fixes. Just 41 fixes had a visible target. Intake reached 147,084 kcal against 542,272 spent. The two examples show similar deficits in different seasons.

Neither replay recorded a turn due to rival scent during the final 30 days. Neither ever had a daily observation where both sexes were mature but every candidate pairing failed the close-kin test. Each lost the last mature pair about eleven days before the last death. These are signs of an immediate feeding problem. They cannot rule out effects of earlier territorial conflict or demographic changes.

### Where did the prey go?

The [diagnostic](../experiments/pack-diagnosis.mjs) reconciles losses at year one for each species. Other losses include all removals outside recorded human and wolf kills. The available record cannot separate all their causes.

| Island | Prey | Start | Born | Human kills | Wolf kills | Other losses | Remaining |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 13883 | Deer | 294 | 20 | 109 | 73 | 49 | 83 |
| 13883 | Boar | 315 | 224 | 115 | 54 | 201 | 169 |
| 3701 | Deer | 294 | 29 | 68 | 66 | 50 | 139 |
| 3701 | Boar | 315 | 202 | 74 | 79 | 176 | 188 |

Wolf kills alone outnumbered annual deer births on both islands. Losses of boar outside human and wolf kills exceeded either kind of recorded kill. Animals may die after their mother is killed, so these categories can be causally related.

On the first four standard seeds, removing active human hunting in the **high-strain pilot** delayed the final wolf death on all four. The extra time was 53 days on 6648, 233 on 731, 132 on 2089 and 1,051 on 3701, rounded to the nearest day. All four still lost their wolves before year five. This subset illustrates sensitivity to competition. It cannot be combined with the hourly B replays as if human stamina were identical.

## Next tests

1. **Test prey replacement independently.** Trace gestation, calf survival, grazing failures, loss of a parent and old age. Compare release from human hunting with a separate release from wolf predation. [Herd density references](island-herds.md) come from two different forests. An observed density is a weak proxy for biological carrying capacity.
2. **Test search memory independently.** In [rangeMove](../src/territory.js) the adaptive search area expands when contacts fall. When the leader sees no target, the random search remains centred on a location updated by past kills. A bigger circle does not ensure a better next route. Compare that rule with recent failed-search sectors and past hunting success by season. Use only locations visited by the wolves. Record extra kilometres, encounters, energy gained per kilometre and surviving prey.
3. **Check weaned groups separately.** [Hunting parties](../src/wolves.js) require a leader aged at least one year. A party entirely below that age can take nearby food and attempt small prey but cannot direct a normal pack hunt. A controlled age check on the two starting groups of 13883 produced no leaders at day 364 and two at day 365. Track hours without an eligible leader before testing gradual independent search. This age rule alone cannot explain deaths of the older hunters.

## Separate sensitivity test for search memory

[Gurarie et al. (2022)](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2022.768478/full) studied summer hunting movements of seven breeding wolves in Finland. Some wolves returned toward recent kills and others switched locations. Several fitted responses to hunting success had time scales near one or two days. [Schlägel et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/29075457/) studied six wolves in Alberta. Time since the last visit helped explain use of territorial edges. Both studies motivate testing dated observations. Neither establishes a universal rule that returning to recent kills improves survival.

The [optional model](../src/territory.js) tests one strategy. Set `w.resilience.searchMemory = true` immediately after creating an hourly B island. The two replays above leave this option off.

* Each leader keeps its own latest observation in up to 24 squares of 12 cells per side (roughly 2 km). When a hungry leader scans for a new route it records its own position and whether it could see a non-evading ungulate within 13 cells on a clear path. A successful group hunt records the leader's position at the kill. The latest observation replaces the previous one in that square. The record contains no prey identity, quantity or live location. The existing memory of a finite carcass is separate.
* Local targets retain priority. When none attracts the leader, it draws the usual five patrol options. A recent empty scan within 13 cells adds a cost to a destination. Only the strongest nearby penalty applies. Its initial weight of one decays exponentially with a one-day time scale.
* Remembered sightings and kills can also be destinations if they lie at least 13 cells away. The ordinary soft boundary still applies unless the leader's condition is below 0.7. A sighting starts at weight one and a kill at two. The weight decays exponentially with a two-day time scale and is divided by `1 + distance in cells / 24`. This weight reduces the ordinary route cost, with a 0.15 penalty for returning to a remembered site. Rival scent and the leader's pack trail still count. Observations five days old expire before reuse.
* The counter `w.resilience.stats.memoryRoutes` starts implicitly at zero. It increments once when the chosen coordinates differ from the ordinary winner among the five draws. This includes switching away from a recently empty sector. It counts changed route choices, even if a chase interrupts travel before arrival.

The grid, history limit, weights, decay and horizon are exploratory. Each individual uses the same scoring rule with its own observations. Speed, travel cost, prey response, strike probability and available food stay unchanged. Following a stale lead can waste energy. Compare extinction times and energy intake separately from route counts. Run `node --test tests/wolfMemory.test.mjs` to check memory limits, observation locality, route choice and replay.

## Paired five-year tests

The [sensitivity table](resilience-trials/sensitivity.csv) has three useful contrasts. We compare times to the last wolf within each seed, then take the median across seeds. All three cover the twelve mild islands.

* With only the wolf changes and the previous human model, eight islands kept wolves longer than seasonal A and four lost them earlier. The median gain was 127 days. None kept wolves for five years.
* With hourly B human rules, adding search memory changed 1,611 route choices. Seven islands gained time and five lost time. The median paired gain was 24 days and every island still lost its wolves. This variant remains optional.
* Disabling human hunts in hourly B delayed the loss on eleven islands. The median gain was 481 days. The number of pups reaching one year rose from 38 to 95, yet no wolves remained at year five. Humans lost a median of 54 person-years per island over the same period. Removing human hunts in the high-strain pilot left seven wolves on one island at year five.

Hunting competition matters in this model. Eliminating it also changes human survival, scavenging and locations. These contrasts cannot show that one behaviour alone explains wolf extinction. The next comparison needs to separate prey recruitment, spatial access to prey and energy spent on failed searches.

## How to repeat the checks

Run the following from the project root. Each command writes one JSON record after the first 30 days, then at each anniversary and at the final wolf's death, stopping at that death or five years. `recent` covers the last 720 model hours. `total` accumulates from the opening tick. The `stock` rows are deer, boar, ibex and moose in that order. The script checks live prey counts, carcass mass and the wolf energy balance.

```sh
node experiments/pack-diagnosis.mjs 13883 resilient
node experiments/pack-diagnosis.mjs 3701 resilient
EVOSIM_STRAIN=high node experiments/pack-diagnosis.mjs 3701 resilient
EVOSIM_STRAIN=high node experiments/pack-diagnosis.mjs 3701 resilient hunting
```

The final argument `hunting` means omit active human hunts. Scavenging, movement, camps and wildlife competition continue. For the aggregate series use the [annual runner](../experiments/annual-persistence.mjs) with the [twelve standard seeds](../src/annualPersistence.js), five years and the corresponding stamina setting. Daily pair coverage is the sum of `pairDays` divided by the sum of `floor((wolfEnd − 1) / 24)` for completed extinctions. Do not apply that denominator to right-censored runs.
