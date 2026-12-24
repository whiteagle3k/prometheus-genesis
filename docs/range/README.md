# How far can a camp reach?

[Open the interactive migration map](index.html) · [Annual census](annual.csv) · [Paired comparisons](paired.csv) · [Seasonal mortality](seasonal.csv) · [Land access](access.csv) · [Initial plant stock](opening.csv) · [Hunger audit](losses.csv) · [Food around the camp](field.csv) · [Co-residents](peers.csv) · [Reserve checks](fasting.csv) · [Moves](routes.csv) · [Return trips](mobility.csv)

## Results at a glance

All twelve original island populations died out between 48.29 and 157.46 elapsed years. All twelve larger islands with seasonal food and sharing changes remained inhabited at year 200. Eleven still had children under 15. Seed 6648 was down to three residents without children. The main A and B runs **both** retain a failure to complete a harvest when very hungry. The ten-year follow-ups below test repairs separately. No long-term result for those repairs is implied.

| Through year | Residents A / B | Islands with children A / B | Cumulative hunger deaths A / B | Hunger deaths per 100 person-years A / B |
|---:|---:|---:|---:|---:|
| 5 | 406 / 766 | 12 / 12 | 558 / 205 | 19.90 / 5.05 |
| 10 | 300 / 664 | 12 / 12 | 702 / 367 | 15.39 / 4.83 |
| 20 | 218 / 572 | 10 / 12 | 819 / 544 | 11.39 / 4.02 |
| 50 | 160 / 589 | 10 / 12 | 908 / 813 | 6.76 / 2.60 |
| 100 | 47 / 604 | 0 / 12 | 943 / 1,147 | 5.15 / 1.90 |
| 150 | 3 / 611 | 0 / 12 | 943 / 1,468 | 4.89 / 1.61 |
| 200 | 0 / 622 | 0 / 11 | 943 / 1,859 | 4.89 / 1.52 |

Every pair had a lower rate of hunger deaths in B. The mean paired difference was −3.96 per 100 person-years (95% paired bootstrap interval −5.07 to −2.97). B accumulated 122,673 person-years versus 19,296 in A. In B, 1,859 of 5,003 deaths were attributed to hunger. Spring accounted for 1,343 of them and winter another 301. In 44,599 of 44,633 weekly resident observations with empty local stores, another occupied camp had more than two days of food. Access, delivery and the timing of work merit separate checks. Persistence alone is a poor measure of whether simulated mortality is plausible.

## What the experiment measures

Each world opens in March with 72 residents in six camps of twelve, including three generations. The twelve island identifiers are the same random seeds used in the [camp study](../bands/README.md). They share a river island outline and founding camp locations. They vary in inhabitants, local resources and histories. This design samples variation on one island geometry. It cannot establish how often unrelated landscapes would support a population.

| Arm | Worlds | Horizon | Land per world | Rules |
|---|---:|---:|---:|---|
| A | 12 | 200 years | 655 km² | Previous G control, including its food sharing, foraging, mobile camps and local leadership |
| R | 12 | 5 years | 1,622 km² | Rescale the island and retain A's food decisions |
| B | 12 | 200 years | 1,622 km² | Rescale and change autumn effort, winter patch persistence, surplus reports and donor reserves |
| C | 3 | 200 years | 3,561–3,589 km² | B's food decisions on separate modern continental river maps |
| D | 12 | 10 years | 1,622 km² | B plus earlier transport and portable stores |
| E | 12 | 10 years | 1,622 km² | B plus completion of a first unit while hungry |
| F | 12 | 10 years | 1,622 km² | B plus both D and E |
| Q | 12 | 10 years | 1,622 km² | B with quarter-hour root collection and a possible field snack |
| S | 12 | 10 years | 655 km² | Q's food rules at the original scale |
| H | 12 | 10 years | 1,622 km² | Q and a communal meal ordered by hunger |

One step is an hour. Each year lasts 365 days (8,760 hours), totalling up to 1,752,000 steps per main run. All use the same mild seasonal calendar, physical travel, closed populations, social rules and local learning. Magic and external language models are off. These are opt-in experiments. Normal worlds and earlier saves keep their existing rules.

### Why these scales?

[New estimations of habitable land area and human population size at the Last Glacial Maximum](https://www.sciencedirect.com/science/article/pii/S0305440315001211) reports an ethnographic median of 0.0444 people/km² and a mean of 0.1223 for Binford's data. We use the median as a **sensitivity target** against the earlier 0.11. With 72 founders that gives 72 / 0.0444 = 1,622 km². Neither density is an estimate for this population 75,000 years ago. [Nonlinear scaling of space use in human hunter–gatherers](https://pmc.ncbi.nlm.nih.gov/articles/PMC1810510/) also cautions against assigning a universal area to every additional person.

[Hunter-Gatherer Energetics and Human Obesity](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0040503) reports mean daily distances of 5.8 and 11.4 km for adult Hadza women and men. Halving each distance gives illustrative outward walks of 2.9 and 5.7 km. We also show 4 km. Real trips include detours, searching, loads and work, as illustrated by [Gendered movement ecology and landscape use in Hadza hunter-gatherers](https://www.nature.com/articles/s41562-020-01002-7). These radii are diagnostic and impose no limit by sex or age.

| Walking distance one way | A · dry km² | B and R · dry km² | Increase |
|---|---:|---:|---:|
| 2.9 km | 108.53 | 128.74 | 19% |
| 4 km | 180.16 | 215.97 | 20% |
| 5.7 km | 285.13 | 381.91 | 34% |

An important exception is the opening stock. At a 4 km walk, A averages 283 patches holding 3.21 million gross plant kcal per world. B averages 141 with 1.60 million. The 1,020 patches in each world start with the same total stock across a pair, spread over a larger map in B. The three continental windows average just 81 patches with 0.93 million kcal in this range. These estimates count whole available units at the founding hour, before discovery, collection, processing and carrying costs. They exclude animal foods and regrowth.

A multi-source shortest-path search starts from all six founding hearths. It weights diagonal steps by √2, excludes blocked corners, allows mapped crossings and counts each reachable dry cell once. This is potential access at time zero. It gives no information to agents. An empty patch inside that area still contributes to land area. The pale green overlay stays fixed as camps move.

Going from A to R stretches each grid step from 166 to 261 metres. Starting people, camp coordinates in grid units and opening deer and boar counts are paired. The same patches represent larger strips of habitat. The existing model scales plant capacity and renewal and fish habitat with the square root of dry area, and adjusts ungulate carrying capacity. Distance affects travel cost, fatigue and net foraging returns. Some search limits and movement speeds are still expressed in grid steps. This changes physical reach per hour. **R tests the whole scale conversion**, including its effects on productivity and travel. It cannot isolate physical acreage at fixed speed and constant initial stocks per square kilometre.

### Food calendar and redistribution

* [Global hunter-gatherer population densities constrained by influence of seasonality on diet composition](https://www.nature.com/articles/s41559-021-01548-3) motivates measuring exposure through lean seasons alongside annual food totals. [Tubers as fallback foods and their impact on Hadza hunter-gatherers](https://pubmed.ncbi.nlm.nih.gov/19350623/) motivates keeping some underground food patches through shortages. In B and C an exhausted root patch of kind 3, 10 or 12 resists competitive replacement in winter. Depletion, grazing and seasonal production still apply.
* [Modeling Modes of Hunter-Gatherer Food Storage](https://doi.org/10.7183/0002-7316.77.4.714) describes different spatial arrangements of stores. In autumn B and C raise gathering priority to at least 1.12 when the pantry is below 3.5 standard ration days and the on-site cache holds less than 14 days of estimated demand. Harvest, preparation, loss, fuel, transport and spoilage retain their costs.
* [Camp stability predicts patterns of hunter-gatherer cooperation](https://pubmed.ncbi.nlm.nih.gov/27493770/) and [Household and kin provisioning by Hadza men](https://pubmed.ncbi.nlm.nih.gov/23813245/) describe variation in sharing and provisioning within communities. Our extension to intercamp logistics is a hypothesis. A returning visitor can carry dated news of a surplus. It ages out after seven days and a newer location report can supersede it. A donor protects 1.5 days at its recent estimated expenditure per person, previously 2,400 kcal per person per day. An actual messenger must collect and deliver the food. The cap remains four standard rations (9,600 kcal). An individual trip can fail or be refused. Parameters are scenario choices, including the reserve horizon and thresholds.
* [Hunter-gatherer residential mobility and the marginal value of rainforest patches](https://pubmed.ncbi.nlm.nih.gov/28265058/) motivates examining complete changes of residence when local returns decline. The existing movement rules still require information about a destination and people able to carry supplies. Seasonal moves are classified by arrival season. A move alone cannot identify its cause.

### Continental movement over 200 years

Each window started with 72 residents on a modern river map. In 478 of the 1,490 connected pairs of consecutive legs, the group returned directly to the previous site. Only 31 such returns occurred within 30 days of the first arrival. The map can follow these reversals in order. Movement within a valley did not maintain a reproducing population in any of the three runs.

| River | Residents at 200 | Last annual census with children | Completed moves | Distinct destinations | Direct returns | Median leg | Furthest displacement |
|---|---:|---:|---:|---:|---:|---:|---:|
| Danube near Vienna | 0 | 76 | 326 | 19 | 111 | 6.25 km | 36.76 km |
| Seine near Paris | 4 | 159 | 785 | 33 | 208 | 6.00 km | 42.08 km |
| Rhine near Mainz | 1 | 148 | 498 | 23 | 159 | 6.00 km | 33.00 km |

The Danube population died out during year 138. The five survivors across the other two maps had no children under 15 at year 200. C had 278 hunger deaths in 597 total deaths. The three closed windows offer a view of movement under sparse initial resource placement. Their larger area does not provide immigration, additional founding groups or proportionally more food patches. These exploratory cases cannot compare the survival prospects of real continents and islands.

### How much did scale alone change?

By year five, A had 406 residents and 558 cumulative hunger deaths, R had 734 and 237, and B had 766 and 205. In all 12 pairs, R had a lower hunger death rate than A (mean difference −14.00 per 100 person-years, 95% paired bootstrap interval −17.37 to −10.48). Adding the seasonal and sharing rules in B only improved the rate in six pairs against R (mean −1.06, interval −3.58 to +1.26). The strongest signal in this short comparison comes from the scale change, which also changes movement and renewal. The experiment cannot assign that benefit to sharing alone.

### Why did hunger persist?

[Hunter–gatherers have less famine than agriculturalists](https://pmc.ncbi.nlm.nih.gov/articles/PMC3917328/) reports less frequent famine among foragers after controlling for habitat quality. That comparison concerns food crises at society level. It does not specify a Paleolithic annual risk of dying from starvation. In [Longevity among hunter-gatherers, table 5 and discussion](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/GurvenKaplan2007pdr.pdf#page=20), illness accounts for the majority of deaths in most sampled groups. Illness and poor nutrition also interact. Repeated mass deaths from hunger in an ordinary year prompted the following checks. No ceiling on deaths or floor on rations was introduced.

**First five years, all twelve worlds.** The death observer captured 558 deaths attributed to hunger in A and 205 in B. Of these, 302 and 108 were children under 15. Spring accounts for 401 and 146 respectively. Every case coincided with another camp having more than two days of food for its own residents. Only 55 in A and 70 in B had such a camp at a known address inside the messenger distance screen. No stock was present in the home pantry or local cache for 557 in A and all 205 in B. The exception was an infant in A on seed 4943. Its camp pantry held 24,619 kcal at death but had been empty for 163 of the last 168 hourly snapshots. The timing of access matters.

**Transport.** In B, 114 of the 205 losses coincided with food in the group's own remote caches, including 90 with at least four standard rations elsewhere. [Food storage, mobility, and the density-dependence of hunter-gatherer movement ecology](https://www.sciencedirect.com/science/article/pii/S2352409X24000695) motivates examining storage together with moves. D lets carriers take local cache food up to the existing move allowance of four standard rations each. A camp can dispatch a fit adult when risk-adjusted supplies fall below five days and check again at 09:00 after the usual 06:00 check. Longer routes to a remembered cache (up to 14 km and 56 steps) need remaining food, positive expected net return and a round trip estimated at 60 hours or less. A fresh surplus report can advance a request by a day. The courier uses the existing weight-based cache load limit. All withdrawals are physical. A remote surplus is never credited to a home from a report.

**Abandoned work.** In B on seed 4943, camp 1 left more than 330,000 kcal behind on moving in late winter. In the 24 hours starting 370 elapsed days after launch, people older than 14 recorded 83 daytime gathering hours between 07:00 and 19:00 and delivered no food. There were 83 plant units within 12 cells at the end of that interval. Energy reserves can hold the hunger score near 85. The previous rule discarded unfinished work every hour above 82. When one field unit required a second hour, work repeatedly restarted. E allows an empty-handed worker to finish the first unit before returning. Danger, thirst, fatigue, a depleted site or insufficient time to walk home can still interrupt work. F tests the interaction with D.

**Smaller portions.** A field unit represents 2,100–2,300 kcal of underground food. It does not represent a single root. The [published field rates for Vigna frutescens](https://collections.lib.utah.edu/dl_files/c2/1a/c21ac8166da4456225f31cae41f306195932a89c.pdf#page=9) span 1,615–1,955 gross kcal per working hour on a patch. The simulation interpolates by skill. These are illustrative returns once a patch has been found. They cannot establish a universal time for digging by hand. [Evidence for plant root foods in Mesolithic Europe](https://link.springer.com/article/10.1007/s00334-022-00882-1) supports considering several underground foods but supplies no rate for the simulated population.

Q divides an hour on site into up to four local work intervals, with 20 pieces per field unit (105–115 kcal each). An interrupted dig retains the harvested pieces and discards residual unfinished credit. The world still updates travel, danger and metabolism hourly. Following [Hadza observations of consumption away from camp](https://content.csbs.utah.edu/~hawkes/Hawkes_al89hardworkingHadzaGrams.pdf#page=5), the model lets a very hungry person eat some of the first quarter's generic edible tubers, retaining at least one piece to carry. This excludes other root and rhizome types. The quantity is an experimental choice. Field intake reduces hunger directly and never enters home deliveries. Q is a separate comparison against B. It does not include D.

### Testing fixes separately

These follow-ups were chosen after diagnosing the first runs. They use the same seeds. They are exploratory comparisons on known cases, with no independent validation set.

| Arm | Residents at 5 years | Hunger deaths through year 5 | Residents at 10 years | Deaths, all causes through year 10 | Hunger deaths through year 10 | Hunger deaths per 100 person-years through year 10 |
|---|---:|---:|---:|---:|---:|---:|
| B | 766 | 205 | 664 | 555 | 367 | 4.83 |
| D | 771 | 196 | 696 | 550 | 348 | 4.47 |
| E | 940 | 35 | 901 | 383 | 139 | 1.52 |
| F | 907 | 61 | 856 | 405 | 179 | 2.03 |
| Q | 912 | 49 | 928 | 340 | 99 | 1.09 |
| S | 629 | 335 | 622 | 589 | 412 | 5.92 |
| H | 935 | 35 | 931 | 350 | 103 | 1.11 |

Q reduced hunger mortality compared with B on 12 of 12 seeds at year 10. The mean paired change was −3.77 deaths per 100 person-years (95% paired bootstrap interval −4.71 to −2.84). Finishing the first unit in E also improved the rate in all pairs. The additional difference between Q and E was uncertain (−0.40, interval −0.99 to +0.16). Earlier transport alone also had an uncertain effect (D minus B −0.39, interval −1.52 to +0.82). No further improvement from adding transport to E was demonstrated.

Going back to 655 km² with Q's rules (S) increased hunger deaths from 99 to 412. There were 227 winter and 165 spring losses in S, compared with 44 and 47 in Q. The difference is consistent with a seasonal constraint that remains even after fixing incomplete harvests. It applies to this scale conversion, including differences in travel and renewal. The walking distance recorded in S over ten years was 6.07 km per resident-day, compared with 9.48 in Q. Both include children and everyone who stayed home.

On seed 4943, for the same camp identifier and time interval as the 83-hour incident, E recorded 11 daytime gathering hours and 23,100 kcal of total food delivered, Q recorded six hours and 16,960 kcal. Both histories had already diverged by then. The [code-level check](../../tests/range.test.mjs) isolates the original failure by starting a hungry person with an empty basket at the same patch. In Q the first 15 minutes yield 460 kcal in that test, with 345 eaten on site and 115 carried. These are example quantities at a high skill level. Processing, tool use, plant species and soil vary in real settings.

### Hunger and access to a meal

[Modeling of lipid and protein depletion during total starvation](https://pubmed.ncbi.nlm.nih.gov/15165997/) motivates testing the sensitivity to starting reserves. Our diagnostic isolates food deprivation in the model. It holds hydration, warmth and other hazards constant, sets starting hunger to zero and health to 100 and keeps each founder's body and normal reserve. For 504 adult founders, the median model time until death in this artificial test was 36.42 days without travel (range 26.96–46.04), or 33.52 days walking 10 km daily (25.42–40.71). With reserves artificially depleted at the start it was 12.46 days without travel. These outputs are properties of the simulation. They have no clinical predictive value. Real conditions and coexisting risks vary. There is no 30-day countdown.

An [Agta resource-transfer experiment](https://discovery.ucl.ac.uk/id/eprint/10057092/1/Mace_FriendInNeed_AcceptedManuscript.pdf#page=3) motivates a test of sharing by need. In H, when the food available at the hearth falls short, the largest current hunger scores are reduced first until they meet the next tier. Equal scores share equally to within one kcal. Children and lactating residents get priority for tied remainders. Children can still enter the queue with a smaller deficit. Infants under six months rely on nursing. An eligible keeper can open the group's own local cache. Personal provisions remain with the traveller, and food cannot jump between sites. The allocation rule is an explicit hypothesis.

The co-resident file follows every death attributed to hunger in Q and H over ten years. It excludes the deceased. The hungry and high columns count others with hunger scores of at least 48 and 82. The pantry and cache columns measure communal food, carried counts personal provisions within six grid steps and bodyKcal measures internal reserves. None of the latter reserves can be handed to another person as a ration.

The field file covers the 168 hourly snapshots before each death. Food and expenditure flows start 168 hours earlier and end at the death callback. Empty hours count snapshots without pantry or local cache food. Noon counts sample seven noons. Visibility is computed from each member aged 12 or over, using personal daytime sight distance and a clear path. The feasible screen additionally requires a walker free of cargo, sufficient energy, acceptable thirst, no current wound, time for work and return before evening, and a positive estimated net harvest. This is an upper bound on opportunity. It omits duties, competing claims and risk. At death the plant energy and game counts use the same path-based 4 km screen from the hearth as the map. Game must meet the model's age and species rules. It may still be fleeing or require a party. The same patches and people can appear in overlapping incident windows. Do not sum those snapshots as independent food stocks. The first and last plant and game estimates are relative to the occupied hearth at each time. Check movingHours for relocations. Workers are residents aged 12 and up irrespective of health. Attempts count strikes credited to the camp's hunters. A joint hunt may be credited to a different camp.

### When food is still on the map

The [incident viewer](index.html#incidents) covers all 202 hunger deaths in the ten-year Q and H runs. Select an island and camp and step through the deaths in order. A week's incoming food here counts plant, meat and fish deliveries. It excludes transfers, old stock and consumption in the field. Edible plant energy is gross stock at the snapshot. It can change substantially during that week.

| Deaths with this observation | Q (99) | H (103) |
|---|---:|---:|
| Empty pantry and local cache at death | 98 | 103 |
| Empty at all 168 hourly checks | 91 | 99 |
| Weekly deliveries below one fifth of expenditure | 55 | 65 |
| Plant stock within a 4 km walk at death | 56 | 13 |
| Huntable game within that walk at death | 28 | 3 |
| Both plants and game within that walk | 23 | 0 |
| Neither plants nor huntable game within that walk | 38 | 87 |
| Plant energy at the start of the week at least equal to that week's expenditure | 25 | 0 |
| Plant energy at death at least equal to the previous week's expenditure | 28 | 2 |
| Possible gathering trip at one or more noon checks | 68 | 61 |
| Game in sight at one or more noon checks | 54 | 38 |
| Game in sight at a noon check but no meat delivered that week | 46 | 34 |
| No other resident aged 12 or over left in the camp group | 29 | 0 |
| No other adult aged 18 or over left in the camp group | 32 | 0 |
| Another member near the hearth had hunger below 48 | 38 | 0 |
| Deaths under age 15 | 52 | 71 |

**What happened after a possible sighting?** Of the 54 Q windows with game in sight at noon at least once, 27 recorded some time hunting, 15 recorded a strike and seven recorded a kill. The H counts were 38, 26, 14 and three. These are counts of overlapping weeks, not a hunting success rate. There is no guarantee that a hunter saw the same animal, was fit to pursue it, had enough partners or could reach it. Meat can also arrive from an older kill.

**One camp's history.** In Q, island 13883, camp ID 1, the first hunger loss occurred at hour 19,136 after launch. Over the preceding week, the group received 97,115 kcal of plants, 18,600 of fish and no meat against expenditure of 247,690. Someone aged 12 or over could see game at all seven noon checks. The group recorded 15 person-hours of hunting, two strikes, no kills and 200 person-hours of gathering. Plant stock inside the 4 km walk rose from 315 kcal a week earlier to just 25,185 kcal at that first death. By hour 19,711, the last adult had died and six children remained, aged 1, 3, 6, 7, 10 and 10. The model prevents them from independently gathering and hunting. At hour 19,947 there were 488,885 plant kcal nearby, one huntable animal, no deliveries for the last week and no survivors. This increase in gross stock coincided with the loss of workers and seasonal recovery. Across Q, 22 of the 28 deaths with at least a week's worth of gross plants nearby left no adult aged 18 or over in the group. Workers aged 12–17 may still forage. In 20 of those 28 cases nobody aged 12 or older remained. Conversely, in five Q cases there was at least a week's worth of plant energy at **both** ends of the window and at least one resident aged 12+ at both checks. A shortage of capable workers alone cannot explain everything. In H no camp began the observed week with this much nearby plant energy.

**Five cases with a substantial standing crop and potential workers at both checks.** All five occurred in Q. The two windows from island 8563 end five hours apart. On these two occasions the diagnostic found no profitable round trip at the seven noon checks, despite 113,400 gross kcal at the start and end of both weeks. The screen only checks once a day and can miss opportunities at other hours.

| Seed / camp ID / person | Residents aged 12+ at start → left after death | Feasible noons | kcal eaten from stock / spent by group |
|---|---:|---:|---:|
| 13883 / 1 / 21 | 3 → 1 | 2 | 27,380 / 109,311 |
| 13883 / 4 / 95 | 8 → 9 | 7 | 199,105 / 199,462 |
| 5869 / 8 / 39 | 3 → 2 | 5 | 69,558 / 94,296 |
| 8563 / 1 / 20 | 4 → 1 | 0 | 24,800 / 105,248 |
| 8563 / 1 / 21 | 4 → 1 | 0 | 24,800 / 103,377 |

**Even a productive patch can fall short.** In Q, seed 5869, camp ID 8, person 13, gross plant stock within 4 km was 135,441 kcal at death. The group spent 78 person-hours gathering, 74 fishing and 181 heading home, including trips for other tasks. It received 47,382 plant kcal and 34,100 fish kcal against 110,156 kcal spent. This shows a delivery shortfall. It does not show that the group exhausted all possible ways to gather. In all 99 Q cases another camp had more than two days of food, but only ten had such a camp at a known address within the messenger distance screen. In 55 cases the group itself held food at a different location.

**The stocked exception.** In Q, island 13883, camp ID 4, person 95 was an infant about a month old. The mother had died of background mortality 387 hours earlier. The pantry held food throughout the week and the local stores together held 377,054 kcal at death. A potential nursing helper was nearby. Milk production in the model is limited and shared with a helper's own infant. A supply of solid food is insufficient to establish milk access. This incident requires a separate care audit.

**Distribution changes who bears the shortage.** H had fewer hunger deaths through year five (35 versus 49), but the difference did not persist through year ten (103 versus 99). The paired rate fell on four islands and rose on eight (mean H minus Q −0.05 per 100 person-years, interval −1.00 to +0.74). In 102 of 103 H incidents every other living member scored at least 48 for hunger, and in 87 all scored at least 82. The other members in 95 incidents still had some internal energy reserves between them. H reduced unequal hunger at the hearth but left many children exposed. These histories diverge after the first changed meal. The counts do not estimate individual counterfactual outcomes. Replacing child priority with this rule alone is not supported.

### Reading the evidence

The annual census records endpoint counts and cumulative flows. An island with one living adult counts as inhabited. We report children under 15 separately. Extinction ends execution immediately. Subsequent censuses carry zero residents and freeze cumulative counters and exposure. The carried flag identifies these rows. Every completed census checks population and calorie conservation. A is compared against the archived G counts and available checkpoint hashes through year 50.

Rates use all resident-hours after each tick divided by 8,760. Seasonal rates use hours spent in each season. The hunger label is the model's assigned cause at death, which can include concurrent illness or injury. Empty weeks are weekly **person snapshots** with no food in the home pantry or local cache. Separated weeks are the subset where some other occupied camp had over two days of food. These are snapshots, not the number of continuous starving days.

The first five years of A and B and the first ten of Q are replayed with a passive observer recording every hunger death at the time of loss. We check the counts, travel, food transfers and available hashes against the original runs. The home flag means within six grid steps by direct distance. A known donor has a current matching location reported within a year and over two days of food at the time of death. The withinLimit flag additionally requires a grid route of at most 24 steps with an empty pantry, otherwise 52 steps. These are optimistic screens. A sick traveller, a prior request, limited carrying capacity or a delayed return can still prevent delivery. A positive pantry at death does not establish that the person could eat in time.

Rates in the baseline and treatment columns pool exposure across worlds. The paired mean gives each island equal weight. Paired effects use the same 12 seeds on each side. Mean, median and direction counts refer to the difference per pair. Intervals use the 2.5th and 97.5th percentiles of 10,000 resampled sets of paired seeds (random seed 731). Raw cumulative deaths depend on how many people lived long enough to be at risk. Compare exposure-adjusted rates as well. The short R arm only supports attribution for the first five years.

The three mainland runs use the [existing Earth atlas](../earth.md) with 70 × 52 km windows near Vienna (48.15° N, 16.30° E), Paris (48.89° N, 2.40° E) and Mainz (49.90° N, 8.35° E). They have modern rivers, simplified crossings and a common seasonal model. All migration is internal. There are no arrivals from outside the frame. The map draws departure and arrival points, with the travel distance estimated by the simulation's grid step count. A diagonal costs one step in this estimate. The access overlay uses geometrically weighted distances instead. A reversal means consecutive completed legs of the same camp from P to Q and back to P. A destination is a distinct arrival coordinate across all camps. Maximum displacement is the straight-line distance from each camp's first recorded departure to any of its arrivals, maximised over camps.

## Reproduction

Use Node 22 and Python 3. Run from the project root with a fresh, empty output directory supplied in `TRIALS`. Each command is independent per world. Existing raw traces are protected against overwrite.

```sh
set -eu
: "${TRIALS:?Set TRIALS to a fresh directory}"
mkdir -p "$TRIALS"
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in A B
  do
    node experiments/range.mjs "$TRIALS" "$arm" "$seed" 200
    node experiments/range-loss.mjs "$TRIALS" "$arm" "$seed"
  done
  for arm in D E F Q S H
  do
    node experiments/range.mjs "$TRIALS" "$arm" "$seed" 10
  done
  node experiments/range-loss.mjs "$TRIALS" Q "$seed"
  node experiments/range-loss.mjs "$TRIALS" Q "$seed" --peers
  node experiments/range-field.mjs "$TRIALS" Q "$seed"
  node experiments/range-field.mjs "$TRIALS" H "$seed"
  node experiments/range.mjs "$TRIALS" R "$seed" 5
done
for seed in 6648 731 2089
do
  node experiments/range.mjs "$TRIALS" C "$seed" 200
done
node experiments/range-land.mjs "$TRIALS/maps.json"
python3 -B experiments/range-report.py "$TRIALS" docs/range
node experiments/range-fasting.mjs >docs/range/fasting.csv
node experiments/range-check.mjs
node --test tests/range.test.mjs
node tests/range-view.mjs
```
