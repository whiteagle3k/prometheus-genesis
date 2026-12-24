# Two centuries of learning

[Open the interactive report](index.html) · [Evidence and assumptions](../adaptation.md) · [Annual census](census.csv) · [Paired comparisons](comparisons.csv)

**Only one of the 36 populations still had residents after 200 years.** Island 4943 under the new rules without a teacher reached generation ten, but only four adults in two camps remained. The last birth there was in year 170. The experiment provides no evidence of a stable population at the horizon.

| All twelve islands combined | A · Earlier rules | B · Adaptive culture | C · Adaptive culture + Gemini |
| --- | ---: | ---: | ---: |
| Residents at year 5 | 390 | 437 | 414 |
| Residents at year 50 | 224 | 207 | 172 |
| Residents at year 100 | 104 | 87 | 80 |
| Children under 15 at year 100 | 4 | 11 | 4 |
| Residents at year 200 | 0 | 4 | 0 |
| Person-years | 26,290 | 26,749 | 22,666 |
| Median years inhabited | 143.8 | 132.4 | 129.3 |
| Births | 719 | 741 | 601 |
| Hunger deaths | 907 | 922 | 885 |
| Hunger deaths per 1,000 person-years | 34.5 | 34.5 | 39.0 |
| Designs discovered across islands | 591 | 917 | 861 |
| Distinct designs after removing duplicates across islands | 189 | 389 | 367 |
| Designs ever used across islands | 589 | 909 | 850 |
| Designs remembered at year 50 | 339 | 83 | 81 |
| Shared phrases at year 50 | 284 | 472 | 378 |
| Lessons between camps | 346 | 166 | 159 |
| Lessons to a younger generation | — | 3,874 | 3,581 |
| Combinations understood by inference | — | 2,872 | 2,625 |
| Cross-camp signal adoptions | — | 2,632 | 2,210 |

### How much did survival change?

B gained 1.7% in person-years relative to A, with gains on six islands and losses on six. The mean paired difference was +38 person-years per island, with a 95% bootstrap interval from −496 to +698. The small total gain coexists with lower median time inhabited. Four mechanisms changed together, including the opportunity to forget designs that previously persisted until death.

C lost 15.3% in person-years relative to B, with gains on five islands and losses on seven. The mean paired difference was −340 person-years per island, with a 95% bootstrap interval from −1,048 to +253. This sample leaves both the direction and the magnitude uncertain.

Two islands had particularly large losses in C relative to B. The differences were −3,278 person-years on 4943 and −1,699 on 9437, compared with −4,083 over all twelve. The other ten together had +895 person-years (+4.6%). This is a post hoc sensitivity check. Both islands remain in the main estimate.

### What changed inside the communities?

- **Survival.** Early hunger and later failure to replace deaths are distinct observations. In C, 531 of 611 deaths in the first five years were attributed to hunger. Between the 75th and 100th anniversaries, only four of 67 deaths were attributed to hunger, but there were just 16 births. At year 100, eleven islands remained inhabited and only three had children. The next comparison should measure access to food by camp, compatible partners, contact between camps and intervals between births separately.
- **Technology.** At year 50, 57 of the 81 designs still remembered in C were composite. For 49 designs every living holder had learned from another person. These groups can overlap. On island 4943 in B, six of 84 discovered designs survived to year 200, two of them composite. Three survived entirely through learners.
- **Signals.** In C, 103,783 of 157,527 cross-camp utterances were recognized (65.9%), compared with 95.4% of all utterances. A gap in familiarity is consistent with local conventions. These measures do not establish how many dialects emerged or whether unrestricted language evolved.
- **Decisions.** All 692 Gemini Decision 2 requests succeeded. The largest contained 697 questions. Of 48,928 answers, 24,211 met the confidence and option checks and 21,109 matched a decision when applied. Of those, 7,604 favoured the second option. The local classifier supplied 96,452 additional choices. The provider reported 5,951,787 input tokens. Teacher and classifier together accounted for 1.7% of the recorded local, teacher and imitation choices. These counters cover deliberations, not every action or hour.
- **Action mix.** Among applied decisions for individuals, the teacher chose gathering 1,056 more times and wood collection 943 fewer times than the first-ranked alternatives on those same occasions. These are differences in proposed activities. Measuring completed trips and subsequent fuel shortages would help test whether this mattered.

## Study design

We followed the same twelve islands under three sets of rules. Each began with 72 people in six camps, three generations, no immigration and no magic. Each run started at 08:00 on March 1 and covered up to 200 years of 365 days. The simulator advances one hour at a time. An island's last human death ends observation. Subsequent anniversaries carry zero people and the final cumulative counts. The study does not simulate wildlife on an empty island after this point.

| Arm | Rules | Comparison |
| --- | --- | --- |
| A | Earlier open-ended woodworking and signals, with personal priorities | Reference |
| B | A plus feedback from outcomes, composite tools, local word order and borrowing, apprenticeship and loss of skills | B − A estimates the combined change |
| C | B plus live Gemini Decision 2 and a local classifier trained separately per island | C − B estimates the combined effect of advice and imitation |

Seeds in panel order are 6648, 731, 2089, 3701, 4943, 5869, 7949, 8563, 9437, 10949, 12011 and 13883. Climate streams match at common anniversaries. B and C start with identical state hashes. The simulation uses a separate random stream for each person-hour. Consequences can change who is born, who meets and which resources are available. The comparison pairs islands, not individual descendants.

### How decisions were sampled

The research runner collected uncertain pairs of feasible choices on a disposable 24-hour copy. It pooled questions across islands on days 0, 5, …, 360 in the first year and days 0, 92, 184 and 275 in subsequent years. Days here are zero-based. Each request contained up to 1,000 questions with shared instructions. Gemini saw short observations and two actions per question. It had no access to the outcome. It could not create a tool, supply a word or modify a resource balance.

Only answers with confidence at least 0.65 and a matching hour, actor, camp, observations, alternatives and targets were applied. Earlier choices can invalidate later questions in the same batch. The classifier learns from applied answers, with a five-example minimum and an 80% majority. It distinguishes season and shortage. Examples expire on lookup after a year without updates to that entry. A bad personal experience can veto imitation. An applied answer can agree with the locally favoured action.

### Reading the results

- A resident at year 200 counts as occupancy even when no further births are possible. Person-years sum the hourly census divided by 8,760. Inhabited island-years measure time to extinction truncated at 200 years. Hunger is a cause assigned by the simulator. Raw death counts depend on the population at risk.
- Designs are task and operation combinations. The same design on two islands counts twice in totals. **Invented** counts all discoveries by an island, **used** counts those ever tried, **retained** counts those still known and **active** counts preferred designs, including worn tools. A procedure can be rediscovered. A shared phrase requires three living residents with the same form for the same pair of cues.
- The paired table gives totals, mean and median differences per island, and counts of positive, tied and negative differences. For selected year-200 measures, the interval spans the 2.5th and 97.5th percentiles of 20,000 resamples of twelve paired islands with replacement. This describes sensitivity to the islands sampled. It does not measure uncertainty in the historical parameters or repeated Gemini responses. Only one trajectory per arm and seed was observed. Multiple comparisons are exploratory.
- B changes all four mechanisms together. Its new design space and forgetting rule also affect how many techniques can be counted. C combines live decisions and imitation. Neither contrast isolates the individual ingredients.

## A local shortage on island 9437

In the fifth year, C fell from 38 people to three. Eleven deaths in March, three in April and 21 in May were attributed to hunger. On elapsed day 1,510, 24 of 27 residents belonged to camps with empty pantries and no cache of their own at camp. The remaining three residents' camp held 643,075 kcal in local caches. Another 19,479 kcal belonged to occupied camps at remote sites and 21,742 kcal to unoccupied camps. Summing all stores conceals this distribution.

In May, C recorded about 721 kcal eaten against 2,229 kcal spent per person-day, based on changes in cumulative totals divided by resident-hours and multiplied by 24. No new teacher or imitation choices were applied that month. Previous decisions and their consequences remained in effect. At year five, A had 36 residents, B had 31 and C had three. This case suggests testing earlier cache retrieval and inter-camp access. It cannot identify a single decision as the cause.

[Daily records for all three arms](island-9437.csv) cover the first five years. Day 1 is the end of the first 24 hours. Stock, caches, population and camp membership are snapshots. Deliveries, intake, expenditure, time exposed and deaths are cumulative. The replay checks energy balance every day. A separate offline replay of C on island 9437 through the last death at 53.0155 years reproduced every annual record and the terminal file byte for byte.

## Audit and offline replay

- [Island outcomes](islands.csv) includes the last year with a recorded birth. For inhabited islands this is censored at year 200. Peaks are maxima of annual snapshots, including the founding census.
- [Designs](designs.csv) lists discovery, first use and first teaching times in simulation hours. The initial clock reads 8. Inventors and camp numbers are local to the island and arm.
- [Provider request counts](requests.csv), [application by island](training.csv) and [accepted choices](choices.csv) distinguish questions, eligible answers and actual use. The first action is the higher-ranked local option before advice or imitation. Counts do not include raw request bodies or credentials.
- [State hashes](checkpoints.csv) cover the start, year one, 25-year intervals and the terminal state. The repository includes one C replay file per island with accepted synthetic decisions, the terminal classifier table and the final hash. The replay starts with an empty classifier and trains it again.
- The report builder checks population accounting, knowledge totals, material balance, matched climate, terminal dates, advice counts and the teacher schedule. The simulation checks the energy ledger at every anniversary and on extinction.

Run these examples from the repository root with Node 22. Use an empty output directory. The offline C command verifies the final state against the recorded hash. No API key is required.

```sh
node experiments/generations.mjs /path/to/empty-directory A 731
node experiments/generations.mjs /path/to/empty-directory B 731
node experiments/generations.mjs /path/to/empty-directory C 731 docs/generations/C-731.json
node experiments/generations-trace.mjs docs/generations C 9437
```
