# Does moving game away from camp change survival?

After 200 short years **all four Watch populations survived** and **all four Calibrated populations died out**. In each preset the new rules improved the outcome on one seed and worsened it on the other. The consistent change was the time it took to carry meat home.

![Annual population by seed and preset](population.svg)

## Watch now

The table shows residents at each census, wild animals at year 200, cumulative successful hunts and mean hours spent carrying meat home. The delayed switch on 6648 is identical to B.

| Seed | Run | People at 50 | At 100 | At 150 | At 200 | Animals | Hunts | Return hours |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 175 | 240 | 264 | 310 | 52 | 243 | 4.37 |
| 6648 | B | 149 | 210 | 271 | 351 | 321 | 2,196 | 10.16 |
| 731 | A | 178 | 236 | 297 | 344 | 144 | 636 | 7.24 |
| 731 | B | 188 | 228 | 284 | 329 | 189 | 606 | 10.92 |
| 731 | Delayed | 169 | 239 | 310 | 387 | 98 | 245 | 8.38 |

All four main worlds still had births in year 200 and each had 12 occupied camps. The final population across the two seeds rose from 654 to 680. The hourly average per island across the entire run fell from 228.9 to 221.9. The final census alone misses that reversal.

The pooled meat return rose from **5.94 to 10.34 hours**. Meat supplied just **0.43%** of accepted food portions in each arm. Plants accounted for over 97%. Hunger deaths rose from 148 to 159, or 1.62 to 1.79 per 1,000 person-years.

On 6648, more animals survived and hunters recorded more kills under B. On 731 the initial avoidance rule moved a single animal. Compare B with the delayed switch to see how much a small initial difference can change the trajectory. Two pairs cannot give a reliable average effect.

## Calibrated

No population reached the end of year 200. Switching rules moved the year of extinction in opposite directions. The last birth gives an earlier sign of trouble. Every main run went at least 49 short years without a birth before the final death.

| Seed | Run | People at 50 | At 100 | Last birth year | First empty census | Hunger deaths | Meat kcal per person-day |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | A | 43 | 27 | 116 | 200 | 83 | 117.3 |
| 6648 | B | 40 | 6 | 83 | 133 | 100 | 90.5 |
| 6648 | Delayed | 36 | 22 | 108 | 187 | 91 | 51.3 |
| 731 | A | 45 | 9 | 91 | 144 | 133 | 99.5 |
| 731 | B | 62 | 18 | 111 | 170 | 97 | 60.6 |
| 731 | Delayed | 31 | 12 | 105 | 159 | 115 | 79.9 |

The timing is sensitive to the first decisions. Seed 6648 lost its last resident in year 133 with B from creation and in year 187 with a delayed switch. Both comparisons still show longer trips and less meat per person than A.

Across the two main pairs, the return trip rose from **5.19 to 7.43 hours**. Completed trips fell from 5,977 to 3,558. Meat delivered per person-day fell from **108.6 to 74.2 kcal**. The share of calories eaten as meat fell from 4.00% to 2.95%. The largest difference in delivery came early, averaging 178.7 versus 89.3 meat kcal per person-day over the first 25 years.

There were fewer recorded hunger deaths in B (197 versus 216) and fewer people at risk over time (10,033 versus 11,490 person-years). The pooled rate rose from **18.8 to 19.6 hunger deaths per 1,000 person-years**. Rates rose on 6648 and fell on 731.

At year 100 the two B islands held a combined 24 people. There were two subsequent births and 26 deaths, none attributed to hunger. In A, 36 remained, followed by four births and 40 deaths, seven attributed to hunger. All four final deaths were recorded as background mortality. Earlier hunger losses may have changed later opportunities to have children. The data cannot establish why births stopped.

### A sudden loss on seed 6648

In year 86 of B, the population fell from 24 to 8. All 16 deaths were attributed to hunger. Residents recorded one successful hunt and the wildlife census ended the year at 719. Deliveries averaged about 1,864 kcal per person-day, including 30 from meat. Recorded expenditure averaged 2,286. Deliveries exclude use of existing stocks. Local potential pairs dropped from two to zero, with no pregnancy at either census. No more births followed.

To investigate this episode, filter the CSV to Calibrated, 6648, B and subtract the cumulative counters at year 85 from those at year 86. Individual routes and the distribution of provisions within camps would require a finer-grained replay.

[Hunting, mobility and diet in Drobyshevsky's work](../hunting-research.md#how-could-a-camp-starve-with-719-animals-on-the-island) suggests how to separate finding prey from carrying food home.

## Ecological limit

Wolves were absent by the year 23 census in all eight main runs. The first wolf-free census in Watch was year 15 versus 7 on seed 6648 and 23 versus 15 on seed 731. In Calibrated it was 18 versus 16 and 23 versus 23. Long-term competition with wolves is largely absent in these runs. Calibrated still had 661–725 wild animals per island at year 200. This count includes non-prey species and says little about what a particular camp could reach.

## Methods

The [simulation runner](../../experiments/camp-survival.mjs) uses engine revision `56cfd51` and Node 22.23.4. One run covers 230,400 hourly steps, from world hour 8 to 230,408. Each short year has 48 days. All worlds begin with six camps of twelve people. Both seeds use the same map preset. The initial people, camp locations and climate stream match within each pair. The two seeds are separate histories. Annual observations from the same world are correlated.

- **A** starts with `avoidCamps: false`. **B** starts with `avoidCamps: true`, as in a fresh interactive world. See [the avoidance rules](../ecology.md#how-close-does-game-come-to-camp).
- **Watch** uses the Watch now settings, including magic. The model counts food in portions. **Calibrated** retains magic and adds seasonal wildlife, alliances, a calorie budget and the combined field calibration. In Calibrated, B also corrects the cost of walking with a load. Its A/B difference measures the joint change. Comparing the levels of the two presets cannot isolate the effect of calories.
- **Delayed** starts with the entire A world and switches on B immediately before the first tick. This holds initial wildlife positions and first decisions fixed. The same seed alone does not guarantee identical decisions once wildlife moves. In Watch 6648 the ordinary B start already matches this control exactly. Its results are reused.
- No immigration, interventions or rewind. Runs continue after the last death. These are exploratory comparisons on two seeds. The 365-day Regional model is outside this test.

## Reading the annual data

The [CSV](annual.csv) includes the start and every completed year of each distinct trajectory. Counts of residents, occupied camps, animals, wolves, local potential pairs and pregnancies are snapshots. A potential pair in the same camp measures availability under the model's age, health and kinship filters. It does not predict a birth. The first empty census is the year containing the last death. When population reaches zero, `lowHour` gives the elapsed hour of extinction. The last birth year is the last interval with an increase in cumulative births.

All other flow counts are cumulative. A hunt counts a human kill. A meat trip runs from pickup to unloading at home, including scavenged meat. A single kill can supply several trips. The mean is total loaded hours divided by completed trips. The calorie columns for deliveries use the amount accepted into stores. Watch columns use accepted food portions. Blank fields are unavailable in that preset.

A hungry camp-day means at least one resident exceeded 95 hunger at the daily census. Hunger deaths are those assigned that cause by the engine. Background mortality includes age-specific risk. For a pooled rate, sum the numerator and exposure across the two seeds first. Divide `personHours` by 24 for person-days or 1,152 for short person-years.

## Reproduce

From the repository root, set `RUN_DIR` to an empty working directory and run the following commands. The [report builder](../../experiments/camp-survival-report.mjs) checks the census, death totals and elapsed exposure before writing the CSV and chart.

```sh
set -eu
: "${RUN_DIR:?Set RUN_DIR to an empty working directory}"
for preset in watch calibrated; do
  prefix=""
  if [ "$preset" = calibrated ]; then prefix="calibrated-"; fi
  for seed in 6648 731; do
    for arm in A B; do
      node experiments/camp-survival.mjs "$seed" "$arm" "$preset" > "$RUN_DIR/$prefix$seed-$arm.ndjson"
    done
    if [ "$preset" = calibrated ] || [ "$seed" = 731 ]; then
      node experiments/camp-survival.mjs "$seed" B "$preset" delayed > "$RUN_DIR/delayed-$prefix$seed-B.ndjson"
    fi
  done
done
node experiments/camp-survival-report.mjs "$RUN_DIR" "$RUN_DIR/report"
```
