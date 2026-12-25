# Can a camp save too much food?

[Interactive comparison](index.html) · [Paired estimates](paired.csv) · [Island censuses](annual.csv) · [End points](endpoints.csv) · [Generational intervals](periods.csv) · [Birth accounting](births.csv) · [Hunger deaths in B](losses.csv)

## Findings over 200 years

All 24 populations survived. **B ended with fewer people on every island.** The two arms began with 864 people each. By the final census A had 1,361 and B had 922, a gap of 439 (32.3%). The mean paired change was −36.6 people per island, with a descriptive 95% bootstrap interval of −43.5 to −29.2. The smallest population in B was 46 on island 3701. The largest was 100 on island 5869.

| Outcome | A · L | B · P |
|---|---:|---:|
| Residents at year 100 | 1,305 | 903 |
| Residents at year 200 | 1,361 | 922 |
| Children under 15 at year 200 | 466 | 304 |
| Occupied camps at year 200 | 115 | 87 |
| Births | 10,644 | 7,526 |
| All deaths | 10,147 | 7,468 |
| Hunger deaths | 3,403 | 2,527 |
| Hunger deaths under 15 | 2,055 | 1,583 |
| Hunger rate in years 1–100 | 1.276 | 1.531 |
| Hunger rate in years 101–200 | 1.463 | 1.227 |
| Hunger rate over 200 years | 1.373 | 1.382 |
| Hunger rate under six months | 5.035 | 5.941 |
| Hunger rate from six months to under 15 | 2.235 | 2.421 |
| Hunger rate at ages 15 and older | 0.832 | 0.771 |
| Winter hunger rate | 3.892 | 3.864 |
| Births per 100 woman-years at ages 18–39 | 25.07 | 24.88 |
| Whole-camp moves per 100 person-years | 8.88 | 11.47 |
| Adult trout remaining | 40,697 | 94,185 |

Rates use deaths per 100 person-years in the stated time, age or season. The mean paired difference in hunger mortality over 200 years was +0.008 (−0.112 to +0.133). Seven islands had lower rates and five higher rates. During the second century, nine pairs favoured B with a mean change of −0.256 (−0.461 to −0.047). B entered that century with 402 fewer people. Lower local demand and differences in population composition could contribute to the later improvement. The full comparison does not establish a sustained reduction in hunger mortality.

Of the 3,118 fewer births, a symmetric [accounting decomposition](births.csv) attributes about 2,733 to fewer total person-years, 317 to the share lived by women aged 18–39 and 68 to fewer births per woman-year. This identity cannot identify the original cause of the population gap. B founded 4,996 new camps and closed 4,981, versus 4,642 and 4,599 in A. In B, 2,575 foundings coincided with sustained pressure. Fission churn is high. A new camp in this model is a group separation, with no minimum lifetime.

### Where the food went

| Kcal per person per day | A | B |
|---|---:|---:|
| Plants eaten | 2,240.62 | 2,327.47 |
| Meat eaten | 44.20 | 44.39 |
| Fish eaten | 45.04 | 0.07 |
| Stored after processing | 140.68 | 170.40 |
| Withdrawn from caches | 27.98 | 41.98 |
| Spoiled in caches | 112.60 | 128.27 |

In B, 24,050 two-person departures accounted for 48,100 of the 63,010 porter departures. The additional carrying allowance moved 352.7 million kcal above the old limit. Retrieval per person rose on every island. The fraction of deposited food that spoiled fell from 80.04% to 75.28%. More food was stored per person and daily spoilage per person increased on ten islands. The daily loss per unit held at home fell from 0.801% to 0.757%, and away from home from 0.455% to 0.333%. In B, 94.7% of all spoilage occurred at home and 62.8% of spoiled energy came from roots. These classifications overlap. Improving remote storage alone has limited scope.

On the fatal hour of 2,458 of 2,527 hunger deaths in B (97.3%), both the pantry and the owner’s local cache were empty. In 1,970 cases all other surviving group members with positive health had hunger scores of at least 82. In 123 cases someone within six grid steps of the hearth had a score below 48. A lower score does not imply transferable food. Inspect the daily records to separate distance, travel, family needs and delivery timing. Stock at death cannot establish how a deficit began.

Plants supplied 96.2% of counted food intake in A and 98.1% in B. The results are strongly plant-dependent. The counterfactual lean-meat conversion below would lower recorded consumption by about 14 kcal per person per day in both arms, holding quantities and decisions fixed. In B there were 20,003,499 person-level plant rest entries, which include repeated visits and re-observations. No river rest was triggered. B recorded only 54,506 catches against 1,819,496 in A. River conservation therefore remains untested under pressure.

**Decision.** Keep P as an opt-in sensitivity trial. Before using these rules as a historical baseline, the largest unresolved questions are winter food access, the low uptake of fishing, near-total reliance on plants, frequent camp turnover and the early loss of wolves.

## Design

A is the [lean-season model L](../lean-years/README.md). B is the experimental P branch. The other scenarios keep their old rules. Each pair starts in March with the same 72 people, three generations in six camps, opening decisions, landscape, wildlife and resources. Each island has 1,621.62 km² of model land. Both versions use hourly decisions, local learning, 365-day years and closed boundaries. There is no magic, human immigration, external decision service or extra food. A year comprises 8,760 hourly steps. The first 200 years span 1,752,000 steps per island and 42,048,000 across the 24 complete runs.

The island is the unit of comparison. The same seeds match opening conditions. Decisions can change subsequent random draws. This is one joint intervention with 12 pairs, without separate arms for its five components. The same islands have been used for development before. Treat results as exploratory and avoid attributing a population change to any one component.

## What changed and why

### 1. Storage and processing

[Root and tuber storage](https://www.fao.org/4/x5415e/x5415e04.htm) depends on dormancy, damage and environment. [Hazelnut quality after processing](https://publish.kne-publishing.com/index.php/JFQHC/article/view/5459) and [oxidation in stored seeds](https://www.spkx.net.cn/EN/abstract/article/1002-6630/9999) motivate longer reserves with exposure losses. [Evidence for predomestication storage at Dhra’](https://pmc.ncbi.nlm.nih.gov/articles/PMC2700141/) is much later than the simulation setting. No granaries, cultivated crops or modern packaging enter these worlds.

[Dried beef storage trials](https://www.sciencedirect.com/science/article/abs/pii/S0023643820301596) and [a review of dry smoking in Ghana](https://www.crc.uri.edu/download/GH2014_ACT072_SNV_FIN508.pdf#page=16) distinguish drying from more intensive processing. [Cold storage in Alaska and Chukotka](https://journalhosting.ucalgary.ca/index.php/arctic/article/view/75259) shows the importance of actual ground conditions. None supplies a universal spoilage rate for a temperate Pleistocene island.

| Reference half-life in cache, days | A | B | B with extra smoking |
|---|---:|---:|---:|
| Roots | 55 | 45 | |
| Nuts | 160 | 180 | |
| Seeds | 180 | 210 | |
| Dried fruit | 35 | 45 | |
| Dried meat | 60 | 60 | 120 |
| Dried fish | 35 | 35 | 90 |

These are scenario parameters for loss of usable energy. They cannot establish food safety or predict a date of spoilage. Existing weather and winter exposure still apply and daily losses round upward per category. Dry days at indices 305–335 in a temperate year quarter the cache decay hazard for preserved meat and fish. The world lacks temperature observations. This is a seasonal freezing proxy. The original fresh pantry cold rule is shared by A and B.

The keeper spends one additional wood and five additional energy points to smoke a batch with at least 600 kcal of fresh meat and fish if there are at least two wood and 15 energy available. The ten percent processing loss applies once to new material. Smoked and plain food share a weighted decay hazard until the next deposit. Withdrawals preserve the mixture in the remaining cache. Once removed the food keeps its dry category but loses the extra protection of the cache.

### 2. Managing a finite stock

[Great Lakes storage facilities and landscape knowledge](https://www.sciencedirect.com/science/article/pii/S0278416516000209) and [small-scale European caches](https://www.sciencedirect.com/science/article/pii/S0278416510000681) support location-specific storage. They do not specify optimal porter numbers or planning horizons.

A group can draw from a cache at its current site to refill up to 1.35 days of measured demand or its existing daily target, whichever is larger. In B, camps stop starting new batches at 10 days of demand, rising to 30 in autumn, plus the rounded-up expected deficit over the next week. The last batch can overshoot. Unpacked surplus stays perishable. The physical storage ceiling remains in place.

A remembered store can justify a second porter if the estimated second load covers a day of food and the estimated journey cost, water is sufficient, two eligible porters are ready and at least one other adult is nearby. Each travels independently, consumes supplies and takes only what remains on arrival. During migration, after packing pantry food, each carrier can top up from the cache up to six 2,400 kcal rations subject to the existing body-mass allowance. Departure still requires the pantry to fit under the original four-ration rule.

### 3. Energy and harvest

One catch removes one adult. A credited 3,100 kcal. In B, [resident brown trout in a spawning sample](https://www.fecpl.ca/wp-content/uploads/2017/07/Pieman_2017_Zoology_BrownTrout.pdf#page=5) averaged 187.5 g. A [separate study of wild trout](https://trjfas.org/uploads/pdf_88.pdf#page=3) reports a fillet yield of 67.85%, with 17.36% protein and 2.71% lipid. Combining these estimates gives 187.5 × 0.6785 × (4 × 0.1736 + 9 × 0.0271) ≈ **119 kcal** per fish, before overflow and processing. The samples differ in size and location. The fixed mass ignores seasonal condition and edible by-products. The two cargo units remain a carrying convention. B scales the fishing score by the square root of the energy ratio and the settlement survey contribution by the full ratio. These behavioural multipliers are hypotheses. No fish stock or catch probability was raised to compensate.

[English oak yields over 27 years](https://pmc.ncbi.nlm.nih.gov/articles/PMC7787049/) and [Finnish bilberry yields](https://silvafennica.fi/pdf/181#page=1) support the existing crop anchors of 0.196 kg/m² in fruiting years, 13 fruiting years out of 27 and 10–25 kg/ha for bilberries. Both arms keep [the same patch area, access fractions and energy conversions](../field-data/README.md). Roots and other plants remain less well constrained. [Forager subsistence comparisons](https://pubmed.ncbi.nlm.nih.gov/10702160/) do not prescribe a single diet. The simulation has no target share of plant calories.

[Measurements of lean deer muscle](https://actaveterinaria.rs/uploads/documents/9acc0f51ef3bf3add9b3893f8368731a5da23134_06-Starcevic.pdf#page=5) imply around 1,040 kcal/kg from protein and fat. [Game carcass accounting in Sweden](https://link.springer.com/article/10.1007/s10344-024-01786-3) distinguishes tissue fractions. Both arms retain the 1,540 kcal/kg mixed-game proxy, originally derived from wolf energetics. Without an explicit tissue breakdown a blanket conversion of every animal to lean venison is poorly supported. The accounting check above evaluates that uncertainty without changing behaviour.

### 4. Resting depleted resources

[Forager mobility and patch returns](https://pubmed.ncbi.nlm.nih.gov/28265058/) and [experimental patch leaving](https://www.nature.com/articles/s42003-024-06683-8) motivate responding to diminishing returns. Neither establishes deliberate conservation or a fixed closure duration. In B a visible site at or below 20% capacity can trigger a personal break of 14 days for plants and 30 days for a fishing reach. Each resident remembers up to eight sites of each type. Distant reports cannot refresh the observation. Hunger, small pantry stocks and food warnings override restraint. No automatic regrowth or enforced community ban follows.

### 5. Population and space

[Storage, mobility and population density](https://www.sciencedirect.com/science/article/pii/S2352409X24000695) and [modelling hunter-gatherer networks](https://pmc.ncbi.nlm.nih.gov/articles/PMC4157219/) motivate local decisions under resource pressure. A camp accumulates one day of pressure if its recent delivery-to-demand ratio falls below 0.95 and its on-site reserves cover fewer than ten days. Otherwise it loses one day, with bounds of zero and 30. From seven days onward the early migration review looks three days further ahead. Pressure also activates the same three-person adjustment to the fission threshold as a lean streak. A split needs a scout report within 60 days with water and food scores of at least 12 and 18. Existing kinship, worker, space, travel and provisioning checks remain. No population ceiling, fertility bonus or mortality target was introduced.

## Extra control after the early divergence

After observing the early divergence we ran [12 extra 20-year islands](diagnostic.csv) with only the energy credit of a successful trout catch changed in A. The original decision rules can still learn from poorer returns. This exploratory comparison was added after the main trials started. It was never used to change either ongoing arm.

| First 20 years | A | Only catch energy changed | B |
|---|---:|---:|---:|
| Residents at year 20 | 1,076 | 875 | 940 |
| Trout caught | 244,135 | 187,989 | 6,088 |
| Fish eaten, kcal per person per day | 71.38 | 2.19 | 0.07 |
| Hunger deaths | 105 | 294 | 262 |
| Hunger deaths per 100 person-years | 0.53 | 1.66 | 1.41 |
| Hunger deaths per 100 winter person-years | 0.94 | 4.50 | 3.96 |

Changing the catch alone raised the rate on all twelve islands. The [paired difference](sensitivity.csv) averaged +1.16 per 100 person-years, with a descriptive 95% interval of +0.74 to +1.60. The other changes together reduced the rate on eight islands relative to the catch-only control. Their mean difference of −0.26 has an interval from −0.65 to +0.17. This leaves real uncertainty about the benefit of the other rules. A single high-energy catch had made winter subsistence easier. B makes almost no use of abundant trout. Testing several catches per work session, subject to finite stocks, handling time and travel, would help distinguish low returns from a decision rule that discounts fishing too much.

## The first five years of wolf mortality

An [independent replay](wolves.csv) reproduced the first-year world hashes and all five annual censuses of people, wolves and game. In A, the 96 original wolves and 177 pups all died. The recorded causes were energy depletion (202), early pup losses (43), orphaning (27) and age (1). In B, 96 founders and 123 pups died, including 164 energy deaths, 41 early losses and 14 orphan losses. The median time to the last wolf was 920 days in A and 956 in B. There was no later recovery.

By year three the deer count fell from 3,528 to 590 in A and 558 in B. Boar and hares persisted. These totals cannot tell us whether individual packs could reach and capture enough prey. The long-term human comparison runs almost entirely without wolves. A separate test of prey recruitment, spatial access, pack costs and diet switching is needed before applying the human results to systems with persistent predators.

## Reading the data

Annual rows are cumulative except for snapshots. A camp can lose its final member after midnight and before the 08:00 census. The next daily settlement review marks it closed. The pendingClosure column reconciles those empty camps with the count of occupied camps. Storage obeys **deposits = withdrawals + spoilage + remaining stock**. Processing losses precede deposits. The stock location follows the owner immediately before daily decay, with separate categories for a closed camp and a relocating one. Kcal-days sum stock before decay. Dividing the loss by that exposure gives a daily loss fraction. Food taken from caches can be eaten during travel, lost or deposited again. Daily food flows use resident-hours divided by 24. Deposits and consumption measure different stages.

Rates pool incidents and exposure in person-years. The paired mean in paired.csv gives equal weight to each island, with 10,000 paired bootstrap resamples and a descriptive 95% interval. Counts are totals in columns A and B. Differences are means per island. Each 20-year interval uses its own exposure. Census counts refer to the end of the interval. The final 30 days for each B hunger death are available in the interactive comparison. A history can be shorter for a young child. Nearby resources are observations and do not guarantee access or a successful trip.

## Replication

Run from the repository root with Node 22 and Python 3. Use a fresh directory for the raw trial journals. Each primary job is independent. The wolf audit replays only the first five years and checks its censuses against the original job. The original L histories are already in the lean-season archive.

```sh
run_dir=$(mktemp -d)
for arm in L P; do
  for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
    node experiments/lean-years.mjs "$run_dir" "$arm" "$seed" 200 stores
    node experiments/wolf-check.mjs "$run_dir" "$arm" "$seed"
  done
done
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  node experiments/lean-years.mjs "$run_dir" fishOnly "$seed" 20 stores
done
python3 -B experiments/stewardship.py "$run_dir" "$run_dir/report"
node --test tests/stewardship.test.mjs
```

The report writer checks each annual L row against the published control, including full state hashes where recorded. It checks all cache balances, age and season partitions, birth accounting and individual hunger histories before the report is accepted. Copy the generated data files into a directory with this study’s index.html and README.md to explore them offline. After installing dependencies and building Genesis.html, run `node tests/lean-view.mjs --stores` to exercise the published report in Chrome.
