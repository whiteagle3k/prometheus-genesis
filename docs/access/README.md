# Can they reach the food?

[Interactive report](index.html) · [3D viewer](../../Genesis.html) · [Annual censuses](census.ndjson) · [Forage snapshots](browse.ndjson) · [Years 26–50](continued.ndjson) · [Year 25](year25.json) · [Year 50](year50.json)

The new rules bring wolf travel and strike success closer to field observations. Wolves still disappear. At year 10 more people live on seven of the nine paired islands, while the median combined count of red deer and wild boar falls from 176 to 30. A good match to one daily rate can still lead to an implausible food web.

## Evidence and modelling choices

The studies below cover different environments, societies, recording intervals, species and hunting technologies. They provide comparisons for specific mechanisms. No single site represents the simulated island or a population living 75,000 years ago.

### Foragers

- [Pontzer et al. (2012)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040503) measured daily walking distances of 11.4 km for men and 5.8 km for women among the Hadza. Estimated walking accounted for 11.0% and 6.7% of daily energy use respectively. Dividing those fractions of 2,649 and 1,877 kcal by the reported mean masses (50.9 and 43.4 kg) and distances gives two approximate ratios near 0.50 kcal/kg/km. This is a population-level approximation from group means. [Wood et al.](https://www.nature.com/articles/s41562-020-01002-7) document substantial variation by age and sex.
- The previous cost on the standard island was about 18.6 kcal per grid step for a 60 kg adult before load and rain, over 110 kcal/km. The new marginal cost for the same adult is 30 kcal/km. We remove the measured walking allowance plus a provisional 35 kcal/day for task effort from the reference budget before adding explicit activity costs. Existing body, winter, pregnancy, rain and load adjustments remain. This is a budgeting hypothesis. Total expenditure does not necessarily increase linearly with daily distance in the field.
- [Batek mobility and patch returns](https://pubmed.ncbi.nlm.nih.gov/28265058/) motivate comparing returns over time including travel. Here an individual remembers up to eight visible patches for 24–96 hours depending on their spatial trait. Confidence declines with time. A return can reveal depletion or plant replacement. Only reaching a real resource allows collection. Memory limits and decay are assumptions.
- The new score estimates carried kcal minus walking cost, divided by hours for the approach, work and loaded return. The approach uses straight-line distance. The way back uses the cached count of traversable grid edges, a lower bound that includes ford detours. Actual motion still follows the terrain. Hunters compare a feasible first load, party support, tracks, handling time and prey danger. Recovery of a reported kill must fit its remaining lifetime. No change was made to the final human strike probability or the timing of animal reproduction.
- [Hawkes, O’Connell and Blurton Jones (2001)](https://content.csbs.utah.edu/~hawkes/Hawkesetal01CAhuntNucFams.pdf) report 71 large animals over 2,076 hunter-days in one Hadza sample. Counting strikes alone omits much of the work. [Walker et al. on Aché hunting](https://www.unm.edu/~robwal/achehunt.pdf) also distinguish searching, encounters and pursuit. In our experiment a hunting day requires an adult to have at least one hour with the hunt action. General exploration, some scouting, gathering, butchery and transport are excluded. This narrower denominator cannot reproduce an ethnographic hunter-day. The model's large-game column counts only deer and boar.

### Wolf packs

- [Theuerkauf et al. (2003)](https://ibs.bialowieza.pl/publications/1396.pdf) reported 0.92 km per hour across the day in Białowieża, about 22.1 km/day. [Jędrzejewski et al.](https://www.researchgate.net/publication/249542043_Daily_movements_and_territory_use_by_radio-collared_wolves_Canis_lupus_in_Bialowieza_Primeval_Forest_in_Poland) reported daily routes averaging 22.1 km for females and 27.6 km for males. The new active search step uses 2.8 km per hour before agility and a 20-cell cap. Followers have a 25% catch-up margin. The island uses about 0.166 km per map unit. The shorter-range detection rule scans 18 units for a potential target instead of 45 and retains a 13-unit final pursuit radius. Detection is still a simplified proximity cue.
- [Martin et al. (2018)](https://pubs.usgs.gov/publication/70249766) separate encounter frequency from success conditional on attack. [Mech et al. (2001)](https://pubs.usgs.gov/publication/1001772) observed 26% and 15% success across two different Yellowstone winters. The island probability is a scenario fit of 0.13 plus 0.035 per additional hunter up to four, with the existing solitary moose penalty. A failed strike gives a two-hour recovery interval. These are all-season, mixed-prey simulations. A field observation of a hunt can start earlier than a model strike.
- A pack can rest or patrol near a kill and return to its last known position. Other scavengers and spoilage still remove meat. The two patrol opportunities per five hours are an assumption. The [existing wolf energy ledger](../networks/README.md) retains its age- and season-dependent budget including ordinary activity. Speed alone creates no food or energy. A kilometre-specific wolf expenditure model remains open.
- [Białowieża kill rates](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) give about 0.486 ungulates per pack per day. Eight wolves at the reported local density of 15–18 wolves per 580 km² would correspond to about 281 km² using the midpoint. This motivated a sensitivity test. [Kauffman et al. (2007)](https://onlinelibrary.wiley.com/doi/abs/10.1111/J.1461-0248.2007.01059.X) show why terrain and prey refuge also matter. The current model uses path checks and territory boundaries. It does not infer a full map of predation risk from real terrain.

## Matched outcomes

All inhabited histories begin with 72 people in six camps. All islands start with two packs of four. One year contains 8,760 hourly steps. The same seed gives matched weather, geography and founder settings within the main comparison. Choices cause random streams to diverge. Nine islands per row, with population and prey reported as medians and deaths pooled cumulatively. These runs estimate scenario behaviour and have no statistical power to establish a universal effect.

| Year | Residents, earlier → new | Hunger deaths, earlier → new | Deer + boar, earlier → new | Islands with wolves, earlier → new |
|---:|---:|---:|---:|---:|
| 1 | 75 → 73 | 1 → 10 | 330 → 301 | 8 → 9 |
| 2 | 80 → 78 | 11 → 13 | 234 → 25 | 5 → 5 |
| 3 | 82 → 79 | 21 → 17 | 194 → 25 | 1 → 0 |
| 5 | 77 → 82 | 95 → 42 | 175 → 36 | 0 → 0 |
| 10 | 62 → 74 | 287 → 165 | 176 → 30 | 0 → 0 |

In year 1, wolves travelled 20.16 versus 3.02 km/day with people, and 22.85 versus 1.88 without people. On inhabited islands they killed prey on 2,704 of 14,518 strikes (18.6%) compared with 1,793 of 5,368 (33.4%). Their ungulate take rose from 0.311 to 0.406 per observed pack-day in the first year and reached 0.476 over the entire period they were present. Lifetime intake including pups averaged 3.02 kg per wolf-day. The median last day with wolves dropped from 866 to 743 with people and from 920 to 830 without people.

In the same first year people made 299 kills in 575 strikes versus 620 in 1,213. They spent 4,223 versus 9,178 adult hours in the hunt action. Deer and boar accounted for 261 versus 563 kills over 1,470 versus 3,005 active hunting days. Carriers delivered 45,902 versus 57,947 kg of meat including scavenging, before any overflow at camp. Kills, scavenged biomass and food reaching the hearth are separate measures.

Adult movement in the new model averaged 7.79 km/day in year 1. Men and women averaged 7.75 and 7.83 km/day, missing the difference in the Hadza comparison. Their modelled daily expenditure averaged 2,958 and 2,317 kcal at simulated body sizes. The pooled rate including children fell from 2,770 to 2,410 kcal per person-day. A smaller energy charge partly explains why food can last longer. The model still delivers a very plant-heavy diet. Through year 10, mean daily deliveries per person were about 2,969 plant kcal, 44 meat kcal and 55 fish kcal. Deliveries include food subsequently lost to spoilage.

The year 2 controls changed rules for people only (81 residents, one hunger death, 205 deer and boar) and wolves only (78 residents, 11 hunger deaths, 42 deer and boar). With both changes the corresponding figures were 78, 13 and 25. Thus much of the early prey decline is present with wolf changes alone. The comparison cannot separate each parameter within a set.

## A single 50-year history

On island 731 the resident population rose from 72 to 93 in year 15, fell to 45 in year 25 and reached 34 in year 50. The final eight children were under 15. The model recorded 122 births, 160 deaths including 78 attributed to hunger, eight distinct techniques and 686 teaching events. All 205 surviving deer and boar were boar. The previous [Connected camps history](../networks/README.md) had 29 residents, including 11 children, at year 50. Two possible trajectories of one seed cannot demonstrate long-term viability.

## Winter access and alternative habitats

The original 654.5 km² island scales productive habitat to about 65.5 km², with 294 deer and 315 boar. This is a multiplier on numbers and production. It does not delimit a polygon on the map. The larger habitats keep the same map, number of plant patches and summer browse cap per patch. They change the scale of herd stock, growth and dormant capacity. Local food bottlenecks can therefore worsen as stock increases.

Across three matched islands without people, 1,407 of 1,499 weaned deer and boar had a full browse unit within seven map units and a clear path on day 270. On day 360 only 240 of 988 did, despite 33,927 browse units remaining across the islands. This is a visibility snapshot at 08:00, eight hours after grazing, with several animals potentially counting the same food. Partial rations, alternative plant foods and the animal's location at the next grazing step also matter. The winter search variant sends animals towards visible food during the last eight hours before grazing, subject to ordinary movement, flight and other priorities. It increased the count to 272 of 1,089 on day 360. Median last wolf presence across nine islands was 818 days, compared with 830 without that change.

The wooded variant doubles the effective habitat and also includes the [earlier faster boar growth and browse search assumptions](../networks/README.md). In nine uninhabited histories the median last day with wolves was 1,514. The larger 281 km² sensitivity test kept these assumptions and increased the habitat multiplier again. It began with 2,616 deer and boar on each island. By day 365 on the three uninhabited islands, wolf kills accounted for 698 deer and boar and other losses for 9,478, including mortality among new offspring. The model does not decompose these other losses into causes. No variant retained wolves at year five. Habitat scaling alone failed to resolve the problem.

## Reading the files

- The [main runner](../../experiments/access.mjs) records positions after each tick. Distances are sums of straight segments between hourly fixes, excluding time below age 18 in people and age one in wolves. A pack-hour requires a living member at least one year old. The first such animal samples prey proximity. The UI ledger records the previous interval before movement, so census boundaries differ by one tick. Meat intake uses all wolf-hours, including pups.
- The [forage runner](../../experiments/browse.mjs) samples the same initial conditions without people on days 0, 15, …, 360 and 365. The sums of all reachable patches are never credited to an animal. Only the normal grazing and harvest routines remove resources.
- The [report builder](../../experiments/access-report.mjs) checks the 486 annual rows against weather from the previous study, matches control populations, prey, wolf counts and intake, and checks all 312 forage observations against year-end totals. The continued CLI run adds 25 more annual rows. The last 25 child counts and hunger deaths are reconstructed from the final birth and death records, with population totals checked against the CLI every year. The main and continuation files use different schemas.
- All stocks and individuals are finite. No outside arrivals, predator respawns or survival floors are used. Nine seeds are reused across conditions, so 78 histories do not represent 78 independent replicates. Three additional pilot seeds (29, 113, 913) informed the wolf movement check and are excluded from the comparison.

## Reproduction

Run from the project root. To rebuild with the checked-in data use `node experiments/access-report.mjs`. For a new run set OUT to an empty working directory. The scenarios are independent across processes. The following shell loop runs them sequentially.

```sh
set -eu
: "${OUT:?Set OUT to a working directory}"
mkdir -p "$OUT/final" "$OUT/browse"
for mode in control spatial range paths controlWild spatialWild winterPathsWild woodlandWild basin basinWild; do
  seeds="731 331 6908 19 41 83 157 307 601"
  case "$mode" in basin*) seeds="731 331 6908" ;; esac
  for seed in $seeds; do
    years=5
    case "$mode" in
      control|spatial|woodlandWild) years=10 ;;
      range|paths) years=2 ;;
    esac
    save=""
    if [ "$mode-$seed" = spatial-731 ]; then
      years=25
      save="$OUT/year25.json"
    fi
    node experiments/access.mjs "$mode" "$seed" "$years" "$save" > "$OUT/final/$mode-$seed.ndjson"
  done
done
for mode in spatial winterPaths woodland basin; do
  for seed in 731 331 6908; do
    node experiments/browse.mjs "$mode" "$seed" > "$OUT/browse/$mode-$seed"
  done
done
node run.mjs 50 731 "$OUT/year50.json" spatial "$OUT/year25.json" > "$OUT/continued.ndjson"
node experiments/access-report.mjs "$OUT"
node --test tests/access.test.mjs
node tests/access.mjs
```
