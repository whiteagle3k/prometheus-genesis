# How small is too small?

[Interactive comparisons](index.html) · [3D viewer](../../Genesis.html) · [Annual model](isolates.ndjson) · [Island censuses](islands.ndjson) · [Pack diaries](last-packs.ndjson) · [Year 50 checkpoint](year50.json)

The chance of meeting an unrelated partner matters even when nobody arrives from outside. A network of camps can keep producing children for generations in the demographic projection. On the hourly islands, making those connections also costs time and food. In this experiment more children had parents born in different camps, yet the population still declined.

## What the evidence can tell us

- [White (2017)](https://jasss.soc.surrey.ac.uk/20/4/9.html) simulated demographic shocks over 400 years. A stable population around 150 was relatively robust under many of his assumptions. Smaller populations could persist under permissive marriage rules. Equilibrium size, number of founders, effective genetic size and residents of one camp measure different things.
- [Bradshaw et al. (2019)](https://digital.library.adelaide.edu.au/items/42555adf-bd39-44bf-90bf-df4ed8784ca8) estimated about 1,300–1,550 founders for the colonisation of Sahul under their quasi-extinction criterion. That is a different geography, risk criterion and arrival process. Neither study supplies a universal threshold for an island.
- [Hill et al. (2011)](https://pubmed.ncbi.nlm.nih.gov/21393537/) compared residential groups in 32 foraging societies. Both sexes could move and many co-residents were unrelated. [Sikora et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/28982795/) found evidence consistent with wider mating networks at Sunghir about 34,000 years ago. Both motivate links among camps. Neither establishes the frequency of visits, movement rules or family structure 75,000 years ago.

## Annual experiment with no immigration

Each of 36 settings uses the same 100 starting seed values. A seed fixes initial conditions within a founder count. Random paths diverge with decisions. The following counts are populations with at least one survivor at year 400. Each triple gives access to another camp with probability 0, 0.5 or 1 per eligible birth draw. A visit can fail to yield a partner.

| Founders | Camps | Lower birth ceiling (0.50) | Higher ceiling (0.65) |
|---:|---:|---:|---:|
| 24 | 2 | 0 / 0 / 0 | 0 / 0 / 0 |
| 48 | 4 | 0 / 4 / 33 | 1 / 31 / 72 |
| 72 | 6 | 2 / 23 / 73 | 6 / 82 / 98 |
| 108 | 9 | 5 / 46 / 97 | 11 / 95 / 100 |
| 150 | 12 | 5 / 77 / 99 | 20 / 99 / 100 |
| 216 | 18 | 8 / 90 / 100 | 21 / 99 / 100 |

A surviving elder counts as presence. The second measure requires a child under 15. With 72 founders and the higher birth ceiling, the counts with children were 100 / 100 / 100 after 50 years, 38 / 100 / 100 after 100, 7 / 97 / 100 after 200 and 6 / 78 / 96 after 400. All 300 populations still had someone alive at year 100. At 400 years the lower ceiling yields 2 / 21 / 65 with children. At 100 trials, even 100 successes leaves uncertainty about rare failures.

[Projection code](../../experiments/isolation.mjs) draws ages from survivorship under the [Gurven and Kaplan Hadza fit, table 2](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/GurvenKaplan2007pdr.pdf#page=7), sexes independently with equal probability and 12–13 people per camp. Founders are assumed unrelated. Each year uses the corresponding age-specific all-cause mortality. After survival and ageing, the birth draw for eligible women aged 18–39 uses `ceiling / (1 + 0.9 × (living / founders)^4)`. Births are at least three years apart. Each man aged 18–53 can father at most one birth per year. The local camp and, if drawn, one random other camp including empty sites are searched in random order. The child belongs to either parent's camp with equal probability. Two people cannot match if their pedigrees through grandparents overlap, including deceased relatives.

These rules are sensitivity assumptions. The birth ceiling is a scenario parameter, not a measured annual fertility rate. The model omits travel, persistent unions, terrain, food, explicit disease shocks, immigration and genetic effects on fitness. One neutral marker illustrates drift. A checkpoint records living people, children under 15, births, births across home camps and distinct marker variants, in that order. This is an independent experiment inspired by the demographic question in White.

## Hourly islands

Nine seeds per scenario, 81 histories, 670 island-years, 8,760 hours per year. Year-end weather checksums match the [earlier seasonal study](../seasons/README.md). Behavioural draws diverge. Populations are medians with ranges across islands. Birth and death counts pool events across nine islands and repeat cumulatively at later dates.

| Rules | Year | Residents | Births with parents born in different camps / births | Hunger deaths / deaths |
|---|---:|---:|---:|---:|
| Spontaneous contacts | 5 | 77 (66–89) | 50 / 262 | 54 / 187 |
| Connected camps | 5 | 77 (61–91) | 69 / 265 | 95 / 225 |
| Spontaneous contacts | 10 | 67 (43–90) | 128 / 413 | 258 / 470 |
| Connected camps | 10 | 62 (42–78) | 174 / 409 | 287 / 489 |

Each inhabited island starts with six camps of 12. The control (`packs` in the experiment script) shares the updated food and wolf rules, retains incidental moves and uses earlier kin restrictions. Connected camps (`linked`) also checks kin through grandparents and reinforces reciprocal bonds during meetings. These changes are tested together. The comparison cannot isolate a causal cost of a trip.

Adults of either sex may learn another hearth's location on a visit to its vicinity. A camp can send a healthy adult with food and water to a remembered site. Sites can move. A weekly decision, 28-day camp cooldown, 90-day individual cooldown, 72-hour travel limit and roughly 18-hour stay are model choices. A traveller can turn back, meet a partner or change residence. Of 2,668 departures through year 10, 138 led to a recorded move to the intended camp. Birthplace is permanent and separate from residence. A mixed birthplace pair need not represent a new visit or a genetically distant pair.

Island 731 alone continued to years 25 and 50. Residents went from 72 to 94 in year 3, 69 in year 5, 60 in year 10, 47 in year 25 and 29 in year 50. At the end 11 were children, 71 of 103 births had parents born in different camps and 91 of 146 deaths were assigned to hunger. One possible pair lived in the same camp and 15 lived apart. These are age and pedigree combinations without checks for contact, health or willingness. The 400-year projection above does not continue this history.

## Why did the wolves disappear?

Eight wolves start on each island. One surviving wolf counts as presence even if breeding is impossible. No new animals enter after extinction.

| Scenario | People | Change relative to baseline | Islands with wolves at year 5 | At year 10 |
|---|---|---|---:|---:|
| packs | Yes | Spontaneous contacts | 0/9 | 0/9 |
| linked | Yes | Connected camps | 0/9 | 0/9 |
| valley | Yes | Connected camps and wooded valleys | 0/9 | — |
| wild | No | Baseline | 0/9 | — |
| reserve | No | Double productive habitat | 1/9 | — |
| graze | No | Herbivores search for forage after a shortfall | 0/9 | — |
| valleys | No | Both habitat and forage search | 3/9 | 0/9 |
| growthWild | No | Both plus faster boar growth | 6/9 | 0/9 |
| priorityWild | No | Also prioritise hungry adults | 5/9 | 0/9 |

A dash means the scenario ended at year 5. Wooded valleys double starting ungulate herds and the scale of seasonal browse production and dormant storage. They test an entire productivity scenario. The two final rows are research variants. [Konjević et al.](https://hrcak.srce.hr/en/clanak/63749) measured 73 harvested wild boar in Croatia. We use their age classes as approximate growth knots. These data describe a modern sample with hunting selection. [Gable et al.](https://www.nature.com/articles/s42003-023-05419-4) observed flexible provisioning with prey availability. The 60% condition threshold in the last row is an experiment.

### Energy and behaviour

- [Bryce et al.](https://link.springer.com/article/10.1186/s40317-021-00272-w) estimated mean expenditure of 21.8 MJ/day in five male wolves in Denali. The [existing conversion](../field-data/README.md) gives 5,210 kcal/day and 1,540 kcal/kg of meat, about 3.38 kg/day before age, size and seasonal variation. [Fasting and refeeding in captive wolves](https://pubs.usgs.gov/publication/5223831) motivates reserves across days. It does not determine an exact fatal fasting duration.
- The hourly ledger starts adults with about 14 reference days and pups with five, scaled by body size. Each newborn receives initial reserves as an explicit input. Gestation and milk conversion losses are simplified. Food intake is limited to about 7 kg per reference wolf per day and two days above normal stores. A nearby provider pays for nursing. Other adults can help from day 28. Milk is an internal transfer. Death removes residual reserves. The ledger checks initial plus intake against expenditure, removal and remaining stores.
- Hungry wolves can search beyond the territory centre and stay near large kills. A kill creates finite portions which other animals can take. Wolves can scavenge natural deaths. Attacking a person grants no calories. People with nearby recoverable meat are less likely to start a new hunt.
- [Jędrzejewski et al.](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) estimated about 0.51 prey killed per pack-day in Białowieża. Prey size matters. A dying group's final fortnight, which may include solitary animals, cannot be compared directly to a population-wide field average.

### The final fortnight

[Read the last-pack logs](last-packs.ndjson). Use the 18 rows flagged `last`. Other rows cover earlier pack disappearances, including regrouping. We reran nine islands per setting until the final wolf disappeared, checking total kilograms against the annual ledgers. Per-island medians use the last 14 daily records. The final day can be partial.

| Last pack | Baseline without people | Richer habitat, forage search and faster boar growth |
|---|---:|---:|
| Median extinction day | 920 | 2,064 |
| Median kg eaten per wolf-day | 0.92 | 1.38 |
| Median days with no intake | 10 | 7 |
| Median deer and boar left on final morning | 110 | 347 |
| Hours with potential deer or boar in range / sampled hours | 1,753 / 2,805 | 2,435 / 2,674 |
| Of those hours, at least one inside the usual territorial radius | 1,610 | 2,287 |
| Successful kills / attempts, all prey | 54 / 154 | 95 / 252 |

Each day starts at 08:00. We count deer and boar within 13 map units of the first adult or another member if no adult remains. Six of nine baseline groups had none nearby on their last morning. Hourly sampling instead uses the first wolf at least one year old in each pack. It looks for deer or boar within 45 units outside their evasion period and checks distance from the territory centre. This is potential search range. It ignores obstacles, the identity of the actual leader and prey mass. A hungry pack can ignore the usual territorial radius. The sampled count cannot establish how many hunts the boundary prevented.

Intake sums hourly meal increments divided by the sum of daily pack sizes including pups. Kills include small prey. Intake can also include scavenged meat. High encounter rates can coexist with too little food. Among 160 wolf deaths in the nine baseline islands without people, 107 were coded as starvation, 37 as early pup losses and 16 as orphan losses. The remaining uncertainty is how much accessible prey biomass packs can recover between kills and how quickly young prey replenish that biomass. These runs show a continuing deficit. They do not establish that real island wolves would disappear this quickly.

## Reproduction

Run from the project root using Node. The interactive report is self-contained. Rebuilding it from the included data checks paired annual weather, population identities, pack intake and death ledgers, terminal pack records and projection group sizes.

```sh
node experiments/network-report.mjs
node --test tests/networks.test.mjs
node tests/networks.mjs
```

For a fresh experiment, set OUT to an empty working directory. Each island writes annual rows and its latest checkpoint. The final argument can hold an earlier checkpoint for resuming the same seed and scenario. In this experiment script `packs` denotes the matched control. The historical preset of the same name in run.mjs is separate.

```sh
set -eu
: "${OUT:?Set OUT to an empty working directory}"
mkdir -p "$OUT"
node experiments/isolation.mjs 100 > docs/networks/isolates.ndjson
for mode in linked packs valley wild reserve graze valleys growthWild priorityWild; do
  for seed in 731 331 6908 19 41 83 157 307 601; do
    years=5
    case "$mode" in linked|packs|valleys|growthWild|priorityWild) years=10 ;; esac
    if [ "$mode-$seed" = linked-731 ]; then years=50; fi
    node experiments/networks.mjs "$mode" "$seed" "$years" "$OUT/$mode-$seed.json" > "$OUT/$mode-$seed.ndjson"
    case "$mode" in wild|growthWild)
      node experiments/last-pack.mjs "$mode" "$seed" > "$OUT/trace-$mode-$seed"
    esac
  done
done
LC_ALL=C
cat "$OUT"/trace-* > docs/networks/last-packs.ndjson
cp "$OUT"/linked-731.json docs/networks/year50.json
node experiments/network-report.mjs "$OUT"
```
