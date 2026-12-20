# Can this island reproduce a human life history?

[Compare three historical communities](communities.html) · [Methods](communities.md) · [Open the observer](../Genesis.html) · [Measured runs](benchmarks.json) · [Inheritance rules](inheritance.md) · [Regional comparison](history.md)

Press **E → Evidence** in a running world. Pick an age and check how many births have a complete follow-up interval. At year 10 there is no estimate of survival to 15. Counting only the people who have already died would bias that estimate downward.

![Island estimates beside reference values in the Evolution panel](evidence.jpg)

## Comparisons and limits

1. [Gurven and Kaplan, Table 2](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/GurvenKaplan2007pdr.pdf#page=7) report mean survival from birth of 57% to age 15 and 36% to age 45 across five recent hunter-gatherer groups. The group estimates span 45–66% and 26–43%. These are comparisons with recent people living in different conditions. The island has no comparable census from 75,000 years ago.
2. [Wang et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC9821931/) infer average ages of 23.2 years for mothers and 30.7 for fathers from human genomic data spanning 250,000 years. We count the parents of every simulated birth, including children who die young. The historical method and the model weight families differently. The comparison is approximate.
3. [The Denisova 11 study](https://www.nature.com/articles/s41586-018-0455-x) documents a first-generation child of parents from different groups. [Genomes from Ranis and Zlatý kůň](https://pubmed.ncbi.nlm.nih.gov/39667410/) provide evidence about a much later Eurasian contact history. These findings motivate contact and mixed parentage. They cannot establish a mixing rate for this island. A genealogical ancestor may transmit no copies of the 26 modeled traits. A percentage of people with mixed pedigrees cannot be compared directly to a percentage of archaic DNA.
4. The [regional experiment](history.md#the-regional-experiment) asks how immigration affects the persistence of groups over 5,000 years. The closed island starts with equal numbers, has no immigrants and permits people to change camps. Its outcome cannot identify the cause of the disappearance of Neanderthals across Eurasia.

## How the age model works

The original rules contain explicit deaths from hunger, thirst, disease, cold, injuries, conflict and predation, plus an old-age rule. In a reference run through year 1,400, all 10,977 island-born children with at least 80 years of potential follow-up reached age one. About 94% reached 15. A long run alone cannot correct this bias.

**Foragers** replaces the old-age rule with a background hazard at all ages. The [implementation](../src/demography.js) integrates the published Hadza Siler curve over one of 48 model days per year. The five rounded coefficients are 0.351, 0.895, 0.011, 0.0000067 and 0.125. The curve includes all causes. To reduce double counting, we subtract an allowance for deaths already simulated, with the remaining hazard bounded below by zero. Explicit risks still depend on local conditions.

| Age in years | Explicit deaths in pilot | Person-years, rounded | Allowance per year |
| --- | ---: | ---: | ---: |
| 0–1 | 0 | 693 | 0 |
| 1–5 | 3 | 2,116 | 0.0014 |
| 5–15 | 3 | 4,517 | 0.0007 |
| 15–45 | 59 | 9,324 | 0.0063 |
| 45–65 | 31 | 3,511 | 0.0088 |
| 65+ | 17 | 1,286 | 0.011 |

These are provisional allowances from a 100-year development run with seed 731 and the previous age correction. Exposure starts at settlement or birth, whichever came later. The oldest allowance is capped at the age-independent component of the curve. Early cohorts can face much lower crowding and less violence than later ones. Values from this short pilot need checking across times, diets and densities. The model samples residual mortality independently of inherited scores using a separate random stream. A background death has no inferred medical diagnosis.

The reference for survival includes the same Hadza data used to choose the hazard. Agreement measures calibration. An independent test would require other evidence. The ages of parents and the loss of animal populations are additional checks.

## One century, four scenarios

All runs begin with six groups of 12, the same landscape, no immigration, 26 inherited scores and a separate weather stream. Within each seed, climate draws match across conditions. Choices and births can change the order of other draws. Each row represents one complete simulation. Only children born on the island at least 15 or 45 years before the end enter the corresponding survival count.

- **Control** uses the earlier age and conception rules.
- **Mortality** adds the age curve with the earlier conception rule. This comparison is available in the benchmark script.
- **Foragers** also changes the daily conception coefficient from 0.009 to 0.024 to test shorter birth intervals. Food stocks, age, health, proximity, social ties, relatedness and group size still matter. Gestation lasts 0.75 years with a minimum two years before another conception. The coefficient is a modeling assumption.
- **Inventions** adds local experiments and social learning to Foragers. There is no predetermined order or scheduled discovery.


| Scenario | Seed | Alive | Born | To 15 | To 45 | Mother | Father | Birth gap | Land species |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Control | 731 | 295 | 474 | 372/376 (98.9%) | 164/198 (82.8%) | 28.7 | 33.8 | 6.0 | 4 |
| Control | 331 | 240 | 396 | 322/324 (99.4%) | 165/180 (91.7%) | 28.7 | 35.5 | 5.7 | 6 |
| Control | 6908 | 294 | 475 | 372/377 (98.7%) | 173/191 (90.6%) | 29.1 | 35.7 | 5.8 | 6 |
| Mortality | 731 | 45 | 184 | 93/176 (52.8%) | 56/134 (41.8%) | 29.3 | 36.4 | 6.2 | 7 |
| Mortality | 331 | 59 | 177 | 95/162 (58.6%) | 54/121 (44.6%) | 30.0 | 36.3 | 5.2 | 3 |
| Mortality | 6908 | 96 | 262 | 140/231 (60.6%) | 81/153 (52.9%) | 29.8 | 36.2 | 5.6 | 3 |
| Foragers | 731 | 226 | 587 | 260/467 (55.7%) | 117/263 (44.5%) | 28.9 | 35.8 | 4.3 | 5 |
| Foragers | 331 | 113 | 302 | 136/249 (54.6%) | 75/164 (45.7%) | 29.3 | 37.0 | 4.6 | 1 |
| Foragers | 6908 | 248 | 608 | 267/473 (56.4%) | 117/252 (46.4%) | 28.6 | 35.7 | 4.2 | 4 |
| Inventions | 731 | 257 | 717 | 323/575 (56.2%) | 131/310 (42.3%) | 28.4 | 35.1 | 4.2 | 4 |
| Inventions | 331 | 167 | 460 | 212/385 (55.1%) | 106/243 (43.6%) | 28.8 | 35.7 | 4.4 | 5 |
| Inventions | 6908 | 241 | 668 | 320/547 (58.5%) | 153/332 (46.1%) | 29.0 | 34.5 | 4.2 | 4 |

### What still fails

Pooled across Foragers runs, 663/1,189 (55.8%) reach 15 versus 1,066/1,077 (99.0%) in Control. At 45, 309/679 (45.5%) survive in Foragers, above the 36% reference. The two ages refer to different birth cohorts. Parents at birth are older than the broad genomic estimates in all twelve worlds. Birth spacing is measured only between observed births to the same mother. It omits incomplete intervals and can favor shorter gaps.

Changing the conception coefficient alone in the age-structured model moves the final population from 45–96 to 113–248. This is a major sensitivity. These three seeds cannot establish a plausible growth rate or estimate the chance of extinction. The next comparison needs longer follow-up, population densities, age-specific fertility and mortality by cause. The model also loses between five and nine of its ten land species in the three Foragers runs. Check habitat and population renewal against animal-only controls before drawing conclusions about diet.

### How to read an invention

![Veya's first bark cord experiment](invent.jpg)

With the optional rules, all three histories retained all eight techniques at year 100. In the 731 world Veya first made cord at hour 1,089 in Flint. Across techniques, 111 of the 2,213 lessons involved different camps. The last of the eight appeared after 41.5–58.7 years across the three seeds. This saturation limits the experiment to early transmission and loss. It cannot represent thousands of years of cumulative innovation. A use can be a single hour of a task. [Evidence for twisted fibre at Abri du Maras](https://www.nature.com/articles/s41598-020-61839-w) shows a technique was possible in one context. It gives no discovery rate for this experiment.

### Reproduce the comparison

Use an empty working directory in `$WORK` and run from the project root. Completed rows in that directory are reused. The scripts use Node 20.19.5 for the published results. The browser and Node can still diverge over long periods or across versions because decisions depend on numeric comparisons.

```sh
for model in control mortality forager combined
do
  node experiments/benchmarks.mjs "$WORK" "$model"
done
node experiments/benchmarks.mjs "$WORK" summary > "$WORK/benchmarks.json"
cmp "$WORK/benchmarks.json" docs/benchmarks.json
```

The [data](benchmarks.json) include eligible cohorts, first-year survival, all 26 score shifts, observed birth intervals and first discoveries. Use `node run.mjs 100 731 "$WORK/island.json" forager` for a detailed world without the optional copy labels. The historical five-millennium pair uses the earlier survival model. Those runs answer a different question about settlement, inheritance and long-term stability.
