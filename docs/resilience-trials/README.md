# Who survives the lean years?

[Compare the islands](index.html) · [Annual observations](annual.csv) · [Paired differences](paired.csv) · [Summary](summary.json)

## What lasted for 200 years?

**No island finished with a potential human pair.** In the seasonal controls four people remained on three islands across both climates. Every island in the main treatment and the later water experiment was empty of people by year 200. Early survival and long-term replacement gave very different answers.

Each row starts with 864 people across the same twelve islands. The four year columns count living people, including descendants. The last column gives the median number of years an island had any living residents, capped at 200. **A** is the previous seasonal model. **B** includes the five food and settlement changes, body reserves, stamina, protected sleep and the wolf revisions. **B + river** adds emergency water access to B.

| Climate | Rules | Year 5 | Year 50 | Year 100 | Year 200 | Median years inhabited |
|---|---|---:|---:|---:|---:|---:|
| Mild | A | 328 | 245 | 132 | 1 | 150.4 |
| Mild | B | 434 | 193 | 77 | 0 | 132.9 |
| Mild | B + river | 425 | 255 | 110 | 0 | 144.6 |
| Cold | A | 320 | 250 | 117 | 3 | 140.7 |
| Cold | B | 463 | 210 | 62 | 0 | 124.8 |
| Cold | B + river | 384 | 197 | 69 | 0 | 128.3 |

At year 100 in B + river, people still lived on 11 mild islands and all 12 cold ones. Only one island, mild 3701, had both a birth in the previous decade and a potential within-camp pair. By year 150 none did. This measure can recover if groups meet or children reach adulthood.

| Climate | Rules | Person-years | Births | Hunger deaths | Hunger deaths per 1,000 person-years | Thirst deaths |
|---|---|---:|---:|---:|---:|---:|
| Mild | A | 29,350 | 744 | 860 | 29.30 | — |
| Mild | B | 24,661 | 640 | 807 | 32.72 | 48 |
| Mild | B + river | 27,208 | 737 | 882 | 32.42 | 4 |
| Cold | A | 29,295 | 757 | 883 | 30.14 | — |
| Cold | B | 25,131 | 716 | 837 | 33.31 | 60 |
| Cold | B + river | 22,779 | 594 | 869 | 38.15 | 0 |

The original control files lack a separate thirst counter. **Compare B with B + river for water.** Deaths attributed to thirst fell from 108 to four across the two climates. The revised rule led to 68,635 emergency drinks at the bank. Nine mild islands and five cold islands stayed inhabited longer. Hunger deaths increased from 1,644 to 1,751. The two histories diverge after people change course. Those differences cannot tell us which individuals would have survived. [Replay Kiran's last journey](index.html?compare=water&metric=thirst&seed=2089&year=1&climate=cold#kiran) to see a single decision with an identical past.

## What changed inside the camps?

* **Food access.** In the first three mild years, the number of people who died hungry with no food at home but some in a distant cache fell from 397 in A to 145 in B and 152 in B + river. In B + river across both climates, 57,523 of 57,586 cache journeys brought food home. People still lost 87.6% of cached calories in the mild climate and 87.2% in the cold to spoilage over the full horizon. This includes abandoned stores. The fraction alone cannot show how much was recoverable during a shortage.
* **Other camps.** In B + river, residents chose 5,676 destinations near remembered supplies. There were 887 deliveries of early aid and 245 successful camp mergers involving 1,263 arrivals, including repeat moves. Despite that contact, the number of potential partners dwindled.
* **Sleep.** Protecting sleep improved total person-years relative to hourly decisions on ten of twelve mild islands and eleven of twelve cold islands. In the mild climate the year-five headcount rose from 286 with hourly decisions to 417 with protected nights and 434 with the full recovery rules. The 48-hour change alone had mixed results. See the [sleep audit](../night-rest.md) and [controlled stamina tests](../stamina.md).
* **Interactions.** The short trials use hourly sleep decisions. On mild islands, removing the five food and settlement changes together raised year-five population from 286 to 387. Removing stamina alone raised it to 344. These tests suggest that travel and fatigue deserve closer study. They cannot separate the individual effects of the five changes under protected sleep.
* **Wolves.** In mild conditions the share of edible wolf kills consumed by wolves rose from 54.3% in A to 75.1% in B. Every pack in these six rows was gone by the fifth census year. [Daily pack observations](../pack-diagnosis.md) trace falling prey numbers and the cost of searching for the animals that remain.

The archive covers 168 full histories and 108 five-year sensitivity runs. All 4,824 annual control observations matched the earlier seasonal experiment. The same seeds informed the changes and their evaluation. Independent islands would be needed to estimate how well these results generalise.

## How to explore

Choose an island and climate in the interactive page. Drag the year marker or step from one census to the next. Select **Hunger deaths per year** to distinguish a bad season from a small population. Then look at **Population**, **Births in the last decade** and **Potential pairs**. A living population may already have lost the ability to replace itself. The 3D links start a fresh copy at the original opening hour. They do not reconstruct an arbitrary hour from annual census data.

Choose **Water only** to compare the protected sleepers with the later emergency drinking rule. In this view the protected run moves to the A column. The B column includes emergency river access. The [hourly replay](river-case.json) answers a different question by changing just one rule at a specific point in Kiran's life.

## What happened to Kiran?

On cold island 2089, Kiran, 64, was bringing wood to Pine. The camp had water but no food. His body reserves were gone and his hunger meter had reached its maximum. He had 8.55 health points left one hour before reaching 48 hours awake. He later fell asleep on the trail, 1.42 km from camp and 426 m from a reachable freshwater bank. At 03:00 his thirst crossed 90. He had already used the three-hour allowance, so even severe thirst could no longer interrupt his sleep. At 06:00, one hour short of completing recovery, he died. The recorded cause identifies the terminal damage. Prolonged hunger had already done most of the damage.

We replayed the same history through hour 8,647. Only then did we enable emergency water access. Kiran reached a freshwater bank at 18:00 and drank from the river. After 12 hours asleep he resumed his journey. He died at 11:00 from hunger, five hours after the original death. The longer comparison starts both worlds on the first morning, so the same events need not recur there.

The [drinking rule](../../src/drinking.js) checks whether thirst will reach 90 during recovery. At 80 while awake or 90 during sleep, water can also take priority over other activities. A person uses a flask or carried water first, then looks for a reachable camp supply or dry bank beside fresh water. A nearby familiar water point remains known in darkness. Active flight still comes first. The route takes time and a drink consumes one unit only after arrival. Shore locations share the nearest water stock within the same 12-cell spacing used to generate intakes. The sea, unreachable terrain and depleted stocks cannot supply a drink. Children under three retain the caregiver rules. This is a simplified freshwater supply model without pathogens or water treatment.

## Did anyone else die of thirst?

Across the 24 runs in the first five years, the previous rule recorded 23 thirst deaths. With emergency drinking there were two. Both people had a hunger score of 110 and were already walking to water. A nearby river can help only if the person reaches it in time. [Inspect their final hours](water-losses.json).

* **Eini**, age 38, on island 9437, was 1.43 km from Lake camp at death. The closest bank with a clear route was 2.39 km away. Eini was walking towards the camp supply and had 0.22 health points left an hour before death.
* **Bani**, age five, on island 13883, turned towards a bank during a move. The last observation recorded 0.08 health points and a remaining distance of 472 m. Bani was travelling independently. How older children obtain water from adults while their families move deserves a separate test.

Two later cases followed a similar route towards a river through the western hills. **Aria**, 42, on island 3701 was still 829 m from a bank. **Soai**, 21, on island 7949 had 1.18 km to go. Both had prolonged high thirst. The model still allows exhausted travellers to rest when they cannot see a nearby source. Aria spent twelve hours resting on the trail while already severely dehydrated. The model has local perception and knowledge of a nearby home intake. Planning a longer journey between known watering places is a separate open problem.

Run `node experiments/water-losses.mjs 9437 resilient 3` and repeat with seed `13883` to reproduce the early histories. Use `3701 resilient 31` and `7949 resilient 51` for the two later ones. The `drink` action includes walking until the successful withdrawal resets thirst. All four were travelling when last seen alive.

## Design

We use the same twelve island seeds and the two climate treatments from the [seasonal trial](../seasonal-trials/README.md). Each island begins in March with 72 people in six camps, three overlapping generations and two wolf packs of four. Each seed has one terrain and one weather stream shared by its variants. We hold external arrivals and magic off. Weather stays paired even when individual actions diverge. One seed appears in both climates, so the two climates do not constitute 24 independent islands.

Each main trajectory includes 200 years of 365 days and 24 hourly transitions per day. That is 1,752,000 transitions after a common opening hour. We keep running after an extinction. The final census can still observe other species. The colder setting applies the same shorter growing season as the previous trial. It is an exploratory climate contrast. See the [climate assumptions](../seasonal-climate.md).

**A** repeats the previous seasonal gathering, storage and climate rules. **B** tests the following changes together.

1. [Physically collect food from remote caches](../cache-trips.md). Travel, carrying, eating en route, failed trips and losing a carrier all affect delivery.
2. [Consider stored food when choosing a camp](../food-outlook.md). Residents remember locations and dates. A cache can spoil before they arrive.
3. [Learn from past seasonal shortfalls](../food-outlook.md). The camp combines observations from previous months with the most recent food deliveries and expenditure.
4. [Request food before running out](../camp-support.md). Aid requires a known route, a messenger, a donor with supplies to spare and a return journey.
5. [Move small groups together](../camp-support.md) when a camp lacks potential unrelated partners. Acceptance requires a meeting and ordinary kinship checks. A failed party may return.

B also adds [body reserves, age-dependent hunger damage and stamina](../stamina.md), [protected sleep and recovery](../night-rest.md) and [wolf travel costs and return visits to carcasses](../wolf-resilience.md). Shared starting conditions refer to founders, terrain, weather and food inventories. B assigns the founders a separate energy endowment inside their bodies. This difference is deliberate. The main comparison alone cannot isolate any one change.

The **Sleep only** view uses the earlier hour-by-hour decision model with all the other resilience changes as its comparison. Full B protects ordinary sleep, measures the previous hour from the actual sleeping pose, limits stamina during extended waking and requires 12 hours of recovery after 48 consecutive hours awake. The intermediate arm protects ordinary sleep alone. It uses the earlier movement threshold for stamina. Comparisons of full B with these variants describe packages of sleep rules. They cannot isolate the effect of a specific hour threshold.

## Reading the data

* [annual.csv](annual.csv) contains 9,648 observations, including year zero. `seasonal` and `resilient` denote mild A and B. `seasonalCold` and `resilientCold` denote cold A and B. A blank cell indicates an instrument unavailable in that arm. Populations and stocks are current values. Births, deaths, deliveries, distance and exertion are cumulative. The first-three-year counters freeze at year three.
* [paired.csv](paired.csv) contains B minus A for each seed, climate and census. Fields starting with `sleepEffect` compare B with [hourly decisions](hourly.csv). Fields starting with `recoveryEffect` compare B with [protected nights alone](overnight.csv). Each of these files contains 24 trajectories and 4,824 censuses. Inhabited hours stop accumulating at the last death or the observation boundary. A positive duration difference means B lasted longer within that horizon. It does not predict survival after year 200.
* [summary.json](summary.json) includes population medians with empty islands included. Hunger mortality is total hunger deaths per 1,000 person-years lived. Ages are not standardised. A recent birth means one in the preceding ten years on a currently inhabited island. A potential pair is an eligible within-camp combination. The same person may occur in multiple combinations. The active-island list requires both a recent birth and a possible pair.
* [high-strain.csv](high-strain.csv) preserves the complete initial pilot, 24 additional trajectories. It uses B variant names in a separate file. Its higher effort per map unit, lack of quiet recovery and persistent sleep debt changed subsequent behaviour. We corrected the distance scale and recovery rule after reviewing the first-year results. Reusing the same seeds makes this exploratory calibration.
* [sensitivity.csv](sensitivity.csv) has 12 mild islands × 9 configurations × 6 censuses from year zero to five. Compare these with the hourly and high-strain runs. All use hourly sleep decisions. `stamina` removes endurance and its sleep deficit while keeping reserves. `physiology` also removes the new reserve and damage rules. `humanChanges` leaves only the wolf revision. All three are independent of the pilot strain setting. `logistics` removes the five changes together. `hunting` prevents human hunts but leaves scavenging and human movements. These last two run with both strain settings. `ageDamage` restores the old uniform hunger injury rate. The extra `addMemory` configuration enables the experimental [wolf search memory](../pack-diagnosis.md). Counts in the final column measure routes changed by this memory.
* [sleep.json](sleep.json) follows visible sleep for fourteen days. [recovery.json](recovery.json) tracks 30 days of wakefulness, interruptions and hours actually slept. Both include the Watch opening as a separate world alongside the twelve mild islands. In the annual data, protected sleep periods include recovery away from camp. A single recovery event can span several interrupted sleep periods.
* [condition.json](condition.json) isolates body energy and work in controlled calculations on the same founders. It reports model sensitivity. No clinical or archaeological study measured these simulated survival times.
* [river.csv](river.csv) follows the additional 24 full histories with emergency drinking. The `riverEffect` columns in the paired table are the river runs minus protected B. The four `drink_` counters cover successful priority drinks, excluding ordinary drinks. A drink does not reduce the remaining sleep obligation. The 14-day, 30-day and first-year sleep audits isolate earlier sleep rules before this water change.
* [unbounded.csv](unbounded.csv) contains all 24 trajectories with the original 48-hour rule. Severe hunger could defer recovery indefinitely. The main treatment limits ordinary deferrals to three waking hours in total. The `delayLimit` columns in the paired table compare these two versions. [recovery-year.csv](recovery-year.csv) follows each first-year obligation until payment, death or the end of the year. Each row has an island, climate, rule, resident ID, hours since the start, time awake and asleep, and the engine's recorded cause if the person died. Hunger and thirst hours can overlap. A death while owing sleep does not establish that sleep loss caused it.

The runner checks population counts, region and camp food energy, mouse abundance, wolf energy, carcass mass, cache inventory, transported food and body reserves at every census. The report validates calendar hours, paired climate streams and opening counts, and checks all 4,824 A observations against the previous study. Early losses in mild A come from its [individual records](../seasonal-trials/losses.csv). A distant-store death means no food at the home hearth or its co-located cache and a positive balance in another cache owned by that camp. The same distant store can coincide with several deaths. This does not establish that the food could have reached those individuals in time.

## Reproduce the study

Run the following from the repository root with Node.js 22.23.4. The quick checks rebuild the summary from the included annual tables, verify the archived viewer data, and rerun the controlled workload and reserve calculations.

```bash
node experiments/resilience-report.mjs --check
node experiments/condition.mjs | cmp - docs/resilience-trials/condition.json
node experiments/sleep-observations.mjs | cmp - docs/resilience-trials/sleep.json
node experiments/wake-pressure.mjs | cmp - docs/resilience-trials/recovery.json
node experiments/recovery-losses.mjs | cmp - docs/resilience-trials/recovery-year.csv
node experiments/river-case.mjs | cmp - docs/resilience-trials/river-case.json
python3 tools/sources.py --check
```

A complete replay takes considerably longer. The grid runs each history in a separate process, with four at a time in this example. It refuses to overwrite an existing trial. Use a fresh directory. The optional fourth command compares the new raw runs directly with the published archive by rebuilding all generated files.

```bash
work=$(mktemp -d)
node experiments/resilience-grid.mjs "$work" 4
node experiments/resilience-report.mjs "$work" "$work/report"
for file in annual.csv paired.csv hourly.csv overnight.csv unbounded.csv river.csv high-strain.csv sensitivity.csv summary.json series.js
do
  cmp "$work/report/$file" "docs/resilience-trials/$file" || exit 1
done
```

For one B world run `EVOSIM_RECOVERY=1 node experiments/annual-persistence.mjs resilient 731 200`. Adding `EVOSIM_RIVER=1` enables emergency drinking. For the earlier unlimited deferral use `EVOSIM_UNBOUNDED=1` with recovery. Set only `EVOSIM_NIGHTS=1` for the intermediate arm or omit all variables for the hourly comparison. The output is one JSON record per census. To inspect the comparison offline, keep [series.js](series.js) next to [index.html](index.html) and build the 3D viewer with `npm run build`.
