# Wolf territories and prey

[Open the interactive census](index.html) · [Annual observations](census.ndjson) · [Monthly positions](island.json) · [Island 731 after 25 years](year25.json)

## Finding

Boar rebounded while deer remained scarce on inhabited islands. All nine main islands, nine further inhabited islands and nine uninhabited islands lost their wolves by year five. The four changes reproduce the direction of seasonal diet switching in one temperate field study. They still fail to demonstrate persistent predator–prey coexistence.

The starting island holds 294 red deer, 315 wild boar, other wildlife and eight wolves. Six camps of 12 people share it in the inhabited runs. Each year consists of 8,760 hourly steps, starting in March. Climate seeds match within each comparison. Changing behaviour changes subsequent random draws, so matched seeds cannot isolate all stochastic effects. No restocking, imported calories, predator survival floor or reproductive subsidy was applied.

| Main islands | People | Deer | Boar | Combined | Earlier combined | Islands with wolves | Islands with adult pairs |
|---|---:|---:|---:|---:|---:|---:|---:|
| Year 1 |75|125|227|369|378|9|9|
| Year 2 |80|39|148|204|224|6|5|
| Year 3 |83|19|153|163|154|1|1|
| Year 5 |80|18|255|304|178|0|0|
| Year 10 |74|14|316|351|181|0|0|

Population columns are separate medians across nine seeds. Combined here means deer and boar counted together on each island before taking the median. Other ungulates can also be eaten. An adult pair requires mutual partner IDs, different sexes, reproductive age, the same pack and no close kinship detected by the model. A pair does not guarantee a litter.

- At year five, seven of nine main islands had more deer plus boar than their matched controls. The median within-island change was +81. On the second set of nine, all nine gained, with a median change of +201 and group medians of 181 earlier and 317 now.
- Median last wolf day fell from 947 to 763 in the main group and from 905 to 834 in the second group. Across the main group, five islands lost wolves earlier, three later and one on the same day. Median last day with a pair was 760, previously 882. In the second set, one earlier island still had wolves at five years, so its last observation is censored at day 1,825. Of 86 pups born across the new main runs, 11 reached a year of age. The earlier totals were 130 and 31. The new runs recorded 101 starvation deaths among wolves of all ages.
- Without people, median last wolf day was 964. Deer and boar recovered from 190 combined at year three to 464 at year ten and 578 at year 25. The year-25 medians by species were 144 deer and 442 boar. Human competition alone cannot explain this model's early wolf losses. Recovery after wolf extinction is a different test from coexistence.
- The interactive map independently replays the first five years of seed 731. A snapshot is taken at 08:00 on the first of each month. Symbols can overlap. The monthly sightings bracket losses only approximately. In the hourly records the last adult pair survived through day 832 and the last wolf through day 947. Year 25 with people is a single case. It ended with 62 people, 279 boar and no deer, hares or wolves. The cumulative death count attributed to hunger was 45.

## Field observations and model decisions

The studies describe populations in different contemporary habitats. Their measurements guide selected scales and directions. These runs are exploratory simulations of a closed island. They cannot validate Palaeolithic population history.

### 1. Territory

[Jędrzejewski and colleagues, Białowieża](https://nsojournals.onlinelibrary.wiley.com/doi/abs/10.1111/j.0906-7590.2007.04826.x) reported annual wolf ranges averaging 201 km² (116–310) and cores averaging 35 km². More frequent encounters with prey were associated with smaller ranges. We use these values to set a soft search radius around a centre that shifts with successful kills. Rival scent, coastlines and hunger affect actual movements. A circular search area cannot be equated to an annual telemetry polygon.

Each day, 15% of the new encounter index comes from (large targets found + 1) / (searches + 2). The rest comes from the previous estimate. Values below 0.5 expand the search budget from 201 toward 310 km², higher values contract it toward 116. Fed patrols use the 35 km² core. These response rates are assumptions. The observed mean budget across main pack-days through year five was 181 km², starting at 174.6 in the first year. Measure actual paths and low-density hunting returns before inferring that the range adjustment is sufficient.

### 2. Temporary separation and family loss

[Monthly associations in Minnesota](https://digitalcommons.unl.edu/usgsnpwrc/349/) and [group formation in Yellowstone](https://www.sciencedirect.com/science/article/pii/S0003347225002969) motivate flexible travel groups. An eligible unpaired wolf aged at least one can hunt independently in a family of at least three yearlings or older animals. It uses its own target, feeding site and handling time. A return requires walking back. The daily departure probabilities of 0.55 and 0.12, hunger increment of 0.18 and trip lengths of 16 and 8 hours are scenarios for May–September and October–April. The main group recorded 3,488 departures and 3,486 confirmed returns by year five. Death or an interrupted trip can prevent a recorded return.

[Borg et al., Denali](https://pubmed.ncbi.nlm.nih.gov/25041127/) found breeder loss preceded 77% of 53 pack dissolutions. That statistic does not give the chance that losing a breeder will dissolve a pack. After seven days without a previously established pair, up to three independent survivors can join a nearby paired family if all are in contact and meet eligibility checks. Established dispersal and new pair formation still operate. We observed one such merger without people and none on the nine main islands. The rate remains poorly constrained.

### 3. Seasonal diet

[The Białowieża study of 144 scats](https://pubmed.ncbi.nlm.nih.gov/28312267/) estimated that boar contributed 22% of biomass in May–September and 8% in October–April. Corresponding deer shares were 77% and 91%. [A second study of prey selection](https://ibs.bialowieza.pl/publications/1300.pdf) describes the role of availability. The island uses the fourth root of the seasonal boar-to-deer odds ratio as a warm-season boar weight and its reciprocal in the cold season. Hunger and season also modify how far a wolf will pursue a hare. Actual consumption depends on local encounters, net return, captures and scavenging.

In year one, boar accounted for 34.7% and 26.7% of edible mass consumed, respectively. Earlier rules produced 25.4% and 29.5%. The seasonal direction improved, but the absolute shares remain high. Scat-based biomass estimates and direct edible mass records differ, as do the prey communities. The report pools kilograms through the selected year. Seasons are fixed to northern temperate months even on other maps.

### 4. Local recovery

[Truvé and Lemel in Sweden](https://nsojournals.onlinelibrary.wiley.com/doi/abs/10.2981/wlb.2003.056) inform boar dispersal ages (9 and 13 months for females and males) and distance scales (4.5 and 16.6 km). [Loe and colleagues in Norway](https://pmc.ncbi.nlm.nih.gov/articles/PMC2686653/) inform red deer distances (6 and 21 km). These field values guide initial search distances. Simulated animals can stop short or keep searching. Deer become eligible at 18 months. One-time departure probabilities for females and males are 0.35 and 0.75 for boar, 0.12 and 0.55 for deer. Locally born animals can establish a new home within a 14-day search if food is available, fewer than eight neighbours are nearby and they are at least 1 km from their starting point. Seasonal migration remains distinct.

[Long-term monitoring on Rum](https://www.research.ed.ac.uk/en/publications/the-demographic-consequences-of-releasing-a-population-of-red-dee/) showed prolonged spatial and demographic changes after culling ended. We track vacancies, returns and later births separately. A previously occupied 4 × 4 km cell needs two consecutive empty monthly censuses to become vacant and two occupied ones for a return. A later birth in that cell counts once per return episode. The parent need not be the returning animal. Repeated seasonal use can therefore contribute. By year five the main islands recorded 59 deer and 1,464 boar settling away from their natal ranges. Of 724 deer returns and 805 boar returns, 129 and 176 respectively were followed by a local birth.

## Sensitivity at three years

| Rules on the nine main islands | Median last wolf day through day 1,095 | Islands with a pair | Median combined prey |
|---|---:|---:|---:|
| All four |763|1|163|
| Earlier hunger-based patrol |903|1|156|
| No solo trips or remnant mergers |890|0|273|
| Earlier diet scores and hare reach |866|1|173|
| No natal dispersal |850|0|142|

These are small, descriptive comparisons with right censoring at year three. None establishes a unique cause of the collapse. The next checks should compare energy intake by pack and age during the prey trough, actual territory use, and survival after breeder loss. In particular, a rebound dominated by boar says little about red deer recovery.

## Reproduction

Run from the repository root with Node 20.19.5. Rebuild the interactive page and verify the saved observations with `node experiments/wildlands-report.mjs`. For a full rerun, set `out` to an empty working directory and execute the following commands. The last steps replace the published data locally.

```bash
set -eu
: "${out:?Set out to an empty working directory}"
mkdir -p "$out"/{control,main,wild,variants,validation}
for seed in 731 331 6908 19 41 83 157 307 601; do
  node experiments/wildlands.mjs herds "$seed" 5 > "$out/control/herds-$seed.ndjson"
  if [ "$seed" = 731 ]; then
    node experiments/wildlands.mjs wildlands 731 25 "$out/year25.json" > "$out/main/wildlands-731.ndjson"
  else
    node experiments/wildlands.mjs wildlands "$seed" 10 > "$out/main/wildlands-$seed.ndjson"
  fi
  node experiments/wildlands.mjs wildlandsWild "$seed" 25 > "$out/wild/wildlandsWild-$seed.ndjson"
  for mode in fixedTerritory stablePacks fixedDiet siteFaithful; do
    node experiments/wildlands.mjs "$mode" "$seed" 3 > "$out/variants/$mode-$seed.ndjson"
  done
done
for seed in {91001..91009}; do
  node experiments/wildlands.mjs wildlands "$seed" 5 > "$out/validation/wildlands-$seed.ndjson"
done
node experiments/wildlands-map.mjs "$out/island.json"
cp "$out"/{island,year25}.json docs/wildlands/
node experiments/wildlands-report.mjs "$out"
```

The 528 annual records represent 72 trajectories, including 45 control observations, 105 main observations, 225 without people, 108 sensitivity observations and 45 additional observations. Comparisons beyond the repeated controls use [earlier census data](../herds/census.ndjson) and [the second set](../herds/validation.ndjson). The runner checks population accounting, energy, reserves and carcasses each year. Diet and event counts accumulate from the start. Pair proximity hours reset each year. The report builder checks matched weather, control counts, the final save and five annual map snapshots.
