# Where did the food go?

[Interactive comparison](index.html) · [Life histories on island 13883](13883.html?arm=T&id=73) · [Paired results](paired.csv) · [Harvest and transport](harvest.csv) · [Deaths](losses.csv) · [Seasonal exposure](seasons.csv)

## Results

All 24 worlds reached year 200 with children still present. Across 42,048,000 hourly steps, the pooled hunger death rate fell 19.8% with winter access. All twelve paired rates fell. The mean paired difference was −0.326 deaths per 100 person-years, with a 95% resampling interval from −0.444 to −0.207. Early results pointed in the other direction.

| Year | Residents A | Residents B | Hunger deaths A | Hunger deaths B | Rate A | Rate B |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 986 | 941 | 67 | 103 | 0.707 | 1.113 |
| 50 | 1,078 | 933 | 758 | 727 | 1.514 | 1.515 |
| 100 | 1,166 | 956 | 1,631 | 1,274 | 1.549 | 1.322 |
| 200 | 1,127 | 1,074 | 3,519 | 2,608 | 1.625 | 1.304 |

Residents are year-end counts. Deaths and rates are cumulative through each year, with rates per 100 person-years. In years 101–200 alone, rates were 1.697 and 1.287, with B lower in nine pairs. Over both centuries spring rates fell from 2.412 to 1.368 in the pooled data, with declines on nine islands. Winter rates were 3.850 and 3.783. Only five winter pairs improved and the paired interval included zero.

**Population and age.** Starting from 864 people per arm, A recorded 9,361 births and 9,098 deaths. B recorded 8,111 births and 7,901 deaths. Births per 100 person-years fell from 4.32 to 4.05. B ended smaller in eight pairs, with a mean difference of −4.4 people per island and an interval from −13.5 to +5.8. The evidence supports keeping B experimental. The runs cannot establish why births changed.

| Age at death | Hunger deaths A | Hunger deaths B |
| --- | ---: | ---: |
| Under 6 months | 335 | 195 |
| 6 months to under 15 | 1,290 | 1,463 |
| 15 and older | 1,894 | 950 |

Ages use the difference between at and born in [the loss records](losses.csv), with 4,380 hours in half a model year. Counts under 15 rose from 1,625 to 1,658. Exposure by age was measured only in the separate ten-year meal test below.

**Where food was lost.** Humans recovered 36.9% of edible mass from their own kills in A and 48.1% in B. Of all meat collected, including scavenging, 96.5% and 98.2% reached camp. Most losses occurred before transport. In B, 3.57 million kg still spoiled on human kills. Daily deliveries per person rose from 50.7 to 69.6 kcal of meat, from 63.1 to 64.5 kcal of fish and from 2,576 to 2,593 kcal of plants. B recorded 25,805 seasonal party assignments and 8,752 arrivals on 19,290 urgent trips.

**What was within reach?** In 2,543 of 2,608 B deaths the home pantry and local cache were both empty. In 1,889 of those cases, at least one potential food source remained within 3 km of the hearth, including 1,730 with fish. At every B death another occupied camp had more than two days of food for itself. The median straight-line distance to the nearest such camp was 8.12 km. The observer sees stocks that residents may never learn about.

In 2,017 B deaths (77.3%) at least one other group member was alive and all others scored at least 82 on the 110-point hunger scale, including those away from camp. The equivalent count was 1,440 in A (40.9%). The number of cases with a resident below 48 within six steps of the hearth fell from 1,086 to 114. These are conditions at death. They cannot establish who could have reached food earlier or how long the group went hungry.

## Question and design

Does better use of existing food reduce hunger mortality over 200 years? We repeated the twelve closed river islands from the [camp cooperation experiment](../cooperation/README.md). Each pair shares a seed, terrain, 1,621.62 km² of projected dry land, six groups of twelve people, three generations, opening food stocks and animal populations. A world starts at hour 8. March is the first month. There are 365 days and 8,760 hourly steps per year. Both arms use the local learning policy without Gemini, magic, immigration or manual intervention. Comparisons are opt-in. The default game retains its rules.

* **A · T** repeats the prior cooperation treatment, including children's foraging, drives, early moves, cache trips and guardianship.
* **B · W** adds the four behavioural changes below. The fifth component, individual observation, runs in both arms. Death thresholds, animal reproduction, encounter hazards and the initial resource supply remain the same.

This is an exploratory comparison. We used the first T cases to identify the nursing cutoff and selected a W cluster for a closer look. Different decisions change later encounters and random draws. The twelve seeds share a map layout and have been used in model development. They are neither independent archaeological sites nor a holdout sample. A pooled rate gives each hour of life the same weight. In [paired.csv](paired.csv) each seed has equal weight. Differences are W minus T. The 95% percentile intervals resample twelve whole pairs 10,000 times with seed 731. A firstYear of 101 isolates the second century. In [seasons.csv](seasons.csv) rates use only hours lived in that season. The W rows also give paired differences and the number of seeds with lower, equal and higher rates in W. A difference between arms cannot be attributed to any one change.

## 1. Hunting, processing and transport

[Hadza meat sharing and transport](https://content.csbs.utah.edu/~hawkes/Hawkes_al01HadzaMeatSharing%20EHB%20.pdf#page=5) and [the carcass transport reanalysis](https://www.sciencedirect.com/science/article/pii/S0305440397902417) describe field processing, carriers and constraints on the time available at a kill. The [comparative transport observations](https://in-africa.org/wp-content/uploads/2012/12/OConnell-JF-et-al-1988-JAR-Hadza-hunting-butchering-and-bone-transport.pdf#page=33) also illustrate how conditions can differ between settings.

T required a continuous work interval for a full load. W retains the initial shared dressing time, then debits whole kilograms after each successful cutting hour at the existing skill-dependent rate rounded down. Interruption preserves the partial load. The carrier may stop for darkness, thirst, fatigue, injury, hunger or impending expiry. Cutting still costs time and involves an injury check per work unit. A nearby carcass gains 0.45 in decision score. A carrier can hand over a load within three map steps of a clear hearth instead of having to reach a personal bed. The strike probability and edible fraction were left unchanged.

[Harvest intervals](harvest.csv) are non-overlapping. Targets count eligible quarry selections before the final choice, including repeat sightings. Pursuits count new approaches, strikes count completed tests. These are different events with possible repeats. Created is edible kg from human kills. Human, wolf, fox and spoiled are withdrawals from those carcasses. Their difference from creation includes remaining field stock at the boundaries. Collected and deliveredKg include scavenging from other sources. Delivered kg are before pantry overflow. Each kg yields 1,540 kcal before spill. A delivery can fall in a later interval than the kill.

## 2. Seasonal foods and preservation

[Blasco et al. on bone marrow at Qesem Cave](https://pmc.ncbi.nlm.nih.gov/articles/PMC6785254/) found that marrow fat could persist for weeks under specific experimental conditions. [Madrigal and Holt on meat and marrow returns](https://doi.org/10.2307/1593802) measured different yields and processing times across deer bones. W treats 5% of accepted meat energy from non-hare carcasses of at least 20 edible kg as protected marrow and fat. This is a scenario share, counted once inside the existing preserved meat compartment. The separate counter records incoming protected energy. It does not duplicate meat, describe the composition of every species or simulate individual bones.

[Cooked starch at Klasies River Cave](https://www.sciencedirect.com/science/article/pii/S0047248418300216), [plant foods at Gesher Benot Ya'aqov](https://pmc.ncbi.nlm.nih.gov/articles/PMC5187744/) and [evidence of fish cooking](https://www.nature.com/articles/s41559-022-01910-z) support a mixed set of possible food sources. They do not specify a target macronutrient ratio for this island. In winter and the first 45 days of spring with less than two reference days in the pantry, W raises existing root scores by 0.2 and fishing scores by up to 0.5 scaled by the square root of the fraction of stock remaining. Visibility, task eligibility, depletable patches, fishing effort and return travel still apply.

[Cold storage in Alaska and Chukotka](https://journalhosting.ucalgary.ca/index.php/arctic/article/view/75259) provides a physical analogy. There is no measured temperature series for the island. Dry midwinter days 305–335 are a proxy for intermittent frost. Exposure for fresh meat and fish in the pantry drops to one quarter of normal on those days. The calendar window and factor are sensitivity assumptions. The mild scenario never assumes permanent frozen ground. The coldKcalDays diagnostic sums the meat and fish inventory on such days, including preserved portions that receive no further protection.

## 3. Seasonal aggregation

[The complex structure of hunter–gatherer social networks](https://pmc.ncbi.nlm.nih.gov/articles/PMC2706200/) connects grouping patterns with resource distribution. [Social network maintenance models](https://pmc.ncbi.nlm.nih.gov/articles/PMC4157219/) explore the role of mobility. [Late Dorset aggregation sites](https://www.sciencedirect.com/science/article/pii/S0278416522000459) include warm-season gatherings. Aggregation has no universal winter schedule.

W extends existing temporary hospitality. During the lean season, a group with less than two days left after its forecast deficit can accept a surplus invitation from an allied camp observed within seven days. The invitation includes water and space, capped at 18 residents. A household travels with dependent children. The host is checked for current occupancy, location, alliance and available places. An assignment changes affiliation immediately, movement still uses the normal walking and settling rules. The stay is scheduled for 21 days. Safe regrouping, return and possible absorption follow the existing hospitality rules. Counts distinguish party assignments, assigned guests, observed presence at the host and assignments to return. Children born during a stay can also register an arrival. Entrants and returnees are not unique people.

## 4. Sharing and nursing

[Camp stability and cooperation among Agta](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968462/), [reciprocity and demand sharing](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550639/) and [network simulations of starvation risk](https://pmc.ncbi.nlm.nih.gov/articles/PMC10171659/) motivate a mix of personal contact, reciprocity, uneven access and need. No paper prescribes a specific dispatch rate.

W uses the earlier H rule that first reduces the largest energy debts at a hearth, with dependent and nursing residents favoured on ties. A keeper can draw from a local cache. An allied visitor over six months who is physically present can receive up to 800 kcal twice daily from pantry surplus after local meals. This requires an adult host and protects 1.5 days of estimated resident needs. An urgent request requires under a day of projected cover and a resident with a hunger score of at least 70. Whole-camp and same-host retry delays change from 2 and 5 days to 1 and 2. A fresh surplus report from an ally allows a trip of up to 36 walking steps from an empty camp instead of 24. Couriers can fail, be refused or lose food. Only accepted arrivals enter delivered. Meals eaten during a visit are counted separately.

[FAO/WHO/UNU on lactation energy, section 7.2](https://www.fao.org/4/y5686e/y5686e0b.htm) reports about 170 kcal per day mobilised from tissue under a well-nourished reference and smaller losses in undernourished women. In T, production could stop at hunger 85 even with reserves. In W, unmet production costs for an infant under six months can use up to 170/24 kcal per hour times the remaining reserve fraction of the caregiver, shared across infants. Milk retains the 80% conversion efficiency and existing volume ceiling. Costs paid directly from reserves are excluded from the new hunger debt. The hourly cap and linear taper are model assumptions.

## 5. What the last 30 days can tell us

[Gurven and Kaplan on cross-cultural mortality](https://onlinelibrary.wiley.com/doi/10.1111/j.1728-4457.2007.00171.x) discuss overlapping mortality causes and limits of attribution. We retain the existing Hunger label so both arms remain comparable. It can coexist with injury, infection or exposure. The observer never overrides death or supplies calories.

[Annual data](annual.csv) include season-specific resident hours and the model state hash at selected checkpoints. The report builder compares T against every archived census, checks accounting and matches each death to one unique history per world. [Final censuses](endpoints.csv) contain cumulative counts. The under-15 count is not an age-specific risk without child exposure. Observed exposure ends at extinction.

Each history ends in the fatal hour. It includes up to 720 charged hours, grouped backwards into 24-hour windows, shortened at birth or model start. Activity follows the action charged at each hour. Received includes meals, carried rations, field snacks, milk and surplus food used to restore reserves. Spent includes metabolic costs and the caregiver's milk production cost. Their difference is not a measure of fat change. Storage inefficiency, reserve mobilisation and the capped hunger scale matter. Short initial windows may have no midnight observation. The final snapshot precedes abandonment of carried supplies.

Local patches, huntable animals, carcass mass and stocked fishing reaches are counted within 3 km of the camp, irrespective of visibility, terrain, social access or labour. Counts are potential opportunities, never guaranteed calories. The nearest other camp with more than two days for its own residents is a diagnostic taken by the observer. Residents cannot use this information. Family snapshots include living parents, children and a recorded guardian. Relative IDs, distance and current action describe proximity, not a proven care relationship. Camp IDs and person IDs are local to a run.

## Diagnostic replay on island 8563

[The 48-day replay](replay.csv) follows camp 3 during hours 9000–10151. Original W matched both yearly state hashes in a separate replay. At the end of each observed day the same single local reach within 3 km held 37 adult trout out of a capacity of 238. The original model chose that reach four times in 1,252 decision opportunities, without completing a two-hour attempt there. Residents caught 95 fish elsewhere. They delivered 485,344 kcal from all food sources against 1,228,244 kcal of recorded expenditure. Even harvesting all 37 local trout once, with zero losses, would yield only 114,700 kcal. Fishing alone could not cover that difference.

The original supply score under shortage multiplies fishing priority by the square root of the stock fraction, then withholds the urgency bonus below 40% of capacity. The catch test separately accounts for density. We removed the decision terms individually and together starting in hour 9000, keeping physical catch probabilities, time and reproduction unchanged. The switch applies island-wide. Rows below are for camp 3 only, with local defined relative to the hearth at the decision time.

| Decision rule | Local options | Local choices | Completed local attempts | All fish caught | Hunger deaths |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original W | 1,252 | 4 | 0 | 95 | 8 |
| No multiplier | 1,543 | 908 | 197 | 133 | 3 |
| No threshold | 1,313 | 399 | 90 | 108 | 2 |
| Neither | 1,976 | 1,639 | 545 | 104 | 0 |

Counts of choices include travel and continuing work. The separate daylight, capable and visible columns are approximate post-action observations. The neither variant reached zero local fish on at least one daily check. Other harvests, activity and even the people in the camp change after the split. These counts do not identify eight individuals saved by fishing.

[The short follow-up](fishing.csv) uses all twelve seeds. The original and neither runs start from identical states through hour 8999 and continue to year five. The rows contain cumulative outcomes, including the shared first year, and fish censuses on all reaches. The original controls match W and are not additional independent observations. This test is exploratory and separate from the 200-year A/B comparison.

By year five the modified runs had recorded 20 hunger deaths against 31 under W. Four islands recorded fewer, three more and five tied. Excluding island 8563, the selected case, the totals were 20 against 19. The modified worlds made 225,592 attempts against 189,018 and ended with 54,130 adult trout against 57,562. There is no evidence here of a general or sustainable gain.

## Meal priority check

After inspecting the first 50 paired years, we compared the W queue with the earlier child-first queue for ten years on every seed. All other W rules stayed on, including seasonal stays and the option to pay some milk production costs from reserves. [Meal comparisons](meals.csv) count hours after every tick for residents under six months and under 15. The younger group is included in the latter. The older group is computed by subtraction. Each need run is a replay of W, with the same census and energy checks.

| Age | W by need, deaths | Children first, deaths | W per 100 person-years | Children first per 100 person-years |
| --- | ---: | ---: | ---: | ---: |
| Under 6 months | 7 | 16 | 3.59 | 8.59 |
| 6 months to under 15 | 69 | 38 | 1.75 | 0.95 |
| 15 and older | 27 | 50 | 0.53 | 1.00 |
| All | 103 | 104 | 1.11 | 1.13 |

The under-15 rates including infants were 1.84 and 1.29. Infants need milk and depend on fed caregivers. The short study cannot identify the cause of the age pattern. [Age-specific contrasts](meal-rates.csv) use the same paired bootstrap and report children first minus need. The intervals for all children and for milk-dependent infants both include zero.

## Reproduction

Use Node 22 and Python 3 from the repository root. Set TRIALS to a fresh directory. Runs have no external service dependency. The report builder expects the previous cooperation data and the template under experiments. Keep the case viewer and chart beside the generated data.

```sh
set -eu
: "${TRIALS:?Set TRIALS to a fresh directory}"
mkdir -p "$TRIALS"
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in T W
  do
    node experiments/range.mjs "$TRIALS" "$arm" "$seed" 200 audit
  done
  node experiments/winter-fishing.mjs "$TRIALS" "$seed"
  node experiments/winter-meals.mjs "$TRIALS" "$seed"
done
for mode in original noMultiplier noThreshold neither
do
  node experiments/winter-replay.mjs "$TRIALS" "$mode"
done
python3 -B experiments/winter-report.py "$TRIALS" docs/winter-access
node --test tests/winter-access.test.mjs
node tests/winter-view.mjs
```
