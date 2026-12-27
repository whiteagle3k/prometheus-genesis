# What happens when the hunters leave?

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Tenth-year census](endpoints.csv) · [Totals](summary.csv) · [Matched contrasts](paired.csv)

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
