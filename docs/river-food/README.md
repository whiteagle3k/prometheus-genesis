# What happens when the hunters leave?

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Tenth-year census](endpoints.csv) · [Totals](summary.csv) · [Matched contrasts](paired.csv)

[Latest study · Can a small group find partners?](#can-a-small-group-find-partners-for-the-next-generation)

[Can camps keep each other alive?](#can-camps-keep-each-other-alive)

[Food access and fishing over 200 years](#food-access-and-fishing-over-200-years)

[200 years of fishing pressure and recovery](#can-a-river-be-fished-out-over-200-years)

## Results after ten years

All 24 inhabited worlds remained populated. A and B started with 864 people each. B ended with 31 more residents in total. The difference in the final population favoured B on six islands and A on six. The pooled rate of hunger deaths fell by 15.9%, but the island-level results were mixed. **The evidence is insufficient to adopt B as a new historical baseline.**

| Inhabited islands | A · P | B · J |
|---|---:|---:|
| Residents at year ten | 917 | 948 |
| Children under 15 | 359 | 382 |
| Births | 423 | 445 |
| All deaths | 370 | 361 |
| Hunger deaths | 133 | 111 |
| Hunger deaths under age 15 | 96 | 83 |
| Winter hunger deaths | 75 | 64 |
| Hunger deaths per 100 person-years | 1.448 | 1.219 |
| Winter deaths from hunger per 100 winter person-years | 3.293 | 2.833 |
| Occupied camps at year ten | 85 | 76 |
| Camp moves | 930 | 729 |
| New camps | 159 | 30 |
| All camp closures | 146 | 26 |
| New camps closed within 90 days | 31 | 6 |
| Animals killed by people | 10,101 | 11,039 |
| Fishing sessions recorded | 4,182 | 51,030 |
| Trout caught | 2,487 | 66,256 |
| Adult trout still in rivers | 94,125 | 80,758 |

The mean paired change was +2.58 people per island (descriptive 95% bootstrap interval −3.42 to +8.67). Hunger mortality decreased on six islands and increased on six. The mean paired change was −0.213 deaths per 100 person-years (−0.838 to +0.420). The year-ten difference combines 22 more births and nine fewer deaths. This is a short test, and no individual rule can be credited with that difference.

### Where behaviour changed

| Kcal per person per day | A | B |
|---|---:|---:|
| Plants eaten | 2,227.91 | 2,220.13 |
| Meat eaten | 68.64 | 77.37 |
| Fish eaten | 0.055 | 1.567 |
| Root losses in caches | 76.27 | 75.76 |
| All losses in caches | 124.95 | 121.16 |
| Retrieved from caches | 38.64 | 41.46 |

- **Fishing resumed on every island.** B had 19,408 sessions with multiple catches. Joint drives accounted for 29,974 fish, only 242 fish came from sessions with an active brush trap, and 1,960 were caught in October–November. These categories overlap. Five traps were built. More fish per visit did not remove the need for many more visits. Fish supplied under 0.1% of consumed energy, and fewer adult trout remained on all twelve islands.
- **Hunting provided more food.** The average paired gain in meat consumption was 8.82 kcal per person-day (2.15 to 15.26). The kill count rose in aggregate but fell on seven islands. Plants still supplied 96.6% of consumed energy in B.
- **Protected roots barely changed the overall result.** B recorded 1,781 pit linings or renewals. The mean paired change in daily root loss was −0.61 kcal per person (−3.32 to +2.14). A direct comparison with identical deposits is needed to isolate preservation from changes in throughput.
- **Groups divided less often.** Every island had fewer new camps. The share of new camps closed within 90 days was still about one in five in both arms (31/159 versus 6/30). The lower count of early closures does not establish improved survival of individual daughter camps.
- **Wolves still died out.** On inhabited islands the mean time to the last wolf was 2.56 years in A and 2.35 in B. Removing people extended the mean by about 1.27 years in A and 1.36 in B. Even in the absence of people no wolf population survived the decade.

## Design

We repeated [P, the previous storage model](../stewardship/README.md), as A. J is the new experimental version B. Twelve closed island seeds each have five runs, ten years of 365 days each, with hourly decisions. That gives 60 runs, 600 island-years and 5,256,000 hourly steps. This early survival study cannot establish long-term equilibrium, adaptation over generations or historical accuracy.

| Mode | A · P | B · J |
|---|---|---|
| Inhabited | Previous rules | Five changes below |
| No people | Original wildlife | New wildlife rules |
| No people or wolves | Original wildlife minus wolves | No run |

Every inhabited island opens with six three-generation camps of twelve people, eight wolves, 294 red deer, 315 wild boar and 56 mountain hares. The opening landscape and populations are paired within seed. For the wildlife controls we remove people and clear the camps after setup and before the first hourly step. The initial geography and wildlife placement still reflect the original setup. The fifth run also removes the founding wolves. Other consumers and environmental limits persist. There is no human immigration, magic, remote decision service or artificial replenishment. The same seed need not produce the same random draws after decisions diverge.

## Wildlife controls

Without people, A ended with 623 red deer and 5,688 boar. B had 1,018 deer and 5,846 boar. The additional A control without either people or wolves ended with 3,257 deer and 4,963 boar. The starting totals were 3,528 deer and 3,780 boar. Removing wolves changes the whole ecosystem, including competition for vegetation.

All wolf populations disappeared in both wildlife arms. The mean time to the last wolf without people was 3.82 years in A and 3.71 years in B. The last A wolf disappeared during year nine and the last B wolf during year six. More deer at the tenth census does not demonstrate a stable predator–prey system.

### The final month

We replayed [the 30 days before the last wolf died](last-wolves.csv) on each of the twelve uninhabited B islands. The 12 windows end at different times. This sample selects failing populations. It should not be used to estimate typical feeding across all seasons or as a causal estimate.

- Intake totalled 3.675 million kcal against 8.234 million spent, covering **44.6%** of modelled expenditure. The remaining deficit drew down reserves. There were 99 energy deaths, two early pup losses and one age death.
- Across 56,827 pre-step wolf-hours, at least one potential wild ungulate was within 13 steps on a clear path for 21,012 (37.0%). Boar were in that set for 20,697. The measure omits bison, animals with active evasion and inaccessible paths. It includes resting wolves and pups. Proximity does not mean a rush was feasible.
- In only 3,087 wolf-hours (5.4%) was there no other same-pack wolf within eight steps on a clear path. Nearby pups also count. Separation alone is an incomplete explanation.
- The model recorded 1,080 pack attacks and 162 kills across all observed windows. Kills can include opportunistic small prey. A direct success ratio would conflate different events. The next comparison needs to separate time spent locating prey, failed attacks, edible mass per kill and what the pack actually consumes.

## Five changes

### 1. Fishing sessions

[Telemetry in a Belgian stream](https://orbi.uliege.be/handle/2268/5853) found greater trout movement around spawning in October–December. [A Norwegian study](https://onlinelibrary.wiley.com/doi/10.1111/j.1095-8649.2004.00275.x) illustrates regional variation. [Prehistoric freshwater techniques](https://e-journals.ku.lt/journal/AB/article/1088/info) and [wooden installations in Stone Age Denmark](https://www.cambridge.org/core/journals/proceedings-of-the-prehistoric-society/article/fishing-with-stationary-wooden-structures-in-stone-age-denmark-new-evidence-from-syltholm-fjord-southern-lolland/5A369D414D231A844450162B300CD53D) support investigating seasonal concentrations and communal fishing. These later analogues cannot establish the date of adoption on a Pleistocene island.

Each visit still requires two consecutive work hours. A tests a single catch. B tests up to two opportunities, two extra in October and November around the existing November spawn, two extra for a joint drive and three extra with a working brush trap. Methods overlap. Each success removes one adult immediately and reduces the next chance with the square root of the remaining fraction. Empty water yields nothing. The catch travels back at 187.5 g per fish. The pantry credits 119 kcal per fish as in P, subject to overflow. The trap requires materials, work and another visit before expiry. There is no passive credit.

The B score compares the potential haul with 1,200 kcal over two hours. An empty pantry and continuing a nearby session can raise that score. The number of encounters, score weights and month boundaries are sensitivity settings. Neither telemetry nor evidence of structures supplies an hourly catch rate.

### 2. Storing roots

[A field trial of low-cost pit and clamp storage](https://assets.publishing.service.gov.uk/media/57a08c14e5274a27b2000f7d/R6317a.pdf#page=3) and [cultivar differences in keeping quality](https://www.sciencedirect.com/science/article/abs/pii/S0925521402001801) illustrate the effects of storage method and plant type. [FAO’s review of root storage](https://www.fao.org/4/X5415E/x5415e03.htm) discusses temperature, humidity and dormancy. Modern wet-weight loss cannot be translated directly into loss of usable calories in wild roots.

When a batch contains at least 1,200 root kcal, a keeper with enough fuel and energy can spend one extra wood and five energy points to line a pit for 90 days. Up to 36,000 root kcal share the protection, with the original 45-day reference half-life on overflow. Protected half-lives are 100 days under ordinary conditions, 70 with adverse weather and 150 in dry winter conditions. The same seasonal exposure and integer loss accounting apply to both arms. Protection stays with the cache, never with the traveller. These are exploratory exposure scenarios with no claim about food safety.

### 3. Hunting and transport

[Hadza hunting returns](https://pubmed.ncbi.nlm.nih.gov/1685582/) distinguish high potential yields from infrequent success. [Field butchery and transport](https://in-africa.org/wp-content/uploads/2012/12/OConnell-JF-et-al-1988-JAR-Hadza-hunting-butchering-and-bone-transport.pdf#page=33) motivate including the amount that people can carry home.

In A, an existing team doubled a target’s rank. In B, visible committed hunters in condition to carry meat can contribute up to 60% extra value for one additional potential load. This is discounted for coordination and loss. A hunter can continue stalking the same target or respond to a nearby drive, with smaller increments for dangerous prey. The scoring weights are hypotheses. Attack range, required party size, physical positions, injury, kill probability, field supplies and real transport remain binding.

### 4. Wolves and ungulate recruitment

[Wolf feeding habits in Germany](https://www.sciencedirect.com/science/article/pii/S1616504711001625) and [wolf diet in Italy](https://caiscuola.cai.it/wp-content/uploads/2022/08/mattioli.pdf#page=13) motivate seasonal access to boar and lower returns from very young, concealed piglets. [Białowieża field observations](https://ibs.bialowieza.pl/publications/1356.pdf#page=5) distinguish kill rates, revisiting carcasses and actual intake.

B discounts piglets younger than 45 days to 45% of the earlier weight. For older boar, the seasonal weight has a floor of one, increasing up to 1.5 as the leader loses condition, with another 0.25 in winter. The rule affects nearby search and visible pursuit. It cannot change strike probability or create prey. The thresholds are experimental. A starving pack can still fail.

[European red deer fertility](https://www.sciencedirect.com/science/article/pii/S1616504717300927) differs by age and density. A used the subadult reference of 72.5% for all older females. B tests 85% potential for hinds aged three and above after the simulation begins. This scenario retains the original density, condition, rut, physical mate search, gestation and juvenile survival rules. Both arms share all initial pregnancies. Potential is an input to seasonal opportunity, never a guaranteed birth rate.

### 5. Camp stability

[Hadza camp observations](https://pmc.ncbi.nlm.nih.gov/articles/PMC9277280/) describe groups of 20–30 with seasonal variation. [Residential mobility](https://pmc.ncbi.nlm.nih.gov/articles/PMC9130266/) includes frequent movement and mixing. Moving an existing group and forming a new group are separate events. These ethnographic examples are analogues, with no universal minimum size or prescribed Palaeolithic camp structure.

Both arms start with groups of twelve. In B a permanent split can be considered above 20 members, or above 17 under sustained pressure. Both prospective groups must have at least five members, at least three healthy adults and any resident primary carers of dependent children must remain with them. The original camp needs at least two reference ration days per person before division. Site knowledge, kinship and the old worker checks remain. Relocation, visits, voluntary mergers and requests for help can still occur.

## Reading the numbers

The unit of replication is one island. Rates use pooled deaths and resident-hours converted to person-years, or winter resident-hours alone. The paired difference averages B minus A over twelve islands with equal weight. The descriptive 95% intervals use 10,000 resamples of island pairs, with a fixed seed. Multiple outcomes and repeated development on these islands make these exploratory results. Comparisons involving the removal of people or wolves use the first named condition as A. The inhabited comparison estimates the whole bundle. It cannot attribute a change to an individual rule.

Food values in the summary are consumed kcal per person-day, distinct from energy brought to camp. Cache spoilage excludes pantry and preparation losses. The shortCamps count includes daughter camps already closed within 90 days, with right censoring near the last census. A wolf end time of zero means wolves were still present in an arm that started with wolves. Ignore wolf duration in the noWolves arm. Counts include events up to the annual census. All model materials are in English.

## Replication

Run from the repository root with Node 22 and Python 3. Use a fresh directory. Separate islands can run in parallel. Each last-month audit needs its completed wildlife file first.

```sh
run_dir=$(mktemp -d)
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  for arm in P J; do
    for mode in settled wild; do
      node experiments/river-food.mjs "$run_dir" "$arm" "$seed" "$mode" 10
    done
  done
  node experiments/river-food.mjs "$run_dir" P "$seed" noWolves 10
  node experiments/river-wolf-audit.mjs "$run_dir" "$seed"
done
python3 -B experiments/river_report.py "$run_dir" "$run_dir/report"
node --test tests/river-food.test.mjs
```

The runner checks population counts, calories, wolf energy balances, cache transfers and catch totals every year. The report compares shared P fields with the previous published study, including full initial and year-one hashes. The wildlife replay verifies both hashes and follows the exact hour the last wolf disappears. For an offline view, copy the generated files beside this study’s index.html and README.md. With dependencies installed, run `node build.mjs` and `node tests/river-view.mjs` to exercise the published comparison and 3D launch links in Chrome.

## Live shoreline fishing

The historical study above keeps its original rules. New Watch worlds and new games with metric travel and timed fishing use a separate `shoreFishing` rule. Old saves without this flag retain their two-step spear sessions.

A fisher who reaches the shallows can strike during the same hour. The simulation budgets walking time, a six-second settling allowance for arrivals and time to recover the spear. On a productive reach the first target can arrive within four to five seconds of taking position. The server schedules approaches before resolving hits. A miss costs the opportunity. Each hit removes one adult and adds its mass and edible energy to the load. The camp gets credited on delivery. Fish circling farther out represent the standing stock and remain beyond spear range. Trap construction and checks still use the slower work cycle.

The density response is a scenario assumption informed by [Characterizing the Angling and Tribal Spearing Walleye Fisheries in the Ceded Territory of Wisconsin, 1990–2015](https://doi.org/10.1002/nafm.10240) and [Catch Rates and Catchability of Walleyes in Angling and Spearing Fisheries in Northern Wisconsin Lakes](https://academic.oup.com/najfm/article-abstract/20/1/109/7862808). These are modern lake fisheries targeting walleye. Their results support separating methods and modelling a nonlinear response to local adult density. They do not establish prehistoric trout harvest rates. The full-stock baseline of 24 close passes per hour, reaction times and the skill curve are parameters to test.

### Short paired check

Run `node tools/shore-fishing.mjs` with the native Prometheus checkout available. [Measurements by seed and pool](shore-fishing.jsonl) cover two comparisons. No external teacher or recorded answers were used. A and B have identical opening populations, with the old and new shoreline rules respectively. Their subsequent choices and random streams can diverge.

| Controlled trout reach | A, kg per hour | B, kg per hour |
| --- | ---: | ---: |
| 5% of reference stock | 0.015 | 0.387 |
| Full reference stock | 0.291 | 2.319 |

Each cell uses 500 bouts with the same skilled adult in clear weather. Fish and loads reset between bouts. The denominator includes both bank hours in A and one hour in B. This local comparison excludes travel, traps, delivery and long-term depletion.

| 12 study islands, first 72 hours combined | A | B |
| --- | ---: | ---: |
| River catch, kg | 1,185.15 | 2,444.98 |
| Bank work, person-hours | 6,276 | 3,087 |
| Fishing decisions including outward travel, plus loaded return hours | 8,608 | 6,652 |
| Catch per bank hour, kg | 0.189 | 0.792 |
| Catch per fishing and return hour, kg | 0.138 | 0.368 |
| Fish energy delivered to stores, kcal | 748,954 | 1,551,852 |
| Adults remaining from 55,516 initially | 50,451 | 44,726 |

B delivered more fish energy on all 12 islands. The bank measure counts an hour even if arrival occurred partway through it. The trip measure also includes unsuccessful fishing decisions and homeward hours carrying fish. Both include non-spear river work. Delivery measures stored energy before consumption. These three days do not establish sustainable yields, annual food security or survival. Faster harvesting depleted more fish and requires a separate multi-season check.

## Can a river be fished out over 200 years?

[Yearly counts by island](recovery.csv) · [First year at hourly resolution](recovery-hourly.jsonl) · [Hourly year followed by 199 seasonal years](follow.csv) · [One-off harvest experiment](pulse.csv)

The test keeps the fast shoreline fishing rules in both arms. A uses the fish life cycle in release `05095e8051166471`. B changes only recruitment, maturation and natural survival. Both start with 864 people, 43,597 adult brown trout and 11,919 adult European grayling distributed over 12 Watch islands. Each island has six camps, three model river basins and 33 habitat patches. Each year lasts 365 days. Local native Prometheus batches supply decisions. No Gemini calls, recorded advice, player interventions or stocking were used.

### What the literature supports

* For brown trout, [Assessing the decline of brown trout in Swiss rivers using a Bayesian probability network](https://www.sciencedirect.com/science/article/abs/pii/S030438000500339X) supplies an egg count of 6.26 times female weight in grams to the power 0.89. At the scenario mass of 187.5 g this gives 660 eggs. The study discusses annual juvenile and adult survival around 0.3–0.5. [Seasonal mortality and the effect of body size in brown trout](https://besjournals.onlinelibrary.wiley.com/doi/10.1111/j.1365-2435.2008.01416.x) illustrates wide variation across age groups and sites.
* For grayling, [Marsh et al. on age-specific survival in the River Wylye](https://doi.org/10.1111/fwb.13736) estimate 16 annual transitions, treating age two and above as spawners. We use 0.44 for juveniles and 0.39 for adults as representative scenarios within the variation in Figure 5 of the field study. Apparent survival includes movement beyond surveyed habitat. [Charles et al. on the Ain population](https://www.mmnp-journal.org/articles/mmnp/pdf/2006/01/mmnp2006102.pdf) model 370, 1,084 and 1,555 emergent young per female across age classes at about 60% emergence. We use 1,800 eggs per female as a rounded mid-class proxy. Emergence is already included in the early survival term.
* [Saunders et al. on mechanical removals in Utah](https://www.usu.edu/fel/publications/pdf/Saunders_etal_2014EFF.pdf) found recruitment and immigration could offset removal in different reaches. [Winter wipeout and brown trout recovery in Sweden](https://doi.org/10.1002/oik.11286) documents a missing young cohort and a later response in older fish. Neither disturbance reproduces a permanent fishing camp. A [study of releasing captive grayling before spawning](https://pubmed.ncbi.nlm.nih.gov/39936484/) reports poor recapture. We exclude hatchery fish entirely.

### Cohort model

A applies 75% adult survival, two 82% juvenile transitions and a final lossless transition, with 1,000 eggs per pair and a flat 0.3% fry conversion subject to a cap. B uses annual adult survival of 45% and juvenile survival of 50% for trout, 39% and 44% for grayling. Females are approximated by the number of complete pairs. At the annual February or June transition, established young enter the first of two juvenile stages. After two subsequent annual transitions they are fishable. For the first transition only, the two older starting bins are pooled. The founding young counts were inherited from A, so the first two years are a transition period. Adults harvested after spawning leave their deposited eggs behind.

For B, the expected young at low density per adult is `L = 0.5 × eggs per female × early survival`. Effective early survival through establishment is set to 2.6% and 1.1%, respectively. For annual adult and juvenile survival S and J, `R = (1 − S) / J²` young per adult are needed for replacement. At reference abundance K, a Beverton–Holt curve with nursery scale `N = K × L / (L / R − 1)` produces R × K young. Given potential young P, the expectation is `P / (1 + P/N)`. This fixes a deterministic equilibrium at the existing 40 kg/ha reference under no harvest, with the original 50 kg/ha adult ceiling. We apply a shared river and species year multiplier from 0.6 to 1.4, randomized rounding and individual survival draws. The early rates, nursery scale, year variability and biomass reference are scenario parameters. No local flow or temperature time series was fitted. The model omits size selection among adults and separate spawning habitat maps.

Both arms retain March dispersal of two adults from qualifying nearby donors within species and river. Empty patches require actual immigrants to recover. The river identifiers are synthetic spatial bands, and this sparse connectivity can exaggerate isolation, particularly for grayling with only one habitat patch in three. A patch with no adults still has a population if eggs or juveniles remain.

### Matched runs

The previous fast demographic worker omitted all fish. For this comparison both arms use the same new fishing effort model. The full Watch model was run independently for the first 8,760 hours on all 24 inhabited worlds. In the 200-year seasonal runs, Prometheus updates people and occupied schools quarterly. Fishing opportunities are evaluated daily, with the same monthly river transitions as in Watch. Biomass and calories use the same spear, adult stock, portion and load functions. Each adult can undertake one round trip a day, targeting expected energy per hour within a 7 km route estimate, walking at 3.5 km/h and spending up to three bank hours. The trip probability uses the current goal, inverse trip cost to the power 1.55 and a squared return factor saturating at 200 kcal/hour. The time cost reduces work available for land foods. A quarter of adult food uses 2,400 kcal/day. Fixed camps, immediate successful delivery, simplified skill progression, no fishing traps and quarterly food pooling limit the comparison.

Effort was tuned against early total catch in the hourly sample, with the same effort parameters in A and B. B averaged 197 kg per island at day three and 540 kg at day 60, versus 204 and 533 kg hourly. Short bank visits are undercounted. This fit uses the same seeds as the test. The fish population parameters were held fixed throughout.

| Measure across 12 islands | A | B |
|---|---:|---:|
| First-year catch, hourly, kg | 10,021 | 9,568 |
| First-year catch, seasonal, kg | 9,460 | 9,469 |
| First-year residents, hourly | 601 | 588 |
| First-year residents, seasonal | 888 | 888 |
| Year 200 residents, seasonal | 533 | 515 |
| Hunger deaths, seasonal, cumulative | 346 | 328 |
| Total catch, seasonal, kg | 49,915 | 91,642 |
| Year 200 adult trout | 45,776 | 38,651 |
| Year 200 adult grayling | 8,856 | 7,842 |
| Empty trout patches out of 264 | 46 | 32 |
| Empty grayling patches out of 132 | 69 | 62 |
| Rivers that lost trout out of 36 | 0 | 0 |
| Rivers that lost grayling out of 36 | 7 | 6 |

In the seasonal B run the minimum daily adult count on any island was 640 for trout and 95 for grayling. At least one local disappearance occurred in 62 trout patches and 78 grayling patches, including 30 and 16 that were subsequently occupied again. Six islands lost grayling in one river each. Both no-take arms (A0 and B0) retained both species in every patch. B0 ended with 61,376 trout and 16,489 grayling adults. In B, mean annual catch per island fell to 22.9 kg over years 101–200. Large remote stocks coexist with severe depletion near camps.

B produced more cumulative catch in every pair. Population was higher on two islands, lower on three and unchanged on seven. The mean paired difference was −1.5 residents, with a descriptive 95% paired bootstrap interval from −9.75 to +4.92 (10,000 resamples of 12 island pairs, Python Random seed 78). Island 9437 ended with just one person in B. Occupation alone overstates viability. The large first-year error in both seasonal runs makes survival projections especially uncertain.

### What changes when the first year runs hourly?

We repeated the 24 full first years, matching all 288 published census rows byte for byte, and used their checkpoints to continue for 199 years. This comparison carries forward surviving individuals, ancestry, prior deaths, food stores, camp locations, existing pregnancies, terrestrial abundance and the exact river cohorts. At the handoff the seasonal worker moves survivors to their current camps, expires short action cues, converts birth spacing into quarters and completes pending births at quarter boundaries. Terrestrial habitat baselines and the shared demographic random seed come from each founding island. Later camps stay fixed and the demographic hazards still use the coarse projection. For that reason this is a sensitivity test. Later years can still understate hunger mortality.

| Across 12 islands, one hourly year plus 199 seasonal years | A | B |
|---|---:|---:|
| Hunger deaths through day 90 | 205 | 205 |
| Hunger deaths at one year | 273 | 282 |
| Residents at years 1 / 10 / 100 / 200 | 601 / 637 / 449 / 329 | 588 / 606 / 458 / 305 |
| Occupied islands at year 200 | 11 | 11 |
| Cumulative hunger deaths at year 200 | 442 | 462 |
| Cumulative river catch, kg | 45,945 | 56,529 |
| Year 200 adult trout / grayling | 57,221 / 11,582 | 47,705 / 9,878 |
| Year 200 empty patches, trout / grayling | 25 / 51 | 17 / 50 |
| Year 200 lost rivers, trout / grayling | 0 / 0 | 0 / 2 |

B lost grayling in one river on each of islands 8563 and 13883. Island 9437 lost its last resident in B by the year 151 census. In A, island 10949 lost its last resident by year 169. Both species remained on every island. Four island pairs finished with more residents under B, seven with fewer and one tied. The mean paired difference in residents per island was −2.0 (descriptive 95% bootstrap interval −13.67 to +9.50). The mean catch difference was +882 kg per island over 200 years (−214 to +1,896 kg). Neither direction is established with these 12 pairs.

The shared first 90 days account for 205 of the 282 first-year hunger deaths in B. At day 90 the hourly census still contained 22,109 adult trout and 3,882 adult grayling, with 34 of 132 grayling patches lacking adults. A standing stock in another river does not establish access to a meal. The first 90 days precede both species' first cohort transitions. Recruitment changes alone cannot account for this initial crisis. Check travel, other food sources, stores and delivery at the affected camps before interpreting these deaths as a lack of ecosystem productivity.

### A single depletion event

In a separate experiment the river ledger ran alone for 20 years, followed by removal of 90% of the adults in each patch, rounded down, on March 1. No further harvest occurred. Each twin retained identical habitat and river-year variability. Results show adult totals divided by the uncut twin totals, summed over islands first.

| Years after removal | B trout | B grayling |
|---|---:|---:|
| 0 | 10.2% | 10.3% |
| 1 | 59.9% | 66.3% |
| 2 | 82.4% | 86.6% |
| 3 | 53.2% | 48.6% |
| 5 | 84.6% | 86.2% |
| 8 | 92.0% | 91.5% |

Juveniles already present can mask the loss of spawners for two years. The dip in year three reflects the first reduced cohort maturing. A real river could spread this response over several years through variable age at maturity. The timing here follows from the chosen age bins.

### Reproducing the comparison

Use Node 22 with the native Prometheus checkout and its Python environment. Run from the Genesis root. Redirect checkpoint paths to a temporary directory. Only aggregate outputs are intended for publication.

1. For each index `0` through `11` in `studySeeds` order, run `node tools/river-century.mjs INDEX`. Concatenate stdout into `recovery.csv` in that order. The first index emits the header. Each row is a yearly census, including year zero. Mass, catch, deaths and bank time are cumulative. MinAdults is the running daily minimum. EverBare counts patches ever lacking adults. EverLost and Empty count complete local losses, respectively ever and at census. EverBack counts patches occupied again after complete loss.
2. Within each index, run `node tools/river-hourly.mjs INDEX ARM 365 CHECKPOINT` for A then B. Save stdout in order to `recovery-hourly.jsonl`. Each fish triple contains adults, adult-free patches and completely empty patches, first for trout and then grayling. Use a distinct private checkpoint per world.
3. Run `node tools/river-follow.mjs INDEX ARM CHECKPOINT` on each corresponding file. Collect stdout in the same order in `follow.csv`. The first row of each world is the measured end of year one. Delete private checkpoints after verification.
4. Save stdout of `node tools/river-pulse.mjs` as `pulse.csv`. Run `python3 tools/river-check.py` against the four study files to check cohorts, controls, population accounting, hourly agreement before the first transition and paired contrasts.

## Food access and fishing over 200 years

**Where did the food go?** The extra catch in B coincided with fewer hunger deaths during the first year. The advantage reversed in the second. Both fish species were present at every annual island census. Most human groups vanished. A recovered fish population at year 200 can reflect the disappearance of its fishers.

[Annual census](access.csv) · [Hourly checkpoints](access-hourly.csv) · [Work and storage](access-effort.csv) · [Individual losses](access-losses.csv) · [Projected risks](access-risks.csv) · [Remaining families](access-families.csv) · [Fishing closure](access-closed.csv) · [Earlier handoff](access-sensitivity.csv) · [Validation](access-validation.csv)

### Design and results

The same 12 temperate islands started with six camps of 12 people each, normal resources, a March start and 365-day years. A uses the hourly river recovery rules from the previous B at `b63fadb`. Population, bank hours, catch and adult stocks matched that run at all 144 published checkpoints. B changes fish movement, search, travel and surplus processing together. The seasonal approximation is common to both arms, with B retaining its own fish movement, bank memory and handling costs. The previous study used a different projection. Compare A and B within this table.

Both arms ran two full hourly years in the local native Prometheus worker, 420,480 world hours in total. The following 198 years used daily fishing, monthly cohort transitions and quarterly demographic decisions. No live Gemini, saved advice, magic intervention or external resupply was used. The annual counts include all islands, even those without residents.

| Year | Residents A / B | Islands inhabited A / B | Cumulative hunger deaths A / B | Cumulative catch in kg A / B |
|---:|---:|---:|---:|---:|
| 0 | 864 / 864 | 12 / 12 | 0 / 0 | 0 / 0 |
| 1 | 588 / 616 | 12 / 12 | 282 / 261 | 9,568 / 10,376 |
| 2 | 489 / 406 | 12 / 12 | 415 / 498 | 10,912 / 11,706 |
| 10 | 356 / 322 | 12 / 12 | 546 / 594 | 15,538 / 15,288 |
| 50 | 206 / 191 | 12 / 11 | 627 / 669 | 28,097 / 27,224 |
| 100 | 107 / 109 | 11 / 11 | 661 / 700 | 41,271 / 40,444 |
| 200 | 13 / 31 | 2 / 3 | 695 / 746 | 52,410 / 49,263 |

In B, deaths attributed to hunger fell from 205 to 174 relative to A by day 90. During year two alone there were 133 in A and 237 in B. On island 7949 the second year ended with 53 residents in A and 11 in B. On 10949 the direction reversed, with 35 in A and 55 in B. The B catch per recorded bank hour fell from 0.78 kg to 0.48 kg across years. During the second year, B brought home 416.1 million plant kcal, 12.7 million meat kcal and only 0.84 million fish kcal. Fewer people also means fewer workers. These figures cannot isolate the cause of the fall in land returns.

At year 200 A had 10 people on 4943 and three on 8563. Only 4943 retained a possible adult pair. B had nine people on 3701, eight on 4943 and 14 on 10949. All three groups had at least one potential pair under the model's age and immediate kinship filters. Long-term viability remains unknown. The mean paired difference was +1.5 residents per island. A descriptive 95% bootstrap interval was −0.67 to +4.42 (10,000 resamples of the 12 pairs, seed 78). Only two pairs favoured B, two favoured A and eight were empty in both. The experiment gives weak evidence for any survival benefit.

| Adult stock on all 12 islands | Start | Year 2 | Year 200 | Year 200 with closure after year 2 |
|---|---:|---:|---:|---:|
| Trout A | 43,597 | 10,592 | 58,988 | 61,376 |
| Trout B | 43,597 | 9,524 | 55,360 | 61,360 |
| Grayling A | 11,919 | 1,491 | 12,500 | 15,934 |
| Grayling B | 11,919 | 1,553 | 15,343 | 16,488 |

In B on 10949, a grayling basin first had no adults, juveniles or eggs at the year 68 census. At year 200 B had five empty grayling reaches and 16 empty trout reaches across all islands. A had 31 and three respectively, with no whole basin lost. A separate continuation of every year-two checkpoint with zero subsequent fishing retained both species in every basin. Closure also changed human work and survival. By year 200 it left 25 people in A and zero in B. This is a sensitivity test, with one realization per island and rule set.

### Five changes and their evidence

1. **Access and loss accounting.** [Hadza food consumption in the field and at central places](https://www.sciencedirect.com/science/article/pii/S1090513816000118) motivates keeping field supply, food in transit and delivered kcal separate. Of 913 hourly deaths labelled Hunger, 911 occurred with both pantry and local cache empty. At 891 deaths fish were present within a 7 km route estimate. For 708 deaths another occupied camp had more than three reference days of food at the start of the corresponding day. For 694 deaths the same other camp exceeded that threshold at both daily counts bracketing the death. This is a comparison with 7,200 kcal per resident, before any travel, commitments or spoilage. Multiple deaths may refer to one store. It cannot count preventable deaths. The hour records include the person's action, distance from home, local fish, plants and live game of kinds 0–5. Plant and game counts use 3 km, with a route estimate for plants and straight distance for game. The cause label follows the simulation's terminal state and may include other stresses.
2. **Seasonal fish movement.** [Mediterranean trout tracking](https://www.mdpi.com/2410-3888/10/7/308) identified 18.2% as mobile. [A study across Mediterranean streams](https://pubmed.ncbi.nlm.nih.gov/30345173/) found a sedentary majority. [Grayling in the Aisne](https://orbi.uliege.be/bitstream/2268/5839/1/FoliaZoologica2004-grayling.pdf#page=1) travelled 70–4,980 m at spawning. [Individual variation in grayling migration](https://onlinelibrary.wiley.com/doi/full/10.1111/eff.70032) shows much longer spring than summer movements. In B, candidate transfers stay within a species and basin, with room at the destination. Trout move in November and may return in January, grayling in April and May. Proposed fractions are 0.18 exp(−km/1.5) up to 7 km and 0.35 exp(−km/3.5) up to 12 km respectively. The 80% return parameter is scaled by remaining stock and capped by visitors and available adults. These kernels and straight-line distances bridge coarse map patches. They are hypotheses, especially for the long tail. B recorded 760 outward transfers and 490 returns in two years.
3. **Changing fishing sites.** [Human foraging and patch choice](https://www.sciencedirect.com/science/article/pii/S0278416516000210) informs comparison of expected return with travel time. Adults can propose a scouting trip up to 7 km. Home reports expire after 14 days. A recently observed density below 12% suppresses a distant visit. Unseen banks receive a prior. The six-hour plan, two concurrent scouts and thresholds are experimental. B recorded 12,974 search proposals and 6,405 changes between observed sites, including empty sites. A proposal does not guarantee departure.
4. **Group labour and preservation.** [Cooperative labour networks](https://pmc.ncbi.nlm.nih.gov/articles/PMC9703235/) document group fishing and division of labour in specific societies. [Storage and movement ecology](https://www.sciencedirect.com/science/article/pii/S2352409X24000695) motivates keeping caches local. [A survey of fish processing in Benin](https://www.tandfonline.com/doi/full/10.1080/23311932.2019.1641255) distinguishes smoking from smoke-drying. These are modern analogues. The existing cooperative drive requires a second fisher at the bank. B added shared site reports and year-round processing by an available camp worker. Only fresh surplus above a refill target qualifies. Each batch needs at least 600 kcal, fire, labour, fuel and cache space. Processing loses 10%, with extra fuel and energy for smoke-drying. The 35 and 90 day cache decay scales are scenarios. In two years B stored 1,136,401 smoke-dried and 365,076 dried kcal through the new path. Joint drives accounted for 570 fish in B versus 703 in A. The projection uses solo effort and 60-day storage decay without individual hearth work.
5. **Seasonal projection.** Following [pattern-oriented modelling](https://pmc.ncbi.nlm.nih.gov/articles/PMC3223804/), compare population, hunger and catch separately. The first eight A islands supplied a local land-food prior from 48 camps. Daily adult rations equal 5.65 + 0.345 per grove within 4 km with a fixed local residual (SD 2.41). The temperate seasonal multipliers are 1, 1.35, 1.31 and 0.87. A random 55% interruption lasts seven days out of 91. Individual deficits first draw down age-dependent reserves. The first-year demand factor 1.28 minimized the sum of population and hunger mean absolute errors over seven candidates. Established groups use 1.17 and a gathering limit of 1.7 per effective worker. At handoff, measured annual land deliveries supply 75% of the habitat estimate after seasonal adjustment. Young camps with a short history may be underestimated. Age curves, hazards and durations remain uncertain. The hourly records and quarterly outcomes are simulated data, without historical population validation.

### Accuracy and reproducibility

Mean absolute error on islands 9437, 10949, 12011 and 13883, held out from fitting, at days 92, 184, 275 and 365. Each comparison starts independently at day zero with the same fishing rules within an arm. The quarterly clock uses equal quarters, while daily river work follows the displayed day boundaries.

| Measurement per island | A previous → local | B previous → local |
|---|---:|---:|
| Residents | 20.44 → 11.94 | 16.12 → 12.31 |
| Cumulative hunger deaths | 18.56 → 9.75 | 14.69 → 12.06 |
| Cumulative catch, kg | 53.07 → 54.73 | 50.20 → 48.50 |

Switching to the seasonal calculation after only one year predicted 537 / 525 residents at year two versus 489 / 406 measured hourly. Mean absolute island errors were 12.83 / 12.75 people. The earlier handoff produced 24 / 49 residents across five islands each at year 200. This discrepancy is larger than many treatment differences. Use the long projection to test mechanisms. The synthetic identities in the hourly loss table refer to their seed and arm. Projected losses have separate quarterly records with daily ration equivalents for demand, land, fish and surviving stores, fractional deficit and conditional hunger risk. No hourly route can be reconstructed from them.

Run from the Genesis checkout with native Prometheus available, Node 22 and Python 3.10+. Use a private scratch directory as the sole argument. The report script checks historical agreement, checkpoint continuity, population identities, closure and every hunger death before writing the CSVs. Only synthetic measurements belong in the public directory.

```sh
bash tools/river-study.sh "$scratch"
```

## Can camps keep each other alive?

[Annual census](camps.csv) · [First two years](camps-hourly.csv) · [Seasonal activity](camps-activity.csv) · [Year 200 families](camps-families.csv) · [Hourly losses](camps-losses.csv) · [Quarterly losses](camps-risks.csv) · [Swapped projection rules](camps-cross.csv) · [Earlier handoff](camps-timing.csv)

### Paired design

A repeats the previous river access B at `658c4dd`. B adds a small starting network, earlier requests, altered movement and group decisions, and teaching about river sites. All five mechanisms change together. The same 12 seeds, six founding camps of 12, 365-day year and normal temperate setting are used. The seeds share a map layout. They give 12 paired realizations of one scenario, with limited evidence for other geographies.

The local native Prometheus worker ran years 1–2 hourly in both arms (420,480 world hours) with no live model calls or cached advice. A full checkpoint was restored between years. The next 198 years use the prior daily river and quarterly human projection. The census includes islands after human extinction. Independent checks require exact agreement between all 2,400 annual control rows and the previous study, zero hourly energy ledger discrepancy at every year boundary, and reconciliation of births, deaths and every projected hunger loss.

### Results and uncertainty

| Year | Residents A / B | Islands inhabited A / B | Cumulative hunger deaths A / B |
|---:|---:|---:|---:|
| 0 | 864 / 864 | 12 / 12 | 0 / 0 |
| 1 | 616 / 645 | 12 / 12 | 261 / 238 |
| 2 | 406 / 470 | 12 / 12 | 498 / 441 |
| 10 | 322 / 326 | 12 / 11 | 594 / 616 |
| 25 | 265 / 272 | 12 / 11 | 636 / 644 |
| 50 | 191 / 228 | 11 / 10 | 669 / 653 |
| 100 | 109 / 176 | 11 / 10 | 700 / 712 |
| 150 | 60 / 151 | 5 / 8 | 727 / 739 |
| 200 | 31 / 113 | 3 / 6 | 746 / 751 |

B began the second winter with 500 residents and finished it with 470. A went from 416 to 406. There were 40 versus 17 deaths attributed to hunger in that winter. Earlier in the year the pattern ran the other way. Across both hourly years B had 57 fewer hunger deaths and 11 more births. In B, 440 of 441 people dying of hunger had empty local stores. In 388 of those 441 cases another occupied camp exceeded three reference days of stock at both daily censuses bracketing the death. Equivalent A counts were 497 and 339 out of 498. A single donor can appear in many observations. These observations cannot establish whether a traveller could have arrived in time.

| First two years combined | A | B |
|---|---:|---:|
| Requests made in person | 1,574 | 2,992 |
| Insufficient surplus | 341 | 1,153 |
| Completed deliveries | 655 | 993 |
| Delivered kcal | 8,732,101 | 12,822,945 |
| Seasonal moves | 241 | 329 |
| Mergers | 14 | 26 |
| New camps from splits | 0 | 12 |
| Camps occupied at year two | 35 | 41 |

B households made more deliveries, but the ratio of deliveries to requests fell from 41.6% to 33.2%. Of 993 B shipments, four windows were still open. In 68 of the 989 completed windows the donor fell below one day of food within seven days. The risk measure is observational and includes overlapping windows. There were 34 recorded fishing lessons in the hourly B run, compared with 2,886 seasonal recall proposals. A participant can remember an observation without being taught.

By year 200 the B projection had 38 residents on 4943, 33 on 2089, 21 on 5869, 12 on 3701, seven on 8563 and two on 731. The latter two had no potential pair of reproductive age under the model's immediate kinship filter. A had three islands with such pairs. At the final census B exceeded A on six islands, trailed on one and tied at zero on five. The mean paired difference was +6.83 people per island, with a descriptive 95% bootstrap interval of −0.33 to +14.75 (10,000 resamples of the 12 pairs, seed 78). A long-term advantage is uncertain. Births totalled 828 in A and 1,248 in B. Cumulative death counts reflect different numbers and lifetimes of residents.

A yielded 49.3 tonnes of fish over 200 years and B yielded 65.4 tonnes. B ended with 50,727 adult trout and 13,576 adult grayling, compared with 55,360 and 15,343 in A. Both arms lost grayling from one whole basin. The first loss occurred on 10949 in year 68 in A and on 3701 in year 94 in B. Neither arm lost a whole trout basin.

### What changes when the projection is swapped?

| First two years | Remaining 198 years | Residents in year 200 | Islands inhabited |
|---|---|---:|---:|
| A | A | 31 | 3 |
| A | B | 13 | 2 |
| B | A | 23 | 3 |
| B | B | 113 | 6 |

The gain appeared only when both phases used B. Exchanging the rule set at the same checkpoints shows dependence on the state at handoff. This experiment cannot attribute the gain to a single intervention. Starting the projection one year earlier yielded 49 versus 79 residents in year 200. It predicted 525 versus 569 at year two, exceeding actual hourly counts by 119 and 99 respectively. Mean absolute year-two population errors were 12.75 and 8.75 per island. Early projection overestimates survival in both arms. In the main B continuation the quarterly model counted only 148 shipments over 198 years, after 993 individual deliveries in the first two years. Different time aggregation, shrinking groups, and the requirement for a quarterly deficit severely limit comparison of these flows. The next validation target is the timing of requests and food arrivals within a season.

### Evidence and parameter choices

Contemporary foragers and historical Arctic populations provide analogues for behaviour. None supplies a universal rate for the Pleistocene. The following numerical choices are testable scenarios.

1. **Help between camps.** [Jaeggi and Gurven on food sharing](https://pmc.ncbi.nlm.nih.gov/articles/PMC3757985/) support separate influences of reciprocity and kinship. [Hadza social networks](https://www.nature.com/articles/nature10736) show geographic decay. [Food-sharing clusters in two forager societies](https://pubmed.ncbi.nlm.nih.gov/27451900/) include smaller groups within camps. B lets founders recall up to two nearby addresses within 20 km, without seeing the other group's food or population. A visitor still has to meet a host and return. Members of the host group may refuse. The previous reciprocity parameter, 0.24, weights log odds. It does not specify a 24% chance of receiving aid. The donor considers kin through grandparents, past gifts, personal bonds, hostility and an on-site reserve of two to four days based on its shortfall forecast. A shipment triggers seven days of observation. Overlapping windows can count the same shortage more than once.
2. **Leaving before exhaustion.** [Batek residential movements](https://pmc.ncbi.nlm.nih.gov/articles/PMC5373393/) occurred as acquisition rates fell and resources remained. B can review a move after ten days of residence once returns fall below 90% of estimated expenditure and the local strain score reaches three. Scouts can carry reports from spring sites up to 15 km away. Surveying uses the existing trek, provisions and return path. The 1.7 km/h nominal group pace for walking children draws on an observed party speed near 1.69 km/h. Injury, rest and detours remain possible. The old 52-cell request limit represented about 13.6 km here. One camp's closest neighbour was about 15.7 km away.
3. **Joining a host.** [Hill et al. on residence across 32 societies](https://pubmed.ncbi.nlm.nih.gov/21393537/) describe groups with many unrelated adults. [Longitudinal Hadza data](https://pmc.ncbi.nlm.nih.gov/articles/PMC9277280/) show substantial turnover. B lets couriers bring back dated reports of available space. Groups of eight or fewer under sustained pressure may gather and walk together even when some pairs remain. The host can have moved, become hostile or run out of room by arrival. The limit of 18 people after joining is a scenario choice. Individuals keep their original pedigree.
4. **Teaching.** [Research on how children acquire subsistence skills](https://pmc.ncbi.nlm.nih.gov/articles/PMC5662667/) distinguishes early observation and later teaching. In addition to existing plant knowledge, residents aged 8–17 may learn a fishing observation from an adult at the same hearth. An observation retains its original date and season. After 14 days it can only inform a weak seasonal expectation, expiring at two years. A recall counts a proposed destination. A lesson does not guarantee a visit or catch.
5. **Seasonal changes in group size.** [Victoria Island evidence on seasonal dispersal and aggregation](https://pubs.aina.ucalgary.ca/arctic/Arctic65-2-167.pdf#page=4) and [group-size variation in the Pleistocene record](https://www.sciencedirect.com/science/article/pii/S0047248418302197) inform the direction of change. B can consider splitting after a quarter of residence above 18 members or above 14 under strain. The detailed model retains the site survey, provisioning, caregiver, unrelated partner and minimum worker checks. A threshold starts a review and does not automatically create a settlement.

### How the long run differs

The seasonal approximation aggregates visits and labour. It charges travel and handling against production. The first eight A islands delivered 256 loads averaging 5.636 adult rations (2,400 kcal each) in year one. The projected parcel cap is 5.64 rations, with up to six attempts per recipient and donor in a quarter. Both contemporaneous surplus and new food delivered constrain a transfer. The host retains two days above current needs. Only a paid visit refreshes an existing route. Quarterly teaching includes survey destinations and fishing memories. The survey costs time and its estimate can be wrong. Movers surrender stores above carrying capacity. A vacant location uses the grove-based habitat prior from the preceding study. A newly occupied location may differ considerably from the local productivity implied by previous deliveries.

Seasonal groups use a coarser caregiver rule, hospitality based on recent food balance and site capacity, and recorded contacts. They do not model an individual walking to the donor, waiting for permission or going hungry on the way. Birth and mortality parameters and existing partner search are unchanged. The paired schedules share the same initial random streams. Subsequent choices and random draws can diverge. Results are sensitive to when the approximation starts.

### Reproduce

From the Genesis checkout, use Node 22, Python 3.10+ and a local native Prometheus runtime. Run `bash tools/camp-study.sh "$scratch"` with a private empty scratch directory. The network flag is experimental. Use `watchWorld(seed,false,true,true,true,true,true)` for the B opening. The default opening, old replays and prior study commands keep their respective rules.

Annual columns follow the previous river access study. In the hourly table, population and hunger columns use days since each year's start. Hunger resets each year. Movement and exchange counters accumulate across years. Blanks denote unavailable instrumentation in A. In the activity table the arm identifies the hourly origin and projection B runs on both checkpoint sets. Counters start at the handoff. Transfer quantities here use reference rations. The crossed table identifies the hourly arm and the opposite seasonal rule. The timing table uses the normal seasonal rule after one hourly year. Synthetic individual identifiers apply only within a run.

## Can a small group find partners for the next generation?

[Annual census](weekly.csv) · [Paired changes](weekly-paired.csv) · [First two years](weekly-early.csv) · [Households and visits](weekly-mechanisms.csv) · [Boundary crossings](weekly-crossings.csv) · [Second-year forecast errors](weekly-validation.csv)

**Result.** The new birth spacing is plausible among mothers who deliver twice. Many people never find a partner early enough. Almost all island groups disappear under the stricter kin rule. Opening a mainland boundary helps on the Seine map only. These results rule out adopting the package as a validated historical baseline.

### Design

Each row below pools twelve simulations. Every run starts with six groups of twelve people. The island seeds match the preceding camp study. For the mainland, those seeds rotate through modern river masks near Vienna, Paris and Mainz, four runs per mask. These are bounded windows with the existing EvoSim distance scale. They cannot reconstruct a Pleistocene landscape. All runs use local native Prometheus utility batches, without remote decisions or player interventions.

The first two years are shared within each seed and terrain. We recomputed those years hourly, checking the detailed food ledger at the end of each year. Forks begin after day 730. Each continuation runs another 198 years. Each year has 365 days. The calendar retains four ecological seasons and daily fish stock updates. Weekly arms take 13 social steps per season, twelve seven-day steps and a final six, seven or eight days. The quarterly control uses its original equal-duration demographic clock. An annual census counts living residents, including children. A single survivor can keep a map occupied without any prospect of a next generation.

| Terrain and rules | Year 2 | Year 50 | Year 100 | Year 200 | Under 18 at 200 | Occupied at 200 | Births | Hunger deaths |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Islands A · previous quarterly rules | 470 | 228 | 176 | 113 | 34 | 6/12 | 1,248 | 751 |
| Islands B · weekly | 470 | 213 | 91 | 1 | 0 | 1/12 | 740 | 730 |
| Islands D · weekly, first cousins eligible | 470 | 233 | 167 | 90 | 34 | 6/12 | 1,251 | 781 |
| Mainland A · previous quarterly rules | 205 | 72 | 15 | 3 | 1 | 1/12 | 225 | 751 |
| Mainland B · weekly, connected | 205 | 120 | 130 | 31 | 12 | 3/12 | 684 | 749 |
| Mainland C · weekly, closed | 205 | 105 | 32 | 0 | 0 | 0/12 | 288 | 743 |

A is the previous B at f50c28e. The 2,400 island control observations match the prior census on every shared measure. Births and deaths are cumulative inside the window. Counts of deaths do not measure rates when populations have different exposure times. The 200-year island difference B minus A averaged −9.33 residents per island (descriptive paired bootstrap 95% interval −17.42 to −2.50). The diagnostic D minus B averaged +7.42 (+1.58 to +15.00). The bootstrap resamples twelve seeds with replacement 10,000 times. It excludes structural uncertainty. The mainland uses only three distinct masks, so we report descriptive contrasts without independent-map intervals.

### Five changes and their evidence

1. **Time and energy.** The detailed first year provides a scale for weekly variation. We used non-overlapping 28-day windows with at least five camp members and positive total land deliveries. The median population coefficient of variation across four weekly sums was 0.144 on islands (774 windows) and 0.166 on the mainland (680). A shared uniform multiplier from 0.75 to 1.25 has CV 0.144 before normalization. Weekly multipliers are normalized over each season and applied to plant output. This transfers a mixed-food statistic to one component. It does not fit serial correlation. Crews, effort, childcare, access to fish, pantry decay and personal reserve shortfalls update within the season. Recovery spends actual surplus. Unmet days accumulate across steps. The hazard uses the increase in squared debt, avoiding repeated charges for the same deficit. Wildlife remains a seasonal approximation.
2. **Visits before scarcity.** [Inter-band interaction rates](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0102806) describe distances of roughly 10–30 km between Aché bands. [Hadza meat sharing](https://www.sciencedirect.com/science/article/pii/S1090513800000660) and [evidence of long-distance exchange in southern Africa](https://pmc.ncbi.nlm.nih.gov/articles/PMC7104358/) motivate voluntary sharing and delayed reciprocity. The model tests kin visits every three weeks, other known routes every six and exploration every thirteen, subject to travel capacity. A report of surplus expires after six weeks. Food is assessed in person. The traveller pays a time cost, a donor retains two days of food, and each delivery carries at most 5.64 adult rations. Credit fades. In island B, 465 of 1,323 shipments arrived before the current budget went negative. Only 27 followed a positive credit in the opposite direction. This is a food exchange model without a priced goods market.
3. **Learning.** [BaYaka social learning](https://pmc.ncbi.nlm.nih.gov/articles/PMC6668464/) and [The Forager Oral Tradition](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2011.00133/full) motivate passing on seasonal observations. Adults teach younger residents a local record of game, plant returns, fish returns and shortage. Transfer keeps its original date and site. A bad record can increase the requested food buffer from two to four days. Records expire after four years. Island B logged 4,798 lessons. Repeated consultations of a lesson count separately. This models local ecological knowledge and food risks only.
4. **Households.** [Kaplan, Hill, Lancaster and Hurtado, Table 1](https://www.unm.edu/~hkaplan/KaplanHillLancasterHurtado_2000_LHEvolution.pdf) report comparative averages of 19.7 years at first birth and 41.3 months between births. The model separates a 1.7-year recovery, conception with a mean wait of one year under adequate nutrition, and 273 days of pregnancy. [Agta partnership dynamics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5540858/) support allowing new unions. [Adoption and stepfamilies](https://www.tse-fr.eu/publications/journal-article/stepfamilies-adoption-and-other-forms-family-hunter-gatherers) motivate carer reassignment. [Infant allocare](https://pubmed.ncbi.nlm.nih.gov/29730035/) informs a 43% helper share of direct care effort where a helper is available. Extending that split beyond infancy, the 90-day delay after losing a partner and a 1.5 multiplier on baseline mortality without care are modelling assumptions. In island B there were 74 unions with at least one previously paired partner and 30 carer assignments without an available parent. Care assignments can repeat for one child.
5. **Mainland neighbours.** [Upper Palaeolithic genomes from Sunghir](https://pubmed.ncbi.nlm.nih.gov/28982795/) support investigating wider mating networks. Two finite neighbouring groups of twelve enter the external ledger at the handoff. They have independently seeded pedigrees, age, form families, forage against a separate land budget and can die out. Their travel distances use edge proxies up to 30 km. A union can move a partner and dependent children in either direction. No automatic replacement occurs. There were 82 arrivals and 90 departures, including repeat crossings. The final in-window balance was 864 + 684 + 82 − 90 − 1,509 = 31. Seven more people lived outside. Only the Seine retained in-window residents (13, 3 and 15). Comparing B with C tests access to a larger network, including its extra people and resources. It cannot isolate migration from every other effect.

### What the checks uncovered

* **Birth spacing and access differ.** Island B averaged 42.67 months across 466 completed intervals. The first birth averaged 24.61 years among 82 mothers born after the handoff. Mainland B gave 44.15 months and 22.80 years (471 intervals, 113 mothers). These are conditional estimates. They omit incomplete intervals and people who never gave birth. Among in-window women aged 18 to under 41 outside pregnancy and the post-union waiting period, 28.25% of island B days had no free age-eligible man anywhere, 21.82% had only excluded relatives, and 6.68% had no contact with a compatible free partner. Partnered days accounted for 42.29%. The remainder had an opportunity without a union yet.
* **Sensitivity to kin rules.** [White's demographic model](https://www.jasss.org/20/4/9.html) motivates sensitivity analysis in small populations. [Cross-cultural evidence](https://hraf.yale.edu/ehc/summaries/marriage-and-family) shows variation in cousin rules. B excludes sharing a parent or grandparent and direct kin through grandparents. D changes only first-cousin eligibility. Parent, grandparent, sibling and aunt or uncle exclusions remain. Inherited recessive load stays active. Kin-blocked days fall to 9.02% in D. This is a diagnostic about model assumptions, not evidence for a specific prehistoric marriage rule.
* **The largest bottleneck precedes the fork.** The hourly years recorded 441 island and 679 mainland hunger deaths. Local camp stores and the adjacent cache were empty in 440 and 679 cases respectively. At those deaths, 316 island and 454 mainland cases had adult fish within a route kilometre of camp. Mainland cases also included 517 with plants and 567 with game within three kilometres. These groups overlap. A nearby resource need not be catchable, edible or delivered in time. Investigate access, work allocation and return trips before inferring environmental scarcity.
* **Fish persist regionally.** Island B ended with 55,005 adult trout and 14,679 adult grayling, and mainland B with 55,728 and 13,927. Counting a river as lost for a species only when all adult, juvenile and egg stocks are empty, the corresponding aggregate loss counts were 1 and 1 on islands, 2 and 6 on the mainland. Human decline reduces fishing pressure. These totals cannot establish sustainable harvest under constant population.
* **Forecast check.** A separate fork after year one predicted the hourly second-year census. Mean absolute population error per island rose from 8.75 in A to 9.58 in B. On the mainland it was 18.17 in A, 18.25 in B and 18.00 in C. The B mainland forecast also introduces neighbours one year early. The projection is exploratory and the data do not support replacing the detailed model. Shared initial states do not force identical later random draws.

### Reproduce

From the Genesis checkout with Node 22, Python 3.10+ and the local native Prometheus environment, run `JOBS=8 bash tools/weekly-study.sh /absolute/path/to/empty/private/scratch`. The report checks both population ledgers, transfer totals, elapsed time, the hourly energy balance and the previous camp study trajectory. Keep the synthetic hourly checkpoints private. For a rerun with those same checkpoints set `REUSE_HOURLY=1`. The paired CSV uses i for islands and m for mainland. Blank mechanism columns indicate unmeasured quantities. Crossing times use simulation hours from the initial clock reading of 8. IDs identify synthetic individuals within one run.
