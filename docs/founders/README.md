# Three generations at the hearth

Choose **Three generations** in Rules or Household nutrition. Open a person's Kinship tab to follow parents and grandparents. **Parents and children** keeps the same ages and younger families but removes the elders' kin ties. **Shared childcare** reproduces the previous unrelated starting population. Existing saves keep their original rules.

## What the starting census represents

This is an experiment with contemporary ethnographic comparisons. Neither the family tree of a camp 75,000 years ago nor a species-specific age schedule can be recovered from these studies. Every population uses the same allocation rules. A camp of twelve is a design constraint.

| Field comparison | What was implemented and checked |
| --- | --- |
| [Demography of the Hadza, an increasing and high density population of savanna foragers](https://www.researchgate.net/publication/21712810_Demography_of_the_Hadza_an_increasing_and_high_density_population_of_savanna_foragers), Table 2 and accompanying text | Across census regions, 33.51–44.69% were under 15. Five of twelve (41.7%) are children here. A regional percentage does not prescribe each camp's composition. |
| [Antiquity of postreproductive life](https://content.csbs.utah.edu/~hawkes/Blurton%20Jones%20et%20al.%202002%20AJHB.pdf), pp. 187–188 | People over 60 accounted for 5.5% among forest-period Aché and nearly 10% among the !Kung. Across the nine generated censuses, 45 of 648 people (6.9%) were over 60. This checks only one tail of the age distribution. |
| [Co-residence patterns in hunter-gatherer societies show unique human social structure](https://pubmed.ncbi.nlm.nih.gov/21393537/) | Across 32 societies, both sexes could disperse and many adults living together were unrelated. The default has separate families and both maternal and paternal descent links. The camp is neither one lineage nor a set of strangers. |
| [Relatedness within and between Agta residential groups](https://www.cambridge.org/core/journals/evolutionary-human-sciences/article/relatedness-within-and-between-agta-residential-groups/BA9602DCFAA9A22DD7C8C738ABE01FAF) | Mean relatedness of adult campmates was 0.074 among 271 adults. Here 18 of 126 within-camp adult pairs are parent–offspring or full siblings, so mean pedigree relatedness at the start is 0.5 × 18/126 = 0.0714. Other adult founders have no recorded common ancestors. This shortcut applies only at time zero. |
| [Demography of grandmothering](https://pmc.ncbi.nlm.nih.gov/articles/PMC12074804/) | Of 78 Agta children under six, 32% lived with a maternal grandmother and 14% with a paternal grandmother. Direct help was recorded for 28% and 10% respectively. Of 149 children under six across our nine starts, 48 (32.2%) and 26 (17.4%) live with those relatives. Our two categories are exclusive by construction. Co-residence, having a living relative and receiving care are separate measures. |

These comparisons informed the design, so agreement at time zero is a calibration check. In particular, the template omits ages 15–17, guarantees two living elders and one nursing-age child per default camp, and does not include ancestors living outside it. Each elder pair is intact. Real family sizes and mobility vary more.

## How the families are built

- Each standard camp has two elders, two younger parental pairs, one more adult and five children in two sibling groups. Two of six extra adults are siblings of a resident parent. Across six camps, ten children have maternal grandparents present and four have paternal grandparents present. The remaining sixteen children have parents but no local grandparents in the starting pedigree.
- Ages, birth spacing, the rotation among camps and caregiving weights are model choices. The nursing child is 2–34 months old. Other youngest children are 36–60 months old. Sibling gaps are drawn from 38–54 months and capped to keep all children under 15. Elder mothers are at least 46 and were normally 21–33 at the birth of their older resident child. Fathers are assigned an age zero to five years above their co-parent. Camps of 5–15 scale the child count to about 40% while retaining four adults. Larger camps up to 30 use two independent family groups.
- Only a known parent or grandparent link creates relatedness. The engine transmits alleles from each parent, establishes bonds, sets age-dependent body size and skills, and initializes breastfeeding and time to the next conception. Prehistory adds no recorded births or new mutations to the historical traits. Generation means depth of the known pedigree, so unrelated adults can still be generation one. Age and generation are different.
- [Shared childcare](../households/care.md) still checks proximity, health, energy and availability. Milk comes from a lactating donor and carries a production cost. The bonus for a grandmother in the helper ranking is an experimental parameter.
- An early draft assigned all nursing-age children the same sex through ID ordering and had too few older residents. The final generator shuffles the available IDs and widens the elder age range. The final comparisons use only the revised family starts. Unaffected controls are retained.

## Paired experiments

Each treatment starts with six camps of twelve. Migration between camps is allowed. Outside arrivals and magic are off. The paired seed matches the island and random streams at initialization. Different bodies, inherited traits and decisions can diverge from the first action. These are exploratory simulations, with the world as the independent unit.

| Key | Start | Grandmother ranking bonus |
| --- | --- | --- |
| shared | Previous ages, two children per camp and no known relationships | On |
| nuclear | New ages, siblings and parents, unrelated elders | On |
| neutral | Three-generation pedigree | Off |
| generations | Same three-generation pedigree | On |

The contrast with shared changes ages, kinship and the number of people available to forage and reproduce. The nuclear comparison includes inherited traits and bonds as well as kin recognition. Only neutral versus generations isolates the explicit ranking bonus. Neutral still allows grandmothers to help.

The ten-year series uses 365 days per year, subarctic conditions, regional adaptation and the wildlands food web. The sixty-year screening series uses the older temperate 48-day scenario. Calendar, climate and ecology differ. Compare treatments **within** a series. A shortened year gives fewer daily feeding and care opportunities per developmental year.

## Results across 72 worlds

[Compare the paired population histories](index.html). All worlds were populated at their endpoints. Each row pools nine independent islands, with one exception for the median and range, which describe individual island sizes.

| Years × days | Start | Final people, median (range) | Births | Hunger deaths under 18 | Of those, under 3 | Under-18 rate per 1,000 child-years | Grandmother share of supervision |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| 10 × 365 | shared | 91 (83–103) | 478 | 22 | 19 | 7.66 | 0% |
| 10 × 365 | nuclear | 77 (65–92) | 261 | 7 | 1 | 2.14 | 0.01% |
| 10 × 365 | neutral | 79 (67–82) | 242 | 7 | 7 | 2.23 | 1.24% |
| 10 × 365 | generations | 78 (74–85) | 255 | 5 | 4 | 1.49 | 1.72% |
| 60 × 48 | shared | 50 (38–68) | 1,400 | 46 | 2 | 2.92 | 1.05% |
| 60 × 48 | nuclear | 50 (34–69) | 1,086 | 20 | 5 | 1.41 | 1.76% |
| 60 × 48 | neutral | 54 (44–71) | 1,231 | 43 | 6 | 2.74 | 2.48% |
| 60 × 48 | generations | 49 (37–72) | 1,140 | 10 | 3 | 0.68 | 2.86% |

In the full-calendar runs all nine three-generation islands finished smaller than their previous-start controls. They had 223 fewer births and 110 fewer deaths in total. The new age mix and parent links alone already change the result substantially. The three-generation and unrelated-elder arms tied on child hunger deaths in seven pairs. One pair improved by five deaths and one worsened by three. The group with unrelated elders had fewer deaths under three, despite more deaths under 18.

With identical pedigrees, giving grandmothers priority moved recorded supervision from 7,779 to 11,647 events and teaching from 364 to 441 events over ten years. It changed hunger deaths before age 18 from seven to five. In the shortened screening series this contrast was 43 to ten deaths, with six pairs improving, two tied and one worsening. The median paired difference in final population was zero there. These are small, variable samples. They do not demonstrate that the bonus is realistic or that an island can persist for millennia.

## Reproduction and data

Run `python3 experiments/compare-founders.py --jobs 4` from the project root using Node.js 22 and Python 3. Individual trials use `node experiments/founders.mjs 307 generations 365`. The previous study's seeds 307, 731 and 6648 are supplemented with 101, 202, 303, 404, 505 and 606. The runner checks historical controls, census totals, food balance and milk production costs.

- [Initial pedigrees](pedigree.csv) list one census per seed. Person IDs are local to the seed. Empty parent cells indicate unknown ancestry. Ages are rounded to months.
- [Annual observations](annual.csv) include time zero. Ages use elapsed simulated hours. The fields alive, u15, older50, third, withGran, pairs and firstDegree describe the current population. Third counts residents at depth three. WithGran counts children under twelve with at least one co-resident grandmother. Event and exposure counters are cumulative.
- [World endpoints](worlds.csv) contain one final row per trial. Minor and under3 count deaths classified as hunger before age 18 and 3. Under18 and under3Hours count exposed person-hours. GrandDays and residentDays count child-days under twelve with at least one known living grandmother and with one in the same camp, respectively. Neither counts a child twice in a day.
- [Summary](summary.csv) pools deaths per 1,000 child-years using the matching exposure and calendar. ResidentPct uses all child-days under twelve. HelperPct divides grandmother supervision events by all recorded helper events. A share of events cannot be compared directly to the fraction of children receiving any help in a field study.
