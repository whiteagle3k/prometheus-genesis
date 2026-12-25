# Who can reach the food?

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Year ten](endpoints.csv) · [Summary](summary.csv) · [Paired contrasts](paired.csv) · [Individual histories](losses.csv) · [Daily observations](days.csv) · [Wolf windows](windows.csv) · [Matched months](comparison.csv) · [Root sensitivity](roots.csv) · [Three-year pairs](root-pairs.csv)

## Findings

Keep X experimental. Hunger deaths rose on 11 of the 12 inhabited islands. The mean paired increase was 13.25 deaths per island over ten years (descriptive 95% bootstrap interval 7.75 to 19.00). The final census was smaller on ten islands. The mean change was −12 people per island (−19.25 to −5.25).

| Ten years across 12 islands | V | X |
|---|---:|---:|
| Initial residents | 864 | 864 |
| Births | 434 | 404 |
| All deaths | 432 | 546 |
| Final residents | 866 | 722 |
| Final camps | 72 | 56 |
| Hunger deaths | 165 | 324 |
| Under 15, included above | 115 | 212 |
| In winter, included above | 91 | 109 |
| Hunger deaths per 100 person-years | 1.87 | 4.20 |
| Net plant kcal per work hour | 757.9 | 671.4 |
| Net meat kcal per work hour | 282.6 | 284.6 |
| Net fish kcal per work hour | −96.7 | −94.4 |

**Digging was the strongest lead.** Plants supplied about 96% of consumed food energy in both arms. Underground foods accounted for 53% of delivered plant energy. Plant returns fell on every island. X charged an extra 369 million kcal for adult digging, about 131 kcal per person-day across the whole population. The added processing time and slower child digging also reduce deliveries. In the first three years V, X and Xroots had 34, 135 and 34 hunger deaths, with 895, 804 and 895 residents left. Restoring V digging in X reduced deaths on ten islands, with one tie and one increase. The mean reduction was 8.42 per island (3.33 to 13.42). The equal totals hide differences between islands. This test isolates a group of rules. It cannot tell which cost matters most. Test by charging only active digging intervals and varying processing and child returns separately.

**Fishing and large game.** Catch per bank hour rose from 107 to 109 g. Trap catches increased from 305 to 764, yet fish supplied only 2.05 kcal per person-day in X. Fishing still cost more energy than it returned under full work-hour accounting. Large-game strike success moved from 38.67% to 38.97%. The paired interval for the change spans zero (−0.93 to +1.65 percentage points).

**Food access and care.** Deliveries rose from 2,267 to 2,808, contributing 9.91 versus 13.94 kcal per person-day averaged over everyone. Guest placements rose from 1,189 to 2,325. More requests can reflect greater need. Milk from helpers rose from 0.10% to 0.25% of transferred milk energy. Only one new eligible nursing guardian match was logged in X. There were 17 versus 29 hunger deaths under age one.

At death both home pantry and local cache were empty in 162 of 165 V cases and 315 of 324 X cases. The other nine X cases were all children. In the [case viewer](index.html#cases), choose **Follow Yarra** (X, island 4943, year 7). The infant received no milk in the final seven days despite a guardian nearby at death and 10.88 days of food at camp. The record cannot establish whether a capable nurse was available throughout. The food filter includes stocks at camp even when the child is elsewhere.

**Wolf survival.** No wolves remained in any of the 48 main worlds at year ten. Mean time to the last wolf increased from 2.63 to 2.88 years with people and fell from 4.93 to 4.26 without people. Both paired intervals include zero. The rule intended to prevent target switching changed zero choices.

Without people, X still had 2,747 boar across the islands at the starts of the final windows. From the comparable season a year earlier to the final month, sightings of eligible 10–35 kg boar fell from 32.9% to 6.1% of wolf-hours. Kills per 1,000 wolf-hours rose from 2.32 to 3.10, but deer and boar fell from 221 of 240 kills to 125 of 224. Intake covered 96.5% and then just 48.8% of expenditure. In the last month covering costs it was 109.7%. With people, visibility fell from 41.1% to 5.4% and energy coverage from 101.1% to 46.3%. These pooled observations point to prey accessibility and energy per kill as follow-up questions.

## Design

A is the archived [food shortfall model V](../shortfalls/README.md). B is X, an opt-in sensitivity experiment. Twelve matched seeds each begin with six camps of 12 people, eight wolves, 294 deer and 315 boar. The wildlife pair removes people before the first tick. All worlds use the full hourly clock, 365-day years, a closed frontier, local adaptive decisions, no magic and no remote model. Both main pairs run ten years, or 480 island-years in 48 worlds.

A separate replay of the inhabited controls records social and hunting counters with no casebook. The report checks its hashes against the main run at setup and years one and ten. This is a measurement check on the same worlds. After inspecting year three, we ran another 12 worlds for three years with the X digging and processing changes disabled (Xroots). The additional 36 island-years are an exploratory diagnostic. They do not contribute independent replications to the main contrast.

Initial conditions match. Choices can cause later random draws to diverge. The study compares the whole bundle. No target population or survival guarantee was imposed. These repeatedly studied seeds are unsuitable as an independent validation set. A measured parameter from a modern setting is a reference for a sensitivity test. It cannot establish a unique historical value for these simulated populations.

## Evidence and implementation

### Seasonal fishing

A [25-year brown trout migration study](https://link.springer.com/article/10.1007/s10750-021-04720-9) found riverine migrant medians of 240 g for females and 300 g for males. X uses the midpoint, 270 g, as a simple October–November catch proxy. Elsewhere it keeps 187.5 g. The [existing fillet calculation](../stewardship/README.md) gives 172 versus 119 kcal per adult. There is no separate age or sex composition for a reach. The change is seasonal yield per catch, with a matching change to cargo mass. Each catch still removes one adult from a finite pool. No additional fish enter the river.

[Stationary wooden fishing structures in Stone Age Denmark](https://www.cambridge.org/core/journals/proceedings-of-the-prehistoric-society/article/fishing-with-stationary-wooden-structures-in-stone-age-denmark-new-evidence-from-syltholm-fjord-southern-lolland/5A369D414D231A844450162B300CD53D) provide a much later analogy for concentrating fish. They do not establish this technology at 75,000 years ago. A practiced solo fisher can use two hours and a unit of nearby brush to install a three-day fence when supplies are low or trout are running. The camp gets up to three additional opportunities after 4, 8 and 12 hours between checks. Checking resets the clock for everyone. Joining a recent visible fishing effort affects the expected catch. Joint effort still requires two people working at the same reach. Fence lifetime, effort thresholds and delays are scenario choices. Reported kg per bank hour includes failed work and setup. Net kcal per hour also counts approach and loaded return.

### Moving food and visiting allies

[Hadza social networks](https://www.nature.com/articles/nature10736), [camp stability and sharing among Agta](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968462/) and a [model of mobility and demand sharing](https://www.nature.com/articles/ncomms6789) motivate testing help through known relationships. The numerical cutoffs below are modelling choices. An adult can consider an earlier departure when recent deliveries fall below 90% of estimated expense, with an additional midday check. Trusted or informed journeys allow a 3.5-day lead plus travel allowance. The request uses dated reports, never a remote inventory. The courier walks, carries a limited load and risks refusal. A donor retains 1.5 days at its recent burn rate.

Invitations from allies can now arrive year-round. At a declining camp below three risk-adjusted days of cover, a household can accept a dated seat offer up to 52 traversable steps away for 21 days. Seats and routes are checked. Placements can repeat and are counted at reassignment. Arrival is a separate observation of physical proximity. Aid deliveries measure accepted kcal entering the recipient pantry. Moving people creates no food.

### Milk and care

[Allomaternal nursing in humans](https://pubmed.ncbi.nlm.nih.gov/24991682/) reports variation even among foraging populations. The experiment retains the existing six-month milk-only threshold and complementary feeding schedule. When a mother is lost, the guardian search favours healthy, locally available lactating carers and gives preference to those without a young infant competing for milk. Travel and camp splits check availability for milk-dependent children. An allied guardian in contact can help nurse. A second helper can cover a shortfall after the first reaches her limit. The current infant's own mother still feeds first, and a helper's own young infant keeps priority. Actual transfers share a 30 kcal hourly production limit and charge the carer 1.25 kcal per kcal transferred. The other-milk share is a fraction of all milk kcal. It is not the fraction of infants receiving help.

### Underground foods and hunting

[Experimental and ethnographic comparisons of digging](https://pmc.ncbi.nlm.nih.gov/articles/PMC9250475/) report widely varying returns, including approximately 163 kcal/h for Hadza children digging roots and a comparative adult cost of 4.54 kcal/kg/h. X uses 163 as an age-eight reference, changing by 10% of that reference per year for the eligible children through age 11. Adult digging hours use the greater of the existing stationary cost and 4.54 times body mass in kg. Only the difference is added, leaving measured walking expense in place. The model still bills whole hours. It can overprice a short final dig or count some activity already implicit in the daily reference. The comparative adult rate is being tested as a gross cost.

[Hadza tuber composition](https://www.sciencedirect.com/science/article/pii/S088915750090961X) and [the debate over indigestible fractions](https://collections.lib.utah.edu/dl_files/6f/80/6f80eeaaee1db864e8a998aaa32a4247c5f43f13.pdf#page=24) motivate distinguishing edible material and processing. The existing [on-patch adult return range](../seasonal-trials/README.md) is retained before preparation. X reserves 5%, 10% and 15% of work capacity for tubers, generic roots and rhizomes. These fractions test sensitivity. No second fibre deduction is applied to prepared kcal. Xroots restores the original rates for all ages and original energy billing while retaining the other X interventions.

[Hadza hunting income](https://content.csbs.utah.edu/~hawkes/Hawkes_al91HadzaHuntingIncomeCAP.pdf#page=5) and [hunting and household transfers](https://content.csbs.utah.edu/~hawkes/Hawkesetal01CAhuntNucFams.pdf#page=6) illustrate the difference between sporadic large catches and reliable daily income. Camps learn to rank visible prey species using successful and failed strikes, with an initial weight equivalent to one success in four attempts. The multiplier is bounded between 0.5 and 1.5. Physical hit probabilities, injury and butchery remain unchanged. The study defines large game as estimated live mass of at least 20 kg. Strike success cannot be equated to success per hunter-day. Search, waiting and transport are included in the economic return where logged under those activities.

### Wolves

[Wolf spatial memory](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2022.768478/full) motivates short-lived avoidance of the site of a failed attack. A leader can retain a fleeing target from the preceding hour if still visible and eligible. When there is no direct quarry, up to three nearby adults can signal a direction. The cap is an analogy to the [group-size plateau in Yellowstone elk hunts](https://pubs.usgs.gov/publication/70037814), not a measured optimum for boar. No scout can score a remote kill. The existing physical strike conditions, prey evasion time, pack energy budget and carcass limits remain active.

The observer compares the final 720 hours with a non-overlapping 720-hour block ending closest to one year earlier, within 15 days of the target date. It also finds the most recent prior non-overlapping block in which intake covered expenditure. That second contrast deliberately selects a success and overstates a typical difference. Only islands with both observations contribute. The earliest records start on the opening morning. The last row may overlap the last fixed block and is marked terminal. Do not sum overlapping windows. A sighting is a living wolf-hour with at least one eligible boar, clear travel line and distance below 13 grid units. Preferred boar are 10–35 kg live. Solo means no other visible pack member within eight units. The final window is defined by the outcome and may include pack collapse. Associations here do not identify a unique cause of death.

## Interpretation and replication

Rates in summary.csv pool exposure. Each paired contrast in paired.csv averages within-island differences equally. Descriptive 95% intervals resample 12 matched island pairs with replacement 10,000 times using seed 731. A ratio undefined on any island is omitted from paired inference. Annual events accumulate from the start. Population counts are snapshots. Net food returns subtract full expenditure during food work, including failed attempts. See the [earlier ledger definitions](../shortfalls/README.md) for precise units, time windows and hunger attribution. Zero food at a midnight sample does not rule out daytime delivery.

Run with Node 22 and Python 3 from the project root using an empty working directory.

```sh
run_dir=$(mktemp -d)
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883; do
  for arm in V X; do
    for mode in settled wild; do
      node experiments/river-food.mjs "$run_dir" "$arm" "$seed" "$mode" 10 access
    done
  done
  node experiments/access-control.mjs "$run_dir" "$seed"
  node experiments/river-food.mjs "$run_dir" Xroots "$seed" settled 3 access
done
python3 -B experiments/food_access_report.py "$run_dir" "$run_dir/report"
node --test tests/food-access.test.mjs
node build.mjs
node tests/river-view.mjs --food-access
```

All populated fields from the earlier V annual table are checked, including world hashes at years 0, 1 and 10. The observer reconciles the previous V wildlife terminal windows, all annual hunger totals and individual histories. The CLI checks food, fish, energy, population and carcass ledgers. The browser test requires a local Chrome installation.
