# How long can a person keep going?

A walker who has just outrun a predator may still have weeks of stored energy. A hungry person can rest and remain short of food. The [resilience trial](resilience-trials/README.md) tracks those states separately. Select an individual aged three or older in a B world to see stamina, sleep debt and stored energy.

## What the evidence supports

* [The active grandparent hypothesis](https://pmc.ncbi.nlm.nih.gov/articles/PMC8685690/) reports adult body fat around 10–15% in male and 15–25% in female hunter-gatherers. The [Hall model appendix](https://www.niddk.nih.gov/-/media/Files/BWP/Hall_Lancet_Web_Appendix.pdf#page=3) gives 39.5 MJ per kg of body fat. We use 9,400 kcal per kg of mobilisable fat, rounded. [A starvation model with protein and lipid depletion](https://pubmed.ncbi.nlm.nih.gov/15165997/) illustrates why mass and starting composition matter. EvoSim does not track lean tissue loss or adaptive changes in metabolism.
* [Adipose development across four forager populations](https://pmc.ncbi.nlm.nih.gov/articles/PMC11349443/) differs from US growth references. [Metabolic profiles in children during fasting](https://pubmed.ncbi.nlm.nih.gov/21422093/) reports age differences in glucose responses in 167 clinical tests. Neither study provides a time to death. A health bar cannot establish a safe fasting interval for a child or an adult.
* [Samson et al.](https://pubmed.ncbi.nlm.nih.gov/28063234/) observed a mean of 6.25 hours of sleep in their Hadza sample. [Yetish et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC4720388/) found meaningful seasonal and individual variation across three societies. [Craven et al.](https://pubmed.ncbi.nlm.nih.gov/35708888/) report a pooled 7.56% decrease in exercise performance after acute sleep loss, with substantial variation between tests. A stamina point has no direct conversion into a percentage of human performance.
* [Huang and Kuo](https://pubmed.ncbi.nlm.nih.gov/24198268/) measured higher energetic costs with additional carried mass. The [nutrition model](../src/nutrition.js) already charges for travel, loads and hunting. The fatigue rule changes behaviour without charging for the same walk twice.

## From food to body energy

The [capacity function](../src/stamina.js) uses age and current body mass. It allows up to 2% of mass at birth, 5% at ages 3–7 and a linear increase to 9.5% for men or 12.5% for women at age 18. These are assumptions about accessible energy, below estimated total adult adiposity. The starting fraction is 80% of capacity. Growth creates room to store more. It adds no stored kcal by itself.

The earlier model allowed accumulation of up to 30 days of food energy but started with empty reserves. Founders now bring an explicit initial endowment. Each newborn enters with a separately reported neonatal endowment. Pregnancy already increases maternal expenditure, but no direct transfer reconciles that expense with the newborn's exact deposit. This is an open boundary in the physiological model.

After regular meals, a nearby person aged at least six months with hunger below 48 can draw from a surplus above 1.5 reference rations per resident. Intake is capped by a quarter of daily demand and remaining capacity. Eighty percent is retained after rounding down. The remainder is storage cost. Food intake, nursing, contributions from carers and safeguards for children remain in the household model.

Every hour the usual diet calculation adds demand to hunger at 48 kcal per point. Above 85 the body pays the excess from available reserves in whole kcal. Above 95, health declines by 1.7 points per hour under six months, 1.15 under three years, 0.7 under twelve, 0.5 under eighteen and 0.4 thereafter. These damage rates are exploratory. Feeding, recovery, thirst, fever, cold and injury affect the outcome. The annual balance is

```text
founder energy + newborn energy + retained surplus
    = living reserves + reserves at death + energy used
```

## From activity to behaviour

A person aged three or older starts at 100 stamina. Each completed hour updates the following quantities.

1. In B, sleep requires a sleeping pose at a bed or on the trail. The earlier sensitivity runs used a rest action and less than 0.7 map units of displacement. The sleep reference is 9 hours under twelve, 8 under eighteen and 6.5 as an adult. Each waking hour adds the ratio of reference sleep to reference waking time. A sleeping hour repays one. The moving balance has a 72-hour half-life and is capped at 24 hours. Only the part above one sleep reference contributes to this penalty. [Continuous waking](night-rest.md) separately limits stamina after 16 hours and triggers a 12-hour recovery obligation at 48 hours.
2. Exertion depends on kilometres travelled, a chase or escape, a load, physical work and the existing inherited fatigue trait. Hunger, low body energy and missed sleep increase the cost and limit recovery. Staying still during light work allows a small recovery. Sleep is more effective.
3. Below 50 stamina, pace falls linearly towards 72% of normal. Below 25, people stop starting hunts and tracking prey. Below 12, an unladen person can interrupt work to sleep, subject to urgent needs and travel obligations. Infants keep the household care rules.
4. Sustained effort at zero with severe sleep debt or hunger can cost 0.18 health per hour. A zero reading alone cannot kill. The `Exhaustion` label records a lethal fatigue decrement in the absence of severe thirst, hunger or a pre-existing fatal event. The label is a model attribution. Multiple pressures can act in the same hour.

The pilot charged per map unit, accumulated missed sleep indefinitely up to the cap and provided no quiet waking recovery. The corrected model calculates distance in km, discounts past deficits and allows pauses. The [pilot observations](resilience-trials/high-strain.csv) remain available for sensitivity analysis. These coefficients are hypotheses. No survival target was imposed.

## Isolating the equations

[Run the check](../experiments/condition.mjs) on the 864 founders of the twelve mild islands. The calculation freezes age and expenditure, starts at full health with water, removes food and excludes nursing, illness, exposure, combat and fatigue damage. The endpoint is exhaustion of simulated health. This is a check on the model equations only. Do not interpret these days as medical estimates.

| Starting age | People | 80% reserve | 20% reserve | Empty reserve |
|---|---:|---:|---:|---:|
| Under 3 | 72 | 12.3 | 9.5 | 8.8 |
| 3–11 | 273 | 14.5 | 10.4 | 8.9 |
| 12–17 | 15 | 22.1 | 13.4 | 10.2 |
| 18+ | 504 | 36.4 | 18.7 | 12.5 |

Values are medians in model days. Holding everything else fixed and adding 10 km of walking per day reduces the adult median from 36.4 to 33.5. Even the empty-reserve cases get a delay from the hunger and health scales. This is a major source of uncertainty, especially for the youngest children.

A separate workload check holds travel at 8 km a day. At the end of day five before sleeping, median adult stamina is 76.8 after seven-hour nights, 62.4 after four-hour nights, 47.9 under pursuit effort and 42.5 under persistent hunger with empty stores. [All percentiles](resilience-trials/condition.json) are reproducible with `node experiments/condition.mjs`.
