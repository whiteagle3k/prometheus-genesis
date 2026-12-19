# Who hunts on the island?

In the opening hour of Fate, nine women and two men choose to hunt across the six camps. Five people target the same boar. The camera looks for someone already at work and ranks hunting first. It finds Ruta, a 28-year-old woman without children. Her highest scores are hunting (0.696), exploring (0.654) and gathering raspberries (0.444). These scores rank actions for one person. They are not probabilities.

## What happens over five years?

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

Reproduce with `node experiments/work.mjs` from the project root. The program writes JSON to standard output. Its observations do not use any simulation randomness.
