# Who keeps a camp together?

[Annual observations](census.csv) · [Paired comparisons](comparisons.csv) · [Earlier study](../community/README.md)

## Fifty years on twelve islands

**Checking the destination saved journeys. We found no clear gain in long-term survival.** D uses the previous community rules. F adds leadership, personal introductions and group moves under demographic pressure. G also requires a recent report of host capacity and food for a return trip. New social worlds in this build use G. The choice favours fewer failed moves. It does not imply that G maximises survival.

Each column starts with the same 864 people spread over 12 separate islands. Counts below are totals, never transfers between islands.

| Observation | D · previous | F · social | G · social with reports |
| --- | ---: | ---: | ---: |
| Residents at year 10 | 343 | 389 | 300 |
| Residents at year 20 | 267 | 259 | 218 |
| Residents at year 50 | 146 | 115 | 160 |
| Under 15 at year 50 | 29 | 25 | 28 |
| Inhabited islands at year 50 | 12 | 12 | 11 |
| Islands with children at year 50 | 8 | 8 | 10 |
| Person-years lived | 13,781 | 13,770 | 13,426 |
| Births | 554 | 582 | 560 |
| Births to parents born in different camps | 319 | 342 | 287 |
| Of those, still alive at year 50 | 68 | 60 | 61 |
| Visits | 4,910 | 3,279 | 3,264 |
| Settling after a visit | 296 | 443 | 343 |
| Group departures | 386 | 543 | 229 |
| Groups returning without merging | 264 | 423 | 111 |
| Completed mergers | 122 | 120 | 118 |
| People moving in mergers | 602 | 654 | 645 |
| Deaths attributed to hunger | 872 | 965 | 908 |

Movements count events. The same person can move more than once. G completed almost as many mergers as F with 312 fewer failed trips. G had more individual moves than D, yet fewer births to parents born in different camps. Counting moves alone would give a misleading impression of reproductive mixing.

At year 50, G had more residents than D on six islands, fewer on five and the same number on one. The mean paired difference was +1.17 residents per island (95% bootstrap interval −3.25 to +5.58). G had fewer total person-years than D. Island 13883 in G lost its final resident at elapsed hour 423,044, during year 49. The year 50 row carries the extinction forward with `carried=1`. No island was restarted. On island 4943 a separate G run reproduced all 51 annual observations byte for byte.

In G, 594 appointments included 405 changes of leader. Leaders made 259,164 proposals and changed the top-ranked priority 30,010 times (11.6%). Leadership, travel and meetings changed together, so we cannot attribute the population difference to leadership alone.

The largest losses came early. By year five the model had already recorded 582, 555 and 558 hunger deaths respectively. A useful next test would compare access to food in the first lean seasons before interpreting differences in later family size.

## Reading the counters

A visit, a move, a conception and a birth are four distinct events. If a visitor settles, the parents can belong to the same camp when they conceive. We therefore track whether parents were born in different camps. Each person keeps a birth camp, biological parents, inherited traits and life history when moving. This is a measure of residential mixing. It cannot establish how much genetic diversity survives. Birth camps can split or merge, and relatives can be born in different places.

The earlier 200-year report counted conceptions across **current** camp boundaries. That statistic cannot measure mixing after a move. Here, `crossBirths` counts births since the start to parents with different birth camps. `crossAlive` counts the subset still living. Both exclude founders. `settled` counts successful individual visit-to-residence transitions. Whole-camp moves are counted separately.

## Behaviours

- **Meeting.** A traveller can bring back the dated location of an occupied hearth. People of either sex can travel. Familiar contacts can guide repeat visits. Visitors have two additional opportunities per day to meet someone within sight at a host camp. Both must be awake and eligible. Travel, food, rest, care and hostility still constrain contact.
- **Changing residence.** Settling after a visit requires reciprocal familiarity, a compatible unrelated adult, host capacity, water, supplies and the usual probabilistic decision to stay. We block departure by a sole local provider with dependants. A relative through grandparents cannot become a reproductive partner. Births still require the existing fertility, spacing, health, proximity and provisioning rules. No person, pregnancy or external migration is injected to meet a target.
- **Merging.** A group of up to eight people can assemble if it lacks an unrelated potential pair. Groups of four or fewer can also gather after two years without births with only one potential pair. They need a recent address, carriers and real supplies. Gathering lasts at most 36 hours, with travel, work, rest and care constraints. The host checks capacity, water, available food and relations on arrival. Remnants of up to four can join for mutual support even when there is no potential partner. A failed trip sends the group home. A successful one retains the old camp in history and records the receiving camp. Only carried provisions travel.
- **Leadership.** At least two resident adults are needed. Reassess monthly or at the next dawn after a vacancy. The score weighs trust from other adults (45%), skills (20%), age as a proxy for experience (15%) and recent deliveries and care (20%). Service loses half its influence each quarter. A challenger needs a lead of more than 0.08 over an eligible incumbent. There is no hereditary position or sex requirement. A leader near home can shorten the interval between visits and coordinate assembly. In Living worlds a participating leader can influence close priorities at the hearth. The final choice remains subject to other residents' needs, experience and the normal decision policy.
- **Watching.** Open a camp to inspect the leader, trust, proposal and recent visits. Select the person to follow them. The Kinship tab links someone who settled to their contact. The settlement history records where merged groups went. Older saves and recorded research worlds retain their original rules. In Evolution, "Founding variants still present" compares distinct values at each simulated locus in the initial population with those in living residents. A value counts once even if it is common. An identical value can arise independently. This live measure is separate from the birth-camp counters in the CSVs.

## Two families on island 8563

In G, Ranan (40) moved from Pine to Reed after meeting Aie at simulation hour 4,433. At hour 6,024 he and Shane, born in Reed, conceived Taka (78). Taka was born there at hour 12,594. In a different family, Lunan (4) moved from Flint to Lake after meeting Eini (27) at hour 20,861. They later had Baal (92) at hour 42,786. A contact can become a partner, but the move does not determine the pair.

A five-year replay of this island found eight births to parents born in different camps. For each of 1,664 copied trait values the audit verified that the original value matched one of the corresponding parent's two copies at that locus. Three copies changed by recorded mutation. The replay matched the six census rows from year zero through year five. This is a check of the inheritance mechanism on one island.

## Evidence and assumptions

[Co-residence patterns in hunter-gatherer societies show unique human social structure](https://pubmed.ncbi.nlm.nih.gov/21393537/) describes residential flexibility in both sexes across 32 societies. [Hunter-gatherers maintain assortativity in cooperation despite high levels of residential change and mixing](https://pubmed.ncbi.nlm.nih.gov/30245106/) supports tracking changing camp composition and cooperation separately.

[Genetic insights into the social organization of Neanderthals](https://www.nature.com/articles/s41586-022-05283-y) suggests female-biased migration in a particular Altai community. We did not turn that local pattern into a universal rule. [Leadership in an egalitarian society](https://pmc.ncbi.nlm.nih.gov/articles/PMC4258461/) and [Leadership solves collective action problems in small-scale societies](https://pubmed.ncbi.nlm.nih.gov/26503683/) motivate influence through knowledge, social ties and coordination. The simulation weights, review interval, movement thresholds and host capacity are exploratory design choices. Modern ethnography does not establish a single social structure for all Pleistocene groups.

## Paired design

Each condition begins with 72 people in six camps on each of twelve closed islands. We simulate 50 years of 365 days in hourly steps, with no magic, external recruitment or provider calls. All three conditions use local learning. D repeats the earlier local community control including its existing visits, hospitality and restrictive mergers. F adds the package described above. G adds two precautions to F. Before gathering, residents need a report from the last 28 days indicating enough space, water and at least a day of food for current hosts. Before departure the travellers must be able to carry food for both legs and half a day in reserve. Conditions can change, so the receiving camp checks again on arrival. The F–D comparison cannot isolate the effect of leadership. G was designed after observing failed moves in F. It is an exploratory follow-up on the same islands.

We check the control against the archived yearly census and checkpoint digests, reconcile births, deaths and camp sizes, check energy balance, and verify every newborn's parental kinship. `noLocal` and `noIsland` count women aged 18–39 without an unrelated man aged 18–53 above the health threshold locally or anywhere on the island at the census. These are supply indicators. The weekly `noMatch` count instead first excludes pregnancy, postpartum spacing and severe strain, as in the earlier study. `prioritiesChanged` counts changes to the council ranking before subsequent decisions. It does not count how many people obeyed a leader.

In comparisons.csv, each contrast identifies treatment minus baseline (F−D, G−D or G−F). Mean and median are paired differences per island. Higher, same and lower count the direction of change, regardless of whether an increase is desirable. At year 50 the bounds are percentile intervals from 20,000 paired resamples of the twelve islands. One trajectory per condition per island and multiple outcomes make this exploratory.

## Reproduction

Run from the repository root with Node 22 and Python 3, using a fresh working directory for observations.

```sh
runs=$(mktemp -d)
for arm in D F G
do
  for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
  do
    node experiments/bands.mjs "$runs" "$arm" "$seed"
  done
done
python3 -B experiments/bands-report.py "$runs" "$runs/report"

# Optional family audit. The last move shown is the most recent at birth.
# Check its timestamp against conception before inferring the order.
mkdir "$runs/replay"
node experiments/bands.mjs "$runs/replay" G 8563 5 --families
head -6 "$runs/G-8563.ndjson" | cmp - "$runs/replay/G-8563.ndjson"
```
