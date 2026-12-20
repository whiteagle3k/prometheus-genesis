# Where did the meat go?

This archived study uses a 48-day year. See [The first winter](../annual/README.md) for the 365-day follow-up with separate controls for hunting, transport and wolf families.

[Explore the censuses](index.html) · [Watch the chase](../../Fieldwork.html) · [Summary](summary.json) · [Annual observations](observations.ndjson) · [Island 731 checkpoint](year500.json)

## What the island tells us

An island can have plenty of large animals and still lose all its hunters. On island 731, the first census without wolves was year 27. The first without people was year 117, when 185 red deer and 237 boar remained. The previous calorie model lost its last person in year 172 on this seed. By year 500 the new run still had 203 deer and 223 boar. The six distinct inventions recorded before the last person died describe past discoveries. They do not measure living knowledge.

The new model starts six camps of twelve people, two wolf packs of four, 166 red deer and 178 wild boar. It uses the temperate Three Rivers setting, balanced resources, seasonal wildlife, demography, inventions, learning and a separate weather stream. No immigration, restocking, manual intervention or future information. A model year contains **48 days of 24 hourly decisions**. Births, ageing and seasons are compressed. Every result below refers to model time.

| Year | Median people | Islands with people | Median deer | Median boar | Islands with wolves | Islands with wolves without people |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 74 | 9 | 105 | 235 | 9 | 9 |
| 5 | 46 | 9 | 118 | 233 | 9 | 9 |
| 10 | 42 | 9 | 155 | 242 | 9 | 9 |
| 25 | 28 | 9 | 165 | 246 | 4 | 8 |
| 50 | 12 | 9 | 187 | 236 | 2 | 3 |
| 100 | 2 | 8 | 195 | 231 | 1 | 2 |
| 200 | 0 | 0 | 204 | 241 | 0 | 1 |

Nine seeds per column. Presence requires one living individual and can include a single animal unable to breed. The first zero-person census ranged from year 87 to 183 with a median of 127. The previous [calorie model](../calories/README.md) had a median of 140 on the same seeds. By year 200 the new cohort had 473 births and 1,121 deaths, including 440 attributed to hunger and 270 to clashes. These are the simulator's assigned causes. The observed hunger rate can fall as vulnerable camps disappear.

Removing people changes hunting, scavenging, grazing competition, movement and the subsequent random draws. Eight of nine islands without people still had wolves at year 25. Only seed 307 retained wolves at 200, with 16 individuals. Two founding packs in a closed system make loss of breeding partners a plausible additional constraint. This experiment cannot isolate that mechanism or estimate a real extinction probability.

### Follow the food

The first season starts with accessible prey, initial grove stocks and an inherited food allowance equivalent to two 2,400 kcal days per person. Initial stores are excluded from deliveries. Each interval below subtracts the preceding census before pooling deliveries and task-hours across all nine islands.

| Years | Meat share of delivered energy | Gathering kcal/h | Hunting kcal/h | Fishing kcal/h |
|---|---:|---:|---:|---:|
| 1 | 46.80% | 871 | 768 | 205 |
| 2–5 | 10.73% | 601 | 434 | 166 |
| 6–10 | 2.64% | 654 | 247 | 168 |
| 11–25 | 3.62% | 627 | 264 | 166 |
| 26–50 | 3.26% | 597 | 269 | 171 |
| 51–100 | 3.44% | 659 | 336 | 183 |
| 101–200 | 2.65% | 854 | 363 | 207 |

These rates count kcal accepted into stores per recorded task-hour, including empty trips, butchery and transport as assigned to those tasks. Travel and activity are charged separately to daily expenditure. Task-hours omit unrelated activities. The hourly rates are simulation outputs. Late intervals contain relatively few working hours. See [Kraft et al. on effort and subsistence returns](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/kraft%20et%20al.%202021.pdf) for the distinction between energy acquisition and cost.

The decline in the share of game coincides with a decrease in its return per hour. During years 11–25 gathering delivered 2.4 times as much energy per hour as hunting. Deer and boar counts alone cannot explain this. A useful next test would track encounter distance, failed pursuits, individual carrying limits, and spoilage between a kill and the hearth separately. This series did not vary those mechanisms independently.

## Field measurements, fitted inputs and checks

These studies cover different climates, dates, species mixtures and methods. They provide specific constraints for a synthetic island. The experiment cannot reconstruct one community 75,000 years ago.

### Temperate productivity

[Research on seasonality, productivity and diet](https://www.nature.com/articles/s41559-021-01548-3) motivates tracking edible production and effort through the seasons. Most primary production is unavailable to people. The changes here cover two of fifteen plant types and two ungulate densities. Other vegetation, browse, fish and carrying capacities still use scenario parameters.

- **Bilberry.** [Miina et al.](https://silvafennica.fi/pdf/181#page=1) model annual yields around 25 and 10 kg/ha for mature pine and spruce stands on comparable sites in southern Finland. The simulation alternates stand types by patch identifier. Each represents an assumed four hectares with half the crop accessible, or 50 and 20 edible kg. Summer receives 90% and autumn 10%. One load is 2.5 kg at [51 kcal per 100 g](https://www.nutridatabaze.cz/en/food/?id=33).
- **Acorn.** [A 27-year English oak series](https://pmc.ncbi.nlm.nih.gov/articles/PMC7787049/) recorded 14 years without a post-dispersal crop and a fruiting-year mean of 0.196 kg/m². A separate seeded draw gives the whole island a 13/27 chance each year. Weather correlations and spatial variability remain unmodelled. Assume 200 m² of crown per patch, 62% kernel and 75% recovery after handling. Each successful autumn offers 18.228 edible kg per patch. A load weighs 0.8 kg at [387 kcal per 100 g of raw kernel, with 38% shell](https://www.ars.usda.gov/ARSUserFiles/80400525/Data/SR27/reports/sr27fg12.pdf#page=7). Actual processing losses vary.
- **Supply limits.** Full and resting patches lose potential production. Growing seasons draw on finite storage and winter losses continue. Over the first 25 years the main cohort had 111 crop years in 225 island-years. Bilberry patches accepted 127,380 of 214,200 potential loads, oak patches about 89,132 of 171,981. These are island growth totals, before human collection and animal consumption. A poor crop year can still start with old stores.
- **Herd density.** [Białowieża field counts and kill rates](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) provide a winter range of 3–6 red deer/km² and an ungulate community with 35.4% deer and 37.8% boar. The scenario takes the midpoint and infers boar density from that ratio. The study covered 580 km² and recorded 15–18 wolves. The assumed effective area is 580 × 8/16.5 × 48/365 ≈ 37 km². The final multiplier scales annual prey supply to the compressed number of feeding days. It is an unvalidated modelling choice and does not assign a physical scale to the rendered map. The resulting 166 deer and 178 boar enter both initialization and density-dependent reproduction, with additional capacity modulated by browse. The earlier stocks were 39 and 28. Tropical and subarctic worlds retain their original forest and density settings.

### Adult energy and diet

[Pontzer et al., table 1](https://journals.plos.org/plosone/article/file?id=10.1371%2Fjournal.pone.0040503&type=printable#page=2) measured total daily energy expenditure among Hadza adults. The male and female means were 2,649 and 1,877 kcal/day at 50.9 and 43.4 kg. Activity is already part of those measurements. The model subtracts an allowance before charging movement, cold, pregnancy and activities. Existing child costs remain unchanged.

Three ten-year pilot worlds (29, 113, 913) supplied a single fit. At average simulated masses of 67.11 and 57.29 kg, daily expenditure was 3,331 and 2,443 kcal. For comparison the field means were multiplied by (simulated mean mass / reference mass)^0.75. This assumed exponent gives 3,259 and 2,311 kcal/day in the pilot. With D(m) = 0.42 + 0.58 × (m/60)^0.75, the allowance increases by (observed − scaled) × D(reference mass) / D(simulated mass). The old 450 and 350 kcal allowances become 514 and 467 after rounding. The base daily term is (field mean − allowance) / D(reference mass), multiplied by individual demand and the winter factor.

Pilot deliveries divided by task-hours supplied starting benchmarks of 605, 577 and 180 kcal/h for gathering, hunting and fishing. Camps learn from their own subsequent returns and pass preferences on through the existing camp system. The pilot used earlier prey mass proxies. All parameters were fixed before testing the other nine seeds. Those seeds were used for earlier model versions, so the comparison is a regression and transfer check, not external validation.

| Observations through year 25 | Model | Comparison |
|---|---:|---:|
| Men, kcal/day at 66.50 kg | 3,221 | 3,237 scaled |
| Women, kcal/day at 59.11 kg | 2,371 | 2,366 scaled |
| Meat share of energy brought to camp | 8.82% | 19.3% |
| Edible kg taken per wolf-day | 2.20 | 5.58 |
| Ungulate kills per wolf-day | 0.0527 | 0.116 |

The adult totals closely match the mass-adjusted comparison. This result depends on the scaling assumption. [Marlowe, table 3](https://fieldexperiments-papers2.s3.amazonaws.com/papers/00190.pdf#page=10) reports the share of calories brought back as meat by all ages in a specific Hadza sample. The study also includes honey and grain. The island uses stored deliveries after capacity losses. Its actual meals over these 25 years were 88.61% plants, 8.23% meat and 3.16% fish by energy. No dietary quota was imposed.

### Wolves and shared carcasses

- [Bryce et al.](https://link.springer.com/article/10.1186/s40317-021-00272-w) estimated daily expenditure from sensors on five male wolves in Denali. The acceleration-based mean of 21.8 MJ/day becomes 5,210 kcal/day. A movement-only estimate was lower. Spring, summer, autumn and winter weights are 1, 1.20, 1.17 and 1 divided by their mean, with winter assumed equal to spring. Existing body-size and juvenile scaling still apply.
- [Age and sex mass estimates, table 3](https://idus.us.es/server/api/core/bitstreams/15d7db2d-1061-41b3-b2c1-8479b6c66b78/content#page=167) anchor red deer at 67 kg as yearlings and 117/185 kg for adult females/males, boar at 20/40/80 kg, moose at 275/330 kg and a 400 kg bison proxy. Birth masses, interpolation, other species and individual variation are scenario assumptions. [Jędrzejewski et al.](https://ibs.bialowieza.pl/g2/pdf/1356.pdf#page=5) estimate consumed fractions of 90%, 75% and 65% for prey under 20 kg, 20–65 kg and above 65 kg. Each kill creates one shared pool rounded to whole edible kg with a minimum of one.
- [Wolf energetics synthesis, chapter 4](https://www.docgordillopetnutrition.com.ar/wp-content/uploads/bibliografia/Mech_2003_Wolves_Behavior_Ecology_and_Conservation_Cap_4.pdf#page=153) supplies a proxy of 7.7 kJ/g × 0.93 digestibility × 0.90 retention, approximately 1,540 kcal/kg. The model reuses this value for human game intake. Fat, organs and species-specific processing remain unresolved. Feeding converts kg to hours of satiety. Condition is still assessed on daily ticks, with limited storage of satiety, and nursing is simplified. This does not constitute a complete physiological energy balance.
- **Independent check.** [Białowieża](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) provides the two wolf comparisons above. The numerator uses all carcass withdrawals by wolves including scavenging. Exposure sums individual wolf-hours including pups and divides by 24. Ungulate kills exclude hares. Methods, age structures and prey differ across the studies. The measured field intake should not be equated to an exact daily energy requirement. Removing humans lifted intake to 2.47 kg per wolf-day at year 25, still well below the field estimate.
- **Exploratory prey choice.** Field kills included 63% red deer and 28% boar. Restricting the comparison to those two prey gives 69.2% deer. After examining the main series, a separate test multiplied visible target scores by 63/35.4 for deer and 28/37.8 for boar, leaving encounter distances and success probabilities alone. Deer share increased from 33.9% to 69.6% in year one and from 32.4% to 39.2% cumulatively through year 25. Wolf intake moved from 2.20 to 2.22 kg/day. Four of nine islands retained wolves in either case. The first-year agreement uses the same study to set and evaluate the weights. This test remains separate from the default.

## Replication

The [runner](../../experiments/field-data.mjs) advances one hour at a time. Annual checks reconcile births, deaths, animals, pantry energy, shared carcasses and nonnegative stocks. The [report builder](../../experiments/field-report.mjs) verifies matching climate stream states, complete years, cumulative counts and 225 earlier annual records against the [previous data](../calories/islands.csv). The 500-year run also matched a restart from year 275 byte for byte through the final checkpoint.

Run from the repository root with Node 20 or newer. To rebuild charts from the 5,730 stored annual rows, use `node experiments/field-report.mjs`. For a fresh replication, set `runs` to an empty working directory and execute the following. The main and no-people runs include their own first 25 years.

```sh
set -e
: "${runs:?Set runs to an empty working directory}"
for seed in 29 113 913; do
  node experiments/field-data.mjs pilot "$seed" 10 > "$runs/field-pilot-$seed.ndjson"
done
for seed in 731 331 6908 19 41 83 157 307 601; do
  for mode in combined reference forest meals packs sparse low high empty selection; do
    years=25
    case "$mode-$seed" in
      combined-731) years=500 ;;
      combined-*|empty-*) years=200 ;;
    esac
    node experiments/field-data.mjs "$mode" "$seed" "$years" > "$runs/field-$mode-$seed.ndjson"
  done
done
node experiments/field-report.mjs "$runs"
```

The stored [year 500 checkpoint](year500.json) can continue island 731. For example, run `node experiments/field-data.mjs combined 731 501 "$runs/year501.json" docs/field-data/year500.json` to print the next census.

The optional fourth argument is an output checkpoint path, written every 25 years and at the end. A fifth argument resumes from a supplied checkpoint and prints only subsequent years. Keep the seed and profile unchanged.

| Mode | Rules |
|---|---|
| combined | Field model used by new games |
| reference | Earlier calorie model with observations enabled |
| forest | Temperate yields and herd supply only |
| meals | Adult costs and new task benchmarks only |
| packs | Edible mass and wolf costs only |
| sparse | Field model with earlier initial herds and breeding capacities |
| low, high | Field model with 25% less or more effective bilberry and oak area |
| empty | Field model with people, fires and camp supplies removed at initialization |
| selection | Field model with experimental prey choice |
| pilot | Earlier mass proxies, activity allowances and task benchmarks |

The census columns are instantaneous. Births, deaths, causes, innovations, deliveries, work, consumption, waste, production and kills are cumulative. `severe` counts monitored camp-days with at least one resident above 95 hunger. `offered` and `grown` use rounded loads in bilberry/acorn order. Source arrays use plants/game/fish, adult arrays use male/female, and animal arrays use red deer, boar, hare, bison, ibex, moose, fox, wolf, bear and elephant. Legacy carcass totals use portions and have no kilogram conversion. The compact chart arrays in `summary.json` contain people, wolves, deer, boar, occupied camps, discoveries, hunger deaths, clash deaths, earlier people and earlier wolves, starting at year one.
