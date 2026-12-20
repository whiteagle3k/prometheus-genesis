# Herds and wolves

[Explore the census](index.html) · [Watch an alarm in 3D](../../Genesis.html) · [Annual data](census.ndjson) · [First and last months](windows.ndjson) · [Additional islands](validation.ndjson) · [Year 25 save](year25.json)

Start **Quick start → Food & packs → Follow a herd alarm**. The camera finds two or more animals fleeing towards the same escape point. The selected animal may be the target or a neighbour. **Deer migration** follows a seasonal journey. A remembered pasture can already have been depleted when the animal gets there.

## Field evidence and model assumptions

These are ecological analogues for a fictional temperate island. The studies differ in species, climate, population density and sampling. The parameters below are a first calibration by comparison with observed ranges. The small experiments cannot identify unique values or validate a reconstruction of the Pleistocene.

### Groups and detection

[Jędrzejewski and colleagues, Białowieża National Park](https://pubmed.ncbi.nlm.nih.gov/28312267/) observed mean red deer groups of 2.7 in spring and summer (SD 2.35) and 6.9 in autumn and winter (SD 6.84). The corresponding wild boar means were 6.8 and 5.7 (SD 5.16 and 4.67), with no significant seasonal difference. [Wild boar philopatry](https://zslpublications.onlinelibrary.wiley.com/doi/10.1111/jzo.12167) motivates preferential association with relatives. A [meta-analysis of mammalian vigilance](https://academic.oup.com/beheco/article/32/5/919/6307443) concerns individual vigilance. A benefit from more observers with diminishing returns is our collective detection hypothesis.

Each week animals can leave or join a local band. Older females get first priority as anchors. Offspring prefer their mothers, nursing young stay with them and boars aged two years and above travel alone. Hungry adults with condition below 0.6 may break formation. Membership IDs survive checkpoints. No movement teleports an animal. Potential members need a walkable line to the anchor. The recruitment radius in map units is 12 for warm-season deer, 26 for cold-season deer and 21 for boar. One unit represents about 166 m on this island. These are weekly association distances, much longer than the distance between neighbours during a sighting. Capacity for independent members is two plus a rounded-down exponential draw with scale 4, 16 or 11 respectively. Limited local density, travel, flight and births determine realised groups.

Before each regrouping the observer counts animals within seven map units of a living anchor over a clear path. Detached animals and solitary males count as singletons. The mean is summed animal observations divided by summed group observations. Weekly observations of the same population are correlated. The warm and cold periods are March–August and September–February. The old model has no corresponding social observations.

On a wolf approach the target's independent detection probability is 0.10 + 0.14 × agility, zero for dependent young. Nearby independent observers within sight of the wolf multiply the probability of missing it by exp(−0.15 × √extra observers). The check is before the wolf's hourly move. It has a 12-hour cooldown and requires a viable escape path. An alarm leads to up to eight hours of evasion. Neighbours need a viable route to run together. The shared counter counts draws that failed the target's own detection check and succeeded through another observer. This counts averted approaches, not deaths prevented. Human hunting keeps its own detection and strike rules.

### Seasonal movement

[GPS observations of Norwegian red deer](https://pubmed.ncbi.nlm.nih.gov/39772963/) found a 1.2-day shift in spring migration per five days of variation in peak green-up. [Merkle et al.](https://onlinelibrary.wiley.com/doi/10.1111/ele.13362) report strong spatial memory in migrating mule deer. Their work informs the mechanism by analogy across species.

The previous partial-migration scenario supplies possible summer and winter ranges to some red deer. The tropical setup has no alpine migration. Wild boar remain resident. Deer sum the mean daily production per unit area of reachable plants within seven units before grazing, capped stores and dormant allocation. The spring cue arrives after seven accumulated units or on day 56. The target day is 48 + 0.24 × (cue day − 28), rounded to the nearest day and bounded by cue availability. Nearby band members can share a departure date if their summer destinations are close. Autumn return still starts on day 245. The island has no measured NDVI or explicit snowpack. Only the response slope is taken from the Norwegian study.

An animal remembers at most one personally grazed patch within 12 units of each range centre. It compares current stock with the remembered value discounted over 90 days. The memory contains coordinates, observed stock and observation time. Return travel uses normal movement and arrival within four units. No food is reserved. The first autumn can already include returns to a spring grazing location. Calves inherit the route and build their own patch memory.

### Terrain and prey choice

[Ten winters of Yellowstone wolf kill sites](https://pubs.usgs.gov/publication/70030919) show landscape effects on risk. [Białowieża forest gaps](https://link.springer.com/article/10.1007/s13364-015-0229-x) illustrate how good feeding sites can concentrate risk. Our map tests eight short paths. Fewer than four walkable land exits indicate a bottleneck. Otherwise at least three exits with height differences above 0.8 terrain units indicate potential cover. The remaining locations are ordinary terrain. Relative risk is 1.22, 0.68 and 1 respectively. The same geometry affects escape direction, target ranking and the conditional strike probability. These terrain thresholds are experimental. A refuge can still contain a kill.

[Białowieża wolf kill rates and juvenile condition](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) and [20 Yellowstone winters](https://besjournals.onlinelibrary.wiley.com/doi/full/10.1111/1365-2656.13200) support age and nutritional condition as predictors. Wolf hunting success varied between 15% and 26% in [two Yellowstone winters](https://pubs.usgs.gov/publication/1001772). Different prey, weather and encounter definitions limit that comparison.

A candidate must be alive, reachable, visible within 13 units and outside its evasion interval. The model discounts large carcasses with a square-root reward after capping usable meat by party size. Age multipliers for deer and boar respectively are 1.55 and 1.85 under age one, 0.87 and 0.53 for intermediate ages and 1.23 for both from 75% of the reference lifespan. Low food condition adds up to 0.62 to the multiplier. It is an energy proxy, with no separate injury diagnosis. This vulnerability and terrain modify the ranking and the existing 13–23.5% pack strike probability. The resulting probability is bounded by one. The number of available victims in each class is never prescribed.

## Design

The main comparison uses seeds 731, 331, 6908, 19, 41, 83, 157, 307 and 601. Each island starts with six camps of twelve people, eight wolves, 294 red deer, 315 wild boar and the other original species. Reproduction, carcass mass, available forage and human caloric accounting retain the [previous settings](../access/README.md). Years have 8,760 hourly steps. The weather stream is shared within a pair. Individual histories diverge as travel and encounters change. Reusing seeds controls some starting variation, without making later draws identical.

- Nine inhabited islands run for ten years. Island 731 continues to year 25. One long trajectory cannot estimate a survival probability.
- Nine islands without people run for 25 years. Repeating the first five years independently reproduced all 45 annual rows byte for byte.
- The previous rules were rerun on all nine inhabited islands for two years. All pre-existing fields matched the [archived comparison](../access/census.ndjson). Later comparisons use those archived results. The previous wildlife-only runs stop at year five.
- Three inhabited islands run for three years with one component removed at a time. The solo treatment keeps maternal dependency and individual detection. Fixed range restores the old schedule and removes learned destinations. Open land keeps actual barriers and switches off terrain risk. Neutral keeps terrain and restores the original food reward and strike rule for age and condition. These contrasts change subsequent encounters and random draws.
- A second set of nine seeds, 91001–91009, was chosen after freezing the rules. Both versions ran for five years. No settings were changed using these results. These are additional simulated histories under the same landscape generator.
- The earlier pilot used a standing browse threshold and smaller recruitment radii. Its spring departures clustered around day 42 because starting stocks filled quickly. The final model uses production and wider association ranges. All reported main comparisons use the final model. No predator restocking, ungulate immigration or minimum population rule was introduced.

## Reading the counters

Each census is eight hours after the anniversary boundary, matching the original start time. Winter balances span the updates on December 1 through the last hour of February, before the next March update. Winter losses exclude human kills, which are recorded separately. Subtract wolf kills from losses to obtain deaths from remaining causes including starvation, orphaning and age. The winter balance includes births.

Groups, sightings, arrivals, alarms, attacks, kills and deaths accumulate through the selected year. The winter columns cover only that winter. Animals of known age seen repeatedly can contribute many sightings. The youngest class is under one year, independent of sexual maturity. A missing denominator has no rate. All-wolf strike success includes smaller prey and other ungulates. The age and terrain tables cover red deer and boar only. An island with wolves may have just one surviving animal. Overall and species medians are calculated separately.

The 30-day records are independent hourly replays through wolf disappearance. For each adult wolf-hour (age at least one), count any deer or boar in range along a clear path and outside its evasion interval at the start of the hour. A nearby animal may still escape. This is potential access, irrespective of hunger or pack role. The intake measure divides energy eaten by energy expended by all wolves over 720 hours. It excludes internal milk transfers. The model can temporarily draw on or replenish finite reserves. The two windows differ in season, pack size, prey composition and survivor status. The comparison describes the decline and cannot isolate a single cause.


## What the simulation produced

Medians from the same nine inhabited islands appear below. The final column counts islands with at least one wolf, including solitary survivors.

| Year | People, previous → new | Deer + boar, previous → new | Islands with wolves, previous → new |
|---|---:|---:|---:|
| 1 | 73 → 73 | 301 → 378 | 9 → 9 |
| 2 | 78 → 80 | 25 → 224 | 5 → 7 |
| 3 | 79 → 81 | 25 → 154 | 0 → 2 |
| 5 | 82 → 83 | 36 → 178 | 0 → 0 |
| 10 | 74 → 79 | 30 → 181 | 0 → 0 |

At year ten there were 71–419 deer and boar and 61–103 people per island. All nine had more deer and boar combined than their controls. Five had more people. Cumulative human hunger deaths totalled 132 across the new islands versus 165 previously. In the nine additional pairs, year-five median prey counts were 181 versus 88, with eight pairs favouring the new treatment. Median human populations were 84 versus 88. Only island 91003 retained a wolf at year five, a single survivor with no mate.

In the first winter across the original nine islands, losses other than human and wolf kills fell from 2,284 to 1,945, while wolf kills rose from 459 to 612. In the second winter the new populations started much larger (2,625 versus 778) and lost more animals in absolute terms. Both winters include substantial births. Winter end counts in the new treatment were 3,378 and 1,942 respectively. Causation cannot be assigned to any one change.

**Calibration gaps.** Across five years mean warm and cold group sizes were 2.49 and 3.60 for deer, 2.98 and 3.37 for boar. The direction of deer seasonality is consistent with the field study but aggregation remains weak. The simulated boar means are low, and the seasonal ordering differs. Of 12,275 successful alarms, 5,065 required another observer. Of 2,960 departures towards remembered patches, 2,952 ended in arrivals. This high return rate reflects short feasible routes, not evidence that the pasture still supplied food. Mean first spring departure ranged from day 47.8 to 48.1 by island. Seasonal timing remains similar across islands.

**Prey choice.** Through year five wolves caught 340 calves in 1,580 strikes (21.5%) and 1,990 deer aged at least one year in 14,231 (14.0%). For boar the figures were 3,689 of 11,766 (31.4%) under one year and 1,380 of 15,493 (8.9%) thereafter. No old-age class was struck before wolf extinction. The model tests its multiplier separately. Young made up 14.6% of recorded deer kills and 72.8% of boar kills. Białowieża reported 61% and 94% among age-identified remains from wolf scats. Those samples have different denominators. In particular the simulated deer founders start without calves or pregnancies, so no calves appear in the first year. Scat percentages should never become imposed kill quotas.

**Terrain.** Wolves succeeded on 2,121 of 15,592 strikes in potential refuges (13.6%), 5,207 of 27,153 on ordinary terrain (19.2%) and 71 of 325 at bottlenecks (21.8%). A small sample and a built-in effect limit the interpretation of the last contrast. Across all prey the pooled contact success rate was 17.2%. The four small experiments at year three yielded median deer plus boar counts of 65 without bands, 219 with the old migration rule, 101 without terrain risk and 106 without the vulnerability and reward change. The corresponding full model yielded 163 on those same three seeds.

**Wolf decline.** Median last day rose from 743 to 947 with people and from 830 to 973 without them. On the inhabited islands 31 of 130 pups lived a year. Of 202 deaths across ages, 119 were recorded as starvation. During the first and final 30 days of wolf presence, median adult hours with accessible prey fell from 98.2% to 35.1%. Energy eaten fell from 102.9% to 55.7% of expenditure. At disappearance the islands still held 33–318 deer and boar (median 91). Without people the respective access rates were 97.7% and 29.8%, with energy coverage of 104.0% and 62.2%. At year 25 on the uninhabited islands median combined prey abundance was 221, deer remained on six islands, and boar on all nine. The populations do not demonstrate stable coexistence.

**Island 731.** Population reached 89 people at year seven, then fell to 58 at year 25, including 16 children under 15. The last boar disappeared between the year 18 and year 19 censuses. There were 74 deer at year 25. The previous treatment had 45 people on this island. Use the included checkpoint for continuation. It does not contain a full rewind archive.

## Reproduction

Run from the Genesis repository with Node 20. The checked-in report can be rebuilt with `node experiments/herd-report.mjs`. It validates 384 annual rows, the earlier comparison, 90 additional paired annual rows, 18 disappearance records and the final world. The raw studies use the following commands. Use an empty results directory and keep all output files until verification.

```sh
out=${RESULTS:?Set RESULTS to an empty directory}
for seed in 731 331 6908 19 41 83 157 307 601
do
  node experiments/access.mjs spatial "$seed" 2 > "$out/spatial-$seed.ndjson"
  if [ "$seed" = 731 ]; then
    node experiments/access.mjs herds "$seed" 25 "$out/year25.json" > "$out/herds-$seed.ndjson"
  else
    node experiments/access.mjs herds "$seed" 10 > "$out/herds-$seed.ndjson"
  fi
  node experiments/access.mjs herdsWild "$seed" 25 > "$out/herdsWild-$seed.ndjson"
  for mode in herds herdsWild
  do
    node experiments/wolf-windows.mjs "$mode" "$seed" > "$out/window-$mode-$seed.ndjson"
  done
done
for seed in 731 331 6908
do
  for mode in solo fixedRange openLand neutral
  do
    node experiments/access.mjs "$mode" "$seed" 3 > "$out/$mode-$seed.ndjson"
  done
done
for seed in 91001 91002 91003 91004 91005 91006 91007 91008 91009
do
  for mode in spatial herds
  do
    node experiments/access.mjs "$mode" "$seed" 5 > "$out/check-$mode-$seed.ndjson"
  done
done
cat "$out"/window-*.ndjson > "$out/windows.ndjson"
cat "$out"/check-*.ndjson > "$out/validation.ndjson"
cmp "$out/windows.ndjson" docs/herds/windows.ndjson
cmp "$out/validation.ndjson" docs/herds/validation.ndjson
cmp "$out/year25.json" docs/herds/year25.json
node experiments/herd-report.mjs "$out"
```

[Group and risk rules](../../src/herds.js) · [Forage and migration](../../src/foodWeb.js) · [Wolf hunting](../../src/wolves.js) · [Mechanism tests](../../tests/herds.test.mjs)
