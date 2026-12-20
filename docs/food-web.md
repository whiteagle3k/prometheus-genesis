# Where did the wolves go?

[Follow-up study of food energy, territories and camp diets](calories/README.md) · [Interactive 5,000-year record](calories/index.html)

[Watch a migration](../Wildlife.html) · [Compare the histories](food-web.html) · [Annual counts](food-web.ndjson) · [Earlier pack study](wolves.md)

On island 731 a wolf pack starts chasing a mountain hare at hour 70. The pack changes targets and the hare escapes at hour 74. Rewind to hour 56 for deer moving uphill. There is no scripted rescue if the herd or pack disappears.

## What changed in 25 years?

Each row summarizes the same nine seeds. The wolf column counts islands with at least one living wolf at year 25. An individual survivor may have no mate. Time to loss is measured at the first daily census with zero wolves. Surviving populations are right-censored at year 25. Species richness is the median number of land animal species still present out of ten.

| Initial people | Model | Wolves present | Median years to wolf loss | Species richness |
|---:|---|---:|---:|---:|
| 0 | Original packs | 0/9 | 15.8 | 6 |
| 0 | Food web, resident deer | 7/9 | Beyond observation | 8 |
| 0 | Food web, migrating deer | 7/9 | Beyond observation | 8 |
| 72 | Original packs | 0/9 | 7.9 | 7 |
| 72 | Food web, resident deer | 1/9 | 16.1 | 7 |
| 72 | Food web, migrating deer | 1/9 | 13.8 | 7 |
| 72 | Migrating deer, direct wolf encounters off | 2/9 | 20.6 | 6 |

The new food web changes several mechanisms together. Both versions kept more wolves on uninhabited islands than the baseline. Migration alone produced the same number of islands with wolves as residence, but the survivors differed. With people, only island 157 retained wolves in the resident model and only 601 in the migration model. Red deer persisted on seven inhabited migration islands and foxes on three. Wolf persistence alone is a poor measure of ecosystem health.

**The contact experiment.** Turning off direct wolf responses to humans and fires extended observed wolf persistence on seven seeds, shortened it on one and left one censored in both runs. Human hunting, scavenging and bear encounters continued. This intervention also changes retreats, attacks, time spent foraging and later random draws. It cannot isolate fear of fire or a single cause of death. A useful next test would record hours lost to avoidance, accessible prey biomass near each pack, food shortfalls and unrelated breeding pairs together.

## What reached the camps?

These are percentages of pooled **delivered portions** across nine histories. A delivery is the quantity retained when a worker unloads. The model also tracks food spoiled or wasted. Portions do not establish dietary energy, nutrients or food consumed.

| Rules | Plants | Meat | Fish | Meat in years 21–25 | Camp days with severe hunger |
|---|---:|---:|---:|---:|---:|
| Original packs | 93.99% | 1.98% | 4.03% | 0.84% | 1.90% |
| Resident deer | 89.90% | 5.39% | 4.71% | 2.96% | 2.77% |
| Migrating deer | 90.24% | 4.87% | 4.88% | 2.66% | 3.06% |
| Direct wolf encounters off | 91.07% | 4.38% | 4.56% | 2.30% | 2.78% |

A severe day means at least one resident had hunger above 95 at a daily check in an occupied camp. Independent rounding can shift totals by 0.01 percentage points. The last five years use differences between cumulative counts at years 25 and 20. The plant-heavy food supply persists. This shorter, matched baseline differs from previous multi-millennial runs.

In the migration runs with people, human hunters killed 3,408 animals and wolves killed 2,797. People took 1,444 portions from wolf kills and wolves took 540 from human kills. These quantities are recorded at the carcass. Camp deliveries include meat from other sources. Of 5,301 individual seasonal departures, 5,276 reached the destination during observation. A missing arrival can mean death or interruption.

## Ecology and evidence

- **Partial migration.** [Tracking of 141 red deer in seven Norwegian regions](https://nsojournals.onlinelibrary.wiley.com/doi/abs/10.1111/j.1600-0706.2011.19439.x) found substantial variation in migration frequency, from 38% to 100%. Here groups of four founders have a 65% chance to look for an accessible higher summer range 21–52 map units away. Some fail to find one. The two travel windows start 2 and 32 days into a 48-day year beginning in March. Nursing calves follow their mothers and retain the route. Tropical worlds omit this elevation cycle. No immigration replaces lost herds.
- **Prey value and pursuit.** [Iberian wolf diet research](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/07-096) distinguishes juvenile and adult prey in biomass estimates. [Białowieża field observations](https://ibs.bialowieza.pl/publications/1356.pdf#page=5) recorded red deer and wild boar much more often than hares among wolf kills. Wolves here rank accessible prey by edible portions, travel and danger, with diminishing returns for large kills. A pursued, independent animal can detect a visible hunter and flee before contact. A missed rush also gives prey a temporary escape window.
- **Finite resources.** Foliage on each plant patch starts at 3.5 units and caps at 7. Growth depends on season, weather, local growth traits and annual harvest conditions. Animals first graze locally and may consume shared edible stores if short. Summer berries and autumn fruit have separate renewal curves. Underground foods retain the local growth schedule. Island-wide foliage fullness raises the breeding density scale for deer, boar, ibex and moose by up to 80% and hares by up to 30%. This sensitivity assumption can itself explain part of the change in wolf survival.
- **Limits.** The [Yukon winter study](https://yukon.ca/sites/default/files/env/southern_lakes_wolf_program_-_diet_composition_and_kill_rates_2023.pdf#page=3) reports both prey taken and biomass per wolf per day. Here adult red deer, boar, hare, bison, ibex, moose and elephant yield 48, 36, 2, 135, 23, 100 and 320 scenario portions before inherited size adjustment. Young animals scale linearly from 12% of the adult amount to full yield at reproductive maturity. These numbers, movement dates, detection rates and growth curves are hypotheses. Model days compress time and there is no validated conversion to kilograms or calories. Modern field observations guide mechanisms. They cannot establish a Pleistocene island diet or a long-term equilibrium.

## Reproduce the comparison

All runs start from the same standard terrain, climate stream and animal founders for a given seed. All enable demography, specialization, inventions and wolf packs. Empty-island controls remove the people and empty their camps immediately after initialization. The first three seeds (731, 331 and 6908) informed development. The six remaining seeds (19, 41, 83, 157, 307 and 601) also appeared in earlier work. These are exploratory paired simulations, with no independent historical validation. The extra contact control was added after the initial contrast.

Run from the repository root with Node 20.19.5. Set WORK to a temporary directory. The first six batches can run in parallel. Each command writes annual records to standard output and completed seeds to standard error.

```sh
for rules in packs resident seasonal
do
  for people in 0 72
  do
    node experiments/food-web.mjs "$rules" "$people" 25 > "$WORK/$rules$people.ndjson"
  done
done
node experiments/food-web.mjs indirect 72 25 > "$WORK/indirect72.ndjson"
cat "$WORK/packs0.ndjson" "$WORK/packs72.ndjson" "$WORK/resident0.ndjson" "$WORK/resident72.ndjson" \
    "$WORK/seasonal0.ndjson" "$WORK/seasonal72.ndjson" "$WORK/indirect72.ndjson" > "$WORK/comparison.ndjson"
cmp "$WORK/comparison.ndjson" docs/food-web.ndjson
node experiments/food-report.mjs
```

The runner checks population accounting and the carcass balance for each source at each anniversary. The report builder checks all 1,638 records including year zero, equal climate generator states, absence of spontaneous returns after extinction, and cumulative fields. The count array follows [species order](../src/species.js). The extinct field stores elapsed hours or null. The 25-year horizon is too short to establish sustainability.
