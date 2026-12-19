# Wildlife, scarcity and encounters

[Open Genesis](../Genesis.html) · [Field guide](../README.md)

## Watch an encounter

To keep your current island, save it in a manual slot first. In **World snapshots → New island**, choose **Seed 331** and confirm. Open **Chronicle → Encounters**, enable **Pause on intergroup attack**, and run at **1000×**. In the reference run the first stop is Year 7, Day 7 at 05:00. Ruta confronts Arto, who is attempting a raid. Click the other participant to switch perspectives. Check **Memory** for anger, fear, recent harm and signals.

![Following Ruta during a confrontation](clash.jpg)

A raid and a fight are separate events. Scouts expend camp supplies on the journey. Only someone who has seen the other camp can set out to take food from it, and they must reach the stores and spend time there. A successful raid transfers up to five portions into the visitor's pack. Delivery still requires a return trip. A resident may instead share a portion with a hungry or thirsty visitor.

Competition, hunger, perceived threat and remembered harm can lead to aggression. Strength, fear, empathy, kinship and bonds affect the outcome. A fight costs energy and can leave an injury, resentment or death. The injured person can retreat. Resentment fades over one model year. Adults can also clash with members of their own camp. The same rules apply to both groups. The weights, thresholds and time scales are experimental. Individual raids are possible. There is no organized warfare or scheduled attack.

The **Contacts** counter includes repeated encounters. The last 80 notable encounters have their own history. **Attacks** records the initiator even if the other person wins. **Withdrawals** counts voluntary disengagement before a fight. Injuries under **Risks** include both human and environmental causes.

## Resource accounting

**Wildlife** shows living individuals, young, pregnancies, parents and losses. **Resources** shows current stocks. **Risks** tracks the cost of obtaining supplies.

![Following an elephant and inspecting its breeding cycle](elephant.jpg)

- A resource has a persistent ID, position, capacity and stock. Withdrawals cannot exceed whole units on hand. Springs, fallen wood, mineral deposits and carcasses each have their own supply rules. Runoff, rain and seasons affect replenishment. Fuel is consumed when tending a fire. Minerals recharge in sunlight but eventually wear out.
- Living resources add ancestry and inherited traits. A grove can be depleted and must recover. A nearby plant can invest fruit in a seedling that takes half a model year to mature. Animal size, agility and stamina combine parental traits with bounded variation.
- A hunt needs a sustained stalk by people near the same prey. Moose require two hunters, bison three and elephants five. These thresholds, yields and risks are scenario parameters. A failed strike can wound a hunter. Meat remains in the field until cut and carried. It spoils sooner in summer. The [Mainz report on Neanderthal elephant hunting](https://press.uni-mainz.de/hunting-of-straight-tusked-elephants-was-widespread-among-neanderthals-125-000-years-ago/) concerns a different time and place and does not determine the party size in this simulation.
- Older saves are upgraded once. Original animals receive demographic traits, and bears and elephants are introduced. New counters start at migration. Start a fresh seed to compare with the observations below.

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
| [Gray wolf](https://animaldiversity.org/accounts/Canis_lupus/) | Jan–Mar | 24 / 36 | 60–63 | 4–9 | One modeled pack |
| [Brown bear](https://animaldiversity.org/accounts/Ursus_arctos/) | May–Jul | 60 / 60 | 180–266 | 2–3 | 2–4 years between conception opportunities |
| Straight-tusked elephant, [African elephant proxy](https://animaldiversity.org/accounts/Loxodonta_africana/) | All year | 132 / 240 | 670 | 1 | 3–9 years between conception opportunities |

The extinct elephant's timing is an approximation. Bear gestation includes the delay before implantation, approximated by a winter birth window. Annual quotas apply to conceptions. Breeding requires compatible adults to meet. The model excludes parent–offspring and sibling pairings, checks condition and reduces opportunities as local population pressure rises. Newborns follow their mother and lose condition if orphaned. Food availability, nursing, senescence, predator diets and density are simplified. Species can disappear permanently. There is no immigration or automatic replacement.

## Two observations

These are deterministic examples from Node.js 20. Both use the same terrain and rules. Each starts with 15 people per camp, 156 animals and 580 plant patches.

| Seed | Years elapsed | Living sapiens / Neanderthals | Contacts | Gifts | Internal attacks | Intergroup attacks | Successful raids |
|---|---:|---|---:|---:|---:|---:|---:|
| 731 | 25 | 0 / 28 | 148 | 1 | 4 | 0 | 0 |
| 331 | 25 | 25 / 23 | 528 | 10 | 1 | 4 | 2 |

In seed 331, Mira received food from Mali and later took five portions during a raid. Two successful raids removed ten portions altogether. In seed 731, one camp disappeared without a recorded intergroup attack. After 50 years in that run, 185 animals survived. Alpine ibex, wolves and bears were locally extinct. Of 102 hunting attempts, 54 succeeded. The sole elephant kill contrasts with 15 ibex kills. No inference about historical conflict rates, population sizes or species differences follows from these two runs.

```sh
node run.mjs 25 331
node run.mjs 50 731
```

The optional third argument writes the full final snapshot. Annual species counts follow the table order. For each species, the number alive equals founders plus births minus hunting and other losses.
