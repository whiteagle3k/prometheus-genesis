# The last hearth

This record preserves the earlier **Foragers · Calories** model. See [field calibration and new comparisons](../field-data/README.md) for the next experiment.

[Watch the hunt](../../Calories.html) · [Explore the census](index.html) · [Read the summary](summary.json)

## What happened on island 731?

Six camps of twelve people shared the temperate Three Rivers island with two wolf packs of four. The island has no immigration, restocking, scheduled disasters or external decisions. The simulation advanced one hour at a time for 5,760,000 steps. A model year compresses the seasons into 48 days. A simulated day still has 24 hourly decisions. Time compression changes the relation of growth, energy and reproduction. These are experimental model years.

| Census | People | Occupied camps | Red deer | Wolves | Techniques still known |
|---:|---:|---:|---:|---:|---:|
| Start | 72 | 6 | 39 | 8 | 0 |
| 1 | 74 | 6 | 14 | 12 | 1 |
| 25 | 49 | 7 | 0 | 0 | 4 |
| 50 | 36 | 6 | 0 | 0 | 5 |
| 100 | 12 | 4 | 0 | 0 | 5 |
| 112 | 10 | 4 | 0 | 0 | 5 |
| 156 | 6 | 3 | 0 | 0 | 6 |
| 172 | 0 | 0 | 0 | 0 | 0 |
| 5,000 | 0 | 0 | 0 | 0 | 0 |

- **Population.** The annual peak was 81 people in year 3. Two new settlements appeared. Across 103 births, 25 mutation events and six generations including founders, the population shrank to a handful of residents. Ruya, the last child born in year 112, died of hunger in year 157. Tane, the last resident of Pine, died at 77 in year 172. Her recorded cause was background mortality.
- **Culture.** Rugir in Reed banked embers in year 1 and twisted cord in year 3. Kata developed a carrying sling in year 16, Nora a digging stick in year 22, Tara a baited line in year 38 and Meiur a drying rack in year 156. There were 18 independent inventions including rediscoveries, six unique techniques and 244 lessons. The maximum annual count of distinct sound and context pairs in living memory was 52. This counts competing signals. It cannot establish grammar or date the origin of speech.
- **Wildlife.** The first annual censuses without red deer, moose, foxes, wolves and bears occurred in years 5, 11, 15, 20 and 44 respectively. Of the 39 founding red deer and six born on the island, people killed 27, wolves killed 15 and three died of other causes. Five litters produced 37 wolf pups, and the packs made 650 kills. They started 923 patrols and left 4,572 marks. This seed produced no recorded retreats from rivals. The final census counted 73 wild boar, 123 mountain hares, 34 European bison, 73 Alpine ibex and 14 straight-tusked elephants. The roster is an artificial mix. Fish stocks are tracked separately.
- **Interpretation.** The [earlier forager study](../foragers/README.md) finished with 484 people. It used different food, wildlife and cultural rules. Multiple changes prevent attributing the difference to calories alone. No conclusion about species superiority, historical island viability or long-term human selection follows from these runs.

## What did people actually eat?

Food shares pool energy consumed during the indicated interval. The opening stock is assigned to plants. A camp can favour hunting even when most of its meals still come from plants.

| Years | Plant foods | Meat | Fish |
|---|---:|---:|---:|
| 1 | 70.72% | 27.10% | 2.19% |
| 2–5 | 91.41% | 6.13% | 2.46% |
| 6–25 | 96.31% | 1.64% | 2.05% |
| 26–172 | 96.53% | 0.11% | 3.36% |
| All occupied years | 95.64% | 1.46% | 2.91% |

In year 1, Lake derived 64.7% of its meal energy from meat. In the same year, Flint derived 89.0% from plants. The island-wide decline in meat tracked a decrease in successful human hunts. There were 105 hunts yielding kills by year 25 and only 22 more thereafter. The simulator still needs better evidence about food mass, local productivity, accessible prey, risk and scheduling before treating this diet as a historical reconstruction.

**Energy account.** Initial supplies of 345,600 kcal plus 504,660,080 kcal accepted at camp equal 476,539,072 kcal eaten plus 28,466,608 kcal lost. No energy remained in stores or travel rations at the end. Meals included 455,742,143 kcal of plant food, 6,935,929 kcal of meat and 13,861,000 kcal of fish. The boundary begins at acceptance. Overflow and food lost in the field stay outside. Shared food is credited to the serving camp. Pack kills, scavenging and human butchery also draw from one finite carcass account by origin.

**Demand and hunger.** Estimated expenditure was 492,939,635 kcal. The hunger score has a ceiling and people can die with unmet needs. Differences between expenditure and intake cannot be read as a change in body mass. Hunger exceeded 95 in at least one resident at 3,276 of 40,365 occupied daily camp checks. Death records carry a single label. The 175 labels comprised 66 background deaths, 62 hunger, 35 clashes, five bear attacks, three wolf attacks, three fever and one thirst.

**Last day.** A repeat run sampled every person before each tick. All 62 hunger records matched the same person and hour. Forty-three were aged 16–44. In 56 cases the home camp had no food immediately before the final tick, and in 18 it had none at all 24 checks. The median was 23 empty hours and nine hours away from camp. A full reference meal was never available while hungry and within five map units of camp in 52 cases. That check uses hunger above 47 and at least 2,400 kcal in storage. People can also eat partial meals. Earlier actions during the same hour can change stock. These associations do not isolate a cause.

## Matched trials

Each row uses the same nine seeds, starting landscape and climate stream by seed. The RNG state for weather matches every year for all 25 years. Animal and human decisions change later draws. The nine islands are the replicates. The annual samples within each island are correlated.

| Rule set | Median people at year 25 | Islands with wolves at year 25 | Hunger deaths across all islands | Scent retreats |
|---|---:|---:|---:|---:|
| [Earlier seasonal food web](../food-web.md) | 122 | 1/9 | — | — |
| Calories and seasonal food web | 21 | 0/9 | 335 | — |
| Add camp learning only | 32 | 0/9 | 304 | — |
| Add territories only | 26 | 0/9 | 304 | 62 |
| Both changes | 31 | 2/9 | 260 | 9 |
| Both, plant yield −20% | 11 | 1/9 | 347 | 37 |
| Both, plant yield +20% | 54 | 0/9 | 199 | 42 |
| Territories without people | — | 4/9 | — | 48 |

The four central inhabited conditions form a two-by-two comparison at fixed calorie assumptions. Both changes raised the year-25 population on eight of nine islands relative to calories alone. The paired median difference was +13 people, ranging from −12 to +32. Comparing the medians alone gives +10. On seed 41 the combined variant fell from 34 to 22. With both changes enabled, 66.8% of daily occupied camp observations favoured gathering, 10.2% hunting and butchery, 4.6% fishing and 18.4% mixed work. The pooled expenditure was approximately 2,424 kcal per person-day, using end-of-hour populations.

The additional sensitivity tests modify the caloric yield of each delivered plant unit by ±20% without changing opening stocks or the number of units a worker can carry. The main run retains the original values. The large spread calls for independently estimating edible mass and processing losses per trip. It would be premature to select a value just because it keeps people alive.

All nine main runs continued to year 200. The first annual census without people ranged from year 109 to 172, with a median of 140. Wolves disappeared between years 6 and 51, with a median of 14. Even when 13 wolves remained on island 157 at year 25, none remained by year 51. A single surviving wolf counts as presence. The empty-island comparison removes residents, fires and provisions after initialization. It changes hunting, encounters, scavenging and later random draws together.

## Model choices and evidence

- **Human energy.** [Pontzer and colleagues](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0040503) measured energy expenditure in a living foraging population. [FAO, WHO and UNU](https://www.fao.org/4/Y5686E/y5686e04.htm) discuss energy requirements across life stages. These motivate variable demand. The scenario starts from a daily 2,050 kcal coefficient modified by body traits, growth, sex, winter and pregnancy. Walking costs vary with distance, mass, load and rain. Hunting and gathering have additional hourly costs. Young children transfer feeding demand to a caregiver. The present score does not model fat reserves, macronutrients or micronutrients.
- **Stores.** One reference day equals 2,400 kcal, with 48 kcal per hunger point and a store ceiling of 432,000 kcal per camp. Meat supplies 2,200 kcal per field unit and fish 1,550 per unit, two per trout catch. Plant units range from 800 to 4,200 kcal depending on the resource. These are scenario-specific edible loads. The [energy table](../../src/nutrition.js) and [plant list](../../src/world.js) use the same order. Plants, trout and carcasses remain finite. The grazing model and several other species still use abstract availability and condition.
- **Diet learning.** [Measured within-group and between-group variation](https://pubmed.ncbi.nlm.nih.gov/37343704/) and [ecological variation in diet](https://pubmed.ncbi.nlm.nih.gov/34138633/) motivate flexible strategies. At each daily update, accepted energy is compared with gathering, hunting and fishing work hours, including failed attempts and loaded returns. The respective reference returns are 600, 400 and 300 kcal per hour with 24 hours of smoothing. Stored evidence fades by 7% per day. Choice weights move 12% toward relative productivity, bounded between 0.80 and 1.28. A named focus requires a weight above 1.09 and at least eight weighted hours. New camps retain 60% of their parent camp’s deviation from neutral. No ancestry receives a designated diet.
- **Wolves.** [Territory surveillance](https://onlinelibrary.wiley.com/doi/10.1002/ece3.3176/full) and [feeding ecology in Yellowstone](https://jn.nutrition.org/article/S0022-3166%2822%2908348-1/fulltext) motivate spatial memory and shared kills. The [pack rules](../../src/territory.js) assume 4,100 kcal per reference adult day scaled for body size and growth. A hunting leader can leave a mark at most every six model hours. Scent fades over four model days and 14 map units. Strong rival scent can trigger a 12-hour retreat outside the home core. Poor condition allows crossing. Successful kills can move the core 18% toward the kill. The map lacks calibrated travel distances, and simulated packs cannot recruit from outside the island.

## Reproduction and data

Run from the repository root with Node.js. The published simulation used Node 20.19.5. Supply a working directory for temporary checkpoint files.

```sh
work=$(mktemp -d)
node experiments/calories.mjs "$work/history" 5000 731
for seed in 331 6908 19 41 83 157 307 601
do
  node experiments/calories.mjs "$work/world$seed" 200 "$seed"
done
for mode in calories learning territories both empty less more
do
  node experiments/calorie-controls.mjs "$mode" > "$work/$mode.ndjson"
done
node experiments/hunger.mjs > "$work/hunger.csv"
node experiments/calorie-report.mjs "$work"
```

The first 200 years were independently replayed and all 201 annual rows matched. Restarting at year 4,500 produced byte-identical final checkpoint and census files. The long runner checkpoints every 100 years and on completion. To resume, append the checkpoint filename as a fourth argument to the runner with the same output prefix. The eight shorter histories here resumed from year 25. The report builder checks their first 25 censuses against independent annual controls and checks the previous seasonal weather stream. It writes the following files here.

- [Final state](year5000.json) preserves the raw simulation checkpoint. To continue the wildlife history by one year, run `node run.mjs 5001 731 "$work/continued.json" calories docs/calories/year5000.json` from the repository root.
- [Annual counts](annual.csv) include year zero and 5,000 annual anniversaries at hour 08. Births, deaths, mutation events, camp foundations including the original six, energy totals except stock and carried food, day counts, kills, patrols, retreats, discoveries and lessons are cumulative. Remaining columns describe the census state. Generation includes the founders. Each species count excludes dead animals.
- [Camp records](camps.csv) cover occupied camps at years 0–9 and each subsequent decade. Focus codes −1, 0, 1 and 2 mean mixed, gathering, hunting and fishing. Energy and severe hunger days accumulate since founding. Stock is instantaneous.
- [Matched islands](islands.csv) contain annual censuses through year 200. [Control histories](controls.ndjson) contain seven scenarios × nine seeds × 25 anniversaries. The effort array counts daily observations of gathering, hunting, fishing and mixed focus in that order. The [earlier study](../food-web.ndjson) provides the portion comparison.
- [Hunger cases](hunger.csv) list final-day checks. Distance uses map units. The direct flag indicates a clear straight path to camp. It cannot establish that the person would have arrived in time.
