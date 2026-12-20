# Beyond the first winter

[Explore the results](index.html) · [Watch the hunters](../../Seasons.html) · [Download all censuses](observations.ndjson) · [Year 100 save](year100.json) · [Previous calendar study](../annual/README.md)

## What changes survival?

All nine islands retained people through year ten. The median population rose from 72 to 83 in year two and fell to 68 by year ten. The small-territory control lost most residents even with storage, mobility and conflict resolution. Food caches and relocation generally helped, with exceptions on individual islands.

| Elapsed time | People, median (range) | Camps | Red deer | Wild boar | Islands with wolves | Hunger deaths | Clash deaths |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 year | 73 (67–78) | 6 | 36 | 145 | 8/9 | 8 | 0 |
| 2 years | 83 (71–88) | 9 | 21 | 113 | 4/9 | 15 | 0 |
| 5 years | 70 (59–94) | 9 | 16 | 68 | 0/9 | 143 | 1 |
| 10 years | 68 (51–90) | 9 | 27 | 55 | 0/9 | 252 | 2 |

Counts for occupied camps and animals are medians. Deaths are cumulative totals across nine islands. At year ten the combined histories contained 408 births, 51 first discoveries summed across islands and 2,224 teaching events. The same technique can be discovered on several islands. The model uses a finite list of possible techniques.

### One family in Lake

Only island 731 was followed beyond ten years. It had 40 people in five camps at year 25 and 24 in five camps at year 50. By year 100 it had recorded 97 births, 86 deaths from hunger, 73 from background mortality, two from injury or exposure and two from thirst. The eight possible techniques had all been discovered by year 25. The cumulative count of teaching events reached 620 by year 100.

The [final checkpoint](year100.json) contains six survivors in one camp. Eikas (65) and Oisha (57) are the parents of the other four, aged 24 to 37. The last birth was 20.48 years ago. There are no current pregnancies and no compatible pairs under the model’s age and kinship rules. Counting the island as inhabited would conceal this demographic dead end. Two independent continuations of the same year 50 checkpoint using the CLI and the experiment runner produced byte-identical saves.

### Five years under each set of rules

All scenarios start with the same nine seeds, matched weather, 365 days per year and no external replenishment. Six camps of 12 people share a temperate Three rivers landscape with two wolf packs of four. The reference has every new mechanism enabled. Each of the next four rows removes one treatment from this reference. The last two rows provide broader comparisons.

| Scenario | People, median | People present | Hunger deaths | Clash deaths | Wolves present | More people in reference, ties, fewer |
|---|---:|---:|---:|---:|---:|---:|
| Seasonal camps | 70 | 9/9 | 143 | 1 | 0/9 | — |
| Smaller territory | 8 | 7/9 | 601 | 1 | 0/9 | 9, 0, 0 |
| Fixed camps | 64 | 9/9 | 215 | 1 | 0/9 | 6, 0, 3 |
| No seasonal caches | 60 | 9/9 | 242 | 0 | 0/9 | 7, 1, 1 |
| Old conflict rules | 69 | 9/9 | 88 | 51 | 0/9 | 4, 1, 4 |
| Previous model | 0 | 0/9 | 425 | 209 | 0/9 | 9, 0, 0 |
| No people at launch | — | — | — | — | 1/9 | — |

The final column compares populations **within each seed**. The median paired advantage at five years was 60 people for the larger territory, 10 for mobility, 14 for cache management and zero for the new conflict rules. Removing one mechanism also changes subsequent decisions and random draws. Effects need not add up. The nine seeds are illustrative scenarios with no claim of statistical representativeness.

With the old conflict rules, more deaths were assigned to clashes and fewer to hunger. Lower violence alone did not consistently increase population. By year five the seasonal runs had logged 564 disputes that passed the initial aggression threshold, 558 defused episodes, six attacks and one directly attributed death. Wolves disappeared at a median of 587 elapsed days. Even without people only one island retained a single wolf at year five. The nine islands without people recorded 13 litters and 80 pups by then, compared with six litters and 41 pups with people. The predator–prey model still needs work.

## Field evidence and model choices

Contemporary observations and recent historical records provide comparisons. None of the following studies estimates these exact parameters for an isolated Pleistocene island.

### Density and territory

[Marlowe, 2005, table 1](https://home.dbio.uevora.pt/~fcs/bioh8.pdf#page=4) reports a median density of 0.11 people/km² and five residential moves per year across the full sample. [Tallavaara, Eronen and Luoto](https://pubmed.ncbi.nlm.nih.gov/29282314/) link variation in density to productivity, biodiversity and disease constraints. We use 72 / 0.11 ≈ 655 km² as a scenario anchor. The area stays fixed if a player changes the number of founders. The old domain was about 37 km², or 1.95 people/km². The effective foraging area is separate from the displayed map footprint, including on Earth crops.

The existing terrain grid projects more area per cell. The linear scale is the square root of the area ratio, about 4.21. Fish capacity and recruitment, accessible plant patches, forest crops and browse growth scale with that factor. Browse storage caps remain finite. Walking adds 36 kcal per extra kilometre for a 60 kg reference walker before load and weather modifiers. On the temperate map, 10% of the larger area is treated as high-density ungulate habitat using the [previous herd anchors](../field-data/README.md). Initial deer and boar counts rise from 166 and 178 to 294 and 315. Smaller territory restores the old stocks, plant and fish scaling and travel costs together. This contrast tests the whole territory treatment. The mapped habitat fraction, linear resource response and distance surcharge need field validation.

### Relocation

[Hamilton et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5094510/) examine annual distance as well as frequency. [Research on patch returns and residential moves](https://pmc.ncbi.nlm.nih.gov/articles/PMC5373393/) motivates using local conditions. Scouts record food and water at clearings they visit. At weekly reviews a camp weighs current supplies against reports up to 90 days old, route lengths, likely winter foods, existing caches, occupied sites and available carriers. After 55 days at a site the group can move, or after 18 during repeated shortages. In winter it may revisit remembered caches even after a report expires. Groups walk to the new site. Ordinary camp supplies move as a bounded group inventory, caches stay at their coordinates and the new hearth starts cold. Founding a new camp and individual transfers remain separate events in every treatment.

Over ten years we observed 1,158 residential moves, 712 during winter. Dividing by occupied camp-days gives **1.47 moves and 6.3 km per camp-year**. The distance sums shortest grid-edge counts scaled to kilometres. These are lower bounds on travel. Everyday foraging trips are separate. Mobility remains low relative to the cross-cultural sample. The 44-step route limit, limited number of clearings and reluctance to leave full stores may contribute.

### Food reserves

[Soulier (2021) on Nunamiut meat processing](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0245213) describes stores built at seasonal camps and used later. Caches were also scattered away from camp. The simulation restricts storage to camp locations and generalizes preservation to mixed food stocks. Outside winter, an eligible keeper, fire and wood allow a camp to put aside food above 1.5 reference days. Each occupied site can accumulate up to 60 reference days for its current group, with five person-days of daily processing or ten with a rack. One reference day is 2,400 kcal. Processing costs 10%. Base daily decay is 0.25% and falls to 0.1% in winter, adjusted for local conditions and rounded up by food class. A keeper at the same site can restore provisions toward one day of food. Abandoned stores continue to decay. Disabling caches also disables the associated incentive to collect a surplus. Ordinary drying remains available.

Of 520.82 million kcal entering caches over ten years, 83.46 million were retrieved and 392.75 million spoiled. The rest were still stored. Only **16%** returned to camp supplies. The model cannot yet distinguish deliberate long-term insurance from waste caused by inaccessible caches.

### Conflict

[Fry and Söderberg](https://pubmed.ncbi.nlm.nih.gov/23869015/) studied 21 mobile foraging societies and distinguished interpersonal disputes from collective violence. [Dunbar](https://pmc.ncbi.nlm.nih.gov/articles/PMC10426039/) discusses group size and the use of homicide rates in small-scale societies. Conflict requires an actual encounter. After the existing pressure, fear and retreat checks, individuals enter a cooling-off interval of three days, shortened to twelve hours under direct threat. Escalation starts at 0.4% for ordinary disputes, 2.5% for grievances and 14% for defence. Individual state, kinship and bonds modify it. An escalated blow has a 12% chance in defence or 2.5% otherwise of inflicting 110 damage. Lesser injuries can also be lethal. These probabilities are simulation assumptions.

Over the ten-year cohort there were two direct clash deaths in about 6,644 person-years, roughly 30 per 100,000 person-years. The numerator is tiny. Other deaths following wounds can be attributed to hunger or exposure. This rate cannot validate a historical homicide rate.

## Reproduction

Run from the project root using Node. Set `out` to an existing scratch directory. The old model is named `full` in the annual runner. The web and offline defaults for new foraging worlds use `regional`. Older saves retain their own rules.

```sh
for mode in regional full compact settled fresh hostile wild; do
  for seed in 731 331 6908 19 41 83 157 307 601; do
    years=5
    if [ "$mode" = regional ]; then years=10; fi
    if [ "$mode-$seed" = regional-731 ]; then years=100; fi
    node experiments/annual.mjs "$mode" "$seed" "$years" > "$out/$mode-$seed.ndjson" || exit 1
  done
done
node experiments/seasons-report.mjs "$out"
```

A fourth argument saves a final world. To continue, supply a new output checkpoint followed by the old checkpoint and its census file. The target year is absolute. Append the resulting new rows after the old ones. Island 731 was extended at years 25 and 50. Running `node experiments/seasons-report.mjs` without arguments rebuilds the interactive page from the included data. Run `node run.mjs 10 731` for the default headless simulation or select `annual` as the fourth argument for the old calendar study.

The 63 histories span 450 island-years and 765 censuses. All 90 previous-model rows through year five match the archived data. The runner checks population counts, carcass mass, deliveries, pantry energy, caches and winter browse. The report additionally checks seed order, chronology, weather stream state, treatment flags and conservation. See the [annual data dictionary](../annual/README.md). In the new region object, saved, retrieved, rot and cached are kcal, personHours and campDays measure exposure, and moveDays counts moves by season in March order. Raw area and distances use km² and km. The interactive page uses the same island throughout the longer, single-seed views.
