# What limits population persistence?

[Compare the histories](index.html) · [Run summaries](worlds.csv) · [Annual censuses](annual.csv) · [Daughters reaching 18](cohorts.csv) · [Previous alliance study](../refuge/README.md)

## Findings

All 32 short-calendar populations died out before year 5,000. The longest histories reached year 285 on seeds 6648 and 1104, both with the combination. The four full-calendar histories have a separate, much shorter observation limit.

**The early bottleneck is adult survival. Lack of a partner becomes common later.** Among 167 women born on the islands in years 1–25 who reached age 18 in the eight controls, 109 died before 40. The recorded cause was hunger for 83 of them. Only 15 of the 167 had no children at all. Together they had 418 children, including 181 daughters, of whom 89 reached age 18. That gives **0.53 adult daughters per adult woman** in this early cohort. This shortfall appears well before the last generation.

Among women outside pregnancy and the birth interval, the midnight checks found no healthy unrelated candidate on the island on zero of 65,011 woman-days in years 1–25. In years 101–200 this applied on 11,495 of 27,639 woman-days (42%). A candidate somewhere on the island does not guarantee a meeting. In the first period, a known candidate was too far away on 12,464 woman-days. Recording real encounters throughout the day by itself gave a median paired change of zero years on the first four islands.

### Matched comparisons

Population is summed across the four islands in each row. Hunger rates use pooled person-hours through year 100. The last column is the median of within-island changes in extinction year. Differences between group medians can give a different result.

| First four islands | Alive at 25 | Alive at 100 | Hunger deaths per 1,000 person-years | Median extinction year | Paired change in years |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control | 341 | 77 | 18.90 | 167.5 | — |
| Meetings throughout the day | 326 | 78 | 22.02 | 167.5 | 0 |
| Extra plant energy | 372 | 141 | 16.30 | 218.5 | +52.5 |
| Both changes | 433 | 220 | 15.12 | 252 | +82.5 |
| Faster digging | 344 | 76 | 20.79 | 193.5 | +20.5 |
| Shared toddler meals | 316 | 58 | 22.42 | 176.5 | −0.5 |

The shared feeding rule moved the cost of part of a meal to the common stock. It provided no extra food. In this exploratory test, 99 adult women in the early cohort had 37 daughters who reached adulthood, compared with 50 daughters for 94 women in the matched controls. This change failed to ease the replacement problem.

On the four additional islands the combined rules raised the year-100 total from 70 to 133. The paired changes in extinction year were +35, −2, +36 and +100 years, a median gain of 35.5 years. In the early cohort, 73 women had 39 adult daughters under the control and 89 women had 73 adult daughters under the combination. That moves the ratio from 0.53 to 0.82. The samples are small and the combination was selected after observing the first islands.

Across all eight paired islands, the combination increased year-100 population from 147 to 353 and year-200 population from zero to 66. The median extinction year moved from 168 to 221.5, with a paired median gain of 57.5 years. Hunger deaths through year 100 rose from 751 to 895 as more residents lived longer. The rate per 1,000 person-years fell from 18.18 to 14.28. Seven of the eight combined histories lasted longer. The last birth still preceded extinction by a median of 74.5 years with the combination and 73 years in the control.

The strongest result is the response to energy per delivered load. Extending meeting opportunities appears more useful when this constraint is relaxed. These runs cannot distinguish a poor landscape from inefficient gathering, uneven food access or excessive energy costs. A useful next test would track unmet demand by age, work, season and distance to actual stocks before changing food values in ordinary games.

### Full calendar, year 25

| Seed 6648 | Residents | Births | Hunger deaths | Hunger deaths under 18 | Women aged 18–39 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control | 61 | 84 | 58 | 8 | 17 |
| Meetings throughout the day | 62 | 108 | 57 | 24 | 13 |
| Extra plant energy | 66 | 96 | 58 | 26 | 5 |
| Both changes | 76 | 101 | 57 | 16 | 13 |

All four populations were still alive. The combined rules yielded 15 more residents than the control while recording eight more hunger deaths under 18 and four fewer women aged 18–39. These are counts from a single island with different numbers of births and years at risk. They warrant a longer age-specific follow-up before adopting the change.

## Study design

Each world starts with six camps of twelve, no immigration, finite resources, calorie accounting, a common climate stream, alliances, innovations and inherited mineral abilities. We held the founders, camp sites and starting ecology fixed within each seed. The control uses the previous alliance rules. A new decision can change the order of subsequent random draws, so one island can take a different path by chance.

The first four seeds (307, 731, 6648 and 6908) compare six rules each. We added the feeding test after reviewing the early adult mortality in the controls. We chose the combination for a second comparison on seeds 1101–1104 after seeing the early population gains. The second sample tests this combination alone against the control. Both sets use temperate Calories worlds with 48 working days per model year. The endpoint is the last death or 5,000 years, whichever comes first. The separate subarctic Wildlands pilot uses 365 days per year with a 25-year observation limit. It changes ecology, travel and settlement behavior as well as the calendar.

| Rule | Change |
| --- | --- |
| control | The daily conception trial and partner check both occur at midnight. |
| window | A successful daily trial remains valid until the next midnight. A prospective partner must be present within six units during an actual hourly check. Age, health, hunger, stored food, social ties, kinship and birth spacing still apply. The model makes no extra probability draws for retries. |
| yield | Each plant load provides 20% more usable energy on delivery, following the earlier [sensitivity experiment](../../experiments/calorie-controls.mjs). No new patches or free rations are added. This hypothetical change tests sensitivity to food value. |
| both | Apply window and yield together. |
| dig | A person who has learned the fire-shaped digging stick spends one hour instead of two harvesting tubers, roots or rhizomes. The person still travels, risks injury, depletes a patch, carries the load and delivers it. |
| feeding | At the local hearth, a one- or two-year-old can draw up to half of each caregiver meal from the actual food stock. The caregiver supplies the rest under the same eligibility rules. |

The yield multiplier and one-hour reduction are experimental contrasts. They have no claimed historical precision. The digging comparison tests the effect of making a technology more useful when learned. Some islands can go decades before it changes a recorded outcome. The first different annual record appeared in year 22 on seed 6648, 32 on 6908 and 59 on 731. All annual records on 307 matched the control.

## Reading the data

- **Population** is measured at each anniversary and at the final death. For comparisons after extinction the population is zero. Blank endpoints indicate that observation stopped earlier. The chart ends each line at its last observation. Cumulative births and deaths retain their terminal value.
- **Hunger mortality** uses deaths classified as Hunger by the engine divided by actual person-hours at risk, converted to 1,000 model person-years. Other injuries, exposure and infection can contribute to the same death. The stock ledger checks food after delivery, including transfers, caches, loss and meals. It cannot certify individual energy sufficiency. The hunger score saturates at 110.
- **Replacement** counts daughters who reached 18 per island-born woman who reached 18, including women with no children. The early cohort is restricted to women born in years 1–25. Each had time to complete reproduction and for her daughters to reach 18, or the whole population died. All-life ratios in extinct islands are necessarily depressed by terminal generations. They describe the sampled pedigrees and cannot estimate a general fertility coefficient. The cohorts file covers all eight controls, four shared-feeding worlds and the four additional combination worlds. The four original control censuses were replayed with the pedigree audit and compared byte for byte.
- **Partner availability** at anniversaries counts women aged 18–39 with at least one man aged 18–53 outside the excluded kinship lines. The last such year can miss a shorter encounter. The separate daily counts in annual.csv use one observation per woman aged 18–39 immediately after each midnight tick. The first applicable category wins in this order — pregnant or in the birth interval, low health or high hunger, less than 0.75 local ration days, no healthy unrelated candidate, no sufficiently strong bond, known partner too far away, near a known partner. These snapshots are proxies. They do not count failed conceptions. Later hours in the window can change the outcome.
- **Scope** is a closed population in these specific island models. The year lengths provide different numbers of foraging hours per generation. Neither set estimates a historical minimum population or the independent effect of magic. Ordinary games keep their previous settings.

## Reproduce

From the repository root with Node.js 22, set `out` to an empty working directory. The opt-in cohort audit writes synthetic individual records to standard error. The comparison rejects missing years and histories that end early with residents still alive. Each census checks headcounts by camp, calorie balance and shipments.

```sh
set -e
for seed in 307 731 6648 6908; do
  for arm in control window yield both dig; do
    node experiments/persistence.mjs "$seed" "$arm" 5000 48 > "$out/$seed-$arm-5000-48.jsonl"
  done
  node experiments/persistence.mjs "$seed" feeding 5000 48 --cohort > "$out/$seed-feeding-5000-48.jsonl" 2> "$out/$seed-feeding.cohort"
  node experiments/persistence.mjs "$seed" control 5000 48 --cohort > "$out/$seed.replay" 2> "$out/$seed.cohort"
  cmp "$out/$seed.replay" "$out/$seed-control-5000-48.jsonl"
done
for seed in 1101 1102 1103 1104; do
  for arm in control both; do
    node experiments/persistence.mjs "$seed" "$arm" 5000 48 --cohort > "$out/$seed-$arm-5000-48.jsonl" 2> "$out/$seed-$arm.cohort"
  done
done
for arm in control window yield both; do
  node experiments/persistence.mjs 6648 "$arm" 25 365 > "$out/6648-$arm-25-365.jsonl"
done
node experiments/compare-persistence.mjs "$out" "$out/report"
cp docs/persistence/{index.html,README.md} "$out/report/"
```
