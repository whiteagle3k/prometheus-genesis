# What changes when we remove the hunters?

[Calibration](calibration.md) · [Wildlife rules](ecology.md) · [Annual counts and traits](paired-200.csv) · [Wolf controls](wildlife-controls.json) · [Breeding census](wolf-census.json)

**Wildlife can collapse even on an island with no humans.** In the seed 731 control without people, moose were absent by anniversary 5, ibex by 9, boar by 12, deer by 14, wolves by 15, hares by 16 and foxes by 54. Bison, bears and elephants remained at year 200. This makes the food web a major source of uncertainty when interpreting human adaptation.

## Nine runs of 200 years

Each seed starts with the same initial animals, food patches, climate stream and six bands of 12 people. We repeat the Foragers scenario with new mutations disabled, then with people and camp stocks removed instead. Recombination still operates when mutations are disabled. Once individuals act differently, later random draws can fall on different events. Three seeds illustrate sensitivity and cannot establish a typical effect of mutation.

| Seed | Scenario | People at 200 | Births | New changed copies | Land species left out of 10 |
| --- | --- | ---: | ---: | ---: | ---: |
| 731 | Foragers | 354 | 1,634 | 654 | 4 |
| 731 | No mutations | 327 | 1,771 | 0 | 1 |
| 731 | No people | 0 | 0 | 0 | 3 |
| 331 | Foragers | 237 | 919 | 349 | 1 |
| 331 | No mutations | 239 | 1,137 | 0 | 4 |
| 331 | No people | 0 | 0 | 0 | 6 |
| 6908 | Foragers | 383 | 1,762 | 765 | 4 |
| 6908 | No mutations | 382 | 1,636 | 0 | 1 |
| 6908 | No people | 0 | 0 | 0 | 5 |

The CSV includes year zero. Births, deaths, new mutations, attacks and deliveries are cumulative. The column `living_with_new_mutations_at_birth` counts living people whose own conception introduced at least one new variant. It excludes people whose only changes came from earlier generations. The 26 scores are means on a 0–100 scale. Empty cells indicate that nobody was alive to measure.

The three Foragers rows at 100 years agree with [the calibration runs](benchmarks.json) on population, births, mutations and surviving species. The first 200 years of the seed 731 long run match this file for each species, human population, births, deaths and hunts.

## Twelve runs without people

We repeated each seed with eight, four, two or zero founding wolves, retaining an equal number of females and males in the original order. Other founders remained unchanged. Weather generator states match within each seed at every anniversary. The table counts the five ungulate species and hares present at year 50.

| Seed | 8 wolves | 4 wolves | 2 wolves | 0 wolves |
| --- | ---: | ---: | ---: | ---: |
| 731 | 1 | 1 | 5 | 6 |
| 331 | 5 | 6 | 5 | 6 |
| 6908 | 5 | 6 | 5 | 6 |

Every run that started with wolves lost them by year 16. The earliest disappearance was at year 12. Runs without wolves retained all six listed prey and herbivore species through year 50. Bison are outside the current wolf diet. Other carnivores can still disappear.

## Why did the wolves stop breeding?

The observer checked the pack before each model day in January through March. It recorded one reason per day in this order — prior breeding or pregnancy, pack capacity, prey threshold, missing eligible sex, close kinship, excessive distance, or an available pair. These checks describe the state before the tick. The engine can still reject a pair on a random draw or change that state during the tick.

The engine counts each hare, boar, deer, ibex or moose as one prey animal. It prevents breeding when this count is at most 22 times the number of wolves. In the three eight-wolf runs, the threshold accounted for 144, 114 and 92 pack-days. Ignoring just that check on each frozen day reveals 99, 78 and 83 days with an otherwise eligible pair within range. **260 of 350 blocked days** had a potential pair. The same wolves can recur across days. Only 2, 2 and 1 conceptions occurred in these runs. This diagnostic cannot predict survival after a rule change. In small founding packs, missing mates, distance and kinship also matter.

A useful calibration target is edible mass per wolf and time between kills. In [Białowieża field observations](https://ibs.bialowieza.pl/g2/pdf/1356.pdf#page=1), a hunting group averaged 4.4 wolves, with 0.116 ungulates killed per wolf per day. These measurements come from a different habitat. Model years have 48 days and the simulation uses abstract portions. Applying that rate directly would mix incompatible units. The [Isle Royale history](https://www.nps.gov/articles/000/why-relocate-wolves-to-isle-royale.htm) also illustrates the importance of isolation and small numbers. The present model has simple kin exclusions and lacks a mechanistic model of inbreeding depression.

## Reproduce

Run from the project root in an empty data directory set as `WORK`.

```sh
node experiments/island-controls.mjs forager 200 > "$WORK/paired-200.csv"
node experiments/wildlife-controls.mjs > "$WORK/wildlife-controls.json"
node experiments/wolf-census.mjs "$WORK/wildlife-controls.json" > "$WORK/wolf-census.json"
```
