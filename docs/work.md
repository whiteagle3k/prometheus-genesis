# Who hunts on the island?

[Read the field studies and archaeological evidence](hunting-research.md)

## Current game

The first story uses island 6648. Meiron and Yaram pursue a boar. The game follows Yaram as he carries seven portions home. This example was selected to show an uninterrupted hunt and delivery. It is separate from the islands used for measurement. The simulation makes the decisions at run time.

We compared five years on the same nine islands before and after the change. We then checked the revised model on nine more islands without adjusting it. Each column gives a share among adults aged 18 or older. One hour means one person's current activity. Time spent tracking or waiting can differ from the number of people involved in successful hunts.

| Measure | [Original](work.json) | [Revised](work-specialized.json) | [Nine new islands](work-holdout.json) |
| --- | ---: | ---: | ---: |
| Men's share of hunting hours | 52.7% | 89.0% | 92.1% |
| Men's share of participations in successful ungulate hunts | 51.7% | 85.5% | 90.0% |
| Men's share of participations in successful boar hunts | 55.3% | 90.4% | 95.7% |
| Women's share of plant gathering hours | 49.1% | 65.8% | 67.7% |

In the nine new worlds men logged 39,181 hunting hours and women logged 3,382. Among participants in successful ungulate hunts we counted 685 male and 76 female appearances. Mothers with a living child younger than three logged zero hours hunting in those worlds and three hours in the revised first nine. Across the first nine worlds, total participations in successful ungulate hunts fell from 1,579 to 863. Specialization has consequences for food acquisition. See the [100-year comparison](work-century.html) for the longer trajectories.

### Hunting time by prey

Each cell gives men's share of adult hunting hours. The last two columns show the underlying counts on the nine new islands. These hours include travel toward the target and waiting for partners. Carrying and butchering are separate. A person can spend many hours trying to assemble the five people needed to attack an elephant. Each hour counts regardless of the outcome.

| Prey | Original | Revised | Nine new islands | Men's hours | Women's hours |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mountain hare | 53.9% | 75.1% | 75.8% | 1,856 | 594 |
| Alpine ibex | 59.5% | 86.9% | 83.0% | 561 | 115 |
| Red deer | 47.8% | 81.9% | 84.4% | 1,472 | 272 |
| Wild boar | 49.4% | 88.3% | 91.3% | 1,601 | 153 |
| Moose | 48.9% | 88.9% | 90.3% | 3,979 | 427 |
| European bison | 50.6% | 88.0% | 92.1% | 17,563 | 1,499 |
| Straight-tusked elephant | 56.5% | 93.2% | 97.4% | 12,149 | 322 |

The observer reads the highest-scoring option recorded when each person chooses to hunt. This retains the prey after the animal dies. For each island and each demographic group, the sum of the seven prey counts must equal all hunting hours. The two largest targets account for 31,533 of 42,563 hours on the new islands. The overall share therefore depends heavily on those two species.

### Which assumptions drive the result?

[Counts by seed and scenario](work-sensitivity.csv) · [Research notes](hunting-research.md)

We repeated the same five years with four variants on all 18 islands. The first nine and the nine holdouts appear in the CSV as paired and holdout. Each row below pools the 18 islands. The earlier original rules are available for the first nine only and are excluded here. The ungulate category covers deer, boar, moose, ibex and bison.

| Variant | All adult hours hunting ungulates | Men's share of those hours | Men's share of successful participations for those species |
| --- | ---: | ---: | ---: |
| Revised game | 61,385 | 89.3% | 87.6% |
| Without the extra spear force adjustment | 66,888 | 73.0% | 69.4% |
| Without founders' skill specialization | 64,673 | 84.2% | 79.6% |
| Without extra pregnancy and infant care weights | 69,021 | 80.4% | 79.8% |
| Without all three, keeping the prey risk rule | 62,571 | 55.7% | 55.6% |

Removing the additional spear adjustment produced the largest shift among the three individual changes. Men's share of time hunting ungulates declined on all 18 islands. Body size and individual strength still affected the decision. Removing the additional care weights also reduced that share on all 18 islands. Removing the initial experience gap reduced it on 14. These effects interact. Each change can alter the prey left for others, later opportunities to practise and the number of people available to join a party. The differences cannot be added together.

To repeat these controls, make separate copies of the revised engine. In [subsistence.js](../src/subsistence.js), let `thrust` return `power` directly for `no_extra_force`, make `experience` a no-op for `no_initial_specialization`, or let `careLoad` return zero for `no_care_weight`. Apply all three changes for `risk_only`. Leave `huntWeight` intact. Run the two revised commands below for each variant. Keep the two sets separate until summing counts. The game itself retains the revised rules.

### What changed

[Measurements of grip strength among Hadza foragers](https://pmc.ncbi.nlm.nih.gov/articles/PMC7540945/) find greater strength on average among men. [Another study](https://www.sciencedirect.com/science/article/pii/S1090513814000816) connects upper-body strength to men's hunting reputation among the Hadza. Neither measures Palaeolithic spear force. We distinguish these findings from the following [game assumptions](../src/subsistence.js).

- The body model already uses age, mass and individual strength. A separate adjustment for spear force develops between ages 12 and 19. At maturity the factors are 1.13 for males and 0.83 for females. There is overlap. This adjustment leaves inherited values, energy expenditure and walking speed unchanged.
- The founders have a history of practice before the player arrives. Among trained founders, women start with 65% of their original spear rating and a gathering score of 0.65. Men keep their original spear rating and start at 0.35 in gathering. This also affects fishing because it uses spear skill. People born during play learn by observation, teaching and practice.
- A large animal requires enough force and skill to outweigh its injury risk. Hares use a separate, less demanding rule. Pregnancy progressively reduces the appeal of dangerous hunts. A mother with her youngest living infant under three gets a 90% reduction in the score for large game, a 40% reduction for hares and a 28% increase for plants. There is no quota. Infant care still uses a simplified mother-first rule. It has no routine handover between carers.
- New Foragers games, Fate, the race and new hosted simulations use these rules. Older saves and the original research controls keep their rules. The 5,000-year experiments began before this change. The short trials mainly measure the founding generation.

## Original game

In the original opening hour of Fate, nine women and two men choose to hunt across the six camps. Five people target the same boar. The camera looks for someone already at work and ranks hunting first. It finds Ruta, a 28-year-old woman without children. Her highest scores are hunting (0.696), exploring (0.654) and gathering raspberries (0.444). These scores rank actions for one person. They are not probabilities.

### Original five-year observations

[Hourly sampling code](../experiments/work.mjs) · [Counts by island](work.json)

We ran nine closed islands for five model years each, using the Fate setup with inventions and no interventions. At the start of every hour we counted each living adult aged 18 or older once. One hour of hunting includes the approach and waiting for companions. Butchery, fishing and carrying are separate tasks. One successful group hunt can leave a memory with several people.

| Adults at each observation | Hours observed | Hunting per 1,000 hours | Gathering per 1,000 hours | Participations in successful ungulate hunts |
| --- | ---: | ---: | ---: | ---: |
| Men | 1,488,349 | 19.23 | 77.90 | 816 |
| Women | 1,484,131 | 17.29 | 75.50 | 763 |
| Women with a living child under three | 547,874 | 9.46 | 87.04 | 116 |
| Other women | 936,257 | 21.88 | 68.75 | 647 |

Women account for 25,665 of 54,290 adult hunting hours (47.3%) and 112,052 of 227,997 gathering hours (49.1%). Their hunting share ranges from 38.5% to 57.8% across islands. The ungulate column covers boar, deer, bison, moose and ibex. The records count participations, including repeat appearances by the same person. The hourly records above include preparation and pursuit. They cannot isolate time spent striking an animal.

All founders start with a common distribution of spear skill at a given age. The choice considers available prey, camp needs, strength, skill, caution, mood and competing tasks. Estimated strength partly reflects body size. An infant usually stays with its mother and consumes some of her food and water budget. Pregnancy and infant exposure do not directly penalize a dangerous hunt in this ruleset. Helpers cannot routinely take a shift while a parent goes out. The model also lacks learned roles within families. A lower hunting rate among mothers could partly reflect when children are born relative to the depletion of prey. The comparison cannot isolate the effect of childcare.

## What can the evidence tell us?

In [Venkataraman and colleagues' review of recent foragers](https://www.sciencedirect.com/science/article/pii/S1090513824000497), men typically hunt medium and large game more often. Women commonly gather plants, care for children and sometimes hunt. Methods, prey and local circumstances matter. [Martu women in Australia](https://www.journals.uchicago.edu/doi/10.1086/587700) often hunt small, relatively predictable prey. [Observations among the Agta](https://pmc.ncbi.nlm.nih.gov/articles/PMC8090817/) also show that children and adults other than the mother can provide care.

The division of labour among Neanderthals [remains disputed](https://discovery.ucl.ac.uk/id/eprint/10060002/7/French_2019%20HGR.pdf#page=16). A [burial with hunting equipment in the Andes](https://www.foragerarchaeology.org/papers/Haas2020.pdf#page=1) is about 9,000 years old. It cannot establish hunting frequencies 75,000 years ago. A share of societies where women hunted at least once would also answer a different question from the share of hours they spent hunting. We have no defensible numerical target for either founding population.

## Reproduce

Run these commands from the project root. Each writes JSON to standard output. Observation consumes no simulation randomness.

```sh
node experiments/work.mjs --baseline
node experiments/work.mjs
node experiments/work.mjs --holdout
```

## One century on nine paired islands

[Compare the histories](work-century.html) · [Annual observations](work-century.ndjson) · [Signals and inventions](living-knowledge.html)

We continued the comparison on the second set of nine seeds. The simulator checks starting traits, wildlife and plant stocks, the weather stream at each midnight, and the previous five-year hunting hours. Decisions can change later draws in the other streams. Each island is counted once in paired medians. Pooled totals weight large islands and unusually long hunting histories more heavily.

| Measure through year 100 | Original | Revised | Median paired change |
| --- | ---: | ---: | ---: |
| Residents at year 100 | 1,651 | 1,874 | +18 |
| Successful hunts | 5,669 | 4,331 | +10 |
| Meat delivered | 45,294 | 42,216 | +3 |
| Camp-days with severe hunger | 2.96% | 3.22% | −0.22 percentage points |
| Lessons in techniques | 15,360 | 17,710 | — |

The revised worlds delivered less meat in all nine pairs after five years and only four pairs after 100. At 100 years, the largest loss was 4,017 portions on one island. The median gain was just three portions. Severe hunger decreased on five islands and increased on four. Seven islands ended with more people. Paired population differences ranged from −27 to +96. Men's share of adult hunting hours rose from 52.7% to 88.8%. Meat accounted for just 0.80% and 0.68% of all food deliveries. Only one to six land species still had living individuals on the revised islands. Predicted diets and hunting roles depend on this severe ecological loss.

All nine revised islands discovered all eight techniques. First full knowledge appeared at annual samples between years 34 and 95. In one world, seed 1146, no living resident knew how to bind a spear point by year 93. The data distinguish independent invention, teaching and knowledge held by living people. There is no open-ended technology tree.

Use a fresh directory in `$WORK` to reproduce these results.

```sh
node experiments/work-century.mjs > "$WORK/work-century.ndjson"
node experiments/work-report.mjs "$WORK/work-century.ndjson" "$WORK/work-century.html"
cmp docs/work-century.ndjson "$WORK/work-century.ndjson"
cmp docs/work-century.html "$WORK/work-century.html"
node experiments/living-knowledge.mjs > "$WORK/living-knowledge.ndjson"
node experiments/knowledge-report.mjs "$WORK/living-knowledge.ndjson" "$WORK/living-knowledge.html"
cmp docs/living-knowledge.ndjson "$WORK/living-knowledge.ndjson"
cmp docs/living-knowledge.html "$WORK/living-knowledge.html"
```

The living knowledge report follows two selected histories. Seed 6648 uses the Discoveries opening. Seed 1146 repeats a revised island and checks population, living techniques, lessons and uses at every anniversary against the paired study. Each annual snapshot counts living speakers separately by context and form. Coining the same sound twice is possible. An absent form at one census could return before the next census. For each living practitioner the report follows the recorded teachers back to an independent inventor. The depth is the longest such chain for a technique, measured in successful transfers.
