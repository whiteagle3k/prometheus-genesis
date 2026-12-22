# Can a small wolf population replace its breeders?

In the [earlier island experiment](wildlands/README.md), 86 pups were born across nine runs and 11 reached their first birthday. The median last day with a breeding pair was 760. The median last day with any wolf was 763. These observations raise two separate questions. Did enough pups survive to breeding age? Could the survivors find mates in time?

## What changed in the [200-year experiment](annual-persistence/README.md)?

* **Energy.** [Bryce et al. (2022)](https://link.springer.com/article/10.1186/s40317-021-00272-w) estimated daily expenditure for the same five male wolves in Denali at 21.8 MJ from accelerometry and 15.8 MJ from GPS-derived speeds. The wolf treatment tests the lower estimate. Both alternatives retain seasonal, size and age adjustments. The absolute energy capacity of the body stays fixed, so a lower expenditure also extends fasting endurance. The intake ceiling remains about 7 kg per day for a reference adult, an assumption informed by [refeeding after fasting in captivity](https://pubs.usgs.gov/publication/5223831).
* **Access to meat.** A hungry follower can use a fresh carcass within 1.5 cells even if the leader leaves. Every portion reduces the same stock. For a regional comparator, [Białowieża field observations](https://ibs.bialowieza.pl/g2/pdf/1356.pdf) measured 0.116 ungulates killed per wolf-day. The model also counts hares in its total kills. Species and time at risk matter when comparing rates.
* **Recruitment.** Island-born wolves of either sex can seek a partner at 22 months. This gives many spring-born wolves a chance to mate during their second winter. Birth still requires a compatible pair, food and gestation. A nearby adult from the same pack can lead a motherless pup from day 28. Energy supplied to pups comes from the provider. Neither the age threshold nor the helper radius is a measured field constant.
* **Early losses.** In the treatment the daily background risk over 56 days is `1 − (4.4 / 6.5)^(1/56)`. The denominator is the midpoint of the simulated 4–9 pups at birth. The numerator is Yellowstone's mean at den emergence, used as an approximate scale. Emergence and weaning occur at different ages. The field observation already includes some food and parental losses that the model also simulates, so the treatment can overstate early mortality. Check the actual pup outcomes separately.

## What happened on real islands?

**Isle Royale, Lake Superior.** Peterson and Page estimated winter-to-winter survival of the wolves already present at the first census. It ranged from 84–87% during growth to 49% during a crash. In 1983–86 it was 66–67%, with about two pups per pack joining the winter population each year. Table 3 of [The rise and fall of Isle Royale wolves, 1975–1986](https://isleroyalewolf.org/sites/default/files/tech_pubs_files/Peterson1988.pdf#page=7) shows how quickly the outcome changed.

| Winter interval | Opening count | Litters | Pups alive by next winter | Survivors from opening count | Closing count |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1981–82 | 30 | 3 | 0 of 9 seen in summer | 14 | 14 |
| 1982–83 | 14 | 4 | 13 | 10 | 23 |

Later, mortality fell while recruitment stayed low even without an obvious food shortage. The researchers considered disease during the crash, then inbreeding and chance variation in a small population. See [Population limitation and the wolves of Isle Royale](https://www.usgs.gov/publications/population-limitation-and-wolves-isle-royale).

In [Genetic rescue in Isle Royale wolves: genetic analysis and the collapse of the population](https://asu.elsevierpure.com/en/publications/genetic-rescue-in-isle-royale-wolves-genetic-analysis-and-the-col/), the apparent benefit of an immigrant faded after two to three generations as descendants interbred. [Genome sequencing](https://pubmed.ncbi.nlm.nih.gov/31149628/) documented extensive inbreeding. Only two island-born wolves remained in summer 2018. [The National Park Service began moving wolves to the island that autumn](https://www.nps.gov/articles/000/why-relocate-wolves-to-isle-royale.htm). End a comparison with an unassisted population before those releases.

**Pleasant Island, Alaska.** After deer disappeared locally, sea otters supplied an alternative prey source. In 2019 a daughter of the previous breeding pair bred with an immigrant male. This example combines access to marine prey with a route for new mates. Test these factors separately when comparing islands. [Eriksson and colleagues reconstructed the pack from genetic and diet records](https://pubmed.ncbi.nlm.nih.gov/38633525/).

## Checks for a 365-day simulation

These are comparisons with modern field observations. Local prey, climate, hunting pressure and connections to other populations vary among sites. Each row describes an outcome to measure across runs.

| Measure | Field observation | Simulation check |
| --- | --- | --- |
| Age at first litter | In [Age at first reproduction in wolves: different patterns of density dependence for females and males](https://pmc.ncbi.nlm.nih.gov/articles/PMC8059544/), Scandinavian medians were three years for females and two for males. At least one pup had to survive three weeks. | Record age at mating and at birth. A wolf born in April is only 22 months old in its second February. A strict two-year gate at mating can exclude that entire season. |
| Litter size and dispersal | [Yellowstone Wolf Facts](https://www.nps.gov/articles/yellowstone-wolf-facts.htm) reports 63 days of gestation, means of 4.4 pups at den emergence and 3.2 by late December, and dispersal at 1–4 years in both sexes. | Count pups at birth, emergence, winter and their first birthday. Record dispersal and travel to an actual partner. |
| Survival after the first year | [Density-dependent intraspecific aggression regulates survival in northern Yellowstone wolves (Canis lupus)](https://doi.org/10.1111/1365-2656.12238) reports annual survival estimates of 79% for females and 80% for males. Encounters between packs affected survival in the northern range. | Follow the same animals for a year. Separate deaths by cause from movement between packs. |
| Loss of a breeder | In [Denali, table 4](https://pubmed.ncbi.nlm.nih.gov/25041127/), 52 of 54 packs without a loss denned and 49 of those 52 showed evidence of recruitment by summer or early autumn. After a loss the respective counts were 20 of 25 and 14 of 20. | Distinguish the chance of denning from the chance a den produces surviving pups. The study excluded newly formed pairs during or after the breeding season. |
| Replacement and help | Across 134 loss events in [The effects of breeder loss on wolves](https://doi.org/10.2193/2006-305), next-season reproduction occurred in 56% of cases needing one replacement and 9% needing two. At least one pup survived in 92% of cases with helpers and 64% without. | Track vacancies, time to re-pair, next litter and helpers separately. These percentages describe groups. Applying them to every pup would change their meaning. |
| Relatedness | In [24 Scandinavian pedigrees](https://www.oulu.fi/genet/PopGen/Liberg_et_al_2005.pdf#page=3), a 0.1 increase in offspring inbreeding coefficient was associated with 1.15 fewer pups in a pair’s first winter litter. | A shared grandparent flag cannot estimate this coefficient. Test any pedigree-based penalty once across the interval to winter. |

## Reading the next experiment

For each closed island, reconcile the winter count as **survivors from last winter + pups born since then and still alive**. Report the last confirmed pair, last litter and last living wolf separately. Keep runs still occupied at the end as censored observations.

A pack can dissolve while its members survive elsewhere on the island. In Brainerd and colleagues’ breeder-loss study above, 26% of groups dissolved if a breeder remained and 85% if none remained. Time to replacement and to subsequent reproduction was roughly twice as long in small recolonizing populations (up to 75 wolves) as in larger ones. The study used 75 wolves as a grouping threshold. It does not establish a minimum viable population.

For each missed breeding season, check available prey and body condition, then eligible partners, travel time and kinship exclusions. Compare these with the [annual baseline](annual/README.md) under matched weather. Field percentages already reflect these constraints. An extra random failure after simulating the same constraint would count its effect twice.
