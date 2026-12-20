# Crystal dynasties

[Open the illustrated family histories](index.html) · [Island census](census.csv) · [Family lines](lines.csv) · [Individual records](people.csv) · [Population history](timeline.csv)

The longest dynasty lasted **six generations** on the temperate Wildlands island. Ruta discovered heat and taught her daughter Vaya. The next three learned from Nora, Yare and Sava. Daia taught Karon herself. The family spanned five birth camps.

| Heat specialist | Birth camp | Sensitivity | Teacher | Successful repeats |
| --- | --- | ---: | --- | ---: |
| Ruta | Lake | 75 | Self | 155 |
| Vaya | Flint | 72.5 | Ruta | 257 |
| Kiia | Reed | 85 | Nora | 54 |
| Taden | Larch | 78 | Yare | 58 |
| Daia | Fern | 75 | Sava | 75 |
| Karon | Fern | 72.5 | Daia | 12 |

Karon and his younger brother Ilam were the last two people on the island. Daia had taught both. Ilam scored 58 and recorded no successful repeats. The records do not distinguish failed attempts from missed opportunities. He died of injury or exposure. Karon died of hunger 422 hours later, with 1,777 heat shards still in the ground. The presence of shards on the island tells us little about local access.

Four of ten Calories islands produced at least three consecutive generations of specialists in the same effect. Two reached four. On island 6908, Kisha, Shata, Sola and Igam recorded 88, 156, 31 and 90 deliberate repeats of heat. On 307, Tara, Maya, Aral and Rato recorded 20, 57, 42 and 97 repeats of light. Several lines overlap in this pedigree. Count islands when comparing the runs.

## What passed between generations?

* **Sensitivity** is the average of two inherited values per effect. A child receives one copy from each parent. Each copy can mutate with probability 0.002. At least 55 points are required for that effect.
* **Knowledge** comes from discovery or a lesson. Someone who has repeated the effect twice may teach another person, including a learner who cannot activate a crystal.
* **Specialization** requires eight successful repeats of a known method. A dynasty here means at least three consecutive generations of such specialists in the same effect, linked directly from parent to child. They need not be alive simultaneously. The three-generation cutoff is an analysis choice.

Across 1,248 lives in Calories, 463 people learned a method, 216 repeated one and 147 specialized. Only 31 of 359 lessons came from a parent. No three-generation line of same-effect specialists also had the parent teach the child at both links. These histories combine inherited ability with independent discovery and teaching across families.

On 731, five generations knew the light method. Their repeats were 83, 76, 103, 7 and 0. Igna could teach Yarur despite falling one repeat short of specialist status. He inherited 45 and 23 for light, giving him 34 points. He became the last resident.

On 6908, Kisha died after attacking Oiur in year 86. He taught her great-grandson Igam in year 106. Their first recorded clash involved scarce food. Oiur died after attacking Igam in year 113. Igam mastered heat in year 119 and died in year 175, the last resident. These event records do not establish anyone’s motive beyond the triggers recorded by the engine.

## How unusual were these families?

In each of 10,000 randomizations per comparison, the same ten family trees retained all births and deaths. We shuffled each person's three specialist labels together among people on the same island who reached age 12 and were born in the same 20-year interval. The second comparison also held birth camp fixed. The table shows island counts and, for the comparisons, averages across the shuffles.

| Assignment | At least three generations | At least four |
| --- | ---: | ---: |
| Simulated lives | 4 | 2 |
| Shuffled within birth interval | 1.1517 | 0.1838 |
| Also within birth camp | 2.7495 | 1.2119 |

Keeping camps together makes many more long lines possible under the shuffle. A camp can share nearby deposits, teachers and ancestry. Small groups also constrain how much can be shuffled. This descriptive comparison does not isolate a genetic effect. Shuffled labels may violate individual sensitivity thresholds. We did not feed these labels into the game.

## Time and extinction

The [Calories](../calories/README.md) panel uses compressed 48-day years. Six camps of twelve people shared each island with no immigration, restocking or player intervention. All ten populations disappeared between years 57 and 177. On 731 and 6648 the remaining ecosystem also advanced to year 5,000, covering 5,760,000 hourly decisions per world. We checked that the human records and magic totals stayed unchanged. The other eight runs stopped on the last death because a closed island cannot produce another person from an empty population.

The [Wildlands](../wildlands/README.md) runs use 365-day years, different ecology and the same setup as the [one-year study](../affinity.md). Both climates used seed 6648. They are separate checks with shared founders. The temperate island lost its final resident in year 188. Across 236 lives, 80 people specialized. In the subarctic the last person died in year 146. The last available light deposit ran out in year 47. Six people born after the last light activation learned the technique, five with sufficient sensitivity. None could use it. Miva, the last survivor, still knew the method.

The separate [Foragers](../foragers/README.md) reference tests inheritance on an archived pedigree spanning 5,000 years. All 5,001 annual population counts matched. Of 484 residents in the final census, 361 met the spark threshold, 267 met the heat threshold and none met the light threshold. Categories overlap. The replay holds all 64,745 life histories fixed and has no crystal use, lessons or magical feedback. This records potential only. The three sets of runs cannot establish whether magic helps populations survive.

## Reproduce

Use Node 22 from the project root. Engine revision `6c201d4`. No changes to the game rules. The two full-clock runs used checkpoints at the final death. The following commands also work from the start.

```sh
node experiments/dynasties.mjs calories 731 5000 --full-clock
node experiments/dynasties.mjs calories 6648 5000 --full-clock
for seed in 331 6908 19 41 83 157 307 601; do
  node experiments/dynasties.mjs calories "$seed" 5000
done
node experiments/dynasties.mjs wildlands 6648 5000 temperate
node experiments/dynasties.mjs wildlands 6648 5000 subarctic
node experiments/dynasties.mjs foragers
node experiments/dynasty-shuffle.mjs
node --test tests/dynasties.test.mjs
```

The runner writes JSON to standard output. Without `--full-clock` it stops at extinction or the specified horizon. History rows contain elapsed hours, living residents, living specialists, cumulative activations and lessons. The last row on extinction may cover a partial year. To inspect an existing magic world with a birth-ordered pedigree, use `node experiments/dynasties.mjs census checkpoint.json`.

Each CSV uses model, climate and seed to identify a world. The timeline samples every year to extinction and every century thereafter for the two full-clock runs. In the individual records, IDs start at zero per world. Individual birth and death hours use the engine clock, starting at hour 8. Founders may have negative birth times. A blank teacher means the technique was unknown. `self` denotes discovery. The family table shows maximal paths of at least three consecutive specialists per effect. Subpaths of a longer chain are omitted. The census field `master_depth_any` allows different effects across generations. Use the maximum of the three effect-specific depths for dynasty length. `master_depth_direct_teaching` also requires the parent to be the recorded teacher at every step.
