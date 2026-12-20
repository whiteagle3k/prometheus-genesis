# Why do the islands empty out?

[Explore the paired runs](index.html) · [28 run summaries](worlds.csv) · [Anniversary records](annual.csv) · [Individual hunger deaths](hunger.csv)

The new runs had more births and more potential partners within camps during the first decades. Long-term survival remains unresolved. In all eight balanced Calories runs, births stopped decades before the last person died. The median gap was 77.5 years.

## Wildlands with a 365-day year

Seed 6648, six camps, 72 founders. Each row compares two runs at year 10. The full calendar has only one seed here. Hunger deaths at ages 3–11 fell from 40 to three across the four comparisons. The first decade cannot establish long-term replacement or an effect of magic.

| Climate | Magic | Previous population | Current population | Previous hunger deaths | Current hunger deaths |
| --- | --- | ---: | ---: | ---: | ---: |
| Temperate | Off | 66 | 102 | 27 | 0 |
| Temperate | On | 92 | 108 | 8 | 1 |
| Subarctic | Off | 45 | 81 | 51 | 18 |
| Subarctic | On | 54 | 97 | 40 | 2 |

## Calories with a 48-day year

Seeds 307, 731, 6648 and 6908, each with magic on and off. Each run ended on extinction or at year 250. Seven of the eight current islands lasted longer. On 6908 with magic, extinction moved **earlier**, from year 175 to 155.

| Measure across eight worlds per rule set | Previous | Current |
| --- | ---: | ---: |
| People alive at year 10 | 431 | 708 |
| People alive at year 50 | 157 | 392 |
| People alive at year 100 | 38 | 144 |
| Possible same-camp pairs at year 100 | 0 | 24 |
| Births across entire lifetimes | 543 | 1,354 |
| Locally born women reaching 18 | 132 | 357 |
| Of those, with locally born mothers | 41 | 197 |
| Median year of last birth | 85.5 | 104 |
| Median year of extinction | 152 | 187.5 |
| Worlds alive at year 250 | 0 | 0 |

The early gains shifted the main pressure onto the food supply. The old runs recorded 315 deaths from clashes, the new runs zero. De-escalation may be too strong in the short model. Hunger deaths rose from 366 to 901 as the population and time at risk grew. Even after accounting for the difference in exposure, the approximate rate went from 17.1 to 18.5 per thousand person-years. Exposure is the trapezoidal sum of annual population counts starting at 72. The final partial year contributes a negligible rounding error.

On seeds 731 and 6648, with both settings of magic, the abundant preset (1.45 supply multiplier) left 196 people alive across four islands at year 100. Their matched balanced runs had 63. Even the abundant islands declined from peaks of 128–131 each to 32–61. The experiment ended at year 100 for this comparison.

### Is food available elsewhere?

An hourly audit of all four current balanced Calories worlds with magic found 461 hunger deaths. In **411 cases (89%)**, the person's own camp and local cache were empty while a different inhabited camp held at least one reference day of food per member. Excluding households that had just lost their last member leaves 405 of 455 cases. For deaths with a stocked alternative, the median straight-line distance to the nearest such camp was 42 map units. These observations identify uneven access. They do not establish that the other group could have spared food or delivered it in time.

The [loss audit](hunger.csv) samples the end of each death hour, after any concurrent deliveries, relocations or camp closures. It records the number of people remaining in the home camp and whether the person was within six units of it. Distance is rounded in map units. Seasons run from spring (0) to winter (3). There were 172 deaths in spring, 262 in summer, 20 in autumn and seven in winter. The recorded season can lag the shortage. In this calendar, one season is 12 days and a continuous 0.32 health loss per hour takes over 13 days to drain 100 health on its own. The audit repeated each run and reproduced every annual record exactly.

A useful next experiment would compare ordinary trips with requests for help from known neighbors. Charge time and food to the carrier, protect the donor's minimum stock, track rejected requests and measure whether deaths merely move to the donor group.

## Crystal schools and dynasties

The four current balanced Calories runs with magic produced 11 distinct teacher–technique schools. There were five changes of mediator, no direct parent-to-child succession and six partner choices where an observed skill changed the selection. There were 117 encounters over a scarce crystal discharge and zero attack attempts from those encounters. Repeated encounters may involve the same people. No conflict or succession is guaranteed.

A school needs a specialist with eight successful uses of one technique and two local pupils who have each used it successfully. Schools raise the chance of a lesson. A mediator needs adult status and practicing pupils. A child must qualify independently. Mediation counts impulses reduced below the attack threshold before routine conflict resolution. A dynasty requires three consecutive generations of specialists in one effect. Teachers may be unrelated.

On seed 731, **Kiran → Igam → Ige → Aial → Kita → Yarrek → Ilur** form [seven generations of light specialists](lineage.csv). Only three of the six links were also lessons from that parent. Igam learned from Erron and became a specialist two years before Kiran. Ilur learned from Nava and made 73 successful repeats. The independent dynasty run requested 5,000 years and stopped at extinction in year 242. The seven generations describe a pedigree, with no requirement for continuous practice between generations.

## Why the population falls

In the [earlier family archive](../dynasties/people.csv), hunger was the recorded cause for 78 of 90 deaths at ages 3–11 in the two Wildlands runs. In the ten earlier Calories runs, 458 of 1,248 deaths were attributed to hunger and 332 to clashes. These are counts among deaths. They do not measure the risk for a child who is alive.

In the old model a person could return with food, yet a hungry child at the same hearth could miss out while another resident ate first. A well-fed person gained no energy reserve for the next shortage. A camp of three needed the same ten reference portions as a camp of fifteen before conception was possible. On the short calendar, split groups had no organized partner visits and lacked the regional rules for caches and de-escalation.

Consider seed 6648 with magic in the new Calories run. There were 87 residents at year 20, 35 at year 60 and 15 at year 80. The last birth fell in year 80. At year 90 there were 11 residents, three women aged 18–39, no local pairs and two possible cross-camp pairs. The last possible pair in the annual samples appeared in year 105. The last person died in year 142. Over that final period nobody was recorded as dying of hunger. A late census alone would miss the earlier food crisis.

### What changed

- Each delivery and daily meal lets hungry camp members aged three or older within six map units share the stock in partial portions. Younger children already draw energy from a caregiver. The conception threshold now uses the hearth and its own local cache, with at least 0.75 reference days per person. A reference day is 2,400 kcal.
- After preservation and sharing, a surplus beyond 1.5 reference days per resident can fund extra meals for people with little food debt. Each person starts with zero stored energy. At most a quarter of a body-adjusted daily ration goes into this process per day. The model stores 80% of that meal, capped at 30 such days. It spends the reserve against unmet demand. It never recycles the balance of a deceased person. These are scenario assumptions. [A published mobility and sharing model](https://www.nature.com/articles/ncomms6789) uses a 30-day energy ceiling for family units. EvoSim tracks individuals and separately models caches. [A study of Hadza food distribution](https://www.jasss.org/25/3/5.html) motivates testing spatial sharing. Neither paper validates these parameters for prehistoric islands.
- Foragers search farther during shortages. On the short calendar, observed gathering sites can be reported at home for up to seven days. The report can be wrong if another forager depleted the patch. Wildlands retains its existing spatial memory. A returning scout settles unused rations before taking more. A raid still needs a known inhabited target and enough supplies to leave a half-day buffer.
- Split groups remember their former neighbors. Fixed camps can attempt visits for five years after contact. Mobile groups use their existing one-year limit. Small households can walk to a known better supplied camp that has room, up to 15 after reunification. The host stock check assumes the host can communicate willingness to take people in. Children stay with their mothers during a split. Close kin cannot qualify as partners.
- The short calendar now uses the existing conflict de-escalation mechanism and an eight-day cache capacity. Regional worlds keep their 60-day storage rule. Neither food nor new people are injected when the population falls.

### Reading the evidence

All experiments start from six camps of twelve, including two children aged five and six per camp and ten founders aged 16–41. That narrow age distribution can amplify demographic waves. All islands are closed. There is no immigration or return after extinction. The control and current rules start with the same seed. Different decisions change future draws, so a matched seed does not guarantee identical events. These are exploratory runs chosen from prior examples. Several rules changed together and a single cause cannot be assigned a specific share of the improvement.

The 365-day Wildlands runs include spatial ecology and seasonal mobility. The 48-day Calories runs use a simpler ecosystem. They cannot be converted into equivalent full years by multiplying a time scale. The models track calorie deliveries and withdrawals, but the hunger meter still saturates. The supply audit checks bookkeeping from arrival at camp, including caches, spoilage, transit and theft. It cannot certify that all metabolic needs were met. Death labels identify the final recorded condition and may miss contributing causes.

[Annual records](annual.csv) contain anniversaries and the hour of extinction, rounded up to its year. No extra population rows were generated after the last death. Births, deaths, visits, settlements, schools and other event counts are cumulative. Blank cells indicate unavailable mechanisms. The field `mothers` counts all living women aged 18–39 regardless of parenthood. Pair counts combine those women with men aged 18–53, excluding shared ancestry through grandparents. The same person can appear many times. These counts ignore distance, preferences, pregnancy, health and current food. The previous short model allowed some more distant relatives, so these standardized counts do not perfectly match earlier conception rules.

In the [run summaries](worlds.csv), the last pair years are annual snapshots. A birth can follow a year with no sampled pair. `adultWomenBorn` counts locally born women who reached 18. `adultDaughtersOfLocals` is the subset whose mothers were also born during the run. These figures describe realized lineages and depend on truncation or extinction. They are unsuitable as estimates of an intrinsic replacement rate.

### Reproduce

Run from the project root using Node.js 22. Output contains one JSON object per line. The final optional argument selects balanced (`normal`) or abundant (`rich`) resources. The magic switch is 0 or 1. The `food` variant enables the new survival rules without schools.

```sh
for magic in 0 1; do
  for rules in legacy current; do
    for seed in 307 731 6648 6908; do
      node experiments/survival.mjs calories "$seed" "$magic" 250 "$rules"
    done
    for zone in temperate subarctic; do
      node experiments/survival.mjs "$zone" 6648 "$magic" 10 "$rules"
    done
  done
  for seed in 731 6648; do
    node experiments/survival.mjs calories "$seed" "$magic" 100 current rich
  done
done
node experiments/survival.mjs calories 6648 1 250 current --losses
node experiments/dynasties.mjs calories 731 5000 --current
```

The loss audit writes to standard error. The dynasty runner stops at extinction by default. Existing saves, old queued jobs and historical low-level experiments retain their earlier physics. New wizard and server worlds activate cooperation when calorie accounting is enabled. Crystal culture requires magic. The quick introduction still uses its existing simplified food rules.
