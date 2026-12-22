# A seasonal food calendar for the temperate island

This experiment asks whether shorter harvest windows and finite picking rates change the foods that camps actually eat. It applies only to temperate worlds with a 365-day year and `frontier.diet` enabled. The calendar starts on 1 March. The experiment sets no minimum meat intake, adds no food to a camp and changes no mortality rule.

## When food grows

The excavations at Northton on Harris found both hazelnuts and underground foods. [Bishop et al. (2023), Vegetation History and Archaeobotany](https://link.springer.com/article/10.1007/s00334-022-00882-1) discuss September–October hazel gathering, a wider window for roots and the possibility of storing food. [Kurek et al. (2024), NeoBiota](https://doi.org/10.3897/neobiota.93.128008) report a seasonal change in seeds from fleshy fruit in carnivore scats in Central Europe. Their observations support seasonality, with more frequent native seeds in June–August. They cannot establish yields for human foragers.

The following windows are scenario assumptions for new production. Weather, soil, depletion and the existing growth model still constrain production within each window.

| Food | Inclusive months |
| --- | --- |
| Strawberry | May–July |
| Raspberry | June–August |
| Blackberry | July–September |
| Seeds | July–October |
| Pear, rowan, apple | August–October |
| Hazel, walnut | September–October |
| Sloe | September–November |
| Acorn, bilberry | Existing forest model |
| Tubers, roots, rhizomes | Existing seasonal growth and winter carryover |

Outside those windows, a soft fruit patch loses one fourteenth of its capacity each day. Nuts and seeds lose 0.012 field units per day through winter, following the existing winter loss assumption. In March the faster clearance applies to them too. A dormant tree can lose its fruit and still remain in place. Browse production continues separately, so a change in edible fruit can also affect animals that consume it. Initial inventories are shared between trials and can include out-of-season food for the first days. Decay times and the transfer of modern data to a fictional prehistoric island are uncertain.

## How much someone can gather

[Blurton Jones, Hawkes and O’Connell (1999), Comparative Primate Socioecology](https://doi.org/10.1017/CBO9780511542466.009) distinguish on-site returns from returns including travel. Their [table of field estimates](https://collections.lib.utah.edu/dl_files/c2/1a/c21ac8166da4456225f31cae41f306195932a89c.pdf#page=9) includes Hadza returns of 1,615–1,955 kcal per hour for one tuber and 497–1,130 and 2,771 kcal per hour for two berries. We use 1,955 for underground foods and an exploratory 2,000 for other fruit and seeds. These are analogies across species and environments.

The [2016 Atapuerca poster by Prado-Nóvoa et al.](https://cir.cenieh.es/bitstream/20.500.12136/962/4/Energetic%20efficiency%20of%20acorn%20gathering%20for%20the%20Atapuerca%20Middle%20Pleistocene%20populations_Poster.pdf#page=1) measured gathering expenditure in nine volunteers. Its estimate of 5,805 gross kcal per hour assumes a collection rate of 1.5 kg per hour. We extend that optimistic acorn rate to all nuts. Their [2017 study in the Journal of Anthropological Archaeology](https://doi.org/10.1016/j.jaa.2016.12.002) provides related experimental context. We count this research group as one source of evidence. Travel and exertion already cost energy in the simulation. Processing costs such as shelling and leaching are unresolved.

The picker works for the existing one or two hours. Divide gross returns over that interval by the food's kcal per field unit and round down, allowing one indivisible unit on a successful visit. This can exceed the nominal rate for one hour of digging and understate returns for longer visits. For example, two hours of acorn gathering allow three 3,096 kcal units before applying the carry limit and the stock actually present. Only collection from the patch removes food. The camp ledger starts on delivery.

If a forager can also fish, hunt or collect meat, the foraging score is multiplied by the square root of the fraction of the expected basket attainable in that time. This damped adjustment is a decision heuristic. Camp learning already responds to realised returns. The change leaves work in progress, loaded travellers and the sole food option alone. An old observation may still lead to an empty patch.

## Interpreting a trial

Compare the changes in each camp's cumulative `diet.eaten` counters for plants, meat and fish between dates. Report zero consumption separately when computing proportions. Seasonal availability, trip losses and storage can move consumption away from the month of harvest. If the experiment also changes other mechanisms, use a separate diet-only comparison before attributing survival differences to gathering.

Run `node --test tests/islandDiet.test.mjs` to check the calendar, finite stocks, choice rules, JSON replay and the energy balance.

## What could people eat between harvests?

At our starting date of roughly 75,000 years ago the [last glacial period](https://pursuit.unimelb.edu.au/articles/the-rapid-climate-changes-of-the-last-glacial-period) was already under way. In southern Iberia the [Padul pollen record](https://www.ugr.es/~grupo179/pdf/Camuera%202019.pdf#page=12) indicates more forest and relatively warm, humid conditions around 80,000–71,000 years ago, with dating uncertainty. A pollen record cannot tell us how many edible calories a family could collect. [Marine Isotope Stage 4 in western Europe](https://doi.org/10.1016/j.gloplacha.2023.104221) followed around 71,000–57,000 years ago. The [Last Glacial Maximum](https://pubs.usgs.gov/publication/70036965) came much later, roughly 26,500–19,000 years ago. Two centuries starting at 75,000 years ago fit within one of these intervals. Comparisons across them require separate regional scenarios or a much longer climate history.

### Archaeological evidence

* **Switch foods as seasons change.** At [Kebara Cave on Mount Carmel](https://www.sciencedirect.com/science/article/abs/pii/S0305440304001694) the authors infer spring gathering of wild legumes when gazelle and fallow deer were often lean, and autumn gathering of acorns and pistachios. This is a local interpretation of charred plant remains. It suggests testing whether plant harvests offset seasonal changes in animal fat.
* **Process foods that need preparation.** A single charred fragment from a Mousterian layer at [Shanidar Cave](https://www.cambridge.org/core/journals/antiquity/article/cooking-in-caves-palaeolithic-carbonised-plant-food-remains-from-franchthi-and-shanidar/0CB510C9E528CD7AD923469D78E14E42) contains pulse and grass tissues. Its age, provisionally older than about 70,000–75,000 years, comes from its context. At [Klasies River Cave](https://www.repository.cam.ac.uk/items/2ac69c65-a1bb-40c2-b3ea-8d796f93f27b) hearths preserve cooked starchy tissues around 120,000 and 65,000 years ago. These finds leave diet shares, recipes and storage times unresolved.
* **Use more than one habitat.** At [Figueira Brava in coastal Portugal](https://pubmed.ncbi.nlm.nih.gov/32217702/) Neanderthals used pine nuts, land animals, fish and shellfish around 106,000–86,000 years ago. A camp with access to shore and woodland has different fallback options from an inland camp.

### Evidence for mechanisms from other places and times

* [Two years of field surveys on the Cape south coast](https://doi.org/10.7717/peerj.1679) found large differences across four habitats and between years. Even in the lean season, 25 carbohydrate-bearing species were detectable across the habitats. Detecting a plant, digging it out and obtaining a meal are separate steps. Local knowledge may help when the edible part is underground. Species counts do not measure yield.
* [Among Hadza foragers](https://pubmed.ncbi.nlm.nih.gov/19350623/), tubers contributed more to camp returns when berries were scarce. In [27 person-days of tuber collecting](https://content.csbs.utah.edu/~hawkes/Hawkes_al89hardworkingHadzaGrams.pdf#page=5), about 39% of tuber mass was eaten in the field and digging took about 38% of trip time. [GPS tracks of Hadza foragers](https://doi.org/10.1038/s41562-020-01002-7) also show group travel and relatively direct returns. Track who eats on the trip and what reaches those who stayed home. These observations cannot prescribe a fixed share for a Pleistocene camp.
* [Mesolithic hazelnut sites at Duvensee](https://doi.org/10.1016/j.jas.2010.06.028) illustrate seasonal concentration and the time needed to crack nuts. [An experimental Gambel oak harvest](https://journals.sagepub.com/doi/10.1177/02780771241303893) yielded about 5,711 kcal per collecting hour on a productive patch. Travel, processing and the age of stored food matter for usable returns. These much later comparisons leave the frequency of winter stores 75,000 years ago open. Any cache in the model must first be collected, carried and protected from loss.
* **Leave food where it grows.** In 1975 [Batek foragers along the Upper Lebir River](https://pmc.ncbi.nlm.nih.gov/articles/PMC5373393/) kept some headwater areas in reserve and used them during the annual floods. They also remembered locations of immature yams for a later visit. This is a specific observation from Malaysia. The mechanism worth testing is whether shared knowledge can bridge a lean season even when little food keeps well in camp.

### Can a camp remember last year's harvest?

In the 12 closed runs, [personal patch memory](../src/access.js) stores at most eight observations. The expiry time of a fresh observation is `round(24 + 72 × spatial)` hours, ranging from **35 to 96 hours** across the 864 starting residents. A revisit can refresh it. The [regional relocation rule](../src/seasons.js) also uses reports about whole sites up to 90 days old and information about physical caches. Neither record tells a child which grove fruited last autumn.

Test a learned seasonal memory separately from the picking rules. On a successful trip, remember the place, food kind, approximate time of year and realised return. Let companions and children acquire that knowledge through visits or teaching. A remembered place can justify a scouting trip next year. Drought, animals and neighbours can still take the crop. Measure failed returns, travel time, food reaching dependants and the loss of local knowledge when an experienced forager dies.

## Why was the first March so hard?

We replayed the 12 [island trials](island-trials/index.html) on one temperate landscape, matching populations, climate seeds and closed boundaries within each pair. Each island starts on 1 March with 345,600 kcal in camp stores for 72 people, equivalent to two days at the 2,400 kcal reference intake. The experiment has no previous autumn. By 4 March neither arm had a whole field unit left among the ten dormant plant kinds. March decay removes one fourteenth of **capacity** daily, even for seeds and nuts. People and animals also remove food. Underground plants, bilberry and oak follow other rules.

The table pools 9–31 March of year one across the 12 islands. B uses the seasonal calendar and picking limits. The calendar-only comparison keeps the seasons, finite stocks, carrying limits and travel. It turns off the picking limit and its effects on patch choice and task scores.

| Measure | B, closed | Calendar only |
| --- | ---: | ---: |
| Successful pickups of roots, tubers or rhizomes | 3,977 | 4,471 |
| Whole units in those pickups | 3,977 | 17,877 |
| Pickups leaving at least one more whole unit on the patch | 3,844 | 2,028 |
| Underground units removed by wildlife | 39,446 | 40,354 |
| Underground units remaining at the end of March | 78,048 | 66,987 |
| Recorded plant foraging and loaded return hours | 26,463 | 58,471 |
| Plant kcal accepted by camps | 9,421,708 | 39,403,246 |
| Plant kcal accepted per recorded person-hour | **356** | **674** |
| Successful human hunts | 450 | 233 |

On **all 12 islands**, B delivered fewer plant kcal per recorded hour, ended March with more underground food and had more successful hunts. The hourly measure divides total accepted plant kcal of **all kinds** by hours recorded as `forage` or `home` with a prior plant load. It includes outbound foraging, excludes time assigned to other activities and does not subtract metabolic cost. A trip can cross the observation boundary. This measure differs from gross digging yield and from calories eaten.

At 1,955 kcal per hour, two hours earn 3,910 kcal of work. Two underground units require 4,200–4,600 kcal. The current [picking rule](../src/islandDiet.js) rounds down with a one-unit minimum, so either a one-hour or a two-hour visit produces exactly one unit on success. A loaded resident can no longer choose to forage. After **96.7%** of these pickups there was still at least one whole unit at that spot. The [patch choice](../src/access.js) already accounts for limited yield and assumes two hours of work. A separate task score discounts gathering again when other food options exist. The paired comparison measures these effects together. It cannot establish why a population later went extinct.

Reproduce the [24 observations](../experiments/seasonal-gathering.jsonl) from the repository root with Node.js. The [observer](../experiments/seasonal-gathering.mjs) checks each new plant load against the corresponding withdrawal, verifies paired starting conditions and checks the camp energy balance after each run.

```sh
node experiments/seasonal-gathering.mjs | diff -u experiments/seasonal-gathering.jsonl -
```

### Next paired experiment

Keep the calendar, energy needs, hunting, death rules and finite plant stocks fixed. Cross two changes on the same seeds.

1. Let a resident work for consecutive hours at a patch, carrying forward fractional effort. Remove each earned unit once. Leave when the basket is full, the patch is exhausted or the cost of the next hour outweighs the likely return, including the trip home before nightfall.
2. Score the trip once using the same work time and attainable load as the actual harvest. Remove the additional task discount.

Compare all four combinations first on delivered and consumed kcal, empty trips, household deficits, hunting pressure and remaining stock. Then measure births, hunger deaths per person-year and years with potential breeding pairs. In separate trials vary the starting month, winter carryover, animal access to underground foods and field meals. Record any food eaten on site once and exclude it from deliveries. This keeps survival an outcome of the experiment.
