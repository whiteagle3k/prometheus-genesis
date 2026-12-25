# What does a meal cost?

[Interactive notebook](index.html) · [Paired contrasts](paired.csv) · [Summary](summary.csv) · [Final census](endpoints.csv) · [Annual observations](annual.csv) · [Timing trials](timing.csv) · [Timing contrasts](timing-pairs.csv) · [Loss histories](losses.csv) · [Daily records](days.csv) · [Prey calendar](calendar.csv) · [Wolf windows](windows.csv) · [Matched months](comparison.csv)

## Findings

**Keep Y experimental.** Across twelve islands the full package produced 50 more hunger deaths and left 66 fewer residents after ten years. Six islands saw more hunger deaths and six saw fewer. The mean paired change was +4.17 deaths per island (descriptive 95% bootstrap interval −3.75 to +12.25) and −5.50 residents (−14.00 to +3.25). The direction of a general effect is uncertain. Neither X nor Y matches a demonstrated historical equilibrium.

| Ten-year totals or pooled rates | X | Y |
|---|---:|---:|
| Initial people | 864 | 864 |
| Births | 404 | 377 |
| Deaths from all causes | 546 | 585 |
| Remaining people | 722 | 656 |
| Occupied camps | 56 | 52 |
| Hunger deaths | 324 | 374 |
| Hunger deaths under 15 | 212 | 234 |
| Hunger deaths under one | 29 | 36 |
| Hunger deaths in winter | 109 | 96 |
| Hunger deaths with food at camp | 9 | 4 |
| Hunger deaths per 100 person-years | 4.20 | 5.20 |
| Energy from plants | 95.89% | 96.51% |
| Energy from meat | 4.03% | 3.45% |
| Energy from fish | 0.085% | 0.043% |
| Protein share of meal energy | 7.99% | 7.68% |
| Extra digging cost per person-day, kcal | 130.87 | 130.65 |
| Net plant kcal per work hour | 671.4 | 678.9 |
| Net meat kcal per work hour | 284.6 | 283.4 |
| Net fish kcal per work hour | −94.4 | −82.4 |

Rows describing hunger deaths overlap. Intake shares use recorded meals. They exclude milk transfers and field snacks. No individual can be assumed to have the pooled diet.

### How sensitive is survival to digging costs?

| Three years on the same islands | Hunger deaths | Under 15 | Residents | Extra digging kcal per person-day |
|---|---:|---:|---:|---:|
| X | 135 | 88 | 804 | 132.69 |
| Xtime | 119 | 84 | 816 | 134.56 |
| Xbudget | 78 | 55 | 866 | 79.70 |
| Y | 179 | 122 | 745 | 132.12 |

In Xtime 99.6% of would-be quarter-hours were used. The average surcharge per person-day barely changed after the time correction, as later decisions and exposure also changed. Xbudget versus X reduced hunger deaths on nine islands, left one unchanged and increased deaths on two. The mean difference was −4.75 per island (−8.50 to −1.00). The incremental contrast Xbudget versus Xtime was −3.42 (−10.00 to +2.42). The latter does not isolate a reliable benefit from the additional allowance. Treat this as a lead for independent testing.

### Hunting and food transport

The decision rule opened more hunting opportunities. In year one large kills increased from 2,583 to 3,565 but meat eaten rose only from 390 to 402 kcal per person-day. By year five the corresponding numbers were 312 versus 188 kills and 53 versus 21 kcal. Deer fell from 3,528 at setup to 476 in X and 230 in Y after ten years. Without people the final totals were 927 and 447. That difference in wildlife-only worlds rules out attributing the entire decline to human hunting.

The pooled share of large strikes that killed the animal increased from 38.97% to 42.45%, while meat intake across the decade fell from 96.5 to 82.7 kcal per person-day. The model still relies heavily on plants. Year-by-year intake and live populations are available in the notebook.

Fisheries show the distinction between efficiency and total food. Gross catch per bank hour increased on every island, from 109 to 156 g/h pooled. Including approach and return, this was only 34 versus 51 g/h. Recorded fishing hours fell from 453,123 to 120,868, trout catch from 80,090 to 32,403 and fish consumption from 2.05 to 1.04 kcal per person-day. Almost all catch energy reached camp in both scenarios. Walking time, low yield per hour and subsequent storage or consumption matter more here than physical losses on the way home.

### Care and survival

Y recorded 1,782 temporary nurse assignments and 110,533 kcal delivered by the assigned helpers. These include repeat assignments. The fraction of milk supplied by someone other than the mother went from 0.247% to 0.296%. Total infant hunger deaths increased. The smaller number of stocked-camp deaths was a difference of −0.42 per island (−1.00 to +0.17). All four Y cases were children.

**Why food at camp failed to save Kagir.** In Y on island 13883, infant 88 lost the mother at hour 48,480 and died at 48,781 with 20.03 days of food at camp. The [hourly replay](nursing.csv) found a processing-order problem. During all 287 completed observations from 48,494 to 48,780 the camp's single lactating carer (35) was nearby. The ward was processed before the carer's own infant (89). The model reserved the latter's feeding turn but never offered the remaining milk to the ward. The carer used 21 of 30 kcal per hour throughout this window. Kagir received zero.

A separate replay enabled a second offer for all waiting milk-dependent infants just after hour 48,480. Both runs share the same history through that point. The carer's own infant retains priority. The offer must still pass proximity and energy checks at the end of the hour and can only cover the remaining demand from remaining capacity. Kagir received 2,268 kcal in the matched 287 hours, compared with about 6,600 kcal of expenditure. Death was delayed by 101 hours to hour 48,882. Fixing access alone could not supply enough milk. This single-case follow-up is outside the X/Y totals and is enabled only in the retry diagnostic. The 30 kcal limit and half-year milk-only rule remain model assumptions to test.

### Predator access

Wolves disappeared in every main run. Mean time to the last wolf was 2.88 versus 2.37 years with people and 4.26 versus 4.73 years without people. Across the wildlife-only Y islands, the share of wolf-hours with an eligible 10–35 kg boar fell from 39.8% in the comparable season a year earlier to 24.4% in the final month. Intake covered 101.3% then 59.1% of expenditure. In the inhabited Y worlds those values were 32.8% to 5.3% and 99.7% to 44.4%. These windows are aligned on extinction, not calendar time.

The [daily census aggregated by month](calendar.csv) gave a spring share of 27.2% in X and 37.0% in Y without people. Both are below the 57.4% field comparison. Mating opportunities and observed births have different denominators. Under Y, density, season of food, mating and pregnancy still constrain realised births. The average number of 10–35 kg boar per island at noon fell from 147.7 to 133.4. The fraction of wolf observations with an eligible animal nearby was almost unchanged at 41.5% and 41.8%.

## Design

A is the [previous X experiment](../food-access/README.md), rerun from its initial conditions. B is Y, an optional five-part experiment. The same twelve seeds start with 72 people in six camps, eight wolves, 294 deer and 315 boar. The wildlife-only pair removes the people and camp supplies at setup. The 48 main worlds run for ten 365-day years, one decision step per hour. This makes 480 island-years. These runs use local adaptive decisions, closed islands and no magic or remote model calls.

Two three-year diagnostic arms add 72 island-years with people. They are compared against the first three years of X and Y. Both diagnostics keep X's processing time, child digging productivity, animal behaviour and food choices. Xtime changes only the timing of the extra digging cost. Xbudget also tests how much of that cost might already be included in the daily budget. The latter was added after the initial timing observations. No diagnostic is an independent replication of the main sample.

Only the initial populations and seeds are matched. Actions can change the order of subsequent random draws. Totals and exposure-weighted rates are pooled. The paired estimates average the twelve island-level differences with equal weight. Descriptive 95% bootstrap intervals resample complete island pairs 10,000 times with seed 731. A ratio without a denominator on any island is omitted from paired inference. These same islands have been used for many iterations. This is exploratory model development, with no independent validation set or adjustment for multiple outcomes.

## Evidence and model changes

### 1. Energy and time

[Kraft et al. on the energetics of subsistence](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/kraft%20et%20al.%202021.pdf) distinguish time spent acquiring energy from the incremental cost of those activities. [Experimental work on digging](https://pmc.ncbi.nlm.nih.gov/articles/PMC9250475/) gives a comparative adult rate of 4.54 kcal/kg/h. X already subtracts the stationary hourly expenditure before applying this rate. Its error is billing all four quarters even when the last portion takes only one. Y and Xtime scale the excess above stationary demand by active quarters divided by four. A failed quarter still costs time. A human cannot start another decision within that hour. Working children retain their age-based daily budget, which already includes activity.

[Pontzer et al. measured whole-day energy expenditure](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040503) including ordinary activity. Xbudget uses the difference between the two [existing](../access/README.md) [calibrations](../field-data/README.md) as a sensitivity bound. For a reference man this is 514 − (2,649 × 0.11 + 35) kcal/day. For a reference woman it is 467 − (1,877 × 0.067 + 35). The difference is scaled by the individual's existing demand factor relative to the reference mass. Only actual extra digging charges can use this allowance. Unused amounts expire each day. There is no credit against walking or resting. These earlier fits do not directly measure the proportion of digging included in a daily budget.

### 2. Diet, game and hunting

[Dietary variation among foragers](https://www.annualreviews.org/content/journals/10.1146/annurev-nutr-111120-105520) cautions against imposing one plant-to-animal ratio. In X, above 1.5 camp rations per person, visible prey usually cannot become a new hunt regardless of protein history. Y lets a fit hunter consider an available animal in daylight after a protein shortfall, even with ample food. The existing rolling meal record decays by 1/7 per day. A gap above 20% of the existing 15% protein-energy reference corresponds to less than 12% of energy from protein. This is a behavioural hypothesis, with no imposed meat quota or penalty to health. The hunter still needs visibility, skill and enough partners. The motive is at most twice the fractional gap, capped at one before taking the maximum with ordinary demand.

Large game means at least 20 kg live. Seasonal births, natural mortality, predation, flight, injury, dressing, cutting, carrying capacity, spoilage and competing scavengers still apply. The model logs gross live mass separately from accepted food. Meat delivered includes scavenged and small prey. It cannot be divided by the live mass of large kills to estimate carcass recovery. The [economic study of hunting and travel](https://www.cambridge.org/core/journals/american-antiquity/article/abs/ethnographic-and-modeled-costs-of-longdistance-biggame-hunting/A8786259780C7F6B5567713108C5C0A6) motivates comparing usable loads against actual transport costs.

### 3. Fishing

[Riverine harvesting experiments](https://www.cambridge.org/core/journals/american-antiquity/article/abs/an-economic-evaluation-of-the-potential-of-fish-utilization-in-riverine-environments/847DAB02D07C4FC128C610CA06E2930F) illustrate the high returns possible when fish concentrate. Floodplain yields cannot be transferred directly to trout streams. Y ranks observed fishing sites by expected catch energy after walking costs per trip hour, including travel home. A low-scoring site remains a fallback. Travel with fish uses actual load mass in the existing meat-carriage equation instead of a fixed 32% surcharge.

A first catch worth at least 200 kcal can lead to one more two-hour bout at the same reach if more than 40% of stock remains, the largest possible second catch fits the estimated load and daylight allows a return. Ill-timed interruptions can cancel it. The thresholds are assumptions. No free cast, fish, replenishment or probability bonus is added. A failed repeat leaves the first catch intact. Compare gross kg per bank hour against kg per full fishing hour including travel, and inspect net energy after all recorded work costs. These net figures include baseline metabolism during work, unlike studies subtracting only incremental energy.

### 4. Child care

[Multiple caregiving networks among Mbendjele BaYaka](https://pubmed.ncbi.nlm.nih.gov/37956035/) and [allonursing across cultures](https://pubmed.ncbi.nlm.nih.gov/24991682/) motivate testing a local backup carer. For an infant under six months, the model checks whether a healthy lactating mother or relief nurse is within three grid units with a clear path. If neither is available and the infant owes at least 96 kcal, the model searches nearby eligible women from the camp, favouring those without another milk-dependent child. A relief assignment can change who carries the infant. The family tree stays intact. The mother may still feed first when nearby. The normal shared 30 kcal hourly limit per donor, energy debit and priority for the donor's own infant apply.

A hungry older dependent outside camp can trigger an earlier return by a nearby caregiver or, at age three to eleven, start walking home if the route is clear and within 14 units. The usual communal meal, provisions and nursing checks still apply. A carer reassignment can repeat. The missedMilk counter means a search was needed, not that no milk was received that hour. Stocked deaths include any positive pantry or local cache at death, even for an absent resident. See [the earlier case definitions](../food-access/README.md).

### 5. Boar calendar and wolf search

[A study of 148 harvested piglets in north-eastern Poland](https://balticforestry.lammc.lt/bf/PDF_Articles/2016-22%5B2%5D/Baltic%20Forestry%202016.2_251-258.pdf) estimated 57.4% of births in March–May. Y assigns that share of annual mating opportunity to the 92 days shifted back by the 114-day midpoint of gestation. The other 273 days share the remaining hazard. This preserves the integrated seasonal opportunity under constant exposure. Mating encounters, density limits, variable gestation and survival determine realised births. Founder pregnancies are identical across arms. Actual births need not follow a sample of surviving hunted juveniles.

[Wolf spatial memory varies across individuals](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2022.768478/full). A hungry wolf in condition below 0.7 with a smoothed contact rate below 0.3 can sample routes around its current position after losing prey contact. Beyond one patrol radius the activity centre can shift 15% toward the current position if connected by land. Beyond two radii the search candidates use the centre again. These response parameters are scenario choices. Neither attack probabilities nor prey coordinates are supplied to this rule.

The calendar replays all 24 wildlife worlds. It records all boar births and counts living wolves and 10–35 kg boar at noon daily. This live-mass band includes some yearlings. For each wolf observation, nearby requires a boar in that band within 13 units. Visible additionally requires a clear path and no active evasion. These are simultaneous observations, not independent animals. Calendar rows use civil months within March–February model years. The [hourly wolf comparisons](../food-access/README.md) use the last 720 hours and two earlier comparison windows. The last surplus month is deliberately selected for success.

## Reproduction

Run from the project root using Node 22 and Python 3. Use a fresh directory for raw observations.

```sh
run_dir=$(mktemp -d)
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  for arm in X Y; do
    for mode in settled wild; do
      node experiments/river-food.mjs "$run_dir" "$arm" "$seed" "$mode" 10 access
    done
    node experiments/prey-calendar.mjs "$run_dir" "$arm" "$seed"
  done
  for arm in Xtime Xbudget; do
    node experiments/river-food.mjs "$run_dir" "$arm" "$seed" settled 3 access
  done
done
node experiments/nursing-audit.mjs "$run_dir"
node experiments/nursing-audit.mjs "$run_dir" retry
python3 -B experiments/foraging_returns.py "$run_dir" "$run_dir/report"
node --test tests/foraging-returns*.test.mjs
node build.mjs
node tests/river-view.mjs --foraging-returns
```

The report checks the archived X fields, individual losses against annual counts, monthly births against the census, and replay hashes at setup and years one and ten. Run the browser check with Chrome available locally.
