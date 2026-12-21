# What the two EvoSim projects suggest for Genesis

[Island setup](field-guide.md#set-up-a-world) · [Paired weather results](paired.json) · [Wildlife and mutation controls](island-controls.csv)

This comparison uses public source code and project descriptions. The third-party builds were not executed. Genesis uses its own implementation, visuals and data.

## Craig Lomax’s 3D prototype

The [itch.io release](https://rlomax.itch.io/evosim) describes a world where a total energy setting limits population indirectly. The [linked Unity prototype](https://github.com/clomax/evosim-prototype) predates the downloads. Its code describes the prototype, and may differ from the distributed executable.

- [Environmental budget](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/Environment/Ether.cs#L100-L123). Food draws against a limited pool. The code also [periodically corrects discrepancies](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/Environment/Ether.cs#L203-L215). In Genesis the field trial measures local nutrient inputs and withdrawals. A failed accounting check fails the experiment. No balancing deposit is injected.
- [Inheritance and movement](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/Genetics/GeneticsUtils.cs#L20-L115). The prototype varies body and motion parameters. Its [movement code](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/Creature/Creature.cs#L164-L188) connects oscillations and branch counts to propulsion. For humans we connect growth, mass and strength to movement, food demand, hunting and carrying.
- [Parental transfer](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/Util/CollisionMediator.cs#L63-L84). Both parents contribute to a new creature. The field trial models increased demand during pregnancy and a transfer to the person who actually feeds the child. These are scenario rules in abstract food units.
- [Individual observation](https://github.com/clomax/evosim-prototype/blob/develop/Assets/Scripts/GUI/CreaturePane.cs#L82-L94). An individual's state and offspring are visible. Genesis links these observations to a family, camp, recorded choices and replay.

## Python EvoSim

- [Action scoring](https://github.com/ensez123/EvoSim/blob/main/evosim/ai.py#L61-L125) ranks candidate actions by need, environmental signals and traits. The [main loop](https://github.com/ensez123/EvoSim/blob/main/evosim/simulation.py#L140-L159) passes no distance for threats, prey or kin. The formulas alone do not establish that the behaviors occur. In Genesis, **Memory** shows up to three actual scores from the last decision. Forced responses such as fleeing may bypass the comparison. The observer consumes no extra random draws.
- [Movement costs](https://github.com/ensez123/EvoSim/blob/main/evosim/cell.py#L195-L207) combine physiology with environmental modifiers. Genesis measures the previous hour's distance, uphill gain, carried load, rain and body mass in the field trial.
- [Soil and decay](https://github.com/ensez123/EvoSim/blob/main/evosim/world.py#L81-L133) connect decomposing carcasses to local plant growth. [Food spawning](https://github.com/ensez123/EvoSim/blob/main/evosim/world.py#L58-L74) also supplies external inputs, so we would not treat this project as evidence of strict energy conservation. In Genesis each patch has a bounded soil store. Weathering replenishes it. Growth draws nutrients. Winter litter, spoiled camp food and remaining expired carcasses return a fraction locally. This is a nutrient budget, not a closed energy cycle.
- [Multi-seed experiments](https://github.com/ensez123/EvoSim/blob/main/evosim/experiment.py#L63-L107) preserve per-run results and aggregate across seeds. Our paired trials add an independent climate random stream, allowing the two populations to behave differently without changing the weather.
- [Genetic distance clustering](https://github.com/ensez123/EvoSim/blob/main/evosim/species.py#L65-L99) is interesting as an exploratory diagnostic. A cluster threshold alone should not define a tribe or a new human species. Genesis keeps pedigree, social affiliation and learned conventions separate.

## Short experiments

Run these commands from the extension directory. Both use a closed island and the full hourly step. The three seeds are illustrative, with no claim of statistical significance.

```sh
node experiments/paired.mjs 50 731 331 6908
node experiments/island-controls.mjs
```

| Seed | Matched control, people | Field trial, people | Standard, people | Standard without new mutations, people | Land species with people / without |
| --- | ---: | ---: | ---: | ---: | ---: |
| 731 | 169 | 183 | 202 | 175 | 2 / 5 |
| 331 | 170 | 108 | 130 | 146 | 5 / 7 |
| 6908 | 159 | 166 | 220 | 193 | 5 / 6 |

The two matched columns have identical initial people, wildlife, plant stocks and weather sequences within each pair. The field trial combines several costs and soil changes. The share of monitored camp-days with severe hunger rose from 2.11% to 5.29% across these runs. This counts days with at least one resident over the hunger threshold, pooled over occupied camps. Population changes went in both directions. The mean final census went from 166 to 152.3, heavily influenced by seed 331.

The other three scenarios use the original weather generator. They start with identical wildlife and resources within each seed. The random sequence can diverge after people act, so this is a sensitivity check. Removing new mutations still permits inheritance, recombination and selection. Fifty years is far too short to judge long-term mutation pressure from these population counts.

Wolves disappeared in all three empty-island runs. Elephants survived on all three empty islands and disappeared in all three standard runs with people. Before adding more species, check the timing of births, natural losses, hunting and prey availability by habitat. Reintroducing animals on a timer would conceal the bottleneck.

## Competitive use

Let each player submit a starting configuration once. Run each submission on the same hidden list of weather seeds, exchange starting positions, then reveal seeds and replays after scoring. Compare survival and severe hunger alongside founder contributions. A camp can disappear while its founders' descendants spread across the island. A leaderboard would also need a fixed rules version, a starting resource budget and an explicit treatment of extinction. These are design proposals. This prototype runs locally without a matchmaking service.
