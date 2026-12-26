# Sharing a valley

[Interactive notebook](index.html) · [Paired results](paired.csv) · [Ten-year endpoints](endpoints.csv) · [Annual observations](annual.csv) · [Species balances](pressure.csv)

## Findings

**Keep the combined change experimental.** All twelve islands still had people after ten years in every branch. None retained wolves. The revised milk budget alone gave the most consistent improvement for young infants. The combined version finished with 47 fewer people than the control, with 24 fewer births and 23 more deaths. The paired interval still includes improvement as well as harm.

The table pools twelve islands per branch, starting with 864 people, 3,528 deer and 96 wolves. Deaths are cumulative and the two age columns are subsets of hunger deaths. Wolf persistence is the mean time to the last wolf's death on an island.

| Branch | People at year 10 | Hunger deaths | Under 6 months | Under 15 years | Hunger deaths per 100 person-years | Deer at year 10 | Wolf persistence in years |
|---|---:|---:|---:|---:|---:|---:|---:|
| AB · previous model | 753 | 300 | 26 | 215 | 3.74 | 33 | 2.98 |
| ACmilk · revised milk alone | 760 | 292 | 9 | 212 | 3.55 | 66 | 2.98 |
| AD · all five changes | 706 | 333 | 16 | 214 | 4.24 | 105 | 2.89 |
| AC · no route recall | 743 | 308 | 17 | 224 | 3.82 | 103 | 2.93 |
| ACrest · AC without human deer hunting | 646 | 390 | 19 | 253 | 5.19 | 1,044 | 4.64 |

### Where food ran out

* **Milk alone.** Nine islands had fewer hunger deaths under six months and three tied. The mean paired difference was −1.42 per island (95% bootstrap interval −2.08 to −0.75). Under one year the pooled count fell from 31 to 16. The difference for all ages was −0.67 per island (−8.08 to +6.08). Ages 6–11 accounted for 95 deaths in ACmilk against 90 in AB. These counts lack age-specific exposure and cannot establish whether a death was delayed.
* **Combined changes.** AD minus AB gave −3.92 living people per island (−12.67 to +4.58) and +2.75 hunger deaths (−5.50 to +12.08). Winter hunger deaths fell from 153 to 137 while deaths during the rest of the year rose from 147 to 196. Hunger deaths at ages 15 and over rose from 85 to 119, including 55 to 82 at ages 18–49.
* **Stored food.** In 331 of the 333 AD losses the last seven daily samples all showed zero days of on-site food. Both exceptions were infants. On island 731, child #106 received 1,573 kcal against 3,864 spent over the last seven recorded blocks. The camp showed 1.84 days of food only in the final sample after six empty ones. On 10949, child #98 received 1,807 against 4,032 kcal. Supplies appeared in the last two samples after five empty ones. Milk recovered to 711 and 720 kcal respectively in the last block. Daily snapshots cannot establish the exact hour of delivery or whether earlier delivery would have prevented either death.
* **Backup care.** AD logged 96,794 assignments including repeat matches, yet no recorded hour of backup escort or milk from an assigned helper after maternal death. All 16 infants under six months who died of hunger in AD had a mother in the last family record. AC and ACrest did record this pathway, with 5,952 and 16,447 escort hours respectively. The experiment cannot separate the survival benefit of a backup from the other changes.

### Why wolves and people still struggled

* **Herbivores.** In AD, 3,528 initial deer plus 1,068 births lost 2,143 to people, 1,674 to wolves, 457 to food shortages, 202 to loss of a parent and 15 to age. Of 105 survivors, 98 lived on just two islands, 3701 and 13883. The AD minus AB difference was +6 deer per island (−3.58 to +18.75). AD finished with 39 adult females including 25 pregnant, versus 16 including three in AB. The separate effect of cover remains unknown.
* **Patrols.** AD selected 3,003 destinations from remembered kills, including 2,189 from the previous year's season, and shifted activity centres 139 times under the new rule. Mean persistence differed by −0.05 years versus AC (−0.91 to +0.90). The two branches differed in both recent and seasonal memory.
* **Food per wolf.** Compare each AD island's last 30 days of wolf presence with the closest 30-day window a year earlier. Pooled energy intake fell from 138 to 85 kcal per wolf-hour while expenditure rose from 139 to 173. Coverage fell from 98.7% to 49.0%. The share of wolf-hours with a reachable boar yielding 10–35 kg within 13 cells fell from 34.4% to 6.9%. Total kills per 1,000 wolf-hours rose from 2.93 to 4.41, but deer and boar together fell from 256 of 287 kills to 141 of 311. These windows are selected by extinction. They suggest testing energy gained per pursuit, carcass sharing and travel cost separately.
* **Hunting pressure.** Against AC, ACrest prolonged wolf persistence on all twelve islands by a mean 1.71 years (+1.10 to +2.45). At year five 32 wolves remained on four islands. Deer survived on all islands through year ten. Human hunger deaths rose by 6.83 per island (+1.42 to +12.50), or +1.54 per 100 person-years (+0.44 to +2.67). A seasonal reduction in harvest is an open question.
* **Fishing.** AD built 116 traps versus 17 in AB. Of 2,611 checks, other fishers made 2,054, including 603 by someone at least 15 years younger than the builder. Fishers used 102 of 505 packed bundles and repaired traps four times. Trap catches rose from 545 to 9,195 fish, but total catch rose only from 41,334 to 44,819. Fish supplied 0.069% of consumed energy in AD. Net energy remained negative at −69.7 kcal per fishing hour versus −72.4 in AB. Audit handling and delivery losses before expanding fishing effort.

## Trial design

Each island starts in March with 72 people in six camps, 294 deer, 315 boar and eight wolves. All twelve synthetic maps reuse the [previous seeds](../passage/README.md). Dry area is 72 / 0.0444 ≈ 1,622 km² per island. Each branch runs for 87,600 hourly steps over ten years of 365 days. Choices use local policies. Magic, immigration and remote model calls are disabled. The research rules are opt-in. The general game retains its existing defaults.

| Branch | Change | Paired reference |
|---|---|---|
| AB | Re-run of the previous full variant | All 132 historical census rows, including 36 state checksums |
| ACmilk | Only the revised lactation budget | AB |
| AD | Five changes together, including patrol memory | AB |
| AC | First version with territorial shifts but no use of stored routes | Compared with AD to isolate memory |
| ACrest | Same as AC, with no hunting of deer by people | AC |

The main contrast is AD minus AB. The first AC runs recorded no routes to remembered kills because the search flag was off. We retained them as a control, turned on short-term and seasonal memory in AD, and added a test that requires the patrol itself to select a prior-year site. AD minus AC estimates the combined memory change. ACmilk separates the energy rule from the rest. ACrest tests an extreme bound on human harvest. It leaves wolf predation, human settlement, scavenging and human hunting of other species in place. It cannot identify a sustainable quota. The notebook launches AB and AD in 3D. ACrest and AC both have search memory disabled.

Twelve islands give twelve paired units. Each island has equal weight in the mean difference. At years 1, 5 and 10 we resample whole pairs with replacement 10,000 times using seed 731 and report the central 95% bootstrap interval. Pooled counts or exposure-weighted rates can differ from a simple mean. A paired rate requires a nonzero denominator on every island. Comparisons are exploratory and use the same maps repeatedly. There is no adjustment for multiple outcomes. Individual agents and years are dependent. New choices change later encounters and random draws, so the same ID in two divergent worlds need not represent the same child.

## Evidence and implementation

### 1. Energy for milk

In [a 42-hour fasting experiment](https://pubmed.ncbi.nlm.nih.gov/19654284/) six lactating women showed a mean 16% decline in milk production. The [Gambian supplementation study](https://pubmed.ncbi.nlm.nih.gov/6341320/) found no corresponding increase in volume compared with retrospective controls. [FAO/WHO/UNU lactation requirements](https://www.fao.org/4/y5686e/y5686e0b.htm) describe a reference contribution of 170 kcal per day from maternal stores in well-nourished women. These findings do not establish an hourly physiological limit or a safe fasting interval.

AB permits at most 170 × f / 24 kcal per hour from body stores, where f is the share of the model's fat reserve remaining. ACmilk, AC and AD keep this as a lower envelope for the **available budget** and add a short-term alternative of 37.5 × √f × 0.84^(h/42) kcal per hour. The larger value is capped by actual reserves and reduced by prior payments in that hour. At full stores the acute budget at 42 hours is 31.5 kcal per hour. This anchors one point on a sensitivity curve. It does not force a 16% decline in observed milk.

Each hour of lactation, the simulation converts the current hunger score to strain s, rising linearly from zero at 60 to one at 85. The accumulated deficit h increases by s and recovers by 2 × (1 − s) with a floor at zero. This duration proxy, recovery rate and extrapolation beyond 42 hours are assumptions. The ordinary energy shortfall, milk capacity, demand and donor's own infant still constrain output. Each kcal of milk costs the donor 1.25 kcal. Extra reserve support applies only under six months. The [infant register](nursing.csv) contains hunger deaths, with up to seven daily samples per case. It cannot measure supply among all healthy infants.

#### Replay on island 3701

Two infants died 33 hours apart in AB. The [hourly replay](families.csv) forks island 3701 at hour 6,738, the birth of child #72. It changes only the lactation budget for the island from that point onward. Child #73 is born at the same hour in both branches. The 168 hours ending at each original death give the following energy totals in kcal.

| Child and mother | AB milk | Revised milk | AB cost from maternal stores | Revised cost from maternal stores |
|---|---:|---:|---:|---:|
| #72 and #53 | 659 | 2,925 | 595 | 2,560 |
| #73 and #51 | 532 | 2,694 | 632.5 | 1,999 |

The AB deaths occurred at hours 8,681 and 8,648. In the revised branch both children and both mothers were alive at hour 10,841, 90 days after the later death. The cost columns cover each mother's total reserve payments for milk during those hours. Meals and activity subsequently diverge. This follow-up selected two known losses. It adds no independent pairs and cannot measure a population effect on mothers.

### 2. A second caregiver

[Field observations among Aka and Efé families](https://www.journals.uchicago.edu/doi/abs/10.1086/675657) and [Congo Basin research on social learning and childcare](https://pmc.ncbi.nlm.nih.gov/articles/PMC3049106/) document substantial variation in nursing by relatives and other women. Access depends on proximity and active lactation. Kinship by itself cannot produce milk.

An infant under six months can establish a backup while the mother lives. Eligible donors are local, healthy, lactating members of the same camp, within three cells along a clear path. The model favours available donors without a milk-dependent infant and then relatives. A lost contact requires a new match. After maternal death the infant can follow the backup and the carrier pays for the child's mass. Ordinary nursing priorities still apply. The model never changes biological parents. Counts are assignment events, hours and milk actually delivered. Repeat assignments are possible. A surviving father's presence does not preclude nursing help.

### 3. Learned wolf routes

[Tracking of Finnish wolves](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2022.768478/full) found substantial individual differences. One fitted predation memory scale peaked around 1.25–1.75 days. [Territory surveillance in Alberta](https://pmc.ncbi.nlm.nih.gov/articles/PMC5648667/) supports using time since a visit. [Seasonal movements in Greater Yellowstone](https://www.sciencedirect.com/science/article/pii/S0960982225008814) show several ways of tracking migratory prey.

The existing five-day leader memory is enabled in AD. AC and AD keep a pack record of up to eight distinct successful locations per season. Only AD reads this record to choose a route. A candidate needs a clear path, at least a day of separation and a distance of at least 13 cells. Near-term value decays on a 1.5-day scale. Last year's locations from the same season compete with patrols using a weaker bonus. Scent, recently searched sectors, distance and current observations still matter. A hungry pack with a low encounter rate can shift its activity centre one quarter of the distance toward its current location after three days without success, at most daily in addition to the pre-existing scout rule. These tuning choices are hypotheses. No destination contains a live prey reference. See the [30-day windows](windows.csv) and [comparisons near the last wolf observation](comparison.csv). The last window may overlap an earlier block.

### 4. Deer cover and replacement

A [GPS study of 32 female red deer](https://nsojournals.onlinelibrary.wiley.com/doi/10.1002/wlb3.01424) supports daylight responses to hunting risk. [The Isle of Rum project](https://biology.ed.ac.uk/rumdeer/current-research/population-ecology) and [age-structured models of Norwegian harvests](https://nsojournals.onlinelibrary.wiley.com/doi/full/10.2981/wlb.1999.026) motivate tracking recruitment, density and adult females separately. Modern harvest limits cannot be directly transferred to these islands.

At 09:00 eligible deer can select a walkable, undisturbed patch with food within 14 cells. Rough terrain with multiple exits serves as cover. Animals in good enough condition can remain there until 15:00. Flight, water and migration retain priority. Concealment only affects distant detection after arrival. There is no invulnerability, free food or fertility boost. The count of grazing events in cover covers all such meals, regardless of the path taken.

[Individual losses](animals.csv) reconcile to the [herd ledger](herds.csv). The [pressure table](pressure.csv) gives annual end density per dry km², human kills per 100 animals present at the beginning of the year and births less all other deaths. The latter is a balance on an observed trajectory. If negative, other recorded deaths already exceeded births. The separate ACrest branch tests how these other losses respond when people leave deer alone. Pregnant hinds are counted among females aged at least two at the March census. Young under one at census differ from births over a year.

### 5. Trap building and sharing

[The Bangweulu fishery](https://pmc.ncbi.nlm.nih.gov/articles/PMC5206554/) illustrates maintenance and inheritance of productive fishing sites. Its enduring earthworks differ from brush traps. [Fishing by children on Mer](https://pubmed.ncbi.nlm.nih.gov/26192759/) motivates separating skill from physical capacity. [Fishing return calculations](https://coastfish.spc.int/News/Trad/9/Tradition9.pdf#page=23) include work and travel. [Load carriage measurements](https://pubmed.ncbi.nlm.nih.gov/24198268/) support charging for carried mass. [Fish remains from Jerimalai](https://pubmed.ncbi.nlm.nih.gov/22116883/) document much later fishing. These sources cannot establish that the specific traps used here existed 75,000 years ago.

AB searched only near the reach for brush. In AC and AD experienced fishers may take a bundle from an occupied hearth with at least four wood units, leave three for other uses and pay a walking surcharge using a 2 kg proxy. Unused bundles stay with a carrier until returned or lost. The ledger checks packed = used + returned + lost + held. Local brush is a separate finite alternative. Fishers spend a two-hour bout on construction or repair and cannot catch fish during that bout. A trap lasts seven days instead of three and can be repaired in the last day. Other members of the builder's camp may check it. Every catch still consumes actual fish. Individual traps do not pass through a legal inheritance system.

The report counts lessons with a mentor at least 15 years older and visits by someone at least 15 years younger than the builder. These are age gaps, not proof of kinship or lifetime inheritance. Net fishing energy is delivered and field-consumed kcal less the charged cost of fishing work and travel, divided by recorded fishing hours. Wood gathering is a separate activity. The result is neither a complete camp budget nor the marginal advantage over resting.

## Reproduction

Use an empty WORK directory and an existing REPORT directory. Run each world in its own Node process.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in AB ACmilk AC ACrest AD
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 access
  done
done
node experiments/winter-families.mjs "$REPORT"
python3 -B experiments/recovery.py "$WORK" "$REPORT"
```

[Hunger cases](losses.csv) · [Daily histories](days.csv) · [Summary](summary.csv) · [Two-family replay](families.csv)

The initial AC export used the same field name for returning children and routes to remembered kills. The report retains the latter as wolfRecalls and leaves the unavailable child recall counter blank for AC and ACrest. The exporter now writes distinct names. The internal counters and decisions were independent.
