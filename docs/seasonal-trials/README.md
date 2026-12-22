# Gathering for winter

[Explore the paired trials](index.html) · [Summary](summary.json) · [Annual observations](annual.csv) · [Matched differences](paired.csv) · [First March](march.csv) · [Lessons](lessons.csv) · [Source register](../references.md)

## What lasted for 200 years?

**The new rules helped more people survive the first decades. No island had a potential within-camp pair at year 200.** We followed the same twelve seeds under earlier rules (A) and seasonal rules (B) in two climates. Each of the 48 worlds completed 1,752,000 hourly steps, including the years after local human extinction.

| Outcome across 12 islands per column | Mild A | Mild B | Cold A | Cold B |
| --- | ---: | ---: | ---: | ---: |
| Median population, year 3 | 22 | 33 | 23 | 32 |
| Median population, year 10 | 12.5 | 24.5 | 12 | 26 |
| Median population, year 25 | 13 | 26.5 | 15.5 | 21 |
| Median population, year 50 | 14 | 21 | 15 | 18.5 |
| Median population, year 100 | 4.5 | 10.5 | 5 | 8 |
| Inhabited islands, year 100 | 8 | 12 | 10 | 11 |
| Islands with a potential pair and a recent birth, year 100 | 1 | 2 | 1 | 3 |
| Median population, year 200 | 0 | 0 | 0 | 0 |
| Inhabited islands, year 200 | 0 | 1 | 1 | 2 |
| People alive across all islands, year 200 | 0 | 1 | 6 | 3 |
| Median years inhabited, capped at 200 | 119.30 | 150.40 | 123.08 | 140.74 |
| Total person-years | 17,503.71 | 29,350.36 | 20,320.23 | 29,294.65 |
| Total births | 369 | 744 | 439 | 757 |
| Total hunger deaths | 798 | 860 | 770 | 883 |
| Hunger deaths per 1,000 person-years | 45.59 | 29.30 | 37.89 | 30.14 |

**A lower death rate can coexist with more deaths.** More children were born under B and the population lived through more person-years of exposure. The pooled rate of deaths classified as hunger fell by 35.7% in the mild climate and 20.5% in the cold climate. Both are crude rates across all ages.

**The answer depends on the island.** The median paired change in years inhabited was +16.11 in the mild climate, with six islands lasting longer and six ending earlier. The range went from −44.4 to +163.3 years. In the colder climate it was +21.37 years, with nine lasting longer and three ending earlier. The number of births rose on ten mild islands and nine cold ones. With either rule set, shortening the growing season prolonged occupation on six islands and shortened it on six. The sample gives no consistent direction for that climate contrast.

**The last birth matters.** On [island 4943](index.html?seed=4943&year=200&metric=recent) under mild B, one person remained at year 200. The last birth was in year 131.1. In cold A, island 12011 had six people and the last birth was in year 158.1. In cold B, island 731 had two people and 9437 had one. Their last births were in years 149.9 and 131.5 respectively. No island in any arm recorded a birth in the final ten years.

**Animal survival remains unresolved.** All 48 worlds lost their wolves within four years. Red deer disappeared from every mild B island by year 50. Wild boar still numbered 4,835 across those islands at year 200. Animals persisted after human losses. This food web, the large plant share and the concentration of hunger deaths in the [second spring](#when-did-food-run-short) all require further testing before treating the model as a historical reconstruction.

## Which rule changed?

The experiment asks whether a camp can get through a lean season by spending longer at a patch, remembering productive places, teaching children, sparing some sites and keeping different foods for different lengths of time. A second comparison tests the same question with a shorter growing season. These research worlds are available from the chart. The ordinary Watch world still uses its existing rules.

| Growing season | A · Previous closed model | B · Seasonal foraging |
| --- | --- | --- |
| Mild, around 75,000 years ago | `closed` | `seasonal` |
| Shorter, around 65,000 years ago | `coldControl` | `seasonalCold` |

The mild control here is **B in the [preceding experiment](../island-trials/README.md)**. The names above apply only to this comparison. All four worlds in each block share the founders, geography, opening food energy, animal populations, weather seed and annual harvest draws. The same seed does not force the same decisions or births after trajectories diverge.

The twelve seeds vary the distribution of resources, weather and residents within **one** synthetic temperate river landscape. Each starts at 08:00 on 1 March with 72 people in six three-generation camps, eight wolves, 294 deer, 315 boar and 56 hares. Camps can move and exchange partners. Borders stay closed. Magic, immigration and artificial replenishment are off. Each world runs for 200 years of 365 days. The unit of replication is one seed. Treating every year or resident as an independent sample would exaggerate precision.

### How a basket fills

The [earlier diagnostic](../island-diet.md) found that a successful root visit always yielded one unit. Now a resident estimates the trip to a visible or remembered patch, the time needed on site and a loaded return. Expected yield, travel energy and the likely amount still available inform patch choice. A candidate can look attractive and prove empty. The extra discount for a partially filled basket is gone.

The [new calculation](../../src/gathering.js) credits work each hour on the patch. A whole unit can be taken only when the resident has earned its energy value and the patch still has it. Labour left over carries into the next consecutive hour at that site. A break discards unused effort. Goods already collected remain in the basket. Three to six units fit according to skill, with two more for a carrying sling. The trial caps planned work at four hours, allowing for the trip home and the 21:00 night threshold. Thirst, exhaustion, hunger, wounds, danger, caregiving and stock depletion can interrupt a visit.

| Gross production while working | Rule and evidence |
| --- | --- |
| Underground foods | 1,615–1,955 kcal per hour. Linear interpolation by gathering skill across the [published range for one Hadza tuber](https://collections.lib.utah.edu/dl_files/c2/1a/c21ac8166da4456225f31cae41f306195932a89c.pdf#page=9) is a modelling choice. A 2,300 kcal field unit at 1,955 per hour gives three units after four hours. |
| Nuts | 5,711 kcal per hour, rounded from [Kievman et al. (2025)](https://journals.sagepub.com/doi/10.1177/02780771241303893). An optimistic bound from experienced collectors at a productive Gambel oak site. Shelling, leaching and other preparation can reduce usable returns. |
| Other fruits and seeds | 2,000 kcal per hour, retaining the exploratory rate from the earlier model. The same field table reports large differences between berries. |

[Hawkes et al. (1995)](https://www.journals.uchicago.edu/doi/10.1086/204420) show how travel can reverse the ranking of two foods. [Botha et al. (2020)](https://www.sciencedirect.com/science/article/abs/pii/S027737911930798X) reported an average of 141 kcal per hour when Cape collectors lacked advance information about local resource densities. Gross returns at a known productive site and energy delivered to camp over a day of walking and searching measure different things. These studies come from different environments and cannot supply a universal rate for the Pleistocene.

The trip cap and urgency thresholds are assumptions. The final movement step can include an hour of work. The path estimate uses the hearth as a destination and residents can walk on to individual sleeping places. Estimated return before nightfall is therefore approximate. Each hour has a gathering injury hazard chosen to match two hours of exposure in the previous standard visit. The former one-hour shortcut is gone. A digging stick still reduces fatigue. The model credits plants to the camp on delivery and has no separate rule for eating the new harvest on site.

### What can last beyond a trip?

* [Local knowledge and teaching](../seasonal-knowledge.md) let a resident keep four places per season for up to eight years. A weekly encounter can pass a dated observation to a child or another campmate. A visit can disprove the story.
* [A reserve in the landscape](../seasonal-knowledge.md#when-to-leave-food-in-the-ground) is an agreement to skip up to two productive sites until supplies run low. Animals and neighbours can still take the food. The rule uses immediate hearth rations, excluding separately cached food. A reserve reopening records a withdrawal. The counter alone cannot tell us whether anyone avoided starvation.
* [Storage](../seasonal-storage.md) tracks fruit, underground foods, seeds, nuts, fresh and dried meat and fish. The pantry and prepared caches have different loss rates. Food moved between camps retains its composition. The half-lives are scenario parameters based on relative perishability. The opening plant ration has no species record, so the trial counts it as roots.
* [Climate](../seasonal-climate.md) uses modern observations of seasonal timing to test a 2 °C difference around spring and autumn. A cold year loses the equivalent of five potential growth days in March and two in November. The change acts on new production, including forage for herbivores. It does not remove existing food or impose extra deaths. The two climates are separate time slices. The optional `transition` scenario spreads cooling over 5,000 years and is excluded from the fixed-climate contrasts.

## What reached the hearth in March?

The [March comparison](march.csv) replays 9–31 March of year one in the two mild arms, excluding the first eight days with out-of-season supplies. These totals pool the same twelve islands.

| Measure | A | B |
| --- | ---: | ---: |
| Baskets started with a successful underground harvest | 3,977 | 4,640 |
| Underground units collected | 3,977 | 10,366 |
| Plant energy accepted by camp stores, kcal | 9,421,708 | 23,048,427 |
| Recorded gathering and loaded return hours | 26,463 | 40,079 |
| Delivered plant kcal per recorded person-hour | **356** | **575** |
| Successful human hunts | 450 | 395 |

Plant energy per recorded hour rose on all twelve islands. Human hunts decreased on eleven. B also spent more time collecting plants. The rate sums accepted plant kcal of all kinds and divides by hours recorded as gathering, including outbound movement, plus homeward hours carrying plants. Interruptions under other activities fall outside this measure. Work and deliveries can cross the boundaries of the observation window. The measure neither deducts metabolism nor counts calories lost after delivery. `rootStockLeft` observes the first successful hour of the basket, which can precede departure by several hours in B.

## When did food run short?

The [monthly observations](months.csv) follow the first three years of both mild arms. Each month runs from 08:00 on the first to 08:00 on the next first. March opens each simulation year. `hunger`, `under12` and `under3` are monthly counts of hunger deaths, with younger ages included in the wider counts. `monthPersonHours` measures monthly exposure. Other flows accumulate since the start. `hearths` and `cache` are island totals of stored kcal at the closing census. A standing stock elsewhere on the island may be out of reach of a hungry household.

| Deaths classified as hunger | Mild A | Mild B |
| --- | ---: | ---: |
| Year 1 | 124 | 11 |
| Year 2 | 366 | 335 |
| Year 3 | 126 | 146 |
| December through February across all three years | 149 | 0 |
| March through May of year 2 | 257 | 217 |
| Under age twelve across all three years | 249 | 198 |
| Under age three across all three years | 52 | 47 |

May of year two was the peak in both arms. In A, 108 people died of hunger on eleven islands. In B, 92 died on six islands. The corresponding pooled rates were 6.56 and 4.23 per 1,000 person-days in May. Under B the first three winters had zero recorded hunger deaths, yet by the third year total hunger deaths for that year exceeded A. The numbers at risk also differed.

[Individual losses](losses.csv) record the instant the engine assigned a hunger death. Illness or injuries may have contributed earlier. The camp size still includes the person who died. `withinSix` marks the distance threshold in grid steps for an emergency meal for a child old enough to eat solid food. `hearth` counts immediately stored kcal. `localCache` counts the camp's cached kcal at its current position. `awayCache` counts its stores elsewhere and `otherCamps` counts all other hearths and caches. These exclude food in transit. Months of age are twelfths of a model year.

| At the moment of a hunger death, first three years | Mild A | Mild B |
| --- | ---: | ---: |
| All such deaths | 616 | 492 |
| Neither a hearth ration nor a local cache remained | 614 | 488 |
| Of these, the camp still had food cached elsewhere | 377 | 397 |
| Of these, distant stores reached 2,400 kcal per camp member | 319 | 226 |

This points to a problem of access. In B, 397 deaths occurred with no food at home while the same camp still owned food elsewhere. The 2,400 kcal threshold is the model's reference ration. Actual needs vary with age, activity and weather. Multiple deaths may refer to the same cache. No one can spend that food twice. These counts cannot establish how many deaths a retrieval trip would prevent.

Of the 198 hunger deaths below age twelve in B, 194 occurred with no food at home. Three older children were beyond the emergency feeding radius. A one-month-old was close to camp but depended on milk. A food stock alone does not establish whether milk was available. All 864 monthly observations matched when the loss recorder was added.

[Morgan (2012)](https://doi.org/10.7183/0002-7316.77.4.714) describes food stored centrally and at dispersed sites among the Western Mono, with some stores near seasonal camps. This much later case suggests testing how travel decisions interact with known stores. The next paired test should compare a return trip to a known cache before the hearth runs out with current behaviour. Charge actual travel time, carrying capacity and the food consumed on the trip. Check whether enough remains for the people left at camp, and track who cares for children when adults leave.

## Which changes mattered early on?

The [five-year sensitivity runs](sensitivity.csv) use all twelve mild B islands. They record six observations each, including year zero. The `omit` column identifies the switch changed before the first tick.

* `trips` restores the previous harvest limit, work duration, risk and scoring while keeping seasonal knowledge and food types.
* `storage` restores the previous spoilage and storage accounting. Camps still use caches. Opening energy stays the same.
* `reserves` keeps seasonal memory and teaching while removing the agreement to spare sites.
* `memory` removes seasonal memory and teaching. It also removes reserves because a proposal requires a remembered harvest. Compare this row with `reserves` to estimate the effect of memory and teaching together.

These are short comparisons of interacting rules. Their differences do not add up to the combined effect. A change to a trip can alter later encounters, births and random draws.

| Five-year outcome | Median people alive | Total births | Total hunger deaths | Hunger deaths per 1,000 person-years | Plant share of kcal eaten |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 18 | 84 | 665 | 323.7 | 81.1% |
| B | 29 | 112 | 574 | 222.2 | 89.9% |
| B with previous trip rules | 22 | 75 | 635 | 321.9 | 83.2% |
| B with previous storage rules | 31 | 129 | 511 | 183.6 | 87.9% |
| B without reserved patches | 26 | 122 | 571 | 221.1 | 89.5% |
| B without long-term knowledge or reserved patches | 26 | 112 | 551 | 216.6 | 89.6% |

Multi-hour trips produced the clearest early gain. With that rule enabled, eleven of twelve islands accumulated more person-years, with a median paired gain of 41.16 person-years over five years. Nine had more people alive at year five. The higher plant share suggests a strong dependence on gathered food. It is an output to check against local dietary evidence.

The other changes had mixed results. Allowing reserved sites improved person-years on seven islands. Seasonal memory and teaching with reserves off improved them on six. The new storage rules improved them on four and reduced them on eight. Food-specific spoilage deserves a sensitivity test, especially for fruit and the assumed contents of the opening ration. These are exploratory checks on the original seed set.

## What happened to the lessons?

The [ten-year follow-up](lessons.csv) observes the mild B worlds without changing decisions or drawing random numbers. It checks each new lesson at the weekly teaching time, then follows that specific memory at daily intervals. A learner can receive many lessons. Counts refer to lessons, so one child's death can end several records.

Across 12 islands, 3,687 of 4,133 lessons reached children younger than twelve. Of those 3,687 records, **1,512** lasted to gathering age, **1,501** ended when the learner died before twelve, **139** lapsed or were replaced earlier and **535** remained with younger learners at year ten. In 77 of the 1,512 cases the learner later harvested the indicated food at the same place in the matching season. Across all ages, 202 of the 1,958 eligible records had such a match. Only 49 of 31,353 distant approaches explicitly used a taught target.

The age threshold deserves a separate test. [BaYaka observations](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2023.935987/full) include gathering by children and botanical knowledge that grows with age. A test could let younger children accompany an experienced forager and collect a small load close to camp. It would have to account for the companion's time, children's carrying limits and travel risk.

* `eligible` counts lessons held at or after the independent gathering age of twelve. `childrenEligible` restricts the count to lessons received before twelve. Other childhood lessons ended with the learner's death before eligibility, expired or were displaced, or were still held by a younger child at the endpoint.
* `sameSite` counts lessons replaced by a personal harvest observation in the same season at the same patch. `childrenSameSite` is the subset learned before twelve. Daily observations can miss rapid replacements. A person might also rediscover a site independently.
* `taughtVisits` counts approaches when a distant, taught site was the selected target as it came into view. It can count an empty patch or repeated approaches. Sites already visible, found through short-term memory or reached by another route do not count. Dividing this counter by lessons would not yield a success probability. Isolating the causal effect of teaching requires an additional matched comparison with teaching alone disabled.

## How to read the files

* `annual.csv` contains 201 censuses per run including year zero. `hour` is elapsed simulation time. Population, eligible within-camp pairings and living animals are snapshots. Births, deaths, hunts, travel, food consumed, visits and lessons accumulate. `humanEnd` and `wolfEnd` give the hour of local extinction or zero while occupied. `personHours` measures exposure including children. The [previous trial](../island-trials/README.md#what-the-tables-measure) defines the common fields.
* `workHours` counts on-site hours credited after injury checks. `starts` counts work sequences and `baskets` counts those that produced a load. `topUps` counts later successful withdrawals in the same basket. `harvestKcal` is gross plant energy removed. `plantDelivered` excludes overflow. `plantWaste` covers the camp ledger and `cacheRot` covers cache losses. The mild control retains the original census format with blank additional fields. The cold control has no seasonal work or teaching counters active.
* `paired.csv` subtracts the right world from the left on each seed at years 1, 2, 3, 5, 10, 25, 50, 100, 150 and 200. Two contrasts compare B against A within each climate. The other two compare shorter against mild seasons within each rule set. Time occupied stops at the last death or the selected census, whichever comes first. This limits the contribution of surviving islands to the observed period.
* `summary.json` reports the number of islands with at least one potential pair and a birth anywhere on that island in the last ten years (or since the start for earlier censuses). Paired duration differences in the summary are in years. The CSV keeps the original hours.
* Medians include empty islands. The median of differences generally differs from a difference of medians. Crude hunger mortality is the total number of hunger deaths divided by total person-years, multiplied by 1,000. It is sensitive to age structure. A camp can persist for decades after its last birth. A potential pair alone does not establish a viable population.
* Each census checks human and animal counts, camp and cache energy, carcass mass, mouse accounting and wolf reserves. The report checks paired weather, opening values, the complete elapsed calendar and all 2,412 control observations against the earlier archive.

## Reproduce the comparison

Use Node.js 22.23.4 from the repository root. The following commands run each of the 48 full histories separately. Independent commands may run in parallel. The March replay is an additional short diagnostic. Use a fresh temporary directory for the raw observations.

```bash
set -e
work=$(mktemp -d)
seeds="6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883"
for arm in closed seasonal coldControl seasonalCold
do
  mkdir "$work/$arm"
  for seed in $seeds
  do
    node experiments/annual-persistence.mjs "$arm" "$seed" 200 > "$work/$arm/$seed.jsonl"
  done
done
mkdir "$work/march" "$work/lesson" "$work/omissions" "$work/months" "$work/where"
for seed in $seeds
do
  node experiments/seasonal-gathering.mjs --seasonal "$seed" > "$work/march/$seed.jsonl"
  node experiments/seasonal-lessons.mjs "$seed" > "$work/lesson/$seed.jsonl"
  for arm in closed seasonal
  do
    node experiments/seasonal-months.mjs "$arm" "$seed" "$work/where/$seed-$arm.json" > "$work/months/$seed-$arm.jsonl"
  done
  for omit in trips memory reserves storage
  do
    node experiments/annual-persistence.mjs seasonal "$seed" 5 "" "$omit" > "$work/omissions/$seed-$omit.jsonl"
  done
done
node experiments/seasonal-report.mjs "$work" "$work/report"
node experiments/seasonal-report.mjs --check "$work/report"
```

To verify the checked-in comparison without replaying the simulation, run `node experiments/seasonal-report.mjs --check`. The [interactive page](index.html) needs the adjoining `series.js` when opened offline.
