# How a camp learns where to look for food

A forager returns from a patch of tubers. A younger campmate learns the place, the kind of food and roughly when it was found. Next spring the child may be old enough to gather there. The site could be empty by then. A memory earns a place in the search, and a basket still takes a real trip and real work.

## What informs this experiment?

| Evidence | Decision in EvoSim |
| --- | --- |
| [Jang et al. (2019), Travel linearity and speed of human foragers and chimpanzees during their daily search for food in tropical rainforests](https://www.nature.com/articles/s41598-019-47247-9) measured journeys to destinations out of sight. Mbendjele foragers took straighter paths in more familiar areas. | Personal memories can suggest destinations beyond current sight. Existing pathfinding and travel costs still apply. |
| [Veen et al. (2023), Development of embodied capital in the Congo Basin](https://www.frontiersin.org/journals/ecology-and-evolution/articles/10.3389/fevo.2023.935987/full) followed 27 BaYaka children aged about 4.5–17.1. Seasonal changes affected gathering, and botanical identification improved with age. | Learning can begin at five, years before the existing independent gathering threshold of twelve. Five is an exploratory cutoff. |
| [Lew-Levy et al. (2020), Who teaches children to forage?](https://www.sciencedirect.com/science/article/pii/S1090513819300443) observed 35 Hadza and 38 BaYaka children and adolescents. Peer teaching was more frequent than adult-to-child teaching in those samples. | Both adults and peers can share observations at the hearth. The model leaves teacher age and kinship proportions unconstrained. |
| [Woodward et al. (2012), Utilising Indigenous seasonal knowledge in northern Australia](https://onlinelibrary.wiley.com/doi/10.1111/j.1442-8903.2011.00622.x) related local seasonal knowledge to harvesting and fishing along the Daly River. | Timing matters. The temperate island uses its four seasons as a simplified proxy for local ecological cues. |
| [Venkataraman et al. (2017), Hunter-gatherer residential mobility and the marginal value of rainforest patches](https://pmc.ncbi.nlm.nih.gov/articles/PMC5373393/) describe an exception to the usual pattern of depletion. In 1975 Batek groups left some headwater areas for the annual floods and later used them. They also remembered places where yams were immature. | A well-supplied camp may temporarily spare a productive patch. Competing harvests and climate can still erase its value. |

These are modern field comparisons across different ecologies and economies. The observations support the mechanisms. None measures memory capacity, teaching frequency or reserve thresholds for people living 75,000 years ago. The [implementation](../src/seasonalKnowledge.js) uses the explicit scenario assumptions below.

## Personal observations and lessons

* Each successful withdrawal records plant identity, location, observed stock just before that withdrawal, season and time. A person retains four distinct sites per season. A fresh harvest refreshes the observation or replaces the oldest entry in that season's list. Lessons only fill free slots. An entry expires after eight years, long enough for an early childhood observation to guide a first independent trip.
* Once a week, a rotating learner at each settled hearth can acquire one current-season observation from a living campmate. Both must be at least five and within five grid steps of home. Teaching preserves the date and leaves the original stock estimate unchanged. The model abstracts conversation, gesture and demonstration into a single encounter. A migrant can carry the information to a new camp.
* During the matching season the expected return of a distant lead is weighted by `confidence / (1 + years since sighting / 4)`. Confidence starts at 0.75 for direct observations, 0.55 for lessons and 0.65 for a communal reserve. The coefficients describe a choice heuristic. They never multiply the actual harvest. A recent personal sighting takes precedence. An observed empty site suppresses this long-term lead for seven days, subject to a six-entry limit.

## When to leave food in the ground

A resident can bring back a proposal after seeing at least three whole units of roots, tubers, rhizomes, nuts or seeds left after gathering. A daily check accepts the proposal only at home with no load, within three days and with at least 2.5 reference days of food per resident. A camp can hold two such places for up to 180 days. A reference day is 2,400 kcal.

Members ordinarily skip a spared patch. They can finish work already in progress. At 1.25 days of food per resident or less, or an individual's hunger of at least 75 on the simulation scale, the restriction lifts. A reserve can then prompt a scouting trip even outside the original season. The first successful withdrawal reopens it. Camps share their own reserve designations internally. Other camps and animals remain free to use the same plants. These decisions never add stock to a pantry or a cache.

## How to read the counters

All counters accumulate from the start. The island is the unit of comparison.

* `learned` counts newly recorded personal harvest sites, including sites relearned after eviction. `lessons` counts successful transfers. `childLessons` counts transfers to learners under twelve.
* `seasonalVisits` counts selected long-term leads that came into direct view. `seasonalMisses` counts those without a usable unit at that point. A sighting can still end without a harvest. `annualVisits` counts visits based on observations at least 273 days old. `taughtVisits` counts visits based on shared lessons. These subsets can overlap.
* `reservesMade`, `reservesUsed` and `reservesExpired` count designations, first harvests that reopen them, and releases due to age or an empty camp. `reservedUnits` counts only the units in that first withdrawal. Further harvests remain in the ordinary gathering totals.

Run `node --test tests/seasonalKnowledge.test.mjs` to check missed visits, knowledge transfer, bounded memory, competing claims, emergency release and replay after a saved checkpoint.
