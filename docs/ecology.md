# Wildlife, scarcity and encounters

[Open Genesis](../Genesis.html) · [Field guide](field-guide.md) · [Wildlife controls and breeding census](ecology-controls.md)

[Wolf packs and human food supplies](wolves.md) · [Compare nine paired islands](competition.html)

## Watch an encounter

Open **Chronicle → Encounters**. Enable **Pause on predator pursuit** or **Pause on intergroup attack** and increase speed. Observe the targeted individual or attacker, then rewind one hour. Exact timings depend on the seed. No encounter is scheduled.

![The riverside camp](camp.jpg)

A raid and a fight are separate events. Scouts expend camp supplies on the journey. Only someone who has seen the other camp can set out to take food from it, and they must reach the stores and spend time there. A successful raid transfers up to five portions into the visitor's pack. Delivery still requires a return trip. A resident may instead share a portion with a hungry or thirsty visitor.

Competition, hunger, perceived threat and remembered harm can lead to aggression. Strength, fear, empathy, kinship and bonds affect the outcome. A fight costs energy and can leave an injury, resentment or death. The injured person can retreat. Resentment fades over one model year. Adults can also clash with members of their own camp. The same rules apply to both groups. The weights, thresholds and time scales are experimental. Individual raids are possible. There is no organized warfare or scheduled attack.

The **Contacts** counter includes repeated encounters. The last 80 notable encounters have their own history. **Attacks** records the initiator even if the other person wins. **Withdrawals** counts voluntary disengagement before a fight. Injuries under **Risks** include both human and environmental causes.

## How close does game come to camp?

New worlds use the occupied hearth as a cue when animals choose a home, a destination or a drinking place. An animal surprised by a new camp can still be inside. It looks for a clear way out and moves at its own speed. Nursing young follow their mother. Travelling wolves check the line of travel as well as the destination because an hour's travel can take a pack across a whole camp. An active attack still uses the predator encounter rules. An abandoned site stops deterring animals.

[Abrahams, Peres and Costa](https://pubmed.ncbi.nlm.nih.gov/29040340/) found that proximity to Amazonian settlements affected some game species more than others. Hunters reported encountering larger animals farther away. [Coppes and colleagues](https://pubmed.ncbi.nlm.nih.gov/28467429/) tracked red deer that avoided busy trails by day and used nearby habitat at night. Both studies describe modern settings. They support a direction of response and cannot establish a Palaeolithic camp radius.

For reproducible trials the base distance is seven map cells, plus one cell per 12 residents up to 1.5 cells. Daylight from 06:00 to 20:00 adds 1.5 and a burning hearth adds one. Hare and fox subtract one, deer and other large herbivores add 1.5, and boar, wolf and bear use the base response. A newly selected drinking place needs another two cells of clearance. These values are modelling assumptions. A cell has no single real-world scale across presets. There is no minimum legal hunting distance. People must reach the animal, cut the carcass and carry the load back. The cost of the final walk uses the load at departure even when the carrier unloads on arrival.

Run `node experiments/camp-distances.mjs` to compare ten days on the same five seeds (6648, 731, 1131, 778, 741) in both presets. The first column counts hourly samples of all living wild animals within seven cells of any occupied hearth. A single animal can contribute several samples. The second counts successful human hunts in that area. Delivery time covers completed trips from picking up meat to unloading, including scavenged meat, and excludes the outward journey and cutting time.

| Preset and rules | Animal-hours near camp | Nearby kills / all kills | Mean hours per delivery | Completed trips |
| --- | ---: | ---: | ---: | ---: |
| Watch, previous | 2,396 / 286,305 | 14 / 84 | 4.20 | 162 |
| Watch, current | 1 / 287,708 | 0 / 63 | 5.83 | 80 |
| Regional, previous | 31,446 / 940,290 | 13 / 16 | 2.95 | 201 |
| Regional, current | 6 / 941,012 | 0 / 11 | 6.54 | 71 |

Running `node experiments/camp-distances.mjs 30` from the same starts extends the comparison through the first month. In Watch, nearby kills fell from 36 of 189 to 0 of 128 and mean delivery time rose from 3.99 to 6.03 hours. In Regional, nearby kills fell from 40 of 60 to 0 of 52 and delivery time rose from 3.35 to 6.39 hours. Animals still entered the seven-cell area briefly, with four hourly sightings in Watch and nine in Regional. Completed meat trips fell from 409 to 144 and from 781 to 391 respectively.

These short paired runs measure gameplay effects. They do not establish long-term population viability. The regional comparison includes corrected travel accounting. New interactive runs, hosted games and the command-line runner use `avoidCamps: true`. Existing checkpoints, recorded decisions and older research scripts retain the original rules so earlier hours can be reproduced. Set the option explicitly when calling `create` for a new study.

The [200-year survival comparison](camp-survival/README.md) follows two seeds in Watch and Calibrated, including a control with identical initial animal positions.

## Resource accounting

**Wildlife** shows living individuals, young, pregnancies, parents and losses. **Resources** shows current stocks. **Risks** tracks the cost of obtaining supplies.

![Following an elephant and inspecting its breeding cycle](elephant.jpg)

- A resource has a persistent ID, position, capacity and stock. Withdrawals cannot exceed whole units on hand. River access points, fallen wood and carcasses each have their own supply rules. Runoff, rain and seasons affect replenishment. Fuel is consumed when tending a fire. Drinking at a visible bank and collecting water for camp draw from the same supply. Animals visit water too. Salt water cannot refill stores.
- Living resources add ancestry and inherited traits. A grove can be depleted and must recover. A nearby plant can invest fruit in a seedling that takes half a model year to mature. Animal size, agility and stamina combine parental traits with bounded variation.
- A hunt needs a sustained stalk by people near the same prey. Moose require two hunters, bison three and elephants five. These thresholds, yields and risks are scenario parameters. A failed strike can wound a hunter. Meat remains in the field until cut and carried. It spoils sooner in summer. The [Mainz report on Neanderthal elephant hunting](https://press.uni-mainz.de/hunting-of-straight-tusked-elephants-was-widespread-among-neanderthals-125-000-years-ago/) concerns a different time and place and does not determine the party size in this simulation.
- Three river systems have 33 fishing reaches. Brown trout spawn in November, hatch in February and join the catchable stock three years later. The [Wild Trout Trust](https://www.wildtrout.org/content/trout-lifecycle) and [Vermont Fish & Wildlife](https://vtfishandwildlife.com/learn-more/vermont-critters/fish/brown-trout) inform the timing. A single schedule, age classes, fixed survival, dispersal, 36 adults per reach and two portions per catch are simplifications. Adults can move between nearby reaches of the same river. An empty river without young or eggs cannot replenish itself.
- Hunters need a spear skill and two uninterrupted hours at the bank to try fishing. Rain raises injury risk. The first catch is a milestone. **Resources** reports standing stocks and deliveries. **Risks** separates attempts from catches.
- Wolves can pursue people and bears can charge, especially near cubs. Nearby adults and an active fire deter attacks. Failed hunting strikes contribute to general injuries. Only predator-initiated attacks count toward the predator totals. The detector counts decision hours within four cells of a visible, active-season adult wolf or bear, excluding people who skip the danger check. This differs from an attacker's detection radius. A successful pursuit need not cause a wound.
- A low-stock day has less than one food portion per resident during the daily check. A severe hunger day has at least one resident above 95 hunger. A shortage day has no food or less than one water unit. These categories overlap. Winter stops plant production, reduces remaining stock and raises demand. The annual plant yield multiplier varies from 0.72 to 1.20 after the first year.

## Reproductive calendar

The world begins in March. Four simulation days represent a month. Each biological day is scaled by 1,152 simulation hours per 365 days and rounded at the end of the interval. Maturity is measured in months. Travel, work, wounds and hunger run on the hourly clock. The resulting world does not preserve the real ratio of travel time to generation time.

The links lead to species accounts from Animal Diversity Web. The table gives the **model inputs**. They select representative ages, windows and litter sizes from variable life histories. They do not capture every population, unusual litter or latitude.

| Species and reference | Mating | First eligibility F / M (months) | Mating to birth (days) | Young | Scheduling rule |
|---|---|---|---|---|---|
| [Red deer](https://animaldiversity.org/accounts/Cervus_elaphus/) | Sep–Oct | 16 / 24 | 240–262 | 1 | Annual |
| [Wild boar](https://animaldiversity.org/accounts/Sus_scrofa/) | All year | 10 / 6 | 108–120 | 4–7 | Up to twice a year |
| [Mountain hare](https://animaldiversity.org/accounts/Lepus_timidus/) | Jan–Sep | 12 / 12 | 47–54 | 1–4 | Up to twice a year |
| [European bison](https://animaldiversity.org/accounts/Bison_bonasus/) | Aug–Oct | 36 / 36 | 254–277 | 1 | Annual |
| [Alpine ibex](https://animaldiversity.org/accounts/Capra_ibex/) | Nov–Dec | 24 / 36 | 147–180 | 1 | Annual |
| [Moose](https://animaldiversity.org/accounts/Alces_alces/) | Sep–Oct | 20 / 30 | 231 | 1–2 | Annual |
| [Red fox](https://animaldiversity.org/accounts/Vulpes_vulpes/) | Jan–Feb | 10 / 10 | 51–53 | 3–7 | Annual |
| [Gray wolf](https://animaldiversity.org/accounts/Canis_lupus/) | Jan–Mar | 24 / 36 | 60–63 | 4–9 | One group by default, one seasonal breeding pair per group in the pack experiment |
| [Brown bear](https://animaldiversity.org/accounts/Ursus_arctos/) | May–Jul | 60 / 60 | 180–266 | 2–3 | 2–4 years between conception opportunities |
| Straight-tusked elephant, [African elephant proxy](https://animaldiversity.org/accounts/Loxodonta_africana/) | All year | 132 / 240 | 670 | 1 | 3–9 years between conception opportunities |

The extinct elephant's timing is an approximation. Bear gestation includes the delay before implantation, approximated by a winter birth window. Annual quotas apply to conceptions. Breeding requires compatible adults to meet. The model excludes parent–offspring and sibling pairings, checks condition and reduces opportunities as local population pressure rises. Newborns follow their mother and lose condition if orphaned. Food availability, nursing, senescence, predator diets and density are simplified. Species can disappear permanently. There is no immigration or automatic replacement.

## Current observations

See [paired runs and caveats](history.md) for the new geography and [the archival report](evolution/README.md) for the previous 5,000-year experiments. A new island starts with 15 people per camp, 248 land animals, 1,020 plant patches and 33 trout populations.

```sh
node run.mjs 25 331
node run.mjs 50 731
```

The optional third argument writes the full final snapshot. Annual species counts follow the table order. For each species, the number alive equals founders plus births minus hunting and other losses.
