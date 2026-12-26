# Families on the move

[Interactive comparison](index.html) · [Paired results](paired.csv) · [Ten-year endpoints](endpoints.csv) · [Annual observations](annual.csv)

## Findings

All 12 islands retained people. AB improved the five-year headcount but lost that lead in the second half. Keep AA as the reference. These data do not establish an improvement in survival.

| Across twelve islands | AA | AB |
|---|---:|---:|
| People at year 5 | 762 | 792 |
| People at year 10 | 762 | 753 |
| Births / deaths | 406 / 508 | 417 / 528 |
| Hunger deaths through year 5 | 196 | 184 |
| Hunger deaths through year 10 | 275 | 300 |
| Hunger deaths per 100 person-years | 3.49 | 3.74 |
| Hunger deaths under 15 / under six months | 193 / 30 | 215 / 26 |
| Winter hunger deaths | 137 | 153 |
| Deer at year 10 / islands retaining deer | 48 / 7 | 33 / 5 |
| Mean years until last wolf died | 2.79 | 2.98 |
| Fish caught / net kcal per fishing hour | 37,671 / −74.1 | 41,334 / −72.4 |

Six islands had fewer hunger deaths and six had more. The mean paired difference was +2.08 deaths per island (95% interval −4.58 to +9.00). The corresponding headcount difference was −0.75 (−7.67 to +5.58). See [paired estimates](paired.csv) for the island counts and [endpoints](endpoints.csv) for individual worlds.

* **Infants.** The isolated AAcare run had no eligible second searches. All demographic results matched AA. AB recorded 438 repeat searches and zero extra milk. Mothers were recorded alive at the final sample in 30/30 AA and 24/26 AB hunger deaths under six months. Their rounded hunger score was 85 in 25 and 17 cases respectively. This points to a different constraint from access to helpers after maternal death.
* **Journeys.** Of 2,859 departures, 2,741 ended in arrival, 117 were cancelled and one was still active. The number of hunger deaths with a camp change between the last two samples fell from four to zero. Three AB deaths occurred with food in store. On 7949, orphan #86 received no milk during the last seven samples despite 124,333 kcal in the pantry. On 13883, infant #73 received 2,215 kcal against 4,032 spent. On 8563, adult #12 had only 2,400 kcal of intake against 25,888 spent in that period. A late stock measurement cannot establish earlier access. Inspect [the daily records](days.csv).
* **Deer.** From 3,528 starting deer, AA and AB fell to 465 and 501 at year two. Over ten years humans killed 1,971 and 1,981, wolves killed 1,781 and 1,922, and births numbered only 954 and 936. The final census found 14 and 16 adult hinds, of which eight and three were pregnant. Cover alone within this package was insufficient for recovery.
* **Wolves.** Both arms lost all wolves by year five. The mean paired difference in persistence was +0.19 years (−0.30 to +0.61). In AB, boar of 10–35 kg were accessible in 49.1% of observed wolf-hours in the comparison month roughly a year earlier and 8.6% in the final month. Intake covered 98.6% and 55.3% of costs respectively. These are pooled ratios from [selected windows](comparison.csv) conditioned on extinction. The comparisons describe the collapse without identifying its cause.
* **Fishing.** AB recorded 1,229 lessons. The teacher can belong to an older generation or the same one. Ages of pairs were not logged, so this count cannot measure transmission between generations. Construction rose from four to 17 traps and checks from 38 to 124. Catches increased on nine islands, with a mean change of +305 fish per island (−51 to +623). The pooled net return stayed negative. AB built only 17 traps in 7,906 attempts, so access to materials warrants inspection before changing catch rates.

## Trial design

The same twelve closed synthetic islands as in [Shared hunting grounds](../field-trial/README.md) start with six camps, 72 people, 294 deer, 315 boar and eight wolves each. The calendar begins in March. Ten years of 365 days give 87,600 hourly steps per world. Local policies run without magic, external AI or immigration. The base game and older saves keep their original rules.

* **AA** repeats the previous control for this comparison. All 132 annual censuses are checked against the earlier report, including 36 state checksums. An instrumented replay adds deer age and sex counts. It contributes no extra observations.
* **AAcare** adds only a second opportunity for milk-dependent orphans after movement.
* **AB** includes that same change plus visiting families, deer cover, wolf search and fishing skills. Those four changes have no separate causal estimates.

The island is the unit of analysis. Both comparisons reuse AA. At years 1, 5 and 10 we resample 12 pairs with replacement 10,000 times (seed 731). The paired table gives scenario totals or pooled rates, then the equal-weight mean island difference and the central 95% bootstrap interval for that mean. An interval spanning zero leaves the direction uncertain. We omit a paired rate if it lacks exposure on any island. These are exploratory simulations on repeatedly used seeds. They do not measure prehistoric mortality or validate the parameters out of sample.

## Evidence and implementation

### 1. Access to nursing

[Konner and Worthman on !Kung feeding intervals](https://pubmed.ncbi.nlm.nih.gov/7352291/) observed short, frequent feeds. A sampled mean interval of about 13 minutes makes one missed hourly opportunity potentially consequential. [Allomaternal nursing](https://pubmed.ncbi.nlm.nih.gov/24991682/) varies across foraging societies and includes care by relatives. Neither study provides an hourly orphan survival probability.

The prior [infant 88 replay](../field-trial/vitals.csv) motivated a specific timing check. For an orphan whose mother died, under six months old, hungry and without an eligible helper at the first search, the model checks again after movement if the child survived. Earlier pending requests for an occupied donor still resolve before damage. The second search uses the same range, eligibility, own-child priority, remaining supply and maternal energy cost. No second allowance, retroactive revival or invented milk. Searches and transferred kcal are counted separately.

The [infant case register](nursing.csv) reports the last seven daily samples, truncated at birth. It includes the rounded hunger and distance of the first parent when recorded alive at the final observation. These measurements follow the simulation's own definitions. A score of 85 has no direct clinical interpretation.

#### One-family sensitivity check

[FAO/WHO/UNU energy requirements for lactation](https://www.fao.org/4/y5686e/y5686e0b.htm) describe an average contribution of 170 kcal/day from maternal stores in well-nourished women. Using it as an hourly ceiling is a modelling choice. [Milk volume and nutrition](https://www.ncbi.nlm.nih.gov/books/NBK235589/) and a [Gambian supplementation study](https://pubmed.ncbi.nlm.nih.gov/6341320/) caution against a simple immediate relationship between meals and milk yield. The latter used retrospective controls. In a [42-hour fasting study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2763788/), six lactating women showed a mean 16% fall in production. Neither short fasting nor supplementation provides a safe threshold or an estimate for prolonged starvation.

[Hourly replay](window.csv) follows AA infant #75 and mother #67 on 6648. This is a post hoc stress test outside the three arms. Two preliminary triggers (first high hunger and first isolated reserve payment) gave no exposure during the next 42 hours. The reported replay starts after two consecutive reserve payments at hour 8,602. For the next 42 hours the alternative allows up to 37.5 kcal/hour from remaining maternal reserves at 80% efficiency. This deliberately tests the upper bound for 30 milk kcal/hour. It does not fit the 16% estimate.

The infant received 210 versus 1,002 kcal against costs of 966 kcal in each branch. The mother paid 262.5 versus 1,252.5 kcal from reserves. The immediate deficit closed, but later trajectories diverged. The child died at hour 9,255 in AA and 9,198 in the sensitivity run. This single case cannot establish a survival effect. The shared simulation keeps its normal limit.

### 2. Guest travel

[Hunter-gatherer residential mobility](https://pmc.ncbi.nlm.nih.gov/articles/PMC5094510/) links travel to environmental productivity and transport constraints. [Load carriage experiments](https://pubmed.ncbi.nlm.nih.gov/18023469/) and [measurements of carrying costs](https://pubmed.ncbi.nlm.nih.gov/37588931/) support accounting for the load. Laboratory carriage is a proxy for travel with children.

For invitations and return visits, the sending camp keeps the roster until the entire surviving party reaches the dated address, within four cells and a clear path. Arrival requires an occupied stationary camp with enough room. A failed trip or a journey exceeding three days sends the survivors back. A nearby adult carries one child under three, waits for stragglers and shares real provisions. The travel budget uses half a day plus estimated time at walking pace, capped at four reference rations for the group, limited by available stores. Invitations with more than one child under three are deferred. The adult pays the existing load allowance scaled by child mass and actual distance. These limits are scenario settings. Ordinary seasonal camp moves, permanent splits and visiting households are separate mechanisms. Journey counters cover the last of these only. A departure may remain in progress at the census.

### 3. Deer demography and cover

[Red deer responses to drive hunts](https://wildlife.onlinelibrary.wiley.com/doi/10.1002/jwmg.22583) link flight to terrain and habitat. [Cover selection and survival](https://www.sciencedirect.com/science/article/pii/S0003347215000214) examines males. [Harvesting and population structure in Norway](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/wlb.1999.026) motivates tracking sex and age separately. Modern hunting differs from hunting with spears.

AB tests a stronger preference for natural cover by hinds and dependent calves. An alarmed neighbouring hind aged at least two can consider two additional escape destinations. Rough terrain with several exits reduces detection of a wary deer in the outer 32% of human sight range. A fleeing hind or calf weighs terrain more strongly when escaping wolves. This is a sensitivity test. No kill quota, protected females, fertility increase or artificial recruitment. The census separates deer under one, females aged at least two and pregnancies among those females. A March snapshot of young is distinct from births over a year. See [annual balances](herds.csv) and [individual animal losses](animals.csv).

### 4. Wolf energetics

[Group size and elk hunting](https://pubs.usgs.gov/publication/70032262) shows diminishing gains beyond four wolves. [Hunting bison](https://pubmed.ncbi.nlm.nih.gov/25389760/) shows why that scale cannot be generalized to all prey. [Italian wolf diet](https://caiscuola.cai.it/wp-content/uploads/2022/08/mattioli.pdf#page=9) and [seasonal prey selection](https://iris.uniss.it/retrieve/e1dc1a2c-e42f-1507-e053-3a05fe0ac7a3/Bassi_E_Trophic_ecology_spatial_behaviour.pdf#page=25) motivate testing intermediate boar mass. [Denali wolf tracking](https://link.springer.com/article/10.1186/s40317-021-00272-w) provides a travel reference, with substantial differences between energy estimation methods.

The expected return now uses nearby hunters aged at least one, minimum one, and the same strike prior as the hunt (0.13 plus 0.035 per extra hunter up to four). Resistance above 35 kg live mass per effective hunter discounts large quarry by the square root of the excess ratio. The score for boar of 10–35 kg live mass gains a factor of 1.15 in winter or 1.35 otherwise. These weights are assumptions. The rules preserve the existing movement budget, strike roll, shared edible meat, scavenging and spoilage. [Search windows](windows.csv) measure local availability of boar within 13 cells and a clear path. The exact final 30-day observation can overlap the preceding window. [Selected windows](comparison.csv) include a comparison season near one year earlier where available. Persistence is capped at ten years.

### 5. Fishing knowledge

[Social learning in Fijian villages](https://pmc.ncbi.nlm.nih.gov/articles/PMC3049092/) includes fishing knowledge and attention to experienced teachers. [Children fishing on Mer](https://pure.psu.edu/en/publications/constraints-of-knowing-or-constraints-of-growing-fishing-and-coll/) illustrates task-specific differences in the roles of learning and physical constraints. These communities do not supply a Paleolithic teaching rate.

An experienced partner with at least twelve practice units can teach during overlapping work at the same reach. Up to four lessons supplement practice for gear choice, without generating the actual practice needed for inventions. When estimated net return is at least 75 kcal/hour, experience can raise the fishing score by up to 25% and a productive trap earns a revisit bonus. Catch probability scales by up to 10% at 24 combined units. Skilled construction allows a longer walk to real brush, capped at four cells with a travel-energy debit. The stock, carrying limit, seasonal runs and trap saturation rules remain in force. Gear checks and paired drives can overlap. Net returns count travel and unsuccessful trips.

## Reproduction

Use an empty WORK directory and an existing REPORT directory. Run each world in its own Node process. For a single-pass reproduction enable the extra cohort counters on AA. Leave them disabled on AAcare.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  EVOSIM_COHORT=1 node experiments/river-food.mjs "$WORK" AA "$seed" settled 10 access
  node experiments/river-food.mjs "$WORK" AAcare "$seed" settled 10 access
  node experiments/river-food.mjs "$WORK" AB "$seed" settled 10 access
done
python3 -B experiments/passage.py "$WORK" "$REPORT"
node experiments/nursing-window.mjs "$REPORT"
```

[Scenario summaries](summary.csv) pool exposures. [Hunger deaths](losses.csv) and [daily samples](days.csv) cover all three arms. A stocked case means any food in the assigned camp’s pantry or cache at the final observation. It does not imply the person was within reach. Last-day reassignment compares the final two daily camp IDs.
