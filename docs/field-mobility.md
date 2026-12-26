# When should the camp move?

[Matched experiments](fieldcraft/README.md) · [Compare by year](fieldcraft/index.html) · [Hunting evidence](hunting-research.md) · [Survival trials](camp-survival/README.md) · [Source register](references.md)

A herd appears beyond a ridge. Hunters can make a day trip, sleep near the herd and carry food back, or move the whole camp. Each choice changes who travels, who can care for children and when food reaches the people who need it.

## What the evidence can tell us

Stanislav Drobyshevsky describes temporary gatherings, local seasonal rounds and longer stays in a [2017 interview on Palaeolithic camp life](https://oper.ru/video/view.php?t=2220). His examples include later Upper Palaeolithic sites. In a [2021 interview on regional diets](https://22century.ru/popular-science-publications/lets-talk-about-the-paleolithic), he also explains why plant remains can be hard to find and identify. These interviews suggest questions for the model. The following Middle Palaeolithic studies test specific interpretations at individual sites.

| Site and study | Finding | Implication for EvoSim |
| --- | --- | --- |
| Navalmaíllo, Spain · [Moclán et al. (2021), A Neanderthal hunting camp in the central Iberian Peninsula](https://www.sciencedirect.com/science/article/abs/pii/S0277379121003498) | The authors interpret the bones and processing traces as evidence of brief hunting stays. They suggest hunters may have moved some processed carcasses elsewhere. Carnivores also fed on discarded remains. | Separate a party's temporary stop from a residential move. Track what the party consumes, leaves behind and delivers. The destination of any onward trip is uncertain. |
| Misliya, Israel · [Yeshurun et al. (2007), Carcass transport at Misliya Cave](https://doi.org/10.1016/j.jhevol.2007.05.008) | Hunters brought gazelles back whole and did some butchery of fallow deer in the field. | Compare processing time and carrying costs by prey size. The bones cannot specify a standard load per person. |
| Jonzac, France · [Niven et al. (2012), Neandertal mobility and large-game hunting](https://doi.org/10.1016/j.jhevol.2012.07.002) | Reindeer remains indicate autumn and winter hunts. Butchery marks and stone tools support repeated short visits. | A known seasonal hunting ground may be worth revisiting. Evidence of visits alone cannot establish that entire households moved. |
| Abri du Maras, France · [Britton et al. (2023), Isotopes and Neanderthal subsistence in the Rhône Valley](https://doi.org/10.1016/j.jhevol.2022.103292) | In level 4.1, seasonal hunting coincided with evidence of locally resident reindeer. One possible reason was the animals' condition in autumn. | Allow a camp to stay put. Seasonal hunting can occur even when the herd stays in the area. |

## What would distinguish the strategies?

Compare day trips, temporary hunting camps and residential moves on matched starts with the same wildlife avoidance rules. Record the time from the first sighting to the first meal at home, unsuccessful trips, food lost, and hunger among people who stayed behind. Count work by every carrier. A rise in kills can coexist with longer waits for food.

Repeat with mobile and resident prey. Vary trip duration, carrying capacity and the threshold for moving. These are simulation assumptions. None of the sites supplies universal values or a conversion from archaeological seasons to a 48-day game year.

## Walking speed and distance covered in an hour

New Watch, wizard and background worlds use metric walking. The reference
walker moves at 0.98 m/s (3.53 km/h). In
[Gaze and the Control of Foot Placement When Walking in Natural Terrain](https://pmc.ncbi.nlm.nih.gov/articles/PMC5937949/),
modern participants chose 0.98 m/s on moderately uneven ground and
0.88 m/s on rough ground. These observations inform a starting pace.
Pleistocene walking speed remains uncertain. The simulation uses one
uneven-ground baseline across the map. The 3–4 km/h unburdened range and
the mapping of stride and strength to that range are modelling choices.

[Reproductive Costs for Everyone: How Female Loads Impact Human Mobility Strategies](https://pmc.ncbi.nlm.nih.gov/articles/PMC3771649/)
discusses load carriage and observed foraging speeds. EvoSim retains its
existing load, stamina and injury penalties. Their magnitudes are assumptions.
The profile reports potential walking pace under the current conditions,
including those penalties. It also applies to adolescents from age 12
under the existing activity rules. Younger children have separate rules.

Directed journeys can use the full hour. Searching a patch, looking for
prey and exploring locally keep their previous activity budgets. The
observer follows the walking part at the individual's pace and leaves
the remaining time for work or waiting. Positions follow the route bends
computed by the travel grid. The display resolves local obstacles and
steps separately. Resource transfers, rest and decisions still update on
the hourly tick. Pursuits and animals have separate movement rules.
Older saves and archived trials retain their original travel budgets.
