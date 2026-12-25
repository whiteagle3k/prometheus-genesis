# Why did this camp go hungry?

[Interactive casebook](index.html) · [Individual losses](losses.csv) · [Daily histories](days.csv) · [Last wolves](last-wolves.csv) · [Yearly census](annual.csv) · [Endpoints](endpoints.csv) · [Summaries](summary.csv) · [Paired contrasts](paired.csv)

## Findings at ten years

**Keep V experimental.** Across twelve inhabited islands, V recorded 37 fewer hunger deaths. Winter accounted for 38 fewer and the rest of the year for one more. The hunger rate fell on nine islands and rose on three. The mean paired change was −0.54 deaths per 100 person-years, with a descriptive 95% bootstrap interval of −1.34 to +0.19. The mean final population change was +1.75 people per island (−4.67 to +7.75). Both ranges include zero. The earlier J study recorded 111 hunger deaths on these islands, so the improvement over K alone is insufficient grounds for a change of default.

| Inhabited islands combined | A · K | B · V |
|---|---:|---:|
| People at year ten, from 864 | 845 | 866 |
| Births | 419 | 434 |
| All deaths | 438 | 432 |
| Hunger deaths | 202 | 165 |
| Hunger deaths below age 15 | 134 | 115 |
| Hunger deaths below age 1 | 27 | 17 |
| Winter hunger deaths | 129 | 91 |
| Hunger deaths per 100 person-years | 2.374 | 1.870 |
| Occupied camps at year ten | 66 | 72 |
| Moves | 958 | 792 |
| Mean autumn target in ration-days | 10.32 | 31.00 |
| Cached kcal per person-day | 147.88 | 165.05 |
| Retrieved kcal per person-day | 35.13 | 44.43 |
| Cache decay in kcal per person-day | 111.82 | 117.91 |

The target roughly tripled. Actual recovery from caches grew far less. A large share of stored energy spoiled in both arms. Targets alone cannot explain the difference between arms.

### Who lacked food?

All 367 histories show less recorded intake than expenditure during the final seven windows. In 199 of 202 K cases and 162 of 165 V cases, local cover read zero at each of those seven samples. Between-sample deliveries remain possible. At death, 193 K and 157 V cases had at least one other living camp member and every such member had a hunger score of at least 48. In two cases per arm there were no living peers. A nearby river was common to every loss. Fish were recorded within 3 km of the camp in every case.

All six exceptions with local food can be inspected with the **Food left** filter. Five followed six empty snapshots. Two children on K island 4943 were 7.94 and 7.76 km away from their camp. The remaining exception, Ainan (K, 6648, resident 76), was about five months old with a guardian. The camp held 12.08 days of food at death. Milk provided 535 of 3,864 kcal spent in the final week. The under-six-month feeding rule limits the infant to milk. The record cannot establish that a specific carer was available to nurse.

At the last sample every case had another camp with more than two days of food. Median straight-line distance to the nearest such camp was 8.90 km in K and 9.61 km in V. Only 14 and 2 cases respectively had one within 5 km. This is potential access, with no assurance of a passable route, an agreement or a surplus after the donor's own needs.

### Where did the calories come from?

| Measure | A · K | B · V |
|---|---:|---:|
| Plants, share of recorded meal kcal | 96.10% | 96.61% |
| Roots, rhizomes and tubers, share of plant deliveries | 54.40% | 53.45% |
| Estimated protein energy share | 8.99% | 7.70% |
| Estimated fat energy share | 21.89% | 26.78% |
| Net plant kcal per hour | +770 | +758 |
| Net meat kcal per hour | +291 | +283 |
| Net fish kcal per hour | −95 | −97 |
| Fish eaten per person-day in kcal | 1.63 | 1.82 |

V registered 296,949 negative returns in 1,371,516 plant outings, 101,364 in 144,234 meat outings and 128,483 in 128,996 fishing outings. Full on-task expenditure is a stringent comparison. In particular, fish could still provide some net benefit relative to the energy that resting would have cost. Plant dependence increased even after preparation losses. The change in estimated protein and fat partly reflects changed nutrient accounting.

### What happened to wildlife?

| Outcome | K with people | V with people | K without people | V without people |
|---|---:|---:|---:|---:|
| Mean years to last wolf | 2.42 | 2.63 | 4.67 | 4.93 |
| Wolves at year ten | 0 | 0 | 0 | 0 |
| Boar killed by wolves | 3,324 | 3,732 | 9,480 | 10,163 |
| Deer killed by wolves | 1,985 | 2,290 | 3,762 | 3,575 |
| Deer calves born | 2,440 | 2,082 | 2,544 | 2,863 |
| Deer at year ten | 550 | 444 | 600 | 656 |
| Boar at year ten | 3,217 | 3,026 | 5,859 | 5,478 |

No arm restored the initial 3,528 deer or sustained wolves. Without people, V extended wolf persistence on nine islands, with a paired mean change of +0.25 years (−0.85 to +1.31). Medium boar accounted for 5,289 of 10,163 wolf boar kills without people. Year-ten boar counts include population growth after wolves disappeared. They cannot establish prey abundance at the time of collapse.

#### Last 30 days of wolves without people

| Window across 12 islands per arm | K | V |
|---|---:|---:|
| Boar alive at window start | 3,174 | 3,255 |
| Of these, 10–35 kg | 1,373 | 1,229 |
| Total wolf-hours | 60,713 | 52,332 |
| Wolf-hours with a visible boar | 40.77% | 28.98% |
| Wolf-hours with a visible 10–35 kg boar | 24.97% | 10.89% |
| Wolf-hours without a nearby pack member | 3.95% | 4.97% |
| Attacks | 1,327 | 1,240 |
| Kills | 235 | 171 |
| Food energy as a fraction of expenditure | 60.44% | 52.81% |

In V there were 53–398 boar per island at the start of these windows. Even that standing stock yielded few encounters with the preferred live-mass class. Most wolves still had a pack member nearby. Across the entire V wildlife run food covered 98.65% of expenditure, hiding the much deeper terminal deficits. These windows are selected by collapse and fall in different seasons. They show a failure to obtain enough food despite available prey. They cannot distinguish prey avoidance, search, handling, a seasonal shift or a biased energy model without a matched comparison to earlier periods.

## Design

A is the archived [winter diet model K](../winter-diet/README.md). B is the experimental model V. The same twelve island seeds start with six camps of twelve people, eight wolves, 294 deer and 315 wild boar per island. A second pair removes all people before the first tick. All worlds are closed, use the local adaptive policy and have magic disabled. No remote model participated. Each world runs ten years of 365 days and 24 hourly steps. The 48 simulations cover 480 island-years. Replays below are observations of those same runs.

The unit of replication is one island. Rates in the summary pool exposure, while paired estimates give each island equal weight. The descriptive 95% intervals resample 12 matched pairs with replacement 10,000 times using seed 731. A ratio undefined on any island is omitted from paired inference. The same worlds informed earlier design choices. Causal attribution to one change, long-term persistence and validation against a prehistoric population would require additional trials.

## What changed and why

### 1. Follow the individual

Results on [Aché foraging and risk](https://content.csbs.utah.edu/~hawkes/Hill_al87ForagingAcheOFT.pdf#page=23), [Meriam food sharing](https://www.sciencedirect.com/science/article/abs/pii/S1090513802000983) and [Hadza consumption away from camp](https://www.sciencedirect.com/science/article/pii/S1090513816000118) motivate recording personal access separately from communal supply. The observer changes no decisions. It reconstructs consecutive 24-hour windows ending at death, at most 30, truncated at birth or initialization. Use arm, seed and person as the key. A death labelled Hunger indicates the simulator's attribution at the last tick. Concurrent illness or injury can contribute.

Daily intake includes pantry, trail food, field consumption, milk and surplus. Nursing expense is added separately to the caregiver's energy cost. Camp and family states are midnight samples within a window, or the pre-death state for the final sample. A short initial window can lack a sample. Actions count the resident's hours. Work counts all living camp members by activity at the sample, including the focal person. Family entries give ID, activity, separation in km and hunger score for observed parents, children and guardians. Distances to patches, game and fish are lower bounds from the camp along passable grid edges. Other distances are straight-line. Blank route fields mean no route found. Neither availability nor distance guarantees success. Empty stores refer to the pantry and the cache at that camp, excluding travelling rations and distant caches. Cover is rounded to 0.001 day. The loss table includes exact terminal kcal.

### 2. Remember a bad winter

[Storage by prehistoric European hunter-gatherers](https://www.cambridge.org/core/books/abs/bad-year-economics/saving-it-for-later-storage-by-prehistoric-huntergatherers-in-europe/CAD6DA3147AA4D16CF8E31BA9802E719) distinguishes predictable seasonal gaps from variation between years. V records each December–February peak cumulative deficit in ration-days. Each completed day adds one minus delivered kcal divided by expenditure, with a floor at zero. Surplus can reduce the running balance. The autumn target is the maximum of 30 days, K's monthly deficit forecast and 1.25 times the worst peak in the last five winters, plus the existing short-term gap, capped at 90 days. The floor, buffer, memory length and cap are sensitivity settings. Nothing is credited until people gather and carry actual food.

### 3. Price travel and unsuccessful work

[Kraft et al. on subsistence energetics](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/kraft%20et%20al.%202021.pdf#page=5) and [Pontzer et al. on Hadza energy expenditure](https://pmc.ncbi.nlm.nih.gov/articles/PMC3405064/) motivate separating production, cost and time. V subtracts recorded on-task expenditure from delivered returns for camp learning, floors negative scores at zero and keeps the existing task references and smoothing. The already paid energy is never charged twice.

Both arms report signed net kcal per logged hour of foraging, hunting plus butchery, or fishing. The numerator is delivered food plus field intake minus the full energy spent during those tasks and loaded returns, including baseline metabolism. This differs from marginal cost over resting and from food actually eaten later. The aggregate includes failed attempts. Unloaded travel under unrelated action labels is excluded. In V a personal outing starts on food work, ends on task change, interruption without a load or completion of a delivery's travel charge, and closes at study end if unfinished. A cooperative hunter can pay for work while a different person returns the meat. The individual loss count therefore measures accounting outcomes, not hunting failures.

### 4. Distinguish acorns from oil-rich nuts

[Acorn composition](https://www.degruyterbrill.com/document/doi/10.1515/opag-2025-0423/html) and [acorn lipid variation](https://www.mdpi.com/2304-8158/15/15/2747) show why one shared nut profile can mislead. As a sensitivity point, 5 g protein and 8 g fat per 400 kcal give 5% and 18% of energy. For hazelnuts and walnuts use approximately 9% protein and 86% fat energy, guided by [nut composition data](https://academic.oup.com/view-large/385530508) and a [comparison of tree nuts](https://www.mdpi.com/2072-6643/14/15/3207). K uses 12% and 60% for all three. V tracks acorns inside nut energy through meals, transfers and decay, reduces their dietary preference bonus and charges a 10% preparation loss at delivery. [Acorn leaching experiments](https://www.sciencedirect.com/science/article/pii/S0889157525016047) motivate the direction only. Drying losses remain separate. Shares estimate recorded food energy, excluding milk and direct field intake. These proxies cannot establish dietary adequacy.

Crop columns 0–14 measure delivered kcal in this order — raspberry, blackberry, strawberry, tubers, pear, hazel, rowan, sloe, acorn, apple, roots, bilberry, rhizomes, seeds and walnut.

### 5. Separate abundance from access

[Central Italian wolf predation](https://esj-journals.onlinelibrary.wiley.com/doi/abs/10.1111/1440-1703.12130) motivates testing the 10–35 kg live-mass class. [Iberian observations](https://nsojournals.onlinelibrary.wiley.com/doi/10.2981/07-096) and [Slovak Carpathian evidence](https://pmc.ncbi.nlm.nih.gov/articles/PMC9236239/) caution against a universal prey preference. Each V leader updates its local boar fraction from eligible deer and boar encounters with 20% weight on the new observation. The simulated weight multiplier for medium boar is one plus 0.8 times that fraction. Smaller boar receive 0.65 and larger ones receive 0.65 in groups below three or 0.9 otherwise. These are exploratory ranking weights. No attack automatically succeeds. Boar targets count selections and can repeat. The boarKills column counts medium boar only, while wolfBoar covers all boar killed by wolves.

[GPS observations of red deer in the rut](https://www.mdpi.com/2076-2615/12/5/591) report a concentration of conceptions from late August through mid-September. V puts 60% of the 61-day opportunity hazard in the first 19 days of the model's September–October rut. The integrated hazard stays equal at fixed readiness, condition and density. An available stag can approach one potential mate at a time. Actual encounters are still required.

For each uninhabited island, replay the last 720 hours before the last wolf disappears or the study ends. Each living wolf contributes one observation per hour. Solo means no other visible pack member within eight grid units. Prey visibility requires a clear path within 13 units and excludes animals temporarily evading wolves. A visible animal may be out of reach, and observation hours include rest. The last-wolves table counts wolf-hours, not independent encounters. Attacks and kills are differences in pack counters over the same window.

## Replication

Run from the project root using Node 22 and Python 3. Use an empty directory for raw files.

```sh
run_dir=$(mktemp -d)
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  for arm in K V; do
    for mode in settled wild; do
      node experiments/river-food.mjs "$run_dir" "$arm" "$seed" "$mode" 10 shortfall
    done
    node experiments/river-wolf-audit.mjs "$run_dir" "$seed" "$arm"
  done
done
python3 -B experiments/shortfall_report.py "$run_dir" "$run_dir/report"
node --test tests/shortfalls.test.mjs
node build.mjs
node tests/river-view.mjs --shortfalls
```

The runner checks population, intake, food, cache, energy, fish and carcass balances. The report reconciles every death journal with annual totals and verifies populated control fields against the archived K runs, including world hashes at years 0, 1 and 10. Annual events are cumulative, populations are snapshots and year zero is the initial state. The browser check uses a local Chrome installation.
