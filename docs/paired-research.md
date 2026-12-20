# Can better food storage reduce hunger?

[Open the research sandbox](../Research.html) · [Measurements](storage-study.csv) · [Replay input and observations](storage-study.json) · [Reproduction script](../experiments/reproduce.mjs)

The first pair suggests that improved storage makes hunger worse. Four further pairs show the opposite sign. We chose this example because the results disagree. It demonstrates sensitivity to chance and provides a check on the software. It cannot establish the effectiveness of a real storage technique.

## Try it

On a first visit, open Research.html and run the suggested comparison. The starting state is hour 128 of island 1131, six camps, temperate climate, balanced resources, the Foragers rules with inventions and a separate weather stream. No decisions were made during the first 120 hours of play. A continues normally. B halves the rate of food spoilage and slows the replenishment of springs by 20% for one model year. The two effects are coupled. The outcome cannot be attributed to food spoilage alone.

A camp counts once on each midnight census when anyone living there has a hunger score above 95. Two people in one camp still count as one camp-day. One person in each of two camps counts as two camp-days. Each branch had 288 occupied camp-days. These are measurements of the game, with 48 model days per year.

| Pair | A hungry camp-days | B hungry camp-days | B − A | A population at end | B population at end |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 8 | 12 | +4 | 74 | 76 |
| 2 | 11 | 9 | −2 | 75 | 79 |
| 3 | 9 | 8 | −1 | 75 | 76 |
| 4 | 9 | 8 | −1 | 72 | 74 |
| 5 | 15 | 2 | −13 | 76 | 75 |

The median paired change was −1 hungry camp-day, ranging from −13 to +4. The median population change was +2. Select a numbered difference to inspect that pair in the graph and table. Changing the metric keeps the selected pair. Use **Back to pair 1** to return to the original branches. Only the original pair can replace the playable timeline. Closing the comparison leaves the island at the starting hour. The research shortcut has separate local saves. Once a world is saved it opens at the latest saved hour. The original demonstration remains available as a downloadable study.

## Separate the two effects

At the same starting hour, select **Slower spoilage only** or **Less spring water only** under **Branch B**. Use one year and five pairs. The identical A results let us compare each of the three interventions with the same control and future draws.

| Change in B | Pair 1 | Pair 2 | Pair 3 | Pair 4 | Pair 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Spring refill −20%](refill-only.csv) | 0 | 0 | 0 | 0 | 0 |
| [Spoilage rate −50%](storage-only.csv) | +4 | −3 | −1 | −1 | −13 |
| [Both changes](storage-study.csv) | +4 | −2 | −1 | −1 | −13 |

Each entry is B minus A in hungry camp-days. On this island the effect of water alone on this count was zero in all five pairs. In pair 2 the combination produced one more hungry camp-day than slower spoilage alone. A small number of repeated futures on one island gives little information about how often these patterns occur elsewhere.

## What stays fixed

The first pair starts at the current simulation state, including all active conditions. A new condition in B replaces any active one. Extra pairs reuse the same people, terrain, stores, clock, animals and any dedicated weather sequence. They resample the future using the [branch rules](../src/timeline.js) for decisions, inheritance, demography, inventions and packs. Within a pair both copies start with identical random states. Different decisions can consume draws in different orders. Without a separate weather stream the sequences of weather can diverge too.

One, five or ten pairs are available. The range is the minimum and maximum observed paired difference. It is not a confidence interval. A weather sequence shared by five pairs still represents one climate history. To test generality, repeat across starting conditions and independent islands. The curated match islands and interventions in Fate are separate from this example.

## Files and verification

CSV contains one row per branch, pair and sampled hour. Sampling is hourly for a single day, daily for a season or a year, and every two days for five years. `world_seed` identifies the original island. `pair_seed` records the decision generator at the start of that pair. The JSON includes the other generator states, the full initial world, names and coordinates. Review it before sharing.

Food and water measure usable stocks in occupied camps. Counts of births, deaths, successful hunts, hungry camp-days, observed camp-days and meat delivered accumulate from zero at the fork, including events in camps that later close. All other columns describe the sampled instant. Check the denominator when comparing hunger across branches with different numbers of camps.

Run from the project root using Node.js 20 or later and a temporary directory in `$WORK`. The script recalculates both branches in all pairs and compares every sample before writing CSV. Keep the matching version of the project when archiving a study.

```sh
node experiments/reproduce.mjs docs/storage-study.json > "$WORK/repeated.csv"
cmp "$WORK/repeated.csv" docs/storage-study.csv
node experiments/reproduce.mjs docs/storage-study.json storage | cmp - docs/storage-only.csv
node experiments/reproduce.mjs docs/storage-study.json refill | cmp - docs/refill-only.csv
```

The optional last argument reruns the same starting world with one factor changed. The script checks the A samples against the archived controls and the shell commands compare each output file with its own archived measurements.

For a negative control choose **Repeat the control** in the A/B panel. Every paired difference should be exactly zero. The automated tests also check that the source can advance without altering an exported study and that accepted branches keep their original history.
