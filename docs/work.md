# Who hunts on the island?

## Current game

The first story uses island 6648. Meiron and Yaram pursue a boar. The game follows Yaram as he carries seven portions home. This example was selected to show an uninterrupted hunt and delivery. It is separate from the islands used for measurement. The simulation makes the decisions at run time.

We compared five years on the same nine islands before and after the change. We then checked the revised model on nine more islands without adjusting it. Each column gives a share among adults aged 18 or older. One hour means one person's current activity. Time spent tracking, waiting or returning can differ from the number of people involved in successful hunts.

| Measure | [Original](work.json) | [Revised](work-specialized.json) | [Nine new islands](work-holdout.json) |
| --- | ---: | ---: | ---: |
| Men's share of hunting hours | 52.7% | 89.0% | 92.1% |
| Men's share of participations in successful ungulate hunts | 51.7% | 85.5% | 90.0% |
| Men's share of participations in successful boar hunts | 55.3% | 90.4% | 95.7% |
| Women's share of plant gathering hours | 49.1% | 65.8% | 67.7% |

In the nine new worlds men logged 39,181 hunting hours and women logged 3,382. Among participants in successful ungulate hunts we counted 685 male and 76 female appearances. Mothers with a living child younger than three logged zero hours hunting in those worlds and three hours in the revised first nine. Across the first nine worlds, total participations in successful ungulate hunts fell from 1,579 to 863. Specialization has consequences for food acquisition. Its longer-term ecological and demographic effects remain untested.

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

Women account for 25,665 of 54,290 adult hunting hours (47.3%) and 112,052 of 227,997 gathering hours (49.1%). Their hunting share ranges from 38.5% to 57.8% across islands. The ungulate column covers boar, deer, bison, moose and ibex. The records count participations, including repeat appearances by the same person. They cannot tell us how many hours were spent attacking each species.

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
