# Foragers on a closed island

[Open the annual record](index.html) · [Test random transmission](drift.html) · [Compare age models](../calibration.md) · [Settlement and ancestry methods](../settlements/README.md)

The starting island, seed 731, six camps, 72 founders and 26 inherited traits match the Standard island run. Foragers introduces a separate stream for weather, a background mortality curve at all ages and a higher daily conception coefficient. Body calculations use rounded mass powers for reproducibility across engines. As in the original comparison, this world has no immigration, restocking or invention trials. Multiple rules change together. Use the matched 100-year comparisons to separate the demographic changes.

## What survived 5,000 years?

The simulation covered 5,760,000 hourly steps on a single island with no immigration. We checked 5,001 annual counts against births, deaths and camp transfers for 64,745 people. The island stayed inhabited. Its annual population peaked at 505 in year 3,539.

| Measure | Result |
| --- | ---: |
| Residents at final census | 484 |
| Births / deaths | 64,673 / 64,261 |
| Deepest generation | 210 |
| New camps / abandoned camps | 12 / 6 |
| Occupied camps at final census | 12 |
| Individual moves between camps | 2,874 |
| Reached age one | 50,796 / 64,666 (78.6%) |
| Reached age 15 | 34,876 / 64,461 (54.1%) |
| Reached age 45 | 25,673 / 63,985 (40.1%) |
| Mean age of mothers / fathers at birth | 28.82 / 36.21 years |
| Mean interval between births to the same mother | 4.85 years |

Year 660 was the first annual census when every living person had an ancestor from each of the two founder populations. The mean Neanderthal founder contribution to the final family trees was 50.06%. This is genealogical accounting. It cannot measure DNA fractions, demonstrate that either species prevailed, or reproduce a regional replacement process on a continent.

### From one child to 221 carriers

Igka (individual 6564) was born in generation 25, just over 600 years after settlement. One inherited copy contributing to the healing score changed from 413 to 305 on a scale of 1,000. She had five children, two of whom survived to 16. By the final census, 221 living people carried that particular copy. The simulation recorded 26,862 such mutation events in all. Only 884 were still represented by at least one carrier at the end. See the [interactive comparison](drift.html), [mutation records](mutations.csv) and [genealogy](lineage.csv).

Six of the 26 final trait averages lay outside the pointwise reference ranges under repeated inheritance on the same family tree. The changes from the initial mean were +21.62 for caution, +18.56 for learning, +14.13 for load tolerance, +13.68 for empathy, −19.55 for curiosity and −11.73 for balance on 100-point scales. These are exploratory findings on synthetic traits. The family tree already reflects survival and mate choice. Testing many scores and dates can give extreme values by chance.

Stature fell 4.97 points and strength fell 8.68, both within their respective reference ranges. Average adult height changed from 164.96 to 162.90 cm and body mass from 61.95 to 60.28 kg. Body measurements also depend on the age and sex mix. The bottom and top quarters for stature averaged 2.021 and 2.013 children, of whom 1.112 and 1.072 reached 16, respectively. See [all completed cohort comparisons](traits.csv).

### What the simulation still misses

The 26-trait standard run had 90.9% survival to 15 and 74.5% to 45. Adding age hazards and changing fertility brought survival much closer to the [recent forager comparisons](../calibration.md). Parents were still older on average than the reference estimates. The island lost six of ten land animal species. Wolves were absent by annual census 16 in this older model without the wolf-pack experiment. At year 5,000 only red deer, wild boar, mountain hares and European bison remained.

Plants supplied 99.02% of the 78,484,103 portions delivered. One or more people experienced severe hunger on 872,042 of 2,876,724 monitored camp-days (30.31%). These numbers make the limitation clear. Food units and local species persistence need more work before this model could support claims about prehistoric subsistence or adaptive advantages. [The 100-year comparisons](../work-century.html) use the newer work rules and include inventions.

## Reading the reports

The survival panel reports outcomes by century of birth. Counts and eligible denominators are available in [summary.json](summary.json). The mean birth interval within each century omits intervals spanning two centuries. The overall interval includes all observed consecutive births to the same mother.

This run has more births than the standard run. We use 59 repeated draws to keep the simulated transmissions in non-overlapping blocks within the random generator period. The reference range is the second through 58th of the 59 ordered means at each date. It is an approximate guide to variation under random inheritance on this genealogy. See the [method](../settlements/README.md#what-could-chance-explain) for limitations.

## Reproduce

Run from the project root with an empty working directory in `$WORK`.

```sh
node run.mjs 5000 731 "$WORK/foragers.json" forager > "$WORK/foragers.log"
node experiments/settlements.mjs "$WORK/foragers.log" "$WORK/foragers.json" "$WORK/foragers"
node experiments/drift.mjs "$WORK/foragers" 59
```
