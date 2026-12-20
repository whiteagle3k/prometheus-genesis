# Can we compress three days of life into one draw?

[Results by island](hunger-risk.json) · [Training observations](hunger-fit.json) · [Test observations](hunger-test.json) · [Hunting effort](work.md) · [Regional model](history.md)

**A single average missed most clusters of severe hunger.** On nine test islands, the detailed simulation recorded 70 camp periods with two or three hungry days out of three. Treating every day as an independent draw at the training rate predicted 9.7. Drawing whole blocks at the frequencies seen in training predicted 50.6. Conditioning those blocks on the starting state predicted 52.3.

This is a forecast from recorded game states. It has no effect on a running game. It does not simulate births, deaths or inventories during skipped time.

## What we counted

The [observer](../experiments/hunger-blocks.mjs) runs the first five model years of each island with demography, weather, specialization and inventions. There are 48 days per year. Every 72 hours we take a snapshot of each occupied camp. At each of the next three midnight checks a day counts once if at least one resident's hunger score exceeds 95. Different residents may account for the three days. A score above 95 is a game condition. A real incidence rate would need independent data.

We used 18 whole islands to estimate frequencies and nine additional islands to check them. There were 9,470 training blocks and 4,698 test blocks, all complete. Blocks do not overlap. Observations from the same world share history. A camp founded mid-block enters the sample at the next snapshot. A camp without three daily checks would be recorded as incomplete.

| Days with severe hunger in a three-day block | Detailed simulation | Independent days | Whole blocks | Blocks by starting state |
| --- | ---: | ---: | ---: | ---: |
| 0 | 4,339 | 4,334.3 | 4,379.0 | 4,369.0 |
| 1 | 289 | 354.0 | 268.4 | 276.7 |
| 2 | 66 | 9.6 | 46.6 | 47.0 |
| 3 | 4 | 0.1 | 4.0 | 5.4 |

Columns of estimates give expected counts summed over test blocks. They do not require drawing random outcomes. The nearly correct total for blocks with any hunger in the independent model hides a large deficit in the more severe cases.

### How the estimates work

The independent model uses the daily training frequency of 2.65% and the binomial distribution for three days. The unconditional model uses the observed frequencies of zero, one, two or three hungry days. The [conditional model](../experiments/hunger-risk.mjs) starts with that distribution and successively divides the sample by the following variables.

1. Stored food per resident (empty, less than one, one to under two, at least two).
2. The preceding block's count of hungry days, with a separate category for missing history.
3. Residents (up to 10, 11–15, or more than 15).
4. Season at the start of the block.

At each level, add 12 times the previous probability vector to the four observed counts and normalize. This smoothing weight is an experimental choice. Empty cells inherit the broader distribution. The test data never change the table.

### Where it falls short

The mean squared probability error for at least one hungry day was 0.07065 with the unconditional block model and 0.06926 with the conditional model. The latter did better on seven out of nine test islands. The gain is modest. Food at the start of a block alone cannot describe travel, illness, who is carrying food or which prey remain.

The most important failure is at empty stores. Only five such blocks occurred in training. In the test set 16 of 19 had hunger at least once, while the conditional model expected 4.9. Seventeen of those 19 blocks came from the same island. Using this estimate to advance an empty camp could hide a crisis. Longer runs and different climates need separate checks. We have only measured forecasts made from actual hourly states. Feeding predictions back into future states could compound errors.

## Design implications for EvoSim

- Keep names, families, traits, births, injuries, deaths and consequential choices in a single event history. Time controls and the camera should read the same outcomes. Looking at a camp must never reroll it.
- A candidate for compression is a routine task with a bounded cost and yield. Sample travel time, success, injury and cargo together under the same conditions. Reserve the actual animal or resource, charge the effort once, and add food only on arrival.
- Resolve a shortage, conflicting claims on prey, a dangerous encounter or a player's decision before skipping past it. Use the detailed rules where the sample is sparse. A forecast alone is insufficient to identify who went hungry.
- Before enabling accelerated rules, test entire trajectories on unseen islands. Compare the distributions of hunger streaks, local extinctions, food delivered, injury rates, survival by age, family size and movement between camps. Check conservation, rewind, branch replay and outcomes with different camera paths. The current [regional experiment](../src/region.js) has its own clock and assumptions.

## Reproduce

From the repository root, use an existing temporary directory in `$WORK`. The first two commands regenerate observations. The third uses the checked-in observations and runs without a new simulation.

```sh
node experiments/hunger-blocks.mjs fit > "$WORK/hunger-fit.json"
node experiments/hunger-blocks.mjs test > "$WORK/hunger-test.json"
node experiments/hunger-risk.mjs docs/hunger-fit.json docs/hunger-test.json > "$WORK/hunger-risk.json"
cmp "$WORK/hunger-risk.json" docs/hunger-risk.json
```
