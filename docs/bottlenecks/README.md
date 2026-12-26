# Food and survival

[Explore the twelve islands](index.html) · [Annual records](annual.csv) · [Pooled results](summary.csv) · [Matched differences](paired.csv) · [Hunger deaths](losses.csv) · [Wolf observations](windows.csv)

## Findings

**The combined advantage faded.** Across twelve islands the combined branch AE had 838 people at year five against 763 in AD, but 718 against 706 at year ten. The paired difference in final population was +1.00 person per island (95% bootstrap interval −7.42 to +8.92). Six islands gained people and six lost people. All maps retained people in all eight branches.

| Branch | People at year 10 | Hunger deaths | Under 15 | Hunger deaths per 100 person-years | Deer | Wolves | Mean years with wolves |
|---|---:|---:|---:|---:|---:|---:|---:|
| AD · previous model | 706 | 333 | 214 | 4.24 | 105 | 0 | 2.89 |
| AEtravel · wolf costs | 712 | 306 | 206 | 3.95 | 62 | 0 | 3.00 |
| AEhunt · selective hunting | 736 | 299 | 197 | 3.76 | 77 | 1 | 3.19 |
| AEfish · fishing | 688 | 354 | 243 | 4.57 | 64 | 0 | 3.47 |
| AEstore · storage | 720 | 331 | 218 | 4.20 | 154 | 0 | 3.18 |
| AEchild · child meals | 767 | 299 | 215 | 3.80 | 114 | 0 | 2.95 |
| AEcare · earlier nursing help | 801 | 261 | 199 | 3.18 | 53 | 0 | 2.78 |
| AE · combined | 718 | 304 | 181 | 3.79 | 27 | 0 | 3.14 |

Under 15 counts deaths attributed to hunger. Each branch started with 864 people, 3,528 deer and 96 wolves. Deaths are cumulative. The persistence column is censored at ten years.

### The two halves of the decade

In years 1–5, hunger deaths fell from 200 to 113 in AE, a mean paired change of −7.25 per island (−11.92 to −2.92). In years 6–10 there were 191 deaths against 133 in AD, or 5.05 against 3.53 per 100 person-years. The later paired count difference was +4.83 (−3.92 to +12.92). Across the whole decade it was −2.42 (−10.58 to +5.33). Island 10949 had 31 fewer hunger deaths and 7949 had 22 more. The first five years alone would have given a misleading impression of durable improvement.

The decline in winter losses from 137 to 74 was accompanied by an increase in summer from 21 to 59. Spring accounted for 175 deaths in AD and 171 in AE. In AE, 300 of 304 people who died of hunger had zero days of food at their camp in each of the last seven daily records. Four deaths occurred with food in the camp or its local cache in the final record.

### What changed in each arm

* **Travel.** AEtravel raised mean adult movement from 18.58 to 19.65 km/day. Mean daily costs were 3,828 kcal in both arms after rounding. Wolf persistence increased by 0.11 years per island (−0.46 to +0.69). All twelve populations disappeared.
* **Hunting.** Compared with AD, people in AEhunt killed 309 fewer deer in spring and summer, then 344 more in autumn and winter. Eleven islands had a lower spring and summer harvest. Births rose from 1,068 to 1,631, while kills by wolves rose from 1,674 to 1,951. Nine islands retained deer against six in AD, but total deer fell from 105 to 77. Island 12011 kept one wolf from the second annual census through the tenth. No additional pups were born there after year two. No branch had two wolves on any island at year ten.
* **Fishing.** AEfish improved net returns on all twelve islands, by a mean +51.27 kcal/hour (+45.27 to +56.56). Pooled returns remained negative at −19.31 against −69.71. The final density of adult fish rose from 34.67 to 47.42 kg/ha, but work hours fell from 156,334 to 38,437 and catch from 44,819 to 17,633 fish. Both branches landed over 99.8% of recorded catch energy. Fish supplied just 0.034% of consumed energy in AEfish, down from 0.069%. This rule reduced unproductive effort while doing little to feed the camps.
* **Storage.** AD recorded empty stores on 3.89% of spring camp-days and 1.99% of winter camp-days. AEstore recorded 4.58% and 2.12% respectively. Only eight new batches were below the old minimum. AD lost 65.97% of cumulative deposits to decay and AEstore lost 65.33%. In AD 98.21% of lost kcal decayed at the occupied home site. Roots accounted for 56.67% and nuts for 23.60%. In AE the corresponding shares were 98.82%, 61.39% and 19.29%. The location and food breakdowns classify the same losses twice. Cache turnover can count the same energy on successive deposits. The loss fraction is not a percentage of all food gathered.
* **Child meals.** AEchild ended with 61 more people (+5.08 per island, +0.25 to +10.25). Deaths under 15 attributed to hunger were 215 against 214 in AD. From six months to under three years, deaths rose from 40 to 47 and the pooled rate from 6.09 to 6.58 per 100 person-years. The paired rate difference of +0.71 (−1.66 to +3.00) is inconclusive. The larger final population gives little evidence of a benefit to the intended age group.
* **Nursing help.** AEcare had the highest final headcount, 801. There were 261 hunger deaths versus 333, with six islands improving and six worsening. The paired difference was −6.00 deaths per island (−14.33 to +2.67). Deaths under six months fell from 16 to 12, whereas deaths at ages 15 and above fell from 119 to 62. Helpers supplied 24,697 kcal through the new pathway. Much of the difference lies outside infancy and cannot be attributed directly to the milk given.

Keep these rules experimental. A useful next test would compare retrieval order and product-specific spoilage at an occupied hearth while holding original food yields fixed. Reusing these islands helps debug the mechanism. Any stronger conclusion needs fresh maps and independent random streams.

## Trial design

All eight branches start on the same twelve maps as [Sharing a valley](../recovery/README.md). Each starts in March with 72 people in six camps, eight wolves, 294 deer and 315 boar. The simulation runs 87,600 hourly steps over ten years of 365 days. Every choice is local. Magic, immigration and remote model calls are disabled. The research branches are opt-in. The general game retains its previous defaults.

AD is the previous five-change model, including seasonal wolf memory. AEtravel, AEhunt, AEfish, AEstore, AEchild and AEcare each change one group of rules relative to AD. AE combines all six. This design separates the two child feeding interventions. It cannot identify every interaction or the contribution of individual parameters within a branch.

The comparison unit is an island. We added the years 6–10 breakdown after seeing a large difference at year five. It is a post hoc comparison. The paired file reports the mean and median of twelve differences from AD. The central 95% bootstrap interval resamples twelve whole island pairs with replacement 10,000 times, with the same draws across outcomes and a random seed of 731. A rate is omitted from paired estimates if any island lacks exposure. The pooled table instead weights rates by their denominators. These intervals describe variation among these reused maps. Outcomes and ages are dependent, with many exploratory comparisons. Changing decisions also changes later random draws. No branch is a reconstruction of a specific Palaeolithic community.

## Evidence and model choices

### 1. Wolf travel and pursuit

[Environmental correlates of activity and energetics in a wide-ranging social carnivore](https://link.springer.com/article/10.1186/s40317-021-00272-w) reports different energy estimates from GPS and accelerometers on five male Denali wolves. AD uses the lower estimate of 15.8 MJ at 17.8 km per day. Its distance slope is about 0.331 MJ/km. That slope is derived from a field budget and includes more than the mechanical cost of walking.

[Comparative locomotor costs of domestic dogs reveal energetic economy of wolf-like breeds](https://pubmed.ncbi.nlm.nih.gov/27811300/) reports a net transport cost of 2.1 J per kilogram per metre for northern breeds. AEtravel uses that proxy for a 40 kg reference adult, giving 0.084 MJ/km. We adjust the intercept to keep 15.8 MJ at 17.8 km of ordinary travel. The existing body and seasonal multipliers remain. A short journey can cost more than in AD, a long one less.

[Energy cost and return for hunting in African wild dogs and cheetahs](https://pmc.ncbi.nlm.nih.gov/articles/PMC4820543/) motivates separating search and pursuit. Doubling the distance term on a pursuit is a sensitivity assumption. The simulation records the leader's displacement in the hour after choosing prey. It cannot resolve sprints, turns within an hour or every follower's effort. Pursuit kcal include the baseline for those hours. Wolf persistence is capped at ten years. We also count maps with at least two wolves at census and the subset with pups born since the previous census. Neither measure establishes a viable breeding pair. The adult metrics record scheduled costs before any final truncation at death. The all-age ledger records actual debits. Nursing and growing pups retain their original rules.

### 2. Seasonal hunting

[Dental wear and cementum at Covalejos Cave](https://www.nature.com/articles/s41598-019-50719-7) suggest red deer acquisition from autumn into spring in the studied assemblage. [Age structure, sex ratio and population dynamics of harvested red deer in Norway](https://nsojournals.onlinelibrary.wiley.com/doi/full/10.2981/wlb.1999.026) highlight demographic effects of selective harvest. Neither establishes a deliberate conservation policy 75,000 years ago.

In AEhunt a hunter can pass over a visible hind aged at least two years from April through August or after observing at least six deer with no young under one year. Each camp retains up to sixteen distinct eligible sightings over thirty days. This is a local sample of potential quarry, which excludes dependent calves. An individual hunger score of 65 or less than one nominal day of camp food overrides restraint. Counts of passes and exceptions are evaluations, possibly repeated. Actual harvest comes from the death ledger.

### 3. River fishing

[Salmonid biomass in streams around the world](https://onlinelibrary.wiley.com/doi/10.1111/faf.12887) reports group means of 4.96 and 6.28 g/m² in studies without and with production estimates. These comprise multiple ages. A ceiling of 50 kg/ha of catchable adults in AEfish is a deliberately productive scenario, not an observed carrying capacity. AD has 40 kg/ha. No extra fish are placed at the start. Only future recruitment and movement can fill the new capacity. The original density reference is retained for capture probability. Relative depletion and management decisions use the new capacity.

[Wild brown trout tissue composition](https://trjfas.org/uploads/pdf_88.pdf#page=3) supports retaining existing edible energy per fish. [Fishing returns including labour and travel](https://coastfish.spc.int/News/Trad/9/Tradition9.pdf#page=23) motivate comparing a trip against its time cost. The estimated kcal per hour after walking costs is compared with 90, an experimental threshold near the hourly cost of adult subsistence. Low-return solo options lose weight if the camp has food and the fisher is below 70 hunger. A fisher can stay for a second two-hour bout after a small catch below 48 hunger. Weather, light, carrying capacity, skill, time and local stock still constrain the catch.

The net measure subtracts the full recorded cost of fishing and loaded returns from energy delivered. It includes ordinary living costs during these hours. It excludes separate wood gathering and is not the marginal return over rest. Landing percentage compares delivered energy with catch energy. Consumption is a separate flow that may come from earlier stocks. The declinedTrips counter records evaluations receiving a penalty. A fisher already working at the opening census can complete the first bout with one additional hour. The observer recognises a matching opening shift only on that first tick.

### 4. Lean periods outside winter

[Modeling Modes of Hunter-Gatherer Food Storage](https://doi.org/10.7183/0002-7316.77.4.714), [opportunity costs of storage](https://www.cambridge.org/core/journals/american-antiquity/article/abs/huntergatherer-storage-settlement-and-the-opportunity-costs-of-womens-foraging/8621F1D71396D8E1346D03C6E93FEEDB) and [Nunamiut meat processing](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0245213) motivate paying for storage and distinguishing portable food from distant stocks.

When the next week's forecast deficit reaches one day and remaining cover after that deficit falls below two days, AEstore increases gathering priority. The forecast uses the camp's own history. Outside winter, stationary camps can keep one measured day at the hearth and process batches down to 1,200 kcal instead of 2,400. Existing fuel, labour, processing loss, spoilage, retrieval and storage limits apply. The thresholds are test parameters.

An empty camp-day is a daily sample with zero pantry food and zero food in the camp's own co-located cache. Each occupied camp counts once, regardless of size. Long shortages count the seventh and subsequent consecutive empty samples. Remote stores may be unreachable. Daily samples cannot establish continuous fasting, individual intake or the exact time at which food became available.

### 5. Children and nursing helpers

[PAHO and WHO complementary feeding estimates](https://www.paho.org/sites/default/files/GuidingPrinciples.pdf#page=18) give 200, 300 and 550 kcal per day at 6–8, 9–11 and 12–23 months with average breastfeeding. The third year keeps the earlier 1,000 kcal portable allowance. AEchild uses a third of the age allowance as the trigger for offering food and the full allowance for a portable ration. Children aged 3–11 can join communal meals at 288 kcal of unmet demand instead of 576. These are experimental triggers. A child cannot eat more than the debt or withdraw nonexistent food. Breastfeeding continues under the existing taper.

[Time budgets of Hadza children](https://pmc.ncbi.nlm.nih.gov/articles/PMC6342658/) and [food sharing among Hadza children](https://pmc.ncbi.nlm.nih.gov/articles/PMC4494808/) motivate reporting school-age children separately. [Allomaternal nursing](https://pubmed.ncbi.nlm.nih.gov/24991682/) motivates testing help before maternal death. In AEcare a healthy designated lactating neighbour within three cells along a clear path can feed an infant under six months before a present mother with hunger at least 60. The helper must be below 48 hunger. Her own infant keeps first claim and she pays the energy cost. The ordinary fallback remains available in all arms. The contrast estimates earlier help, not the removal of all cooperative nursing.

The age bands are under six months, six months to under three years, 3–5, 6–11, 12–14 and 15 or older. Exposure integrates each life between birth or study start and death or census, split at birthdays. Rates are deaths per 100 person-years spent in that age band. The legacy hours column in the raw observer counts the population after each tick, so its difference from integrated exposure equals births minus deaths. Deaths in the case file are attributed to hunger by the simulation. The last seven daily records can include a partial day.

## Verification

The 96 ten-year runs give 960 island-years and 1,056 census rows including the opening states. The rerun matched all 132 AD rows on shared historical measures and all 36 available control hashes. The first diagnostic distinguished attacks on people but did not isolate pursuit of animal prey in AD. We recovered those three counters in a separate five-year replay of each control map. All AD wolves were gone by then. The replay verified the common measures and opening and year-one hashes. An intermediate change skipped an hourly milk-counter reset on zero demand. We restored the original reset and repeated the affected verification runs. Published world hashes are restricted to the control.

The fishing run on 731 was restarted after the opening-shift check flagged work already in progress. Age counts were reconstructed from 2,487 terminal events to avoid counting a living person's action reason. Every census reconciles deaths by age, age exposure, deer and cache balances. The report can be regenerated directly with the current observer.

## Reproduction

Run each branch in a fresh Node process with the same version (22.23.4 for this run). Set WORK to a new empty directory and REPORT to an output directory. With a fresh export the pursuit counters are available directly.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in AD AEtravel AEhunt AEfish AEstore AEchild AEcare AE
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 limits
  done
done
python3 -B experiments/bottlenecks.py "$WORK" "$REPORT"
```
