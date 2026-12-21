# Two hundred years on the island

**Historical run from the first prototype.** This report predates individual animal life cycles, finite stores and human aggression. See [current observations](ecology.md) for the updated model.

In the default run, the two camps first met in **year 44, day 20, at 21:00**. Members of both groups had already learned to hunt together within their own groups. The first contact came from a local encounter. The simulation has no scheduled meeting.

[Download the annual observations](seed-731.csv) · [Return to the field guide](field-guide.md)

![A camp and the competing signals used by its members](culture.jpg)

## Population

| Years elapsed | Homo sapiens | Neanderthals | Births to date | Deaths to date | Highest living generation |
|---:|---:|---:|---:|---:|---:|
| 0 | 15 | 15 | 0 | 0 | 1 |
| 10 | 21 | 24 | 15 | 0 | 2 |
| 25 | 18 | 31 | 28 | 9 | 3 |
| 44 | 21 | 46 | 59 | 22 | 3 |
| 50 | 22 | 56 | 73 | 25 | 4 |
| 100 | 47 | 91 | 193 | 85 | 6 |
| 150 | 86 | 84 | 340 | 200 | 8 |
| 200 | 83 | 77 | 481 | 351 | 10 |

Each row counts living people at the end of the given interval. The browser labels the initial interval Year 1. Generation 1 consists of the founders. Children receive one plus the larger parental generation number. The final population was 160. Across all 200 annual samples, the total matched the original 30 plus births minus deaths.

### How to interpret this run

The two groups differ in initial age distributions, individual traits, local resources and chance events. This single run cannot establish any biological difference. Both groups use the same policy. There were no births to parents from different camps in this run.

The late convergence near 80 people per camp partly reflects the programmed fertility penalty for crowded camps. The lack of recorded deaths in the first decade and the rapid spread of mineral techniques warrant particular scrutiny. Early-life mortality, settlement movement and learning rates need calibration before drawing demographic conclusions.

### Reproduce

At revision `af83b75`, run `node run.mjs 200 731` with Node.js 20. The headless run uses the same hourly simulation as the viewer. The CSV captures one 200-year run made before the display language changed. The English build reproduced its first two annual samples. The separate tests cover three seeds over three simulated years, snapshot replay, local learning, physical activation and record keeping.

Browser checks used Chrome with a disposable profile at 1440 × 900 and a 390 × 844 viewport. They covered offline startup, time controls, camera selection, the culture and kinship views, the population chart, snapshot recovery, branching and JSON export. The narrow viewport check does not measure phone GPU performance.
