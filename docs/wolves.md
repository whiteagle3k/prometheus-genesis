# Who gets the meat?

Follow-up experiment · [Seasonal migration, prey age and direct encounters](food-web.md) · [Explore 63 histories](food-web.html)

[Explore nine paired islands](competition.html) · [Annual observations](wolf-trials.ndjson) · [Earlier breeding census](ecology-controls.md) · [Reproductive calendar](ecology.md) · [Open Genesis](../Genesis.html)

**On seven of nine islands, people delivered less meat when wolves started on the island.** The most visible events were rare. Across 225 island-years with wolves at the start, the simulation recorded just four kills in which both sides were targeting the same animal. Much of the competition appears to happen out of sight, as prey populations change. These are experimental model results. We have no historical estimate of the size of the effect.

To watch a new world, choose **World setup → Launch → Foragers · Wolf packs**, then **Ecosystem → Resources → Who got the meat?** Follow a wolf to see its pack, or choose another species to inspect predation. Existing saves and the default demographic model retain their rules.

![Wolf and the distribution of meat in the ecosystem panel](competition.jpg)

## How much reached camp?

Each pair begins with the same six camps of twelve people, plants, fish, terrain and initial animals. After initialization one copy loses all eight wolves. All other rules including natural carcasses are identical. We checked climate generator states at every anniversary. The streams for encounters and later births can diverge as soon as the animals act differently. The first three seeds helped develop the model. The six remaining seeds extend the comparison. The table covers 25 years even when wolves disappeared earlier.

| Seed | Human kills with wolves | Without | Meat delivered with wolves | Without | People took from wolf kills | Wolves took from human kills |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 731 | 132 | 279 | 3,404 | 5,214 | 57 | 12 |
| 331 | 120 | 264 | 2,681 | 3,934 | 29 | 48 |
| 6908 | 152 | 537 | 2,745 | 3,465 | 34 | 18 |
| 19 | 169 | 227 | 2,656 | 2,190 | 7 | 0 |
| 41 | 316 | 288 | 4,329 | 3,662 | 19 | 23 |
| 83 | 242 | 267 | 3,520 | 3,624 | 8 | 7 |
| 157 | 155 | 353 | 2,463 | 4,773 | 28 | 22 |
| 307 | 125 | 398 | 1,808 | 3,665 | 24 | 14 |
| 601 | 151 | 314 | 2,572 | 3,185 | 0 | 38 |
| **Total** | **1,562** | **2,927** | **26,178** | **33,712** | **206** | **182** |

- Pooled deliveries fell 22.3%. The median paired difference was −720 portions. Dividing by 22,608 and 23,645 estimated person-years gives 1.16 and 1.43 portions per person-year, a difference of −18.8%. Each year's exposure is the mean of its opening and closing census.
- The model counts each kill once. Hunters killed 310 hares versus 1,119, 194 moose versus 404, and 290 bison versus 230. Wolf kills included 1,680 hares and 250 moose. Wolves cannot hunt bison in this model. By year five the paired islands had 181 versus 349 deer and 496 versus 896 hares in total. Prey choice, travel, demographic changes and chance can all affect these outcomes.
- The last two columns count portions **at the carcass**. People also collected 133 portions from animals dying of age in the wolf runs. Carrying, death and camp storage limits separate collection from delivery. Three shared targets went to wolves and one to people. Wildlife acts first each hour, so a wolf kill is checked against an ongoing human hunt, while a human kill is checked against a wolf target in that hour. A common target does not establish a physical fight.
- Meat provided 2.50% versus 3.07% of delivered food portions over the full period. The first-year shares were 25.77% and 26.77%. These arbitrary units cannot establish calorie intake, nutritional adequacy or a Pleistocene diet. The later dependence on plants calls for separate testing of plant availability, winter storage and hunting incentives.

## Can wolves persist without people?

The table shows the first annual census with zero wolves. The first three columns remove all people for 50 years. The higher-limit run doubles the density limits governing reproduction for deer, boar, hares, ibex and moose. It keeps all initial numbers and locations. This sensitivity check does not add animals when populations decline.

| Seed | Original rules | Packs | Packs with higher prey limits | Packs with people, 25 years |
| --- | ---: | ---: | ---: | ---: |
| 731 | 15 | 22 | 40 | 11 |
| 331 | 16 | 14 | 8 alive at year 50 | 21 |
| 6908 | 14 | 8 | 18 | 15 |
| 19 | 14 | 18 | 45 | 8 |
| 41 | 22 | 12 | 49 | 7 |
| 83 | 13 | 15 | 38 | 3 |
| 157 | 10 | 16 | 13 | 15 |
| 307 | 14 | 23 | 40 | 15 |
| 601 | 19 | 18 | 7 | 19 |
| **Median** | **14** | **16** | **40** | **15** |

The earlier rule required more than 22 prey per wolf to permit breeding and treated a hare and a moose equally. The [original census](ecology-controls.md) found potential pairs on 260 of 350 days blocked by this threshold. Switching to packs changed several rules together. Without people, total births rose from 118 to 325, yet **all nine pack populations still disappeared at the original prey limits**. Of 397 wolves including founders, 162 were removed by the early pup hazard, 130 lost condition, including orphans, and 105 reached the lifespan limit. These counts describe the simulation's assigned proximate causes.

More productive prey populations extended median persistence but only one population survived the 50-year check. Seed 601 even lost its wolves earlier. A final group of eight in one trial is insufficient evidence of stability. We still need to distinguish loss of potential mates from poor hunting and measure how much usable food is accessible within a territory.

## When did breeding become impossible?

The [daily census](pack-bottlenecks.ndjson) includes pups as prospective partners, ignores distance and condition, and waits for pending pregnancies to resolve. Across 27 pack runs, 26 populations disappeared. In 15 of those runs both sexes remained but every potential pair was blocked by the sibling or parent–offspring rule. In eight runs only one sex remained in a group of at least two, two had a lone survivor and one lost all remaining animals together. Some populations died within a few days of this observation.

On seed 307 without people, 12 wolves and 158 potential prey remained at year 12.39. The last wolf died at year 22.18. We branched each of the 15 close-kin cases at the first day of that constraint. [One copy](kinship-control.ndjson) lifted the wolf mating veto from that day onward with no added genetic cost. Partner searches during dispersal still avoided close kin. Seven branches produced new pups. Only two branches lasted longer, five lost their last wolf sooner and eight ended at the same time. None persisted to the time limit. This extreme sensitivity test leaves the playable rules unchanged. In a [Scandinavian field study](https://www.oulu.fi/genet/PopGen/Liberg_et_al_2005.pdf#page=3), stronger inbreeding was associated with fewer pups surviving to winter.

## Why these rules?

- **Families and dispersal.** [Mech's field study](https://pubs.usgs.gov/publication/1001725) describes free-living packs as families. In [Denali](https://www.prughlab.com/s/Borg-et-al-j-anim-ecol-2015-breeder-loss.pdf#page=1), a breeder loss preceded 77% of observed pack dissolutions. That percentage uses dissolved packs as the denominator. [Dispersal varies with individual and environmental conditions](https://pubmed.ncbi.nlm.nih.gov/34664396/). The simulation starts with two groups of four unrelated adults. It allows one breeding pair per group in a season, tracks partners and allows offspring to travel between groups. This simplifies multiple breeders, the establishment of new territories and replacement of a lost breeder.
- **Hunting and provisioning.** [Yellowstone elk hunts](https://www.usgs.gov/publications/nonlinear-effects-group-size-success-wolves-hunting-elk) showed diminishing gains beyond four wolves. [Observations of provisioning](https://pmc.ncbi.nlm.nih.gov/articles/PMC10576808/) connect feeding behavior to prey and parental roles. A party here makes one attempt at a time with four hours of recovery and gains in success up to four nearby hunters. Those settings are provisional across all prey. Wolves share meat near a kill. Dependent pups follow their mother. There is no explicit den provisioning.
- **Resources.** [Białowieża field measurements](https://ibs.bialowieza.pl/g2/pdf/1356.pdf#page=1) and [Scandinavian wolf–moose research](https://pubmed.ncbi.nlm.nih.gov/25109601/) motivate separating prey size, availability and pack size. Local breeding opportunities depend on distance-weighted prey portions, maternal condition and density. A model year has 48 work days. Applying observed kills per real day directly would mismatch the reproductive clock. Juvenile yields currently depend on inherited size without an age correction. Future calibration needs edible mass by age and species, measured search time and expenditure.
- **Shared prey.** [Jonzén and colleagues](https://www.sciencedirect.com/science/article/abs/pii/S0304380013002809) modeled the effects of wolves and bears on human moose harvests. [Tallian and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC5310606/) found longer intervals between wolf kills with bears present in two systems. Here foxes compete for hares and carcasses. Bears can threaten people but do not yet remove meat. Each carcass tracks portions created, collected by each consumer, spoiled and still available. On a natural death by age an adult herbivore leaves half its modeled yield. That fraction is a scenario choice.
- **Island comparisons.** [Isle Royale](https://pubmed.ncbi.nlm.nih.gov/31149628/) shows the consequences of inbreeding in a small population. [Pleasant Island](https://pubmed.ncbi.nlm.nih.gov/38633525/) supported wolves using marine prey after deer disappeared, with an immigrant male joining the breeding population. Here wolves have no marine prey or immigration. The absolute ban on sibling and parent–offspring matings also differs from observed inbreeding. There is no genetic penalty for other related pairs.
- **Historical limits.** [Pleistocene Beringian wolves](https://pubmed.ncbi.nlm.nih.gov/17583509/) differed from modern populations. [Late Pleistocene isotopes from Europe](https://www.nature.com/articles/s41598-019-41033-3) also show differences among predators in their use of prey. Modern studies guide mechanisms. They cannot reconstruct a unique food web for an island 75,000 years ago.

## Reproduce

From the repository root, set `WORK` to an empty working directory. Each treatment runs in a separate process. The first script checks the population and carcass balances at every anniversary. The report builder checks paired weather, initial counts, the density intervention and the annual wolf and human hunt totals.

```sh
seeds="731 331 6908 19 41 83 157 307 601"
for mode in legacy packs prey-capacity
do
  node experiments/packs.mjs 50 "$mode" $seeds > "$WORK/$mode.ndjson"
done
for mode in inhabited no-wolves
do
  node experiments/packs.mjs 25 "$mode" $seeds > "$WORK/$mode.ndjson"
done
cat "$WORK/legacy.ndjson" "$WORK/packs.ndjson" "$WORK/prey-capacity.ndjson" "$WORK/inhabited.ndjson" "$WORK/no-wolves.ndjson" > docs/wolf-trials.ndjson
node experiments/competition.mjs
for script in pack-bottlenecks kinship-control
do
  for mode in packs inhabited prey-capacity
  do
    node "experiments/$script.mjs" "$mode" > "$WORK/$mode.ndjson"
  done
  cat "$WORK/packs.ndjson" "$WORK/inhabited.ndjson" "$WORK/prey-capacity.ndjson" > "docs/$script.ndjson"
done
```

## Motion and pursuit in new live worlds

The older island experiments above keep their original rules. New Watch worlds and new living simulations use metric pursuit. Explore the [wolf and ibex scene](../Chase.html) at 1×. The guide cuts past idle time after the encounter. Ordinary observation keeps the full hour.

The hourly search budget includes stops. Actual travel uses metres per second. The wolf reference of 8.7 km/h comes from direct observation of moving Arctic wolves on barren ground in [Regular and homeward travel speeds of arctic wolves](https://www.usgs.gov/publications/regular-and-homeward-travel-speeds-arctic-wolves). Thirty-minute GPS displacement can be much lower, as in [Behavioral responses of wolves to roads](https://pmc.ncbi.nlm.nih.gov/articles/PMC4235582/). Search, pursuit and contact are distinct. A quarter-second chase step accounts for initial separation, reaction, acceleration, fatigue, escape routes and a short burst budget. A bite requires contact within a nominal 1.1 m between centres. The existing strike probability still applies at contact.

[Wolf predation on moose and roe deer](https://research.slu.se/en/publications/wolf-predation-on-moose-and-roe-deer-chase-distances-and-outcome-/) and [Wikenros's snow-tracking results](https://www.de5stora.com/media/1492707/wikenros-2011-the-return-of-the-wolf-effects-on-prey-competitors-and-scavengers.pdf#page=28) give mean chases of 76 m for moose and 237 m for roe deer. Roe deer differ from the simulated red deer. The short encounter model omits the multi-kilometre tail. Successful contact and kills are separate outcomes.

The ten [gait profiles](../src/running.js) are scenario values. [Red deer locomotion on gradients](https://pubmed.ncbi.nlm.nih.gov/243923/) and [Wild boar running stress](https://pubmed.ncbi.nlm.nih.gov/921480/) give treadmill context for ordinary travel. [Are fast-moving elephants really running?](https://www.nature.com/articles/422493a) provides a modern analogue for the extinct elephant. [Predator and prey biomechanics](https://www.nature.com/articles/nature25479) and [Body size and maximum speed](https://www.nature.com/articles/s41559-017-0241-4) motivate separate acceleration and speed parameters. Species-specific burst speeds, fatigue, stopping distances and contact thresholds need field validation.

### Persistence hunting

[Persistence Hunting by Modern Hunter-Gatherers](https://cybertracker.org/wp-content/uploads/2022/06/Liebenberg-2006-Persistence-Hunting-Modern-Hunter-Gatherers.pdf) describes repeated tracking and running, including GPS journeys of 25.1 and 33 km. [Morin and Winterhalder's ethnographic survey](https://pubmed.ncbi.nlm.nih.gov/38740986/) supports treating this as one possible tactic. Frequency among Pleistocene island groups is unknown. The extension to red deer and ibex is experimental.

A rested adult may opt in when hunting a nearby adult ungulate of those two species. Each leg includes tracking time, a chance of losing the trail, rapid flight and partial recovery. A continuing hunter may be interrupted by thirst, danger, rest or darkness. Routes avoid water and occupied camps. A five-hour limit bounds the experiment. Pursuit consumes stamina and replaces the normal walking allowance with a distance-based estimate of 0.97 kcal/kg/km from [Oxygen cost and energy expenditure of running in trained runners](https://bjsm.bmj.com/content/11/3/116). This treadmill estimate is a proxy for mixed terrain. Fatigue is a simplified recoverable load, without a body temperature model. Exhausting prey gives a chance to strike within spear reach. Hunters can still miss.
