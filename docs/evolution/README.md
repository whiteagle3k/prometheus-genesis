# Five millennia on the island

[Interactive report](index.html) · [Simulation](../../Genesis.html) · [Model assumptions](../ecology.md)

**Archived baseline.** The current island is larger, has three rivers and runs with fictional minerals disabled. Use revision `b2297ce` for the experiment scripts and matching engine used here.

## Conditions and measurements

Two independent runs of the Genesis model at revision `9e2612c` use the seeds exposed in the viewer. Both start at 08:00 with 15 people per camp, 156 animals and 580 plant patches. The map and behavior rules are fixed. Initial traits, ages, some resource positions and random decisions depend on the seed. No manual intervention, restocking, changes to behavior or extinction resets occurred. Each run advanced 5,760,000 hourly ticks, including the years after all people died. No extrapolation was used.

A year has 48 days of 24 steps. An annual sample of 0 is the starting state. A sample of 1 is the first anniversary, at hour 1,160. Event years follow the viewer, with year 1 starting at hour 0. Generation 1 consists of founders. Every child receives one plus the higher of its parents' generation numbers. The maximum is the deepest recorded descent, not a population-wide generation count.

| Seed | Camp | All individuals | Highest generation | Last birth in year | Last death in year |
|---|---|---:|---:|---:|---:|
| 731 | Homo sapiens | 23 | 2 | 6 | 7 |
| 731 | Neanderthals | 60 | 5 | 84 | 139 |
| 331 | Homo sapiens | 1,330 | 58 | 1,373 | 1,422 |
| 331 | Neanderthals | 5,026 | 180 | 4,352 | 4,353 |

## What changed

**Inheritance.** A child gets the parental mean of each score plus a random change of up to 0.12 in either direction, bounded to 0.05–1. Compare birth cohorts instead of comparing founders to eight mostly young survivors. In the 331 Neanderthal camp, curiosity fell from 0.530 in the first cohort to 0.141 in years 3,001–3,500, then rose to 0.194 in the last cohort. Strength rose from 0.670 to 0.871. The direction was not uniform across groups. Sapiens strength in 331 averaged 0.585, 0.522 and 0.531 in its three cohorts. Reproductive luck, the small founder pool, differences in survival and movement errors can change means. These values cannot identify a historical difference between populations or demonstrate that any trait was adaptive.

**Culture.** In 331 the last hunting successes came in annual intervals 112 for Neanderthals and 326 for sapiens. The model allows observation of hunting to raise spear skill. A person with no skill needs a demonstrator, and starting a hunt requires more than 0.08. By census 356 mean spear skill was zero in both camps. Hunting could no longer be rediscovered under these rules. The prey signal disappeared by census 375. Six other signal meanings persisted in the final populated sample. The model can invent sounds within seven meanings, learn three mineral effects and transmit existing skills. It cannot invent new categories of tools, grammar, farming or institutions. All three mineral deposits in 331 were exhausted by census 468. Knowledge of their uses could still be shared.

**Demography.** No mixed-parent birth occurred. In 731 the final four births had father 60. At hour 98,016 he reached the upper age cutoff, and other eligible males were absent. When the sons reached breeding age they were closely related to each age-eligible woman. In 331, 27 sapiens deaths were attributed to hunger in calendar years 1,371–1,380. Kisha was the last surviving sapiens for about 44 years until hour 1,637,472. The Neanderthal camp survived for almost three more millennia. From census 4,351 to 4,353 the balance was 53 + 4 births − 52 deaths attributed to hunger − 5 attributed to thirst = 0. These are the simulator's assigned causes, which can overlap physiologically. Thirst takes priority over hunger in the death label.

**Wildlife.** At census 5,000, six species survived in each world. Both retained red deer, wild boar, mountain hares, bison and moose. Elephants survived only in 731 and ibex only in 331. The co-occurrence of game and famine illustrates why island-wide resources alone tell little about accessible food.

## Navigation audit

The trace covers all human lives in 731 and the first 250 years in 331. A flag counts two distinct rounded cells during the last 12 pre-death steps. This is a diagnostic proxy. The code can alternate between direct movement and a detour around water. A person who chooses to drink must reach the camp while supplies last. In 731, Maai (ID 81) repeatedly moved between (−4, −1) and (−1, 0), with water still at camp. Of 25 Neanderthal deaths labeled thirst, 22 showed a two-cell pattern and 19 occupied no more than two cells over all 48 prior steps. In the 331 audit window, 42 of 69 Neanderthal thirst deaths showed the 12-step pattern. Of these 42, 40 had camp water throughout the preceding 48 steps. This can bias the apparent cost of exploration. The counts alone do not prove which deaths a routing fix would prevent.

For a follow-up, hold each seed fixed and vary pathfinding and skill rediscovery separately. Then repeat over a larger seed set and compare survival, successful returns from journeys, births per individual and duration of skill loss. Changing the rules mid-run would invalidate this baseline.

## Included data

- [731 annual series](annual-731.csv) and [331 annual series](annual-331.csv) have 5,001 records each. Prefixes `s_` and `n_` denote camps. The field `n` is the living count. The fields `mothers` and `fathers` count people in the respective reproductive age ranges, regardless of actual parenthood, kinship, health or proximity. Deaths, births, hunts, encounters, harvests and shortage days are cumulative. A shortage is a day with no food or less than one unit of water at the daily check. Stocks and species counts are current. Blank trait means denote no survivors. Signal columns list the most widespread form, with ties separated by a slash.
- [731 lineage](lineage-731.csv) and [331 lineage](lineage-331.csv) record every individual. Use numeric IDs within a seed because names recur. Birth and death times are absolute simulation hours. Negative birth times identify founders.
- [Birth cohorts](cohorts.csv) count nonfounders born in each successive 500-year interval, excluding the opening boundary and including the closing one. Parents counts those with at least one recorded child. Empty intervals are omitted.
- [Losses](losses.csv) gives cause totals per camp. [Travel audit](routes.csv) records only deaths attributed to thirst in the trace windows. The trail is a sequence of rounded x,z coordinates. A drink step is an intention and may involve travel.

## Verification and reproduction

The main 731 run used the standard headless model. A performance comparison retained more terrain paths and initialized entity fields up front. It reproduced every annual sample and the final world in 731. A faster 331 run also cached the living roster and narrowed neighborhood searches to candidates in range, preserving iteration order and simulation rules. The first 556 annual intervals matched the original engine, and 1,101 matched the intermediate run. Replaying the final 40 years from the 4,960 checkpoint on the original engine reproduced all 40 annual samples and the complete final state. The middle of 331 was not independently replayed in full. Population and species balances were checked every year, and audit deaths matched the genealogy.

The committed scripts use the original model. Run from the Genesis directory with Node.js 20 and Python 3.13. The report template and interpretation are specific to these two runs. Use a new working directory for intermediate files.

```sh
WORK=$(mktemp -d)
node experiments/long-run.mjs "$WORK/main" 5000 731
node experiments/long-run.mjs "$WORK/comparison" 5000 331
node experiments/trace.mjs 731 150 > "$WORK/trace731.ndjson"
node experiments/trace.mjs 331 250 > "$WORK/trace331.ndjson"
python3 experiments/summarize.py "$WORK/main" "$WORK/trace731.ndjson" "$WORK/comparison" "$WORK/trace331.ndjson"
```
