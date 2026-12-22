# Two wolf packs and six camps over 200 years

[Interactive comparison and live 3D copies](index.html) · [Annual censuses](annual.csv) · [Wolf records](wolf-history.csv) · [Wolf research](../annual-wolves.md) · [Mobility research](../annual-mobility.md)

**People remained in all eight runs. Wolves were gone from all eight by year five.** More pups reached age one under the revised wolf rules. A successful hunt could still leave a pack short of food. Requiring families to travel with their supplies reduced camp moves, and the long-term population response varied across islands.

## Design

We ran two matched comparisons on each of two closed temperate river islands. Each scenario starts at 08:00 on 1 March with 72 people in six three-generation camps, eight adult wolves in two packs, 294 deer and 315 boar. The [regional map](../../src/seasons.js) represents about 655 km². Land, food supply, family structure, seasonal prey movements, camp avoidance by wildlife and the rules for human cooperation are shared. Magic, immigration and restocking are off.

| Arm | Wolf rules | Residential mobility |
| --- | --- | --- |
| A · Control | Earlier Wildlands | Earlier regional relocations |
| B · Wolves | Energy, feeding, care and mating treatment | Earlier regional relocations |
| C · Mobility | Earlier Wildlands | Return reports, carry supplies and settle on arrival |
| D · Combined | Same as B | Same as C |

Each island runs for **1,752,000 hourly decisions** across 200 non-leap years. Each year lasts 8,760 hours. No steps are skipped after an extinction. This differs from the earlier [48-day experiment](../fieldcraft/README.md) in both the calendar and the underlying rules.

Compare B with A and D with C for the wolf treatment. Compare C with A and D with B for mobility. Each treatment changes several rules together. The same seed gives matching starting conditions and a separate weather stream. Subsequent choices change the order of other random draws. With just two seeds, individual histories and differences between them are more informative than a pooled estimate of the probability of survival.

## People and seasonal moves

![People at every annual census and elapsed time to the last wolf on the two islands](population.svg)

People survived on both islands in all four scenarios. That is a low bar. In the combined scenario on island 6648, **seven people shared one camp at year 200**. The last birth was 15.89 years earlier. The last annual census with a potential pair was at year 184. The final hunger death was recorded by year 133. Late decline continued after that recorded source of mortality ceased. On island 731 in D, 18 people remained in two camps and there was a birth in the final year.

| Island | Arm | Year 5 | 25 | 50 | 100 | 150 | 200 | Camps at 200 | Potential pairs at 200 | Years since birth |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 81 | 86 | 52 | 48 | 53 | 46 | 4 | 5 | 1.94 |
| 6648 | B | 78 | 71 | 51 | 48 | 37 | 43 | 4 | 6 | 2.08 |
| 6648 | C | 79 | 82 | 35 | 39 | 24 | 20 | 2 | 0 | 3.52 |
| 6648 | D | 81 | 89 | 45 | 27 | 16 | 7 | 1 | 0 | 15.89 |
| 731 | A | 75 | 89 | 67 | 46 | 30 | 17 | 2 | 1 | 1.42 |
| 731 | B | 77 | 86 | 62 | 54 | 39 | 37 | 3 | 1 | 3.32 |
| 731 | C | 81 | 88 | 70 | 30 | 39 | 26 | 2 | 10 | 0.84 |
| 731 | D | 72 | 76 | 62 | 39 | 31 | 18 | 2 | 4 | 0.01 |

A potential pair is a within-camp combination passing [the census filters](../../src/world.js). This is a snapshot. Individuals can appear in several combinations. The count excludes potential partners in other camps and does not assess current pregnancies, future maturation, social bonds or whether a birth will occur.

**The population effect changed with the island and the other treatment.** On island 6648 changing mobility left 26 fewer people under the earlier wolf rules and 36 fewer under the new wolf rules. On 731 the same comparisons were +9 and −19. The combined treatment ended 39 people below control on 6648 and one above it on 731. A change in the wolf rules can alter downstream random draws long after wolves have gone. We cannot ascribe all later differences to competition for game.

### Food and mortality

| Island | Arm | Births | Deaths | Hunger deaths | Hunger per 1,000 person-years | Plant kcal (%) | Boar at 200 | Hares at 200 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 386 | 412 | 164 | 13.92 | 93.85 | 456 | 37 |
| 6648 | B | 355 | 384 | 133 | 12.70 | 93.63 | 437 | 0 |
| 6648 | C | 240 | 292 | 102 | 12.73 | 92.90 | 493 | 118 |
| 6648 | D | 254 | 319 | 131 | 16.67 | 92.99 | 494 | 0 |
| 731 | A | 311 | 366 | 93 | 9.32 | 93.58 | 453 | 0 |
| 731 | B | 384 | 419 | 118 | 10.59 | 93.91 | 420 | 0 |
| 731 | C | 331 | 377 | 135 | 13.72 | 93.54 | 412 | 0 |
| 731 | D | 318 | 372 | 129 | 14.21 | 93.39 | 479 | 0 |

The hunger rate is `8,760,000 × hunger deaths / person-hours alive`. It includes deaths classified as hunger by the decision engine. Other causes can involve food stress. Total hunger deaths fell from 164 to 131 between A and D on island 6648, yet exposure-adjusted mortality rose from 13.92 to 16.67. There were far fewer people living through the later years in D. On 731 the rate rose from 9.32 to 14.21. Fewer births also mattered, especially on 6648.

By the year-32 census all eight runs had lost their deer. All still had boar at year 200. Plants provided **92.9–93.9%** of the food calories recorded as eaten across the 200 years. These shares reflect the model's camp and provision accounts, with nursing transfers internal to families. Human diets here place little direct weight on wild meat. This limits any claim about historical human–wolf competition. Compare the [evidence on hunting and diet](../hunting-research.md) before generalising.

### How often did camps change location?

| Island | Arm | Moves | Moves per camp-year | km per move | Spring | Summer | Autumn | Winter | Winter + spring (%) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 4811 | 4.24 | 4.49 | 1800 | 531 | 711 | 1769 | 74.18 |
| 6648 | B | 4311 | 4.20 | 4.45 | 1620 | 469 | 629 | 1593 | 74.53 |
| 6648 | C | 2915 | 3.65 | 4.56 | 1067 | 436 | 371 | 1041 | 72.32 |
| 6648 | D | 2620 | 3.36 | 4.50 | 1034 | 341 | 292 | 953 | 75.84 |
| 731 | A | 3764 | 3.83 | 4.73 | 1335 | 471 | 549 | 1409 | 72.90 |
| 731 | B | 4356 | 4.05 | 4.67 | 1670 | 511 | 558 | 1617 | 75.46 |
| 731 | C | 3055 | 3.23 | 4.66 | 1224 | 369 | 328 | 1134 | 77.18 |
| 731 | D | 3147 | 3.55 | 4.55 | 1224 | 398 | 379 | 1146 | 75.31 |

The frequency is `365 × moves / occupied camp-days`. Average distance is the displacement computed from grid routes divided by completed moves. C and D had fewer recorded relocations per occupied camp-year in all four matched comparisons. Travel distance per move stayed similar. Winter and spring together account for 72–77% of recorded moves. These are counts by season, without adjustment for the number of occupied camps in each season. The mobile variants averaged 3.23–3.65 moves per camp-year, below the [cross-cultural median](../annual-mobility.md) of 5.5. Applying a fixed annual quota would hide the role of local water and food.

## When did the packs disappear?

All eight populations lost their last wolf before the fifth anniversary. On island 6648 the wolf treatment extended persistence by 639 days with the earlier relocation rules and 144 days with group travel. On island 731 those differences were about 44 and 7 days. Combining both changes extended persistence relative to A by about 22 and 59 days respectively.

| Island | Arm | Last pair day | Last litter day | Last wolf day | Litters | Pups | Reached age 1 | Starved | Orphaned | Early loss | Age |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 931 | 739.7 | 948.1 | 2 | 18 | 0 | 20 | 0 | 6 | 0 |
| 6648 | B | 1586 | 1099.7 | 1587.3 | 3 | 18 | 7 | 20 | 0 | 5 | 1 |
| 6648 | C | 819 | 748.7 | 825.7 | 2 | 16 | 3 | 11 | 5 | 8 | 0 |
| 6648 | D | 969 | 366.7 | 970.0 | 1 | 9 | 5 | 13 | 0 | 4 | 0 |
| 731 | A | 814 | 371.7 | 816.1 | 1 | 6 | 4 | 12 | 0 | 2 | 0 |
| 731 | B | 838 | 77.7 | 860.5 | 1 | 8 | 6 | 14 | 0 | 2 | 0 |
| 731 | C | 867 | — | 868.5 | 0 | 0 | 0 | 8 | 0 | 0 | 0 |
| 731 | D | 871 | 77.7 | 875.4 | 1 | 8 | 4 | 12 | 0 | 4 | 0 |

A confirmed pair means two living adults of opposite sexes in one pack with reciprocal partner IDs who pass the model’s kinship check. We check once a day. Hours of birth and death are measured from the opening census. A pair could have been intermittent. Island 731 in C had a pair without a litter. D produced one litter per island. Counts of deaths cover all ages, including founders. Early loss is a modelled background risk during dependency. The orphan category covers deaths after reserves run out without a living provider during dependency.

Across the two seeds, 4 of 24 pups in A and 13 of 26 in B reached one year. The corresponding counts were 3 of 16 in C and 9 of 17 in D. These are counts of first birthdays before extinction. The model still lost both packs even where more pups survived. **110 of 147 wolf deaths were attributed to starvation.** Pair loss alone cannot account for this result.

## Why did hunting fail to cover costs?

Each row measures the **last 720 hours ending at local wolf extinction**. The first numeric column is the exception. It uses the full period with wolves and divides ungulates killed by all wolf-hours divided by 24, including dependent young. This rate and the measurements from [Białowieża](../annual-wolves.md) have different age structures and prey mixtures.

| Island | Arm | Ungulates per wolf-day | Wolves at start of window | Ungulates killed | Hares killed | Eaten kcal | Spent kcal | Covered | Deer left | Boar left |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 0.104 | 10 | 17 | 1 | 529760 | 976087 | 54.3% | 9 | 150 |
| 6648 | B | 0.106 | 8 | 19 | 0 | 731500 | 968169 | 75.6% | 6 | 79 |
| 6648 | C | 0.106 | 8 | 6 | 7 | 443520 | 619598 | 71.6% | 6 | 123 |
| 6648 | D | 0.096 | 8 | 16 | 2 | 555940 | 1040967 | 53.4% | 8 | 72 |
| 731 | A | 0.099 | 8 | 12 | 0 | 605220 | 1036072 | 58.4% | 27 | 114 |
| 731 | B | 0.078 | 5 | 8 | 2 | 104720 | 270718 | 38.7% | 5 | 54 |
| 731 | C | 0.121 | 4 | 15 | 5 | 412720 | 649584 | 63.5% | 28 | 207 |
| 731 | D | 0.077 | 7 | 19 | 2 | 412720 | 722667 | 57.1% | 6 | 32 |

The animals still ate in every final window. Their intake covered 39–76% of expenditure, with tissue reserves covering the rest. The window ends at death by design. A negative balance in that window cannot establish the upstream cause. At loss the island still held 5–28 deer and 32–207 boar. These counts include juveniles and distant herds. They say little about kilograms of accessible food. Wolves can also scavenge, so dividing all calories eaten by kills would misstate the yield per kill.

One important constraint is the starting prey supply. [Regional scaling](../../src/seasons.js) assigns only about a tenth of the reference forest density over the full island, roughly 0.45 deer/km². The next comparison should separate habitat area and prey production from handling losses, prey age and access to a carcass. An unlimited replacement herd would conceal this constraint.

## From observations to rules

* [Wolf treatment](../annual-wolves.md). We compared two different field estimates of energy expenditure for the same animals. Daily reference cost fell from 21.8 to 15.8 MJ. We kept seasonal adjustments and the absolute reserve capacity. Hungry followers can eat from finite nearby carcasses. An orphan aged at least 28 days can follow a local adult from the pack. Background pup mortality uses a Yellowstone emergence benchmark. Island-born wolves can seek a partner at 22 months. Season, health, partner availability and relatedness still constrain reproduction.
* [Seasonal travel](../annual-mobility.md). All groups assess water, reported foods, winter foods and caches. A and B register the move and shift the store at departure, then residents travel. C and D wait for returning scouts with reports no more than 90 days old, carrying a snapshot of local resources. Weekly reviews at dawn require at least 55 days of residence or 18 during a shortage. The group must be able to carry its stock. Provisions leave the store, loaded walking costs more energy and the camp changes location on arrival. A competing claim or a trip taking more than 48 hours can trigger a return. Cancelled trips earn no relocation. Caches remain in place and spoil.
* **Limits.** The field studies cover different societies, seasons, prey and methods. Thresholds, travel costs and den risks are assumptions. Spring starts in March, summer in June, autumn in September and winter in December. A difference near a seasonal boundary may reflect recording at departure versus arrival. The 44-step route limit gives an upper bound near 7.3 km per residential move. Longer return trips and logistic hunting parties count separately from residential displacement.

## Reproduce the comparison

Use Node.js 22 from the repository root. The published runs used 22.23.4. The following example creates a working directory for the data. The two directories passed first to the report command can be the same when diagnostics are collected during the full run.

```sh
STUDY=$(mktemp -d)
mkdir -p "$STUDY/raw" "$STUDY/report"
for arm in control wolves mobility combined
do
  for seed in 6648 731
  do
    node experiments/annual-persistence.mjs "$arm" "$seed" 200 "$STUDY/raw/$arm-$seed.json" > "$STUDY/raw/$arm-$seed.jsonl" || exit 1
  done
done
node experiments/annual-persistence-report.mjs "$STUDY/raw" "$STUDY/raw" "$STUDY/report"
cmp "$STUDY/report/annual.csv" docs/annual-persistence/annual.csv
cmp "$STUDY/report/wolf-history.csv" docs/annual-persistence/wolf-history.csv
```

The published wolf diagnostics came from separate five-year replays. All 48 opening and annual census lines through year five matched the corresponding long runs byte for byte. The runner checks births, deaths, prey counts, carcass stocks, calories delivered to camps and the wolf energy balance. The report checks all 1,608 censuses against calendar time, climate stream states, counter identities, terminal events and the detailed wolf records. The browser uses the same [initial conditions](../../src/annualPersistence.js) to start a new 3D copy. This copy starts on the first morning regardless of the graph cursor.

The research controls are opt-in. The previous calendar and wildlife rules still apply to existing saves. For the new scenarios, the browser keeps manual saves separate by island and treatment. Opening the link starts a fresh observation.

### Reading the files

* `annual.csv` contains one row per island, scenario and year including year zero. Living populations, occupied camps, `possiblePairs`, `adultPairs`, `packs` and prey counts are snapshots. Human pair combinations may share a candidate. The remaining activity and exposure counts are cumulative. Take successive differences for one year. `climate` is the weather generator state.
* `lastBirth`, `humanEnd`, `lastLitter` and `wolfEnd` are elapsed hours or zero if the event has not occurred. `lastPairDay` and `pairDays` use daily observations. `wolfDays` sums living wolves at those observations. `wolfKills` includes small prey. `plants`, `meat` and `fish` are kcal eaten from the three tracked food sources.
* `wolf-history.csv` includes the opening census, annual observations while wolves remained, and two endpoints for the last 30 days. Some intervals overlap. Subtract the `beforeLoss` counters from `loss` for the terminal window. Energy fields are in kcal, rounded for output. `milk` is an internal transfer from a provider. The tissue ledger reconciles initial energy plus intake with expenditure, energy removed at death and remaining reserves.
