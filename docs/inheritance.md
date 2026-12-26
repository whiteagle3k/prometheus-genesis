# Inheritance, growth and survival

[Open Genesis](../Genesis.html) · [Annual observations](settlements/index.html) · [Implementation](../src/traits.js)

A newborn receives four pairs of values for each of 26 model traits. Each pair takes one randomly selected copy from the mother and one from the father. Their eight values average to a score between 5 and 100. In the **Traits** panel the left number is the parents’ average and the right number is the child's score. The gap includes random assortment. A separate list identifies new mutations and the contribution of each change in score points.

Founders draw scores independently of population labels. Each pair starts symmetrically around its founding score, with the offset bounded by 22 points and the distance to the score limits. Each transmitted copy has a 0.2% chance of a new change of 0.1 to 12 points in either direction. A change that would cross a bound goes in the opposite direction. One change can move a trait by up to 1.5 points. This amounts to an expected 0.416 events per birth across 208 copies. These are experimental parameters for a small synthetic trait space. They do not estimate human mutation rates. The model omits linkage, dominance, developmental plasticity and many environmental effects. Behavioral scores affect decisions probabilistically and should not be read as claims about genes for complex human behavior.

The `no-mutations` scenario preserves selection and random assortment of existing variation. Adaptation from existing variation can occur before any new mutations spread, as discussed by [Barrett & Schluter](https://pubmed.ncbi.nlm.nih.gov/18006185/). A change in the island mean can also arise through drift, family size, cohort composition or migration between camps. The six-trait comparison changes the inheritance mechanism and several other rules at once. It cannot isolate a causal effect of mutation.

## Where the scores enter decisions

| Traits | Effect in this model |
| --- | --- |
| Stature, build, muscle strength | Adult size, mass, hunting strength, movement and combat |
| Endurance, walking speed, load tolerance | Fatigue, travel time and the cost of bringing supplies back. A faster pace increases fatigue. |
| Balance, dexterity, accuracy | Falls, fishing success and hunting success |
| Metabolic demand, water conservation, cold tolerance | Food and water demand, heat loss without a fire. Higher metabolic demand reduces cold damage. |
| Disease resistance, healing, sleep recovery | Susceptibility, recovery, duration of impairment and energy restored by rest |
| Day vision, night vision, threat detection, spatial memory | Search radius, detection of predators and retention of foraging locations |
| Learning, curiosity, empathy | Learning from others, exploration, group formation, aid and restraint |
| Caution, sociability, persistence, composure | Risky hunts, withdrawal, contact, staying with a task and the decay of anger and fear |

Spear technique, gathering skill, fire making, words, personal experiences and bonds develop during life. They are separate from inherited scores. Pedigree shares follow both parents equally and are independent of the sampled copies.

## Body size and hunting

The observer shows current stature and estimated mass. Both change with age, including childhood growth. The 3D figure scales with stature. Body mass is estimated from height squared, build and muscle score. Hunger increases with mass and metabolic demand, with an allowance for growth. Base food demand compares the person's rate with a 60 kg reference adult at midpoint metabolism. Season, travel, feeding a child and actual access to stores can change consumption. This prototype does not simulate changing fat stores or long-term stunting.

Strength for hunting combines mass, muscle score and aging. A larger adult can carry more meat and may land a more effective strike. Spear skill, fatigue, accuracy, hunting partners, coordination, weather and the animal's agility and danger still matter. The largest prey require several participants.

The direction of the energy relationship is informed by the association between fat-free mass and energy expenditure in [Pontzer et al.](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040503). [Research on muscle size and force](https://pubmed.ncbi.nlm.nih.gov/33935234/) illustrates why muscle size alone is insufficient. Here total mass is a coarse proxy. All growth landmarks, coefficients and score limits are design choices for a fictional island. No species-specific height advantage was assigned.

## Recessive load in agent worlds

Each founder without known parents carries two private, independent variants. A single copy is passed on with probability 1/2. Two copies always pass one on. Matching copies from both parents produce an expressed variant. Each birth has an independent 2% chance of one new single copy. One expressed variant reduces the human stamina ceiling by five points or the animal's routine travel budget by 5%, up to a total of 25%. This experimental layer is separate from the quantitative traits above. The parental pedigree includes the initial three generations and the recorded sire of each animal litter.

Shared ancestry increases the chance of inheriting two matching copies. It leaves the new mutation rate unchanged. See [Robinson et al. on Isle Royale wolves](https://pubmed.ncbi.nlm.nih.gov/31149628/). The counts, probabilities and penalties here are scenario assumptions. The simplification that unrelated founders share no variants excludes background recessive risk. No clinical rates, species-specific estimates or actual genetic loci are inferred.

The isolated inheritance test first turns off new mutations. For four private variants in the two common ancestors the expected fraction with at least one match is `1 − (63/64)^4` in the first-cousin control and `1 − (15/16)^4` in the full-sibling control. These are synthetic pedigree checks only. The world's partner selection rules still apply.
