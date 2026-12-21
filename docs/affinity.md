# Inherited crystal sensitivity · one year in two climates

In the temperate run Aie taught two people to draw light by friction. Vakas had 78 points of light sensitivity and repeated the technique once. Luka had 36 points, below the 55-point threshold. She retained the lesson but could not produce light. Her spark sensitivity was 86. In the subarctic run Rae taught light to other people while lacking the sensitivity to use a spark technique learned from Ranan.

## Observations

| At the end of 365 days | Temperate | Subarctic |
| --- | ---: | ---: |
| Living people | 75 | 76 |
| Know at least one method | 32 | 23 |
| Successfully repeated a known method | 13 | 10 |
| Specialists with eight or more repeats of one method | 7 | 3 |
| Births | 5 | 5 |
| New mutations in sensitivity | 0 | 0 |

| Cumulative events | Temperate | Subarctic |
| --- | ---: | ---: |
| Trials at a deposit | 566 | 472 |
| Activations, including accidental successes | 266 | 190 |
| Burns | 6 | 14 |
| Sparks brought to a hearth | 27 | 34 |
| Lessons | 19 | 8 |
| Lessons below the learner's threshold | 15 | 7 |
| Lessons with a later successful repeat | 1 | 0 |

A person can learn several techniques. Counts of living practitioners include independent discoverers who subsequently used the method again. Lessons count only successful transfers between people. Of 27 lessons, 22 went to people below the relevant threshold. Four others had adequate sensitivity but no observed repeat. This sample cannot distinguish a lack of opportunity from an unsuccessful attempt for those four.

The same 72 founders began both runs. Fourteen were below threshold in every effect, 25 were receptive to one, 23 to two and 10 to all three. The model checked each inherited copy in the newborns. A separate forced-mutation test checks the mutation path. These short runs cover one seed and do not test selection over generations.

## Reproduce

Run from the Genesis repository with Node 22.

```sh
node experiments/affinity.mjs temperate 6648
node experiments/affinity.mjs subarctic 6648
```

The runner uses Wildlands, Three Rivers, balanced supplies and six camps of twelve. It checks mineral depletion, parent-to-child transmission, the absence of learned methods in newborns and the absence of successful repeats below the threshold. The JSON includes each lesson, the top users and population snapshots. See the [fictional rules](field-guide.md#inherited-sensitivity) for the assumptions.
