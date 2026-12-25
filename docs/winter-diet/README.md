# How much food lasts through winter?

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Year ten](endpoints.csv) · [Totals](summary.csv) · [Paired contrasts](paired.csv)

## Findings at year ten

**Keep J as the comparison baseline.** All twelve islands still had people in both main runs, but the population was smaller in K on ten islands. The mean paired difference was −8.58 people per island (descriptive 95% bootstrap interval −13.33 to −3.42). The hunger mortality rate increased on eleven islands. Its mean paired change was +1.223 per 100 person-years (+0.514 to +1.906).

| Twelve inhabited islands | A · J | B · K |
|---|---:|---:|
| Initial residents | 864 | 864 |
| Residents at year ten | 948 | 845 |
| Children under 15 at year ten | 382 | 329 |
| Births | 445 | 419 |
| Deaths from all causes | 361 | 438 |
| Hunger deaths | 111 | 202 |
| Hunger deaths under age 15 | 83 | 134 |
| Winter hunger deaths | 64 | 129 |
| Hunger deaths per 100 person-years | 1.219 | 2.374 |
| Hunger deaths per 100 winter person-years | 2.833 | 6.121 |
| Camp moves | 729 | 958 |
| Mean autumn storage target in ration days | 30.69 | 10.32 |
| Trout caught | 66,256 | 72,537 |
| Adult trout still in the rivers | 80,758 | 80,283 |
| Catch per bank hour, kg | 0.106 | 0.112 |
| Catch per completed drive participant-hour, kg | 0.207 | 0.258 |
| Estimated protein share of meals | 8.65% | 8.99% |
| Estimated fat share of meals | 21.13% | 21.89% |

**The timing of hunger matters.** Across both arms, year one accounts for just two hunger deaths. In year three the counts were 15 in J and 44 in K. The mean K target fell from 30.8 days in the first autumn to 6.6 in the second. In the interactive comparison, choose **Show each year separately** and switch between the autumn target and winter deaths. Targets describe intentions. The existing model can have difficulty actually filling a cache.

| Kcal per person-day | J | K |
|---|---:|---:|
| Plants eaten | 2,220.13 | 2,212.04 |
| Meat eaten | 77.37 | 88.23 |
| Fish eaten | 1.57 | 1.63 |
| Added to caches | 164.69 | 147.88 |
| Lost to decay in caches | 121.16 | 111.82 |
| Retrieved from caches | 41.46 | 35.13 |

The combined food energy recorded in meals was about 2,299 versus 2,302 kcal per person-day. Similar averages coexist with very different mortality. The averages pool seasons, age groups, camps and survivors of different durations. They do not measure a particular child's access to food in the weeks before death. Transfers out of storage can be eaten later, so the bottom three rows must not be added to intake.

**Group fishing became more productive on all twelve islands.** The extra catch had little effect on total energy intake. Trout accounted for less than 0.1% of recorded meal energy in K. Plants still supplied about 96%. The small protein increase depends on the assumed composition of those plants.

### Did the winter plan cause the losses?

| Ten-year outcome | J | Kfixed · previous plan | K · learned plan |
|---|---:|---:|---:|
| Final people | 948 | 876 | 845 |
| Hunger deaths | 111 | 171 | 202 |
| Winter hunger deaths | 64 | 83 | 129 |
| Hunger deaths under 15 | 83 | 123 | 134 |
| Hunger deaths per 100 person-years | 1.219 | 1.928 | 2.374 |
| Retrieved kcal per person-day | 41.46 | 44.51 | 35.13 |

Restoring J planning while keeping the four other changes reduced pooled hunger deaths by 31, with 46 fewer winter deaths and 15 more deaths outside winter. The rate fell on eight islands and rose on four. The mean paired change for the learned plan relative to the old plan was +0.522 deaths per 100 person-years (−0.201 to +1.276). The interval includes zero. This comparison was added after the initial results and does not establish that the planning rule consistently causes harm.

Kfixed still had 60 more hunger deaths than J. The other four changes together raised the rate on ten islands. Their mean paired change was +0.701 per 100 person-years (+0.176 to +1.342). The experiment cannot assign those deaths to particular rules. The next comparison should separate diet-driven choices from changes to the wildlife population, measuring time away from camp and food access in the days before a death.

### Predator and prey outcomes

| Across twelve islands | J with people | K with people | J without people | K without people |
|---|---:|---:|---:|---:|
| Mean years to last wolf | 2.35 | 2.42 | 3.71 | 4.67 |
| Edible mass from wolf kills eaten by wolves | 78.44% | 79.85% | 83.53% | 86.73% |
| Wolf kills | 6,387 | 6,258 | 12,535 | 14,919 |
| Wolf pups born | 133 | 132 | 167 | 177 |
| Calves born | 2,289 | 2,440 | 3,017 | 2,544 |
| Red deer at year ten | 552 | 550 | 1,018 | 600 |
| Wild boar at year ten | 3,460 | 3,217 | 5,846 | 5,859 |

**No wolf population survived the decade.** Without people, K wolves lasted longer on nine islands and disappeared earlier on three. The mean paired difference was +0.966 years (−0.004 to +1.897). The last K wolf in those runs died after 6.27 years. The longer mean persistence coincided with more kills, fewer deer births and a smaller final deer population. These runs change both predator and prey rules. They cannot separate the effects of winter nutrition, animal reproduction and predation. With people present, wolf persistence increased on six islands and decreased on six.

## Design

A is [the previous river study J](../river-food/README.md). B is K. Twelve island seeds each have two inhabited runs and two wildlife runs, with the people removed before the first hour of the wildlife runs. Each island starts with the same land, animals and initial pregnancies within a pair. Initial wildlife placement reflects the founding camps even in the wildlife controls. Inhabited worlds start with six camps of twelve people, eight wolves, 294 deer and 315 boar. The islands are closed, with no immigration, magic, or remote decisions. Local learning remains enabled. All four primary runs per island use the same March start, 365-day year, hourly decisions and ten-year horizon.

After looking at the first six inhabited pairs we added one diagnostic run per seed, Kfixed. It keeps all the K rules except the autumn planning, gathering and storage thresholds, which revert to J. Kfixed still records forecasts without using them. This is a post hoc comparison. The full dataset has 60 runs, 600 island-years and 5,256,000 hourly steps.

The experiment compares the combined change in inhabited worlds. In the wildlife controls only the wolf and ungulate rules operate. Reusing seeds allows a paired comparison, though the random draws after different decisions need not stay synchronized. A decade tests short-term survival and food flows. The islands have been used for multiple iterations, so they cannot provide independent validation of a historical reconstruction.

## Evidence and parameter choices

Field studies supply mechanisms and some reference values. The rest are scenario assumptions, listed below. No target population, kill quota, minimum food intake or guaranteed survivor was imposed.

### 1. Wolf costs and meals

[Denali wolf movement and energetics](https://link.springer.com/article/10.1186/s40317-021-00272-w) reports different expenditure estimates from tracking and accelerometry in five wolves. Both arms keep the existing movement budget. B also uses its marginal travel cost to rank visible prey. The cost is (15.8 − 9.9) MJ divided by 17.8 km, about 79 kcal/km. The 9.9 MJ intercept is a scenario choice. The expected return uses the existing 0.13 single-hunter strike reference, accessible mass per nearby hunter, food energy and prey risk. Expected return divided by return plus distance cost discounts a long pursuit. Actual movement is charged only once, and actual strike probabilities are unchanged.

[Wolf feeding and fasting](https://www.docgordillopetnutrition.com.ar/wp-content/uploads/bibliografia/Mech_2003_Wolves_Behavior_Ecology_and_Conservation_Cap_4.pdf#page=151) and [time spent at kills](https://esajournals.onlinelibrary.wiley.com/doi/10.1002/ecm.1498) motivate testing larger meals and revisits. A caps surplus energy at two daily expenditures. B instead caps the surplus for wolves at least one year old at the energy of seven kg scaled by body size, rounded to whole kg. Both arms retain the daily feeding limit. B remembers non-hare kills starting at five kg instead of twenty, without extending expiry for the smaller kills. Under hunger and condition below 0.6 a pack can search for four more daylight hours. These thresholds are experimental. A remembered location contains no reserved food.

### 2. Seasonal forage and reproduction

[A controlled red deer feeding experiment](https://pubmed.ncbi.nlm.nih.gov/8011605/) measured winter and summer intake of 59 and 89 g dry matter per kg of metabolic mass per day in six castrated males. [Seasonal physiology in red deer](https://pubmed.ncbi.nlm.nih.gov/26017492/) also indicates lower winter intake and use of body stores. B scales a winter deer browse ration by 59/89. This extrapolates the ratio to all independently feeding red deer, leaving summer rations and wild boar rations intact. Woody forage is still depleted at the actual patch. Reduced intake does not establish that nutritional requirements fall by exactly the same amount.

[Red deer mass and pregnancy](https://pubmed.ncbi.nlm.nih.gov/20508950/) and [wild boar reproductive variation over 22 years](https://pubmed.ncbi.nlm.nih.gov/19549145/) link reproduction with condition and food. In B females use the lower of current condition and an exponential average with daily weight 1/90. Thus a recent recovery cannot immediately erase the effects of earlier scarcity. This is a proxy for body reserves. All density limits, mating seasons, partner searches and gestation times still apply.

### 3. Fishing in groups

[Onge observations at Dugong Creek](https://www.routledge.com/link/link/p/book/9781032151274) (chapter 6, table 6.5) report about 1.2 kg per participant in four hours. [Sama fishing returns](https://pmc.ncbi.nlm.nih.gov/articles/PMC10449209/) give 0.19 kg per hour including preparation. These are coastal comparisons with different species, gear and time accounting. Neither directly measures Pleistocene trout fishing.

In B a drive adds two opportunities plus the integer part of three times the local stock fraction, or five times that fraction in October and November. At full stock, outside the run, seven attempts with an illustrative success probability of 0.5 yield about 0.33 kg per fisher-hour before depletion. A has four such attempts. Each participant completes a separate two-hour session with overlapping work at the same reach. Solo effort, costs and the 187.5 g, 119 kcal fish are unchanged. Each catch removes an adult. Failure, crowding and local depletion can pull the realized return far below the example.

### 4. Food quality

[Wild tuber composition](https://bec.ucla.edu/wp-content/uploads/sites/108/archive/papers/Schoeninger1.pdf#page=3) distinguishes edible tissue from discarded fibre. [An experimental study of cooking](https://pmc.ncbi.nlm.nih.gov/articles/PMC3228431/) used mice, so it supports a direction of change only. In B an unheated field snack or a root delivery to a hearth without fire yields 80% of prepared energy. This is a sensitivity assumption. The discount occurs once before consumption or pantry entry, with no change to physical harvest effort or reprocessing on transfer. Availability of fire stands in for preparation.

[Comparative evidence on forager diets](https://pubmed.ncbi.nlm.nih.gov/34138633/) cautions against assigning a single universal diet. Both arms estimate protein and fat as fractions of recorded food energy. These approximate compositions, expressed below as percentages, are used for comparison, with no extra energy added.

| Food | Protein | Fat |
|---|---:|---:|
| Roots | 4 | 2 |
| Nuts | 12 | 60 |
| Seeds | 15 | 24 |
| Other plants | 5 | 4 |
| Meat | 55 | 45 |
| Trout | 74 | 26 |

B remembers meals by camp, retaining 6/7 of the previous balance daily. Gaps relative to 15% protein and 18% fat increase scores for animal foods by up to 44% and nuts or seeds by up to 46%. The targets and weights are behavioural assumptions. The adjustment switches off for carriers, low stamina, high hunger or a pantry below one reference day. There is no separate deficiency disease or mortality multiplier. The estimates cover pantry meals, travel provisions and surplus put into body reserves. Field snacks are separate. Milk transfers are internal and do not count twice. These are aggregate food proxies, with no individual amino acid, vitamin or fatty acid model.

### 5. Autumn planning

[Storage and mobility across foraging societies](https://www.sciencedirect.com/science/article/pii/S2352409X24000695) and [different modes of food storage](https://www.cambridge.org/core/journals/american-antiquity/article/abs/modeling-modes-of-huntergatherer-food-storage/83C423E622E2D958EC07737F9DF99E88) support distinguishing seasonality from mobility and the cost of storing food.

A uses 30 days plus the short-term gap as its autumn storage ceiling. B forecasts the unfilled fraction of December, January and February demand from the camp's own past deliveries and expenditure, weighted by 31, 31 and 28 days. It uses a one-third gap for each unseen month. It adds the existing seven-day risk estimate, rounds up and caps the total at 90 days. The target adjusts gathering effort and storage decisions. A camp can still fall short, relocate or lose its cache. This is a known seasonal calendar with learned shortfalls. It cannot predict the coming weather.

## Reading the files

- Each annual row covers one island from start through that census. Population, stock and wildlife are snapshots. Births, deaths, catch and losses accumulate. Winter deaths use the season of death. Under 15 refers to age at death.
- Summary rates use summed denominators. Hunger deaths are per 100 person-years, winter deaths per 100 winter person-years. Daily energy is kcal per person-day. Autumn targets average occupied camp-days. A target is a plan, not a counted reserve.
- Fishing output divides gross mass by all bank hours, including interrupted work, accidents and trap construction. The drive-only comparison divides mass by two hours per completed participating session. Neither includes transit. They are different measures.
- Wolf coverage is total intake divided by energy spent before death or census, including juveniles. The starting reserves can cover part of the deficit. Carcass share is the fraction of edible kg from wolf kills eaten by any wolf. It excludes other sources of food. Wolf years are time to the last wolf, capped at the census horizon. A zero end hour means wolves are still present.
- The paired table averages differences with equal weight per island. The settled and wild comparisons are K minus J. The planning comparison is K minus Kfixed. The withoutPlan comparison is Kfixed minus J. Intervals use the 2.5th and 97.5th percentiles from 10,000 resamples of twelve island pairs with replacement, seed 731. A rate with a missing denominator in any pair is omitted from paired inference. Intervals are descriptive, with many outcomes considered.

## Replication

Run from the project root using Node 22 and Python 3. Independent processes can run in parallel. Use a fresh directory, as the runner refuses to overwrite an existing island.

```sh
run_dir=$(mktemp -d)
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  for arm in J K; do
    for mode in settled wild; do
      node experiments/river-food.mjs "$run_dir" "$arm" "$seed" "$mode" 10 diet
    done
  done
  node experiments/river-food.mjs "$run_dir" Kfixed "$seed" settled 10 diet
done
python3 -B experiments/winter_diet_report.py "$run_dir" "$run_dir/report"
node --test tests/winter-diet.test.mjs
```

The runner checks population counts, meal totals, energy, meat, fish and storage ledgers annually. The report checks all prior populated J fields against the archived river study, including world hashes at years zero, one and ten. With dependencies installed, build with `node build.mjs` and run `node tests/river-view.mjs --diet` to verify the report and 3D launches.
