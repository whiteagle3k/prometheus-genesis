# Herds and habitat

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Totals](summary.csv) · [Paired differences](paired.csv) · [Hunger deaths](losses.csv) · [Wolf observations](windows.csv) · [First-year kill locations](sites.csv)

## Findings at year ten

**The first year gave a misleading impression of stability.** People survived on every island, but every arm ended below its initial total of 864. Wolves disappeared in all 84 runs. The combined version had 15 fewer hunger deaths than the control, yet ended with 39 fewer people. Keep these changes experimental.

Counts sum across twelve islands. Deaths accumulate over the decade. Wolf persistence is the mean time until the last wolf died on each island.

| Rules | People | Births | Hunger deaths | Of those, under 15 | Other deaths | Deer | Boar | Wolf persistence, years |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| AG · control | 787 | 444 | 291 | 201 | 230 | 57 | 2,656 | 2.87 |
| AHherd · feeding and reproduction | 797 | 442 | 259 | 191 | 250 | 58 | 3,537 | 3.19 |
| AHmove · seasonal movement | 814 | 413 | 239 | 159 | 224 | 8 | 2,101 | 3.21 |
| AHflora · wild plants | 811 | 434 | 251 | 169 | 236 | 74 | 2,370 | 2.70 |
| AHstore · preservation | 776 | 414 | 250 | 172 | 252 | 70 | 2,128 | 3.28 |
| AHspace · competition | 747 | 420 | 292 | 197 | 245 | 63 | 2,325 | 3.09 |
| AH · all five | 748 | 421 | 276 | 181 | 261 | 35 | 3,436 | 2.97 |

The 95% paired bootstrap intervals for the change in people and for hunger deaths include zero in every treatment. AH gained people relative to AG on five islands and lost on seven. The mean paired difference was −3.25 people per island (−9.08 to +2.83) and −1.25 hunger deaths (−7.00 to +4.33). AH had 23 fewer births and 31 more deaths from other causes combined. By years 6–10 hunger deaths had risen to 150 in AH versus 121 in AG. The data do not identify individual non-hunger causes.

* **Herds.** In AHherd the fraction of piglets surviving their first year rose from 33.5% to 39.0%. Boar deaths attributed to food shortage fell from 7,779 to 5,913. The final boar count was higher on eight maps. The mean difference of +73.4 boar per map had a wide interval (−15.5 to +153.7).
* **Seasonal movements.** In AHmove leaders finished 17,445 of 17,825 shifts. The final human count was the largest overall but improved on only six maps and fell on six. The mean difference was +2.25 people (−4.33 to +9.17). Only three islands retained any deer. On island 4943 the population rose from 54 in AG to 78 in AHmove, while on 12011 it fell from 70 to 56.
* **Plants.** AHflora delivered 269.0 million acorn kcal versus 299.2 million in AG. The model deferred 106 replacements at depleted root patches. Effective plant types changed little, from 7.58 to 7.52. Roots supplied 53.2% of delivered plant energy.
* **Preservation.** AHstore dried 844 additional batches, transferring 4.20 million kcal after preparation loss. Pantry spoilage as a fraction of gross meat delivered fell from 30.73% to 30.35%. The difference in hunger deaths cannot be attributed to this small change alone.
* **Competition.** In AHspace wolves passed on just 2 of 545,588 prey evaluations under the new rule. People passed on 1,039 of 1,479,543. These counts include repeated checks. This rule rarely changed a wolf's options. The difference in wolf persistence was +0.22 years per island (−0.25 to +0.79).

### Why a late recovery in boar could not feed the wolves

In AH, the 3,780 starting boar fell to 552 at year three and 542 at year four. Just three wolves were alive at year four. The recovery to 3,436 boar came mostly after wolves disappeared. That total also hides large differences between islands. For instance, 5869 had 811 boar at year ten while 3701 had none.

In the last 30 days before each AH extinction, a 10–35 kg boar was in reach during 4.75% of wolf-hours, down from 54.79% in comparable windows a year earlier. The measure requires an open path within 13 world units and excludes boar in evasion. Pooled energy intake went from 101.91% of expenditure to 48.88%. These are observations around the end of a declining population. They suggest testing the early loss of reachable prey, especially breeding females and juvenile cohorts, before increasing total food production. They cannot establish why any particular animal died.

## The first year

All five changes together left **883 people** across the islands after year one, compared with **880** in the control. There were no hunger deaths in AH that year, versus 13 in AG. In the same period the AH deer population fell from 3,528 to **1,425**. People took 1,562 and wolves took 769. Just 388 deer were born. A further 112 deer died of lack of food and 48 as orphans. Human harvest alone exceeded recruitment fourfold. The population already included pregnant females. This early imbalance matters when interpreting a short run.

Across the twelve AG maps the spatial replay recorded 3,891 human and 2,201 wolf kills of deer or boar. Of those 6,092 sites, 214 (3.51%) had a nearby kill by the other predator within a week. AHspace had 209 out of 6,072 (3.44%). The corresponding expectations when shuffling dates within seasons were 197.6 and 205.7. Tightening the window to 600 m and one day gave just two marks in each arm, a single pair. At 5 km and 30 days there were 1,707 and 1,815 marks. The two sides can exploit the same population over time while rarely killing prey next to each other. These are counts of successful kills only.

## The fifth year

Both AG and AH ended year five with 824 people. AG had 241 births, 170 deaths attributed to hunger and 111 from other causes combined. AH had 228 births, 126 hunger deaths and 142 other deaths. The 44 fewer hunger deaths were offset by 13 fewer births and 31 more deaths from other causes. This accounting does not establish substitution between causes. At this census only 35 deer and 816 boar remained in AH. No wolves remained in either AG or AH.

## Design

[AG, the previous combined treatment](../chain/README.md), is the control. Twelve closed islands each start with 72 people in six camps, eight wolves, 294 red deer and 315 wild boar. The same seeds run for ten 365-day years at hourly resolution. Initial pregnancies, seasonal food stocks, knowledge and geography match within each pair. The simulations use local decisions with no external model calls, magic, player interventions or immigration.

Five single treatments and AH with all five changes are compared with AG. The study has 84 runs, each with 87,600 steps. No treatment sets a minimum population or replaces lost animals. A treatment can alter subsequent random draws, even on the same map. Changes grouped within a treatment cannot be separated by these comparisons. This is a sensitivity experiment in a temperate setting. Modern ecosystems, archaeological sites and ethnographic observations constrain selected mechanisms but cannot validate the entire reconstruction.

## Empirical anchors and assumptions

### AHherd · Body size, carrying capacity and reproduction

A [22-year study of wild boar reproduction](https://pubmed.ncbi.nlm.nih.gov/19549145/) found a threshold around 27–33 kg before first breeding. [Northern wild boar field data](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/wlb.00421) also link mass with pregnancy and litter size. Use 30 kg of modelled live mass as a sensitivity threshold for the first breeding opportunity. The existing age, timing, condition, mate access and density tests still apply. Later litters retain the prior rules. A check below threshold is a female-day opportunity, so the same animal can appear repeatedly.

The previous model used one browse unit for both an independent piglet and an adult boar. AHherd uses (live kg / 80) raised to 0.75. The reference is the existing adult boar. [Wild boar feeding experiments](https://www.sciencedirect.com/science/article/abs/pii/S0377840107004208) use metabolic mass in allotting feed. [A growth and intake model for pigs](https://pubmed.ncbi.nlm.nih.gov/19665033/) illustrates the exponent assumption. The resulting ratio approximates relative demand. The experiment applies it to grazing, projected winter demand and density pressure. Expected births still reserve full slots. Existing deer mass scaling and age-specific fertility stay in place, informed by [European deer density and fertility](https://www.sciencedirect.com/science/article/abs/pii/S1616504717300927) and [Polish data on red deer and calf survival](https://academic.oup.com/jmammal/article-abstract/97/6/1671/2628947).

December cover is the stock of island-wide browse and dormant forage divided by 90 days of competing demand, capped at 100%. It measures potential coverage at a single date. The daily intake constraint uses accessible patches. A high December value can coincide with local shortages.

### AHmove · Seasonal feeding grounds

[Partial migration in red deer](https://esajournals.onlinelibrary.wiley.com/doi/10.1002/ecs2.2050) and [the changing value of seasonal ranges](https://onlinelibrary.wiley.com/doi/10.1002/ece3.3006/full) connect movement to the timing and spatial distribution of forage. [Wild boar ranging data](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/wlb.00609) support substantial variation in space use. Deer with established long-distance routes retain them. Resident deer and boar can shift locally without turning all individuals into long-distance migrants.

Each eligible band leader samples visible forage weekly in spring and autumn. Spring growth and available autumn nuts supplement the browse score. A site 6–14 units away (about 1.6–3.7 km) must score above 1.2 times the best close patch and at least one unit. One attempt per half-year is allowed. Flight, dependency, pairing and natal dispersal take precedence. The animal travels at 80% of normal pace, has a 48-hour window and checks the site again on arrival. It can fail. The range, cutoffs, pace and schedule are scenario choices. Followers use ordinary band behaviour. Counts and distances here refer to leaders' additional moves only.

### AHflora · Acorns and perennial roots

[A 27-year record of English oak yields](https://pmc.ncbi.nlm.nih.gov/articles/pmid/33414843/) gives a mean of 0.196 kg/m² for crop years and 0.053 kg/m² in the two lowest crop years. AHflora retains the existing shared sequence of crop versus failed years. Conditional on a crop, one deterministic draw per island-year chooses 0.053 or 0.339 kg/m² with equal probability. The high value is a constructed counterpart that preserves the expected mean. This two-point approximation tests variability without increasing the expected harvest. Existing crown area, processing fractions, limits, seasonal timing and depletion still apply. Actual deliveries can differ considerably.

[Early Palaeolithic acorn gathering](https://www.sciencedirect.com/science/article/pii/S0278416516300174) and [archaeological evidence for root foods in Europe](https://link.springer.com/article/10.1007/s00334-022-00882-1) motivate retaining multiple categories. [Harvest experiments on edible corms](https://onlinelibrary.wiley.com/doi/10.1046/j.1526-100X.1999.72016.x/full) found that depletion intensity affects future abundance. The sensitivity test gives an exhausted perennial root patch 30 extra days after its normal rest before another plant can replace it. This prevents a simulated replacement only. No extra edible biomass or cultivation is introduced. Regeneration time is uncertain.

### AHstore · Drying surplus meat

[Analysis of Nunamiut meat processing](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0245213) provides ethnographic context for drying meat. [Qesem Cave marrow storage](https://pubmed.ncbi.nlm.nih.gov/31633015/) provides evidence of delayed consumption of a different resource. Neither study identifies a universal drying rate for these communities.

The existing first batch can be followed by two more batches during the daily camp check. Each uses a different available worker at least 14 years old, fuel, energy and ten percent processing loss. New workers must be healthy enough, free of travel and unloaded. The camp must have fire and fuel and keep one nominal day's food. The inherited capacity is 4 kg per worker or 12 kg with rack knowledge. The model aggregates work at the daily check. It cannot resolve the drying time of a strip or spoilage during processing. Fresh and dry meat have the existing reference half-lives of two and 35 days at camp, respectively. Additional drying moves calories between storage classes and can never add calories.

### AHspace · Competition near prey

[Activity and avoidance of humans by wolves in Denmark](https://nsojournals.onlinelibrary.wiley.com/doi/full/10.1002/wlb3.01251), [experimental approaches to wolves](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2022.792916/full) and [contrasting human and predator risk](https://pubmed.ncbi.nlm.nih.gov/34689337/) motivate spatial and temporal avoidance. These modern studies cannot supply the degree to which a prehistoric hunter would avoid a wolf.

A wolf considering deer or boar can pass over prey near a visible human hunter. A human considering an uncoordinated hunt can do the same near a visible wolf. The competitor must be within 600 m of the prey and within 1 km of the decision maker in daylight (06:00–19:59) or 500 m otherwise, with a clear path. These radii are experimental. A hunger score of 75 or greater for people or condition below 0.5 for wolves overrides avoidance. Existing chase continuity, pack cues and camp buffers remain. The counters refer to candidate evaluations, including repeats. Passing one candidate need not change the final target.

## Reading the results

* Year zero is the opening census. The herd ledger reconciles opening count, births, kills by people and wolves, deaths from food shortage, orphan losses, age and the closing count. These flows are annual. Earlier whole-run measures are cumulative unless labelled otherwise. Completed juvenile cohorts require a full year of follow-up.
* Effective plant types is the reciprocal of the sum of squared shares of delivered plant kcal across 15 types. A value of three would match three equally important sources. This measure captures diversity and evenness of deliveries. It cannot establish the adequacy of a person's diet.
* The share spoiled at the hearth divides pantry meat losses by gross meat kcal delivered. Other losses such as processing and cache spoilage are separate. Annual acorns are delivered kcal. The additional oak growth counter uses field units and only runs under AHflora and AH.
* The maps use 24 independent first-year replays of AG and AHspace. The observer records the position and hour of each human or wolf kill of deer or boar. The final state checksum and kill totals by species and predator must match year one of the corresponding ten-year run. Distances use the island's kilometre scale. A mark counts once when the other predator killed the same species within 2 km and ±7 days on that island. The CSV also tests 600 m and ±24 hours, and 5 km and ±30 days. Matches use the whole first year, even when the map displays a single season. The first and last days have shorter observation windows. Proximity does not establish a meeting, a contested kill or causation. The squares mark the initial camps.
* For each site, expectedWeekly is the fraction of that predator's kill times of the same species in the same season that would produce a match at this site, holding the other predator fixed. Summing these probabilities gives the exact expected mark count under date permutation, calculated separately for each side. This preserves activity peaks and locations but can break the sequence of visits to a particular patch. Use it as a descriptive reference only. Seasons 0 to 3 run from spring through winter.
* The last-month wolf view compares the last 720 hours before local extinction with a window ending as close as possible to a year earlier, within 15 days. It excludes surviving or unmatched populations. It is conditional on extinction. The final window can overlap the preceding row in the raw file.
* Pooled percentages use total exposure, except the island mean of capped winter cover. The paired estimates use the unweighted mean of differences across the same twelve islands with 10,000 bootstrap resamples at years 1, 5 and 10. Undefined rates stay blank. The same maps informed earlier tuning, with only one path per map and many comparisons. The intervals are exploratory and unadjusted.
* All shared measures from the 132 historical AG censuses are checked against the previous study. The new annual file records control world hashes for years 0, 1 and 10. Historical AG rows were treatment rows without hashes.

## Reproduction

Use Node 22.23.4 and Python 3 from the repository root. Set WORK to a new empty directory and REPORT to an output directory. Each simulation runs in a fresh process. To view a new report, place index.html next to series.js.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in AG AHherd AHmove AHflora AHstore AHspace AH
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 chain
  done
  for arm in AG AHspace
  do
    node experiments/habitat-sites.mjs "$WORK" "$arm" "$seed"
  done
done
node experiments/habitat-maps.mjs "$WORK"
python3 -B experiments/habitat.py "$WORK" "$REPORT"
```
