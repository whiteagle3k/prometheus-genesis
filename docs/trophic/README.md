# Island food webs

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Totals](summary.csv) · [Paired differences](paired.csv) · [Hunger deaths](losses.csv) · [Wolf search records](windows.csv)

## Findings

**AF ended with 47 more people across the twelve maps, with no surviving wolf pack.** Seven islands gained people relative to AE, three lost people and two were tied. Mean paired change was +3.92 people per island (95% bootstrap interval −2.08 to +9.75). For hunger deaths it was −2.25 (−7.67 to +3.25). Both intervals include zero. All 84 populations retained people at year ten, but AF still ended below the combined starting population of 864.

| Rules | People | Hunger deaths | Of those, under 15 | Hunger deaths per 100 person-years | Deer | Boar | Wolves | Stored kcal lost |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| AE control | 718 | 304 | 181 | 3.79 | 27 | 3,321 | 0 | 62.64% |
| AFcache | 710 | 338 | 229 | 4.29 | 139 | 3,596 | 0 | 56.96% |
| AFherd | 713 | 320 | 218 | 4.12 | 283 | 3,416 | 1 | 63.28% |
| AFpressure | 691 | 344 | 227 | 4.40 | 138 | 2,329 | 0 | 64.16% |
| AFprey | 719 | 324 | 226 | 4.23 | 123 | 3,096 | 0 | 65.17% |
| AFdiet | 740 | 309 | 206 | 3.80 | 7 | 3,619 | 0 | 68.33% |
| AF combined | 765 | 277 | 188 | 3.30 | 145 | 3,165 | 1 | 60.92% |

Living counts are year-ten totals. Deaths accumulate over the decade. The rates pool person-time across islands. At year five AE and AF were almost tied at 838 and 839 people. During years 6–10 hunger deaths fell from 191 in AE to 158 in AF. Across the decade, deaths ascribed to hunger at age 15 or older fell from 123 to 89. The corresponding child count increased by seven. With exposure accounted for, the under-15 rate moved from 5.24 to 5.18 per 100 child-years. The paired change was −0.22 (−1.92 to +1.53), higher on six islands and lower on six. The rate for ages 15 and older moved from 2.69 to 1.87 per 100 person-years. Winter deaths rose from 74 to 169, spring fell from 171 to 79 and summer from 59 to 29. Neither arm recorded autumn hunger deaths.

### What the individual comparisons reveal

* **Storage.** The fraction of deposits lost to spoilage fell on all twelve islands, by 5.75 percentage points on average (−7.20 to −4.39). Total withdrawals rose from 183.79 to 202.44 million kcal. There were 2,385 daily observations at or beyond seven consecutive empty camp days, down from 2,839. Hunger deaths nevertheless increased. In AFcache, 333 of 338 cases had seven empty observations and 220 had a potential donor within 10 km. In AF the counts were 273 and 171 of 277. Check timing, access, courier capacity and conflicts before assuming transfers would have prevented these deaths.
* **Growing deer.** Of 1,233 eligible AE calves, 290 reached their first birthday. Wolves killed 497, people killed 214, and 173 died after maternal loss. In AFherd, 753 of 1,764 reached a year. Pooled survival rose from 23.52% to 42.69%. The mean paired increase was 13.54 percentage points (+1.47 to +26.88). Island 3701 alone held 157 of the 283 remaining deer. Five maps lost deer entirely. Food deaths among deer of all ages increased from 408 to 899 as more animals entered the population.
* **Hunting pressure.** In AE year one, 392 deer were born while people killed 1,364 and wolves 800. In AFpressure, 396 were born, people killed 1,366 and wolves 769. Over ten years combined kills actually rose from 4,147 to 4,323 despite 120,180 screening decisions. These decisions can count the same animal many times. Cover alone failed to restore replacement. AF had 1,360 births against 4,112 kills, plus 428 food deaths and 183 orphan losses.
* **Alternative prey.** In AFprey, 999 extra adult hare attempts produced 177 kills. Additional followers moved toward carrion 32 times. Mean wolf persistence changed by −0.06 years (−0.56 to +0.43). In the final 720 hours before local extinction, pooled intake covered 52.7% of costs against 52.8% in AE. In AF it covered 49.4% on the eleven maps that lost wolves. The single remaining AF wolf on 13883 was alone from the third annual census onward. The single AFherd wolf on 731 was alone from the sixth. No map had two wolves at year ten.
* **Diet switching.** The pooled net return per recorded food-work hour fell from 656.3 to 648.2 kcal in AFdiet. The paired change was −9.07 (−20.81 to +2.54). In AF, plants supplied 97.40% of non-milk meal energy, meat 2.58% and fish 0.018%. Roots alone made up 53.1% of delivered plant kcal. Even in AE plants supplied 96.55%. A useful follow-up would trace a kill through butchery, transport, spoilage and consumption and compare that with the energy and replenishment of each plant resource. This is a model outcome, not a historical dietary estimate.

### Verification

The 84 runs cover 840 island-years and 924 censuses. All comparable fields in the 132 AE records matched the previously published annual data. The previous report did not publish AE hashes. The new report saves control hashes at opening, year one and year ten. The 2,216 hunger cases reconcile with age and season counts. The observer checks kcal, stored food, wolf reserves, carcass ledgers and ungulate balances. For wolf kills the unlisted balance includes fox consumption and unclaimed remains. The paired file contains 1,224 estimates.

## Trial design

Can a hunted herd replace its losses, and can camps get through the next lean season? This experiment follows the same twelve maps as [Food and survival](../bottlenecks/README.md). AE, the previous combined treatment, is the control. AF adds all five changes. The five individual treatments each change a single group of rules relative to AE. This design cannot disentangle all interactions within or between groups.

Each island starts in March with 72 people in six camps, eight wolves, 294 deer and 315 boar. The model runs 87,600 hourly steps over ten years of 365 days. No immigration, magic, remote decisions or scheduled disasters. All changes are opt-in. The ordinary game keeps its previous rules. This is a sensitivity experiment on synthetic islands. Modern observations constrain mechanisms but do not reconstruct a particular Palaeolithic community.

## Evidence and assumptions

### AFcache · What spoils before the next meal?

[FAO on roots and tubers](https://www.fao.org/4/X5415E/x5415e02.htm) describes temperature, damage, moisture and species effects. The [USDA commercial storage handbook](https://resources.sdspecialtyproducers.org/wp-content/uploads/2023/10/USDA-The-Commercial-Storage-Of-Fruits-and-Vegetables.pdf#page=79) describes Q10 temperature dependence. [Jedermann and colleagues on shelf life](https://pmc.ncbi.nlm.nih.gov/articles/PMC4006167/) motivate testing a different retrieval order. Modern controlled storage is a poor proxy for a prehistoric pit.

Use effective cache temperatures of 10, 18, 10 and 3 °C from spring through winter, and 0 °C on model frost days. With Q10 = 2, the decay hazard is multiplied by 2^((T − 18)/10). This replaces the old winter multiplier for preserved plant stores. At 18 °C the effective half-lives are 45 days for roots and dried fruit, 180 for nuts and 210 for seeds. A lined pit protects up to 36,000 root kcal with a 100-day reference, or 70 days in bad weather. These are scenario assumptions. The existing smoke and cold rules still apply to meat and fish. No new food is created.

At an occupied hearth, a keeper refills the pantry from the local cache in descending order of current fractional spoilage risk. The stores are mixed by product, with no dates for individual lots. This is an approximation to first-expiring-first-out. Remote trips and the ordinary meal split are unchanged. Cache loss is decay divided by cumulative deposits. The same food can be deposited more than once. Processing and pantry losses are separate.

### AFherd · How much does a growing animal eat?

[Freudenberger et al. on seasonal intake](https://pubmed.ncbi.nlm.nih.gov/8011605/) measured winter and summer intake of 59 and 89 g of dry matter per kg of body mass raised to 0.75 per day in six captive castrated adult males. AE used the seasonal ratio but charged every independent deer an equal ration. AFherd scales the daily requirement by (live kg / 117)^0.75 using the existing growth curve and the model's adult hind as reference. Winter cover and crowding during the rut now use the same relative mass. Pregnancy still reserves a full future slot. Nursing, gestation, pairing and the original food supply are unchanged.

[European fertility by age and density](https://doi.org/10.1016/j.mambio.2017.10.005) motivates retaining density-dependent reproduction. [Norwegian red deer survival](https://pubmed.ncbi.nlm.nih.gov/28307518/) relates winter conditions to first-year survival. [Białowieża cause-specific mortality](https://bioone.org/journals/wildlife-biology/volume-13/issue-1/0909-6396_2007_13_48_SACMOR_2.0.CO_2/Survival-and-Cause-specific-Mortality-of-Red-Deer-Cervus-Elaphus/10.2981/0909-6396%282007%2913%5B48%3ASACMOR%5D2.0.CO%3B2.pdf#page=2) and [wild boar dynamics](https://doi.org/10.1111/j.1365-2664.2005.01094.x) motivate separating juvenile losses by cause and species. The mass scaling for calves extrapolates from adults. No survival percentage is imposed.

### AFpressure · Shared hunting grounds

[Wolf kill rates and predation in Białowieża](https://ibs.bialowieza.pl/g2/pdf/1356.pdf#page=1) report 0.513 prey per hunting group per day with a mean group size of 4.4. Wolves took about 40% of annual deer production in that setting. [Hunting and red deer activity](https://pmc.ncbi.nlm.nih.gov/articles/PMC12906980/) finds behavioural responses to human activity and predators differ. These figures are checks on scale only. Island densities, prey, terrain and predator groups differ.

A wolf strike can now warn nearby independent animals of the same species like an existing human strike. The existing alarm reaches 1.5 km along a clear path, with vigilance lasting six days for deer and 26 hours for boar. A vigilant animal in refuge terrain can escape detection in the outer half of a human or wolf target search. Close encounters, an ongoing chase and open ground retain ordinary rules. Symmetric warnings, duration and distance are experimental simplifications. There is no global harvest quota or knowledge of the census.

### AFprey · What can a hungry wolf eat?

[Scandinavian wolf scavenging](https://onlinelibrary.wiley.com/doi/full/10.1002/ece3.10236) and [Isle Royale seasonal diet](https://pmc.ncbi.nlm.nih.gov/articles/PMC10019911/) support a mix of kills, scavenging and seasonally available prey. In a [Slovak Carpathian winter study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9236239/) small prey supplied under 0.1% of estimated biomass. We therefore test additional opportunities without adding hares or guaranteeing a catch.

Followers at least one year old with condition below 0.8 may divert to visible non-wolf carrion within four map units or attempt a hare within 2.4 units using the existing strike and cooldown rules. Depleted independent wolves can try the usual mouse patch at hours 4 and 21 as well as 5 and 20. Distance, competition, gut capacity, carcass expiry and prey depletion still apply. The new counters cover extra follower attempts and movement decisions, not all hare kills or successful meals. Scavenged mass includes natural deaths and human and fox kills. It excludes wolf kills, even those made by another pack.

### AFdiet · Changing what a camp gathers

[Patch choice across mobile hunter-gatherers](https://www.sciencedirect.com/science/article/pii/S0278416516000210) motivates learning from local returns and travel time. [Hadza field consumption](https://www.sciencedirect.com/science/article/pii/S1090513816000118) motivates reporting energy eaten before delivery separately in the calculation. Neither study supplies a universal learning rate.

Camps compare net kcal per hour across plants, meat and fish. The inherited prior represents 24 hours at 605, 577 and 180 kcal/hour respectively. Actual deliveries, work costs and hours, including failed attempts and loaded returns, have a seven-day half-life. Daily weights move a quarter of the distance toward relative profitability bounded to 0.6–1.5. A floor of one kcal/hour avoids an undefined ratio during losses. Only feasible actions are reweighted. The rule learns from camp deliveries. The report additionally includes direct field consumption when estimating overall work returns. Full recorded expenditure during food work is subtracted once. Fuel collecting and other indirect tasks are outside this metric.

## Reading the data

* At census year n, juvenile survival includes all births through year n−1. Every eligible birth has 365 days of follow-up. Death before the first birthday is classified by the recorded terminal cause. The birth hour is reconstructed from age at death and elapsed time. Founders are excluded. The first two censuses have no completed cohorts. The age measurements refer to simulated animals.
* Deer balance is births minus kills by both predators. Subtract food, orphan and age losses too to obtain population change. Loss of a mother can cause a later orphan death. These are different individuals.
* Food shares cover recorded non-milk meals. A daily empty observation covers the pantry and local cache. Travellers may carry provisions. Hunger deaths come from terminal events, not action labels.
* The hunger log counts seven consecutive daily observations with days of food rounded to zero at three decimal places. The last observation can cover a partial day. It also reports available plants within a 3 km model route from camp and the nearest other occupied camp with more than two days of food within 10 km straight-line distance. The latter is a potential donor, regardless of ties or access. Distances use the logged two-decimal values. These categories overlap. None establishes that an individual could get food in time.
* Wolf records cover 720-hour windows. An off-cycle last window ends at extinction or the horizon and can overlap the previous interval. Do not sum those overlapping records.
* Paired differences subtract AE on the same island. Central 95% intervals resample twelve whole island pairs 10,000 times with seed 731. A rate is omitted from paired estimates if any pair lacks a denominator. Pooled rates weight by exposure. Maps have been used repeatedly. Random draws can diverge after choices change. Multiple outcomes, a single realization per map and dependence across years limit inference.

## Reproduction

Use Node 22.23.4 and Python 3. Set WORK to a new empty directory and REPORT to an output directory. Each simulation runs in a fresh process. To view a new report, place index.html from this directory next to series.js.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in AE AFcache AFherd AFpressure AFprey AFdiet AF
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 limits
  done
done
python3 -B experiments/trophic.py "$WORK" "$REPORT"
```
