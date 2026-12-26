# Who gets the next meal?

[Open the island comparison](index.html) · [Paired changes](paired.csv) · [All endpoints](endpoints.csv)

## Findings

**Keep AA experimental.** The ten-year difference was one more resident across twelve islands. Four islands ended with more people, seven with fewer and one tied. The mean paired difference was +0.08 people per island (descriptive 95% interval −5.25 to +5.58). Hunger deaths fell on six islands and rose on six. The pooled rate fell from 3.69 to 3.49 per 100 person-years. The mean paired count difference was −2.42 per island (−7.92 to +3.00). The under-15 difference was −1.08 (−4.75 to +2.58). Winter deaths rose by 1.83 per island (−2.08 to +5.92).

| Ten-year outcome | Z | AA | ZhuntOff | ZbufferOff | Zprivate |
| --- | ---: | ---: | ---: | ---: | ---: |
| Residents remaining | 761 | 762 | 524 | 792 | 746 |
| Births | 419 | 406 | 335 | 425 | 405 |
| All deaths | 522 | 508 | 675 | 497 | 523 |
| Hunger deaths | 304 | 275 | 462 | 267 | 299 |
| Under 15, hunger | 206 | 193 | 269 | 196 | 210 |
| Under one, hunger | 26 | 33 | 40 | 31 | 31 |
| Winter, hunger | 115 | 137 | 112 | 124 | 113 |
| Deer remaining | 192 | 48 | 289 | 69 | 75 |
| Boar remaining | 4,229 | 3,984 | 6,172 | 4,067 | 4,196 |
| Wolves remaining | 0 | 0 | 4 | 0 | 0 |
| Mean years with wolves, capped at 10 | 2.44 | 2.79 | 6.57 | 2.46 | 2.40 |

All 60 worlds retained people. The hunger rows overlap. The identity behind the nearly unchanged AA population is 13 fewer births and 14 fewer deaths. Other deaths increased by 15. The fifth-year Z and AA populations were 825 and 762, with 166 and 196 hunger deaths respectively. The sign of a mid-run comparison can reverse.

**Hunting and herd recovery.** Candidate selections across all species changed from 224 to 225 per person-year. Human strikes on deer fell from 4,173 to 3,628. The pooled success rate went from 55.1% to 54.3%. Humans killed 328 fewer deer, wolves killed 344 more and 286 fewer fawns were born. Food deaths fell by 168, orphan deaths increased by 12 and age deaths fell by two. This balances the reduction of 144 deer in the final census. The mean deer difference was −12.0 (−20.75 to −4.08). Seven AA islands retained deer versus six controls. Persistence on an island can mask depletion.

**Predator competition.** Removing active hunting extended wolf persistence on all twelve islands by a mean 4.13 years (2.91 to 5.46), with 13.17 additional human hunger deaths per island (6.50 to 20.50). Two wolves each remained on 731 and 7949. Removing camp avoidance changed persistence by +0.02 years (−0.92 to +0.83), excluding cross-species scavenging by −0.04 (−0.81 to +0.62). Z wolves took 11,091 kg from human kills and people took 3,564 kg from wolves. Both became zero under exclusion. In AA the median fraction of wolf-hours with preferred boar in reach fell from 56.6% in the comparison window one year earlier to 4.4% in the final month. Median intake relative to expenditure fell from 99.2% to 50.9%. This is a terminal association. The hunting intervention also changes human demography and carcass availability.

**Food aid and children.** Deliveries rose from 3,456 to 3,817, totaling 48.08 and 53.14 million kcal respectively. Of 1,158 strictly preventive departures in AA, 393 delivered 5.58 million kcal. Winter deliveries totaled 24.85 million kcal. Contributions from other nursing adults rose from 201,904 to 378,778 kcal and 1,079 child-hours included milk from multiple donors. None of these aggregate differences establishes whether aid reached a given child in time.

For 271 of 275 AA hunger deaths the final seven samples all recorded an empty camp pantry. The remaining four were children on 2089 and 8563. All four switched camp affiliation in the final daily window, after six samples with empty stores. Their newly assigned camps had 2.07–3.18 days of food and were 6.49–10.51 km away at death. Three of the five stocked cases in Z also changed camps in the last window. These snapshots suggest testing food for people in transit and recording arrival separately from membership. They do not prove that the journeys caused the deaths.

**Fishing.** AA built four traps and made 38 checks, down from twelve traps and 118 checks. Only 137 fish came from AA trap visits, including joint checks. Of 37,671 fish captured, 19,454 were caught during drives. Fish provided 0.057% of consumed energy versus 0.061% in Z. Net returns were −74.1 and −75.5 kcal per fishing hour respectively. Even a high conditional catch at a well-timed trap has little effect if fishers rarely build and revisit one.

## Design

These twelve closed islands repeat the [winter survival trial](../winter-balance/README.md). Six camps and 72 people start each island alongside 294 deer, 315 boar and eight wolves. A simulated year starts in March and lasts 365 days. Every scenario runs for 87,600 hourly steps. Local decision rules, no external model, magic or immigration. Results describe synthetic populations. Modern field measurements provide scales and mechanisms, with substantial uncertainty when transferred to prehistoric settings.

Z is the unchanged control. AA combines all five hypotheses below. Three additional comparisons each change one rule in Z. They estimate total effects, including subsequent changes in food choice, prey, births and mortality. They cannot partition the effect of AA into additive components.

| Arm | Change relative to Z |
| --- | --- |
| AA | Local alarm, nighttime wolf access, advance requests, nursing order and river effort |
| ZhuntOff | No active human hunting. Gathering, fishing, scavenging and sightings continue. |
| ZbufferOff | No wolf detours or forced departures at occupied camps. Prey avoidance and direct encounters remain. |
| Zprivate | No consumption of human kills by wolves or wolf kills by people. Natural deaths remain accessible. |

The unit of replication is one island. The four contrasts reuse their controls. In [paired.csv](paired.csv), A and B give scenario summaries. Mean, low and high describe the equally weighted island differences B minus A. We resample twelve intact pairs with replacement 10,000 times using seed 731 and report the central 95% percentile interval at years 1, 5 and 10. Undefined rates on any island are omitted from paired estimates. Pooled rates weight exposure differently. A zero-crossing interval leaves the direction uncertain. Reusing these islands during development limits generalization, and many exploratory comparisons raise the chance of spurious results.

## Observations and assumptions

### 1. Hunting pressure and recovery

[Swedish red deer telemetry](https://research.slu.se/en/publications/movement-pattern-of-red-deer-during-drive-hunts-in-sweden/) recorded a median flight of 2.5 km across 46 flights of nine hinds. In [Sunde and colleagues’ study](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/09-012), females near a drive left their home ranges in about half of observations. Those leaving stayed away for six days on average. [Boar tracking across three hunting seasons](https://www.nature.com/articles/s41598-024-71098-8) found a mean flight of 1.8 km and a mean return time of 25.8 hours. [Disturbance and habitat use](https://esajournals.onlinelibrary.wiley.com/doi/10.1002/ecs2.4281) vary with context. Modern drives with dogs differ from stalking with spears.

AA uses these as reference distances for potential escape destinations and rounds the return times to 144 and 26 hours of vigilance. Independent survivors of the same species within 1.5 km and with a clear path receive the alarm. Neighbours may move toward a dry point 75–125% of the reference distance away for up to eight hours. They remain vulnerable. Direct flight by the target keeps the old rule. While wary, animals get the equivalent of two detection chances against a human hunter. These response strengths are experimental. The model imposes no harvest quota or new births. The [economics of hunting large prey](https://www.sciencedirect.com/science/article/pii/S0278416516300770) motivate separating candidate selections (including repeats), actual strikes, kills and returns. A kill per strike is conditional on reaching the prey.

### 2. People and wolves

[Apennine wolves](https://doi.org/10.1111/JZO.12708) and [rehabilitated wolves in northern Italy](https://pmc.ncbi.nlm.nih.gov/articles/PMC9817923/) show why avoidance should vary with time and context. In AA the margin shrinks by 1.5 scene cells between 20:00 and 06:00. Hearth centres still repel wolves. The width is an assumption. [Scandinavian wolf scavenging](https://onlinelibrary.wiley.com/doi/full/10.1002/ece3.10236) motivates separate accounting by carcass origin. The fraction of carcasses visited cannot be converted directly to kilograms eaten. We compare reciprocal access in Z with exclusion in both directions in Zprivate. Wolf persistence is time until local extinction, capped at ten years. The final 30-day window ends at extinction or at the end of observation. It can overlap the preceding fixed window.

### 3. Winter food transfers

[Agta camp stability and cooperation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968462/), [Aché food transfers on a reservation](https://pubmed.ncbi.nlm.nih.gov/26192409/) and a [model of mobility and demand sharing](https://www.nature.com/articles/ncomms6789) suggest testing repeated relationships and responses to shortfalls. Within-camp evidence does not establish prehistoric intercamp delivery rates.

From November through the first 45 days of spring, falling short of daily demand permits requests while up to seven days of local food remain. A known ally with a positive history or recent surplus report can be approached up to six days plus travel time before projected exhaustion. Donor reserves, transport, possible refusals, spoilage and actual delivery remain binding. The strict preventive count includes trips beyond the previous maximum lead of 3.5 days plus travel. It excludes trips within that horizon. Winter receipts count all deliveries in December–February and may overlap preventive receipts.

### 4. Nursing and mortality

[Allomaternal nursing in humans](https://pubmed.ncbi.nlm.nih.gov/24991682/) reports variation across societies, including care by relatives among Aka and Efé. AA lets several nearby lactating helpers contribute to a partially weaned child's remaining allowance. A lactating grandmother from an allied camp can also help a milk-dependent infant within reach. Each donor retains priority for her own infant, an energy cost and a single production budget. A pending infant now receives the second opportunity before damage, death and movement. A missed feed cannot be counted twice. The transfer rules and quotas are assumptions.

**One infant, held history.** This replay starts in the older Y world on seed 13883. It isolates care and has no weight in the twelve-island estimates. Child 88 shares 2,383 recorded hours from birth through hour 48,480 with the [earlier replay](../winter-balance/nursing.csv). The adaptive branch ended in hunger death at 50,464. The priority branch using AA care alone ended at 50,357, despite receiving 37,818 kcal in milk against 43,306 kcal spent after the switch. In the last 168 hours, milk supplied 2,981 of 4,032 kcal spent.

[Hourly states](vitals.csv) separate the initial helper search (before_ columns) from the later sample. In all 33 hours without a feed in the last week, the guardian was more than three cells away during the search and within three by the end. [Offers](offers.csv) record only actual candidates. An empty candidate set is different from a donor with exhausted supply.

**Post-hoc reunion check.** In this replay alone, milk-dependent orphans who found no helper on the first attempt could try again after everyone moved, provided they survived the hour. The normal proximity checks, energy costs and donor limits still apply. By hour 50,357 the child had received 43,316 kcal in milk against the same 43,306 spent, missing 32 feeds versus 245. The child survived through hour 52,568 (end of year six, including the initial eight-hour offset). After six months milk is only part of intake. This sensitivity check uses a selected case and cannot estimate a population effect. It is separate from all five ten-year scenarios.

### 5. River productivity

[The Ajumawi fishery](https://escholarship.org/content/qt8k53r4nn/qt8k53r4nn.pdf#page=10), [Babine wood-stake weirs](https://unbc.arcabc.ca/_flysystem/repo-bin/2017-08/unbc_54738.pdf#page=47) and [archaeological evidence of selective salmon harvest](https://www.nature.com/articles/s41598-021-00154-4) motivate localized seasonal opportunities and coordinated capture. These are analogies from different species and periods. A [passive fishing survey manual](https://www.doc.govt.nz/globalassets/documents/science-and-technical/inventory-monitoring/im-toolbox-freshwater-fish/im-toolbox-freshwater-fish-passive-nets-fyke-nets.pdf#page=9) and [a model of saturation with soak time](https://www.sciencedirect.com/science/article/pii/S0165783610002869) motivate diminishing returns, without specifying the curve for a brush trap.

AA ranks visible reaches by expected energy per trip including return travel. The earlier baseline of about 40 kg of adult fish per hectare at capacity is unchanged. Grayling runs in March–April and trout runs in October–November affect effort. Two hours buy two baseline attempts or four during runs. Paired drives can add up to seven. A 72-hour brush barrier needs material and work. A check adds the integer part of min(15% of current fish, 16 during a run or 10 otherwise) × (1 − exp(−hours since check / 8)). These are sensitivity parameters. The shared clock resets on inspection. Each actual catch reduces stock and must fit the load. Trap and drive catches overlap when both methods apply. Net kcal per hour includes failures and travel. Calories delivered can differ from calories consumed.

[Controlled gear check](effort.csv) holds founding stock fixed at the first reach of each species on each island. Days 15, 135 and 229 vary season alone. The reference fisher starts at 0.50 skill probability, with normal gear bonuses and the stock multiplier. We sum over all catch outcomes with the same within-visit depletion rule as the simulation, assuming adequate carrying capacity. These 1,728 calculations measure conditional potential. They add zero independent islands and include no construction, travel, failure to locate a site or choice of another task. During a run a trap checked after 24 hours yields 5.40 expected fish in Z and 9.56 in AA. Immediate rechecking yields 3.79 and 2.17 respectively.

## Files and reproduction

[Annual censuses](annual.csv) include year zero and cumulative flows. [Scenario totals](summary.csv) are pooled by year. [Herd ledgers](herds.csv) reconcile births and [individual animal losses](animals.csv). [Wolf search windows](windows.csv) measure each wolf-hour with a clear path to boar within 13 cells, excluding evading animals. Preferred size corresponds to 10–35 kg edible mass. Solo means no same-pack neighbour within eight cells and a clear path. [Selected windows](comparison.csv) include the last available window, a nearby season one year earlier and the latest earlier window covering expenditure, where available. [Human losses](losses.csv) and [recent daily records](days.csv) cover the main Z and AA comparison. Infant deaths here mean hunger deaths before the first birthday.

From the repository root, provide an empty working directory in WORK and an output directory in REPORT. Run each island in a separate Node process. The script checks historical Z and the earlier nursing replay before building the comparison.

```sh
mkdir -p "$WORK" "$REPORT"
for arm in Z AA ZhuntOff ZbufferOff Zprivate
do
  for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 access
  done
done
node experiments/nursing-audit.mjs "$WORK" priority
node experiments/nursing-audit.mjs "$WORK" reunion
node experiments/weir-effort.mjs "$REPORT"
python3 -B experiments/competition.py "$WORK" "$REPORT"
```
