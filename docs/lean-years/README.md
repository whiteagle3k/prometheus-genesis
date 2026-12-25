# Who makes it through winter?

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Final census](endpoints.csv) · [Paired effects](paired.csv) · [Birth accounting](births.csv) · [Hunger deaths in B](losses.csv)

## Results after 200 years

All 36 worlds completed 200 years with the same clock, totalling 63,072,000 hourly steps. The new rules left more people on ten islands, the same number on one and fewer on one. They did **not** show a lasting reduction in hunger mortality. B remains an opt-in research scenario.

| Outcome | A · W | B · L |
| --- | ---: | ---: |
| Residents at year 200 | 1,074 | 1,361 |
| Children under 15 at year 200 | 354 | 466 |
| Births | 8,111 | 10,644 |
| Deaths from all causes | 7,901 | 10,147 |
| Hunger deaths | 2,608 | 3,403 |
| Hunger deaths per 100 person-years | 1.304 | 1.373 |
| All deaths per 100 person-years | 3.950 | 4.094 |
| Births per 100 woman-years, ages 18–39 | 25.35 | 25.07 |
| Adult trout remaining | 48,796 | 40,697 |

The mean paired difference in final population was +23.9 per island (95% interval +11.9 to +35.7). The mean paired difference in hunger mortality was +0.078 per 100 person-years (−0.069 to +0.218). Five islands recorded lower rates and seven higher. The extra 2,533 births in B are consistent with more people living longer in aggregate and a higher proportion of time at female reproductive ages. The corresponding accounting contributions were +1,996, +642 and −105 from birth intensity.

| Population or period | A hunger rate | B hunger rate |
| --- | ---: | ---: |
| Years 1–20 | 1.213 | 0.530 |
| Years 1–100 | 1.322 | 1.276 |
| Years 101–200 | 1.287 | 1.462 |
| Winter in years 101–200 | 3.726 | 4.479 |
| Under 6 months, all years | 5.268 | 5.035 |
| From 6 months to under 15, all years | 2.337 | 2.235 |
| Age 15 and older, all years | 0.710 | 0.832 |

Rates refer to 100 person-years in the stated group or period. The paired intervals for the three age groups each include zero. In the second century the rate for ages 15 and older was 0.718 in A and 0.807 in B, higher in nine pairs. For those aged six months to under 15, the early benefit reversed in the pooled data, with second-century rates of 2.277 and 2.588. No single mechanism can be credited or blamed for these shifts.

**Food and wildlife.** B ended with 16.6% fewer adult trout. Its fish deliveries averaged 62.4 kcal per person per day versus 64.5 in A. B recorded 1,129,053 joint attempts and 1,628 trap builds. Plants still supplied 95.2% of delivered energy. Of 12.73 billion kcal put in caches in B, 80.04% spoiled, 19.89% were withdrawn and 0.07% were still stored. The loss ranged from 75.1% to 85.8% by island and averaged 112.6 kcal per person per day. This aggregate cannot distinguish abandonment after moving from gradual decay at an occupied site.

**Deaths.** All 3,403 B hunger losses have an individual history. The home pantry and local cache were both empty in 3,320 cases. In 2,546 cases at least one other group member survived and all other living members had hunger scores of at least 82 out of 110. In 690 cases a stocked fishing reach lay within 3 km of the camp at death. These are simultaneous observations. They cannot establish whether a death could have been prevented.

## The earlier 1,250-birth gap

Replaying the T and W series with an observer reproduced every common annual field and recorded checkpoint. T had 9,361 births over 36,733 woman-years at ages 18–39. W had 8,111 over 31,996. Births per 100 woman-years were 25.48 and 25.35. The average completed intervals were about 47.7 and 48.0 months, respectively.

The [accounting](births.csv) attributes about 691 of the missing births to less total time lived, 513 to a smaller share of life at female reproductive ages and 46 to a lower number of births per woman-year. The first two terms explain about 96% of the difference. Earlier deaths and earlier births can both reshape this age structure. These observations provide little support for raising the baseline probability of conception.

| Stage | T | W |
| --- | ---: | ---: |
| Daily checks at ages 18–39 | 13,407,751 | 11,678,708 |
| Days eligible for a draw | 4,229,231 | 3,723,380 |
| Successful draws | 13,415 | 11,921 |
| Conceptions | 9,520 | 8,188 |
| Deaths during pregnancy | 106 | 48 |
| Ongoing pregnancies at year 200 | 53 | 29 |
| Births | 9,361 | 8,111 |

## Design

The main comparison is **A = W** from the [winter study](../winter-access/README.md) and **B = L**, the four changes to food decisions, fishing, winter storage and family meals described below. The fifth question concerns the birth gap in the previous study. We therefore also replayed **T**, the preceding camp cooperation model. T and W retain their original rules. All three receive the same demographic observer. The birth and mortality equations stay fixed.

Each run starts at 08:00 on the first day of March with 72 people in six three-generation camps. The area is 1,621.62 km² of projected land. These are twelve matched seeds on the same island layout, with a temperate seasonal cycle, finite wildlife and no external human arrivals, magic or Gemini. Each year has 365 days of 24 hourly decisions. The tests compare inventories and people at opening, excluding only new scouting and cooperation messages. The report builder checks the two prior series against all common fields in the [archived annual records](../winter-access/annual.csv), including the recorded world hashes.

Rates pool deaths and resident hours before division, per 100 person-years. A winter rate uses only winter hours. Each paired contrast in paired.csv gives every island equal weight. The 95% percentile intervals resample complete pairs 10,000 times with seed 731. A firstYear of 101 isolates the second century. The [20-year intervals](periods.csv) use disjoint windows and include the mean and minimum annual trout census across the twelve islands combined. TW compares T with W and WL compares W with L. These are exploratory intervals on reused development seeds. They do not measure historical uncertainty or isolate the effect of any single rule.

## 1. Decisions when food is scarce

[Tubers as fallback foods and their impact on Hadza hunter-gatherers](https://onlinelibrary.wiley.com/doi/abs/10.1002/ajpa.21040) describes the value of a dependable food even when people rank it low. The earlier [five-year replay](../winter-access/fishing.csv) found a local benefit and a cost to fish stocks when we removed two scoring penalties everywhere. Here the relaxation is conditional.

L uses the fraction missing from a day of camp food times a personal factor rising from 0.35 to 1 between hunger scores 48 and 85. Visible plants or a carcass within three steps reduce the weight to one quarter. This weight softens both the density penalty and the cutoff below 40% of fish capacity. Nearby fish, real plant patches and carcasses gain modest distance-dependent priority. Travel, daylight, carrying capacity, fatigue, thirst, the two-hour work cycle and physical dependence of catch probability on density still apply. The model learns from delivered energy per hour, including failed attempts. The weights are scenario choices.

## 2. Fishing together

[Freshwater and anadromous fishing in Ice Age Beringia](https://pmc.ncbi.nlm.nih.gov/articles/PMC10413661/) documents late Pleistocene fish use. [Ethnographic accounts of collective fishing](https://www.arlis.org/docs/vol1/123036101.pdf#page=48) describe group drives and traps. [Brown trout telemetry in the Belgian Ardenne](https://orbi.uliege.be/handle/2268/5853) illustrates variation through the year. These sources span other places and periods. A brush trap here is a hypothesis about feasible labour, with no claim that this technology was present 75,000 years ago.

A signal lasts one hour. Two members of one camp must work at the same river reach, within 0.7 map steps. At stocks above one quarter of capacity a drive adds 0.10 to the skill term. After six fishing practices, a joint worker in fair weather with stock above 40% can spend a work cycle and one unit of accessible brush within 2.5 steps to set a trap. This costs energy and replaces a cast. The trap lasts three days and helps its owners by 0.15 instead of the drive bonus. It produces no unattended food. Density and weather apply afterwards. Each successful catch removes one fish and still requires delivery. The earlier model's 3,100 kcal per delivered trout remains a major uncertainty.

The model already scores fish in site reports. L gives extra weight to accessible reaches in winter and March, using only observations up to 30 days old. Destination checks retain water, travel and occupancy limits. In endpoints.csv fishSites counts destinations selected with this added information. It does not show how often the information changed a move. Joint and trap counts may overlap. Fallback counts include all completed low-stock attempts after the injury check. The trout census excludes eggs and juveniles.

## 3. Winter provisioning

[Food storage, mobility, and the density-dependence of hunter-gatherer movement ecology](https://www.sciencedirect.com/science/article/pii/S2352409X24000695) and [Binford on settlement systems](https://arkeobotanika.pbworks.com/f/Binford%2080%20American%20Antiquity%20Willow%20smoke.pdf#page=13) motivate treating local reserves and movement together. The model already uses past deliveries and expenditure to anticipate shortfalls.

L sustains autumn gathering up to five pantry days while reserves are below 14 days of observed demand. It can pack food above a working buffer of 1.15 times recent daily demand, constrained to 1–1.5 reference days. Real fuel, a keeper, preservation loss and the original cache limit still apply. In winter the keeper can draw up to 1.5 days of measured demand depending on the forecast deficit. Surplus fresh fish can be dried in batches of 1,200–4,800 kcal at a lit hearth, spending one wood unit, five energy points and 10% of the batch. Dried fish remains a subset of pantry fish. The dates and sizes of these buffers are hypotheses.

The new arm logs cumulative energy put into caches after processing, withdrawn from them, and spoiled during storage. The difference is closing inventory. Withdrawals can still be lost during transport. This breakdown is available only in L, so the percentage lost cannot tell us whether storage efficiency changed relative to W.

## 4. Sharing with dependent children

[A critical period for provisioning by Hadza men](https://www.sciencedirect.com/science/article/pii/S109051380300014X) and [Hadza time allocation and offspring provisioning](https://content.csbs.utah.edu/~hawkes/Hawkes_al97HadzaTimeAllocationGrams%20CA.pdf#page=8) describe transfers when women care for young children. [WHO estimates for complementary food](https://iris.who.int/bitstream/handle/10665/44117/9789241597494_eng.pdf#page=32) give a scale of hundreds of kcal per day as children transition to other foods. These figures are reference needs, not measured sharing preferences.

A nursing adult near her dependent infant may enter the meal queue earlier. During shortages her ranking includes up to 450 kcal of the infant's unmet milk demand at 80% efficiency. This cap represents half a day at the existing maximum of 30 milk kcal per hour. From six months to under three years, queue priority rises by 300 kcal, then by 180 kcal up to age 15. Portions stay capped at the person's actual energy debt. No extra food enters the ledger. Infants under six months still depend on milk. Other nursing adults can still help. The nursingKcal and familyKcal fields count food received during shortages by people with these claims, including food they might otherwise have received.

## 5. What changed the number of births?

[Kaplan et al., table 1](https://www.unm.edu/~hkaplan/KaplanHillLancasterHurtado_2000_LHEvolution.pdf#page=3) reports a mean of 41.3 months between births following a surviving infant, with group estimates from 37.6 to 45.1 months. [Postpartum fecundity in Toba women](https://pubmed.ncbi.nlm.nih.gov/15446353/) and [life history diversity across small-scale societies](https://pmc.ncbi.nlm.nih.gov/articles/PMC7899333/) caution against treating a single interval as universal. Our completed intervals include all preceding birth outcomes, exclude founders' pre-run histories and omit unfinished intervals. The comparison is approximate. Simulation rules impose two years after a birth before another conception, followed by roughly nine months of pregnancy.

Exposure is the exact number of post-tick observations in each age band from birth through the hour before death. The infant band ends at 4,380 hours and the older band begins at 15 years. Age at death uses the fatal hour. The 18–39 female denominator follows the model's conception ages. Births can occur after age 40. The reported births per 100 woman-years are a population ratio, not a lifetime fertility estimate.

At each daily check we count the first applicable restriction in order of pregnancy, postpartum spacing, health below 75, hunger above 55 and food below 0.75 reference days. Remaining days are eligible for a probability draw. A successful draw opens a one-day window. An encounter still requires a nearby, healthy, unrelated, familiar partner. The identity checked each year is conceptions = births + maternal deaths during pregnancy + pregnancies still in progress. The weekly partner observations sample a different schedule and may include women without sufficient food.

In births.csv we express births as total person-years × proportion lived by women aged 18–39 × births per such woman-year. The contributions average over all six orders of replacing the three factors between arms. They sum exactly to the birth difference. This separates population size, age and sex structure, and birth intensity. Causal interpretation would require experiments isolating individual mechanisms.

## Reproduction

Use Node 22 and Python 3. Choose a fresh directory for TRIALS. In B each simulated hunger death also closes a rolling [30-day record](../winter-access/README.md). The equivalent T and W records remain in the earlier report.

```sh
set -eu
mkdir -p "${TRIALS:?Set TRIALS to a fresh directory}"
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in T W L
  do
    node experiments/lean-years.mjs "$TRIALS" "$arm" "$seed" 200
  done
done
python3 -B experiments/lean_report.py "$TRIALS" docs/lean-years
node --test tests/lean-years.test.mjs
node tests/lean-view.mjs
```
