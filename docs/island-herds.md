# Red deer and wild boar on 365-day islands

The experimental `frontier.herds` switch tests how seasonal reproduction and food pressure affect the prey available to people and wolves. It keeps the standard island's 294 deer and 315 boar so both arms begin with the same animals. No herd is replenished after extinction.

## A March start

The control begins on 1 March with adult founders and no ongoing pregnancies. With a September–October rut and 240–262 days of gestation, the first red deer calves can only arrive in the second simulated year.

The experiment infers a single previous mating season when creating a world. Each eligible female receives one draw against age-specific reproductive potential discounted for crowding. A sire must have been mature at the inferred date, compatible and within the usual pairing radius at the opening census. Opening positions stand in for unknown positions during the previous rut. Deer conceptions fall in September–October. Boar conceptions use mid-November–December so the sampled pregnancies remain ongoing in March. These dates simplify the history of the founders.

A separate seeded draw order preserves the initial simulation random stream. The save records the inferred pregnancies, paternity and `frontier.herdState.initialPregnancies` in deer, boar order. Only surviving mothers can deliver. Further conceptions use the normal mate search, movement, proximity, nursing interval and litter limits.

## Field references and assumptions

[ENETWILD's 37-area camera trapping report](https://doi.org/10.2903/sp.efsa.2023.EN-7892) gives local densities with wide standard errors. We deliberately use two low-density sites close to the opening scenario for a computationally tractable sensitivity test.

| Species | Site and table | Animals per km² ± SE | Reference count on 654.5 km² |
| --- | --- | ---: | ---: |
| Red deer | Val Maira, Italy, table 13 | 0.79 ± 0.77 | 517 |
| Wild boar | Białowieża, Poland, table 6 | 0.42 ± 0.26 | 275 |

The two sites are distinct contemporary populations. Neither observation establishes winter carrying capacity or reconstructs a Palaeolithic island. We use each estimate as a provisional scale for reproductive pressure. The model rounds density × region area × scenario abundance and multiplies that count by `1 + 0.8 × browse`, with browse between zero and one. Living animals and expected young count toward pressure. When pressure reaches one, new mate searches stop. Existing animals and pregnancies remain.

[Borowik and Jędrzejewska (2018)](https://doi.org/10.1016/j.mambio.2017.10.005) report mean fertility of 41.7% in yearling hinds and 72.5% in subadults. The [herd model](../src/islandHerds.js) uses the latter as a proxy for all females aged two or older. [Bieber and Ruf (2005), table 2](https://doi.org/10.1111/j.1365-2664.2005.01094.x) give intermediate-condition reproductive participation of 40%, 85% and 90% in juvenile, yearling and adult boar. The existing sex-specific maturity cutoffs still apply.

[Malmsten et al. (2017)](https://doi.org/10.1186/s13028-017-0321-0) found pregnant females in all seasons in Sweden and an average of 5.4 embryos or fetuses in 101 females. Embryo counts cannot predict surviving young directly. The simulation retains litters of 4–7 piglets. The fourfold autumn and winter mating weight is a scenario choice.

## From annual proportions to daily opportunities

For an eligible female, let `p = age potential × body condition × (1 − pressure³)`. The daily probability of seeking a mate is `1 − (1 − p)^weight`. Deer use a weight of 1/61 on each rut day. Boar use 4/734 in October–January and 1/734 otherwise. The weights sum to one over 365 days. With fixed inputs and continuous eligibility the probability of at least one opportunity equals p.

A failed search, predation or poor nutrition can reduce realized recruitment. Treat the field proportions as inputs for a sensitivity analysis. Compare actual pregnancies, births, juvenile survival and adult density separately before claiming agreement with field populations.

Run `node --test tests/islandHerds.test.mjs` to check opening counts, calendar windows, paternity, save restoration and the annual probability conversion.
