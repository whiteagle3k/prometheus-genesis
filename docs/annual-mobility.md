# When do people move their homes?

[Seasonal trials](seasons/README.md) · [Temporary hunting camps](field-mobility.md) · [Source register](references.md)

Rain can open a route to new waterholes. Elsewhere, dry weather can make it easier to reach food. A season gives a camp a reason to reassess its options. The outcome depends on what the residents have observed, what they can carry and what they would give up by leaving.

## What changed between seasons?

Gustavo Politis recorded movements of Nukak groups in the Colombian Amazon. His [1999 field report, pp. 267–268](https://revistas.usp.br/revmaesupl/article/download/113473/111428/#page=6) separates changes of residence from everyday trips. A [later account of the same field programme, pp. 280–284](https://files.ufgd.edu.br/arquivos/arquivos/78/EDITORA/catalogo/arqueologia-etnologia-e-etno-historia-em-iberoamerica-fronteiras-cosmologia-antropologia-em-aplicacao.pdf#page=281) includes additional dry-season observations.

| Measure | Rainy season | Dry season |
|---|---:|---:|
| Mean distance between homes, expanded sample | 3.85 km (12 moves) | 7.65 km (19 moves) |
| Mean stay, expanded sample | 4.8 days (13 stays) | 3 days (20 stays) |
| Mean distance on daily outings, 1999 report | 8.52 km (14 outings) | 8.30 km (13 outings) |

Moving home covered roughly twice the distance in the dry season. Daily trips changed little. The earlier dry-season estimate was 8.94 km from 13 moves. The two reports overlap and count as one field programme. Politis worked with especially mobile groups and describes some small-scale horticulture. The estimate of 70–80 changes of residence per year describes an unusually mobile setting.

**Water can reverse the pattern.** In the Kalahari, the Dobe Ju/’hoansi gathered around permanent water in the dry season. Rain allowed smaller groups to use temporary water sources. [Brown, Liebovitch and Glendon (2007)](https://doi.org/10.1007/s10745-006-9083-4) reconstructed 37 moves among 28 camps on five trips by one kin group from January to July 1968. The mean separation was about 6.18 km, measured on a map. Counting each stop as a relocation of the entire community would overstate residential mobility.

**Returns can fall before the last patch is empty.** [Venkataraman et al. (2017)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5373393/) analysed 93 days of Batek records from 11 Malaysian rainforest camps. Stays averaged 8.2 days and ranged from 3 to 24. Changes in food returns helped explain departure times. The risk of falling trees prompted at least one move. Trading rattan supplied about 40% of dietary calories during the study, which limits comparisons with an isolated population.

**The archaeological record has a different resolution.** [Hou et al. (2020)](https://www.nature.com/articles/s41598-020-68518-w) propose that some foragers moved between lower winter sites and higher summer sites on the Qinghai–Tibet Plateau. Their analysis combines environmental conditions, travel time and site remains. An occupation layer may represent repeated visits. It cannot tell us how many moves one band made in one year. The timing and relief on that plateau differ from those of this island.

## How to read an [annual EvoSim run](annual-persistence/README.md)

In their [model of the settlement of Sahul](https://doi.org/10.1038/s41467-024-47662-1), Salles et al. (2024) reconstructed drainage networks and routes across changing terrain. This motivates checking access to water at the destination. The simulated islands remain temperate river systems with their own geography.

[Smith et al. (2010), Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC2999363/) reports a median of 5.5 residential moves per year across 312 cases, a mean of 7.4 and a range of 0–58. Treat five to six as a rough cross-cultural reference. A permanent riverside camp and a highly mobile band can both be plausible.

1. Count completed changes of residence. Report **365 × moves / occupied camp-days** for a 365-day year. Keep cancelled moves, temporary parties and daily outings separate. A camp that disappears contributes only the days it was occupied.
2. Report **move kilometres / completed moves** separately from annual distance. With zero moves this mean is undefined. The [regional destination rule](../src/seasons.js) caps eligible routes at 44 grid steps. On the default regional map at about 0.166 km per step, that limits recorded displacement to about 7.3 km per move. Actual walking can include detours and abandoned journeys.
3. Compare wet and dry periods within the same geography. Check whether known water, local returns and survival during the journey explain the difference. Use occupied days in each season as the denominator. A long winter after several camps have vanished offers fewer chances to move.

The [walking model](../src/seasonalMoves.js) uses weekly reviews and minimum stays of 55 days under ordinary conditions or 18 days during shortages. These are experimental choices. The field studies describe different societies, time periods and climates. Neither those thresholds nor an exact Palaeolithic annual rate can be inferred from them.
