# At the edge of camp

[Interactive comparison and 3D replays](index.html) · [Annual census](census.csv) · [Island outcomes](islands.csv) · [Paired estimates](comparisons.csv) · [Encounters](encounters.csv) · [Provider counts](requests.csv)

## Results

**None of the new populations had a child alive at the end of 200 years.** The last birth in E was in year 91. Its last resident died 163.06 years from the start. Across all four conditions, only island 4943 in B still had residents at year 200, four adults whose island's last birth was in year 170.

| All twelve islands | B · Earlier | C · Earlier + teacher | D · Community | E · Community + teacher |
| --- | ---: | ---: | ---: | ---: |
| Residents after 5 years | 437 | 414 | 367 | 421 |
| Residents after 50 years | 207 | 172 | 146 | 197 |
| Residents after 100 years | 87 | 80 | 34 | 73 |
| Children under 15 after 100 years | 11 | 4 | 0 | 2 |
| Residents after 200 years | 4 | 0 | 0 | 0 |
| Births | 741 | 601 | 581 | 759 |
| Deaths from hunger | 922 | 885 | 901 | 959 |
| Person-years | 26,749 | 22,666 | 18,580 | 23,055 |
| Median years inhabited | 132.4 | 129.3 | 122.0 | 151.6 |
| Food delivered between camps, million kcal | — | 5.48 | 20.29 | 24.19 |
| Designs discovered, summed over islands | 917 | 861 | 892 | 933 |
| Lessons to a younger generation | 3,874 | 3,581 | 3,345 | 3,900 |
| Cross-camp signal adoptions | 2,632 | 2,210 | 2,726 | 2,897 |

With the new rules, adding teacher support increased person-years on 10 of 12 islands. The mean paired difference E minus D was +373 person-years per island (descriptive 95% bootstrap interval +86 to +637). Comparing E to the previous teacher-assisted condition C gave only +32 (−429 to +533), with five increases and seven decreases. The local package D lost 681 person-years per island against B (−1,470 to −74). The package is still experimental. These comparisons do not support claiming an overall improvement over the best previous condition.

[Period totals and rates](periods.csv) show two different constraints in E. In the first five years the model attributed 535 of 615 deaths to hunger. In years 76–100, just 7 of 72 deaths were attributed to hunger. In that later period 10,370 of 15,996 sampled weeks for women aged 18–39 (64.8%) fell into the no-match category. Across years 101–150 it rose to 94.1% (3,812 of 4,052). After year 100 the population lost 73 people without a single birth or hunger death. The survey cannot separate the effects of close kinship, age structure, health or sex imbalance within the no-match category.

In E, 251 of 784 conceptions occurred later on the day of a successful fertility draw. Just 19 involved people belonging to different camps at the time. This excludes former visitors who had already moved. We observed 4,946 transfers of seasonal reports and 64 recorded visits to places learned this way. Local outcome estimates changed 63,864 choices relative to the basic ranking. None of these counters measures an independent effect on survival.

### Decision accounting

All 2,158 new requests returned successfully, including 709 pooled requests and 1,449 individual calls. There were 56,691 questions and 8,796,110 reported input tokens. Of 24,491 answers meeting the confidence threshold, 21,529 were applied. This includes 1,304 answers about dangerous prey from 9,251 questions. The 201 applied individual calls comprised 156 withdrawals, 43 attempts to close in and two tracking choices. The remaining 1,103 accepted encounter answers came from scheduled panels. Most encounters ran entirely locally. C used recorded answers with no new calls.

## How to read the experiment

We sample the same twelve fictional islands under four sets of rules. Each starts at 08:00 with 72 people in six camps, three generations, finite food, local wildlife, no immigration and no supernatural effects. The clock advances one hour at a time for 200 years of 365 days or until the last death. At extinction, population and living knowledge go to zero. Cumulative totals then remain fixed. A last birth year of zero means no birth during follow-up.

| Arm | Rules | Decision support | Source |
| --- | --- | --- | --- |
| B | [Adaptive culture](../generations/README.md) | Local | Archived yearly observations |
| C | Same as B | Scheduled Gemini Decision 2 and a local learner | Replayed accepted answers, adding weekly measurements |
| D | Community package below | Local including outcome estimates | New run |
| E | Same as D | Scheduled advice, individual encounters and a local learner | New live run |

D minus B compares the package locally. E minus C includes a change in the questions put to the model. E minus D adds all teacher support and imitation learning together. None isolates the survival effect of individual calls. Each pair shares the initial island and weather sequence. Differences in events can alter subsequent random draws. Replaying a recording tests implementation consistency and adds no independent samples.

We sum people over islands at the selected time. Person-years sum living person-hours divided by 8,760. For selected outcomes at year 200 we resample the twelve **paired islands** with replacement 20,000 times and report percentile intervals for mean differences per island. One trajectory per condition and island gives little power, especially for rare events. These intervals describe variation among these seeds only. Counts of discoveries and lessons accumulate with time spent alive. A remembered design needs a living bearer. A shared phrase requires three living users of the same form and meaning on the island. These are simulation measures of information transfer.

## When a scout encounters a boar

An adult scouting or hunting in daylight must have enough energy and stamina, usable spear skill, no acute wound or illness, and a visible dangerous quarry. Carrying supplies, urgent needs and assigned trips can take precedence. An animal's profile must have risk at least 0.4. The choice can be to close for an ordinary hunting attempt, hold about three to four map units away for at most four hours, or withdraw and avoid this target for twelve hours. Once contact is lost only the last seen position remains. A potential helper counts only when nearby, visible, allied and able to assist. Large prey can remove the attack option altogether. The hunt still resolves actual participants, distance, injury, escape, travel and meat transport.

A question contains only legal actions and coarse observations for that actor. These include species, maturity, risk, range, required and available help, distance home, rain, remaining daylight, spear skill, health, energy, stamina, caution, fear, hunger, thirst and whether the person was scouting. Numerical levels run from 0 to 4. Camp and actor IDs, precise positions and animal ID stay local. We check the observations, target, helper IDs, available options, actor and hour before accepting a recommendation. Confidence must reach 0.65. This score concerns the choice and is not an estimate of success or injury. When no valid answer arrives, the local rule and any qualified outcome estimates decide.

In E, a scheduled request pools questions from 24-hour local previews across the surviving islands every five days in year one and four times per year thereafter (days 0, 92, 184 and 275). Up to 1,000 questions share one synchronous Decisions request. Changed observations can invalidate a forecast answer. Independently, the **first eligible encounter outside a panel in each island-year** can pause that island for a single question at the actual decision point. All other encounters use local reasoning unless covered by a panel. Only applied choices enter the recording. The two viewer examples come from day one's panel. They remove a single answer in the comparison and retain all other answers subject to the same checks.

The public viewer and offline simulations need no key. The server can reserve up to two call slots for encounters within its existing budget in an explicitly enabled solo Living world. It previews one tick and prioritizes scouts in a batch of up to 16. The study's annual sampling schedule applies only to the experiments. A server permission or quota change is unnecessary for offline replays.

## Withholding a single answer

[Paired 24-hour observations](branches.csv) cover every accepted scout decision in the first 20 years. We chose this early window during the experiment. We first matched all 252 annual observations including initial states against the original E trajectories. Immediately before each selected hour, we cloned the world twice. We withheld just the selected answer in one copy. Any other recorded answers were applied only if still valid. Each pair ends after 24 hourly ticks including the decision tick. Neither copy influences future observations in the main experiment.

| Decision windows | Both channels | Unscheduled calls only | Wild boar, both channels |
| --- | ---: | ---: | ---: |
| Accepted choices | 743 | 39 | 476 |
| Different choice without the answer | 415 | 26 | 250 |
| Wounded, with / without | 87 / 93 | 1 / 2 | 78 / 88 |
| Participated in a successful hunt, with / without | 149 / 163 | 6 / 6 | 116 / 134 |
| Died, with / without | 0 / 0 | 0 / 0 | 0 / 0 |

An injury flag means a wound was active on at least one of the 24 ticks. A hunt flag counts the actor's participation, including group hunts. Both include later activities and other animals. A single event can appear in overlapping windows. No window is an independent island replicate. The wild boar and unscheduled subsets overlap.

Of 476 accepted answers about boar, 223 favoured closing in, 253 favoured retreat and none recommended tracking. With the answer withheld, 81 encounters switched from retreat to tracking and 169 from retreat to closing in. The confidence filter selected different actions at different rates. In the first 20 years, Gemini proposed tracking in 669 of 2,970 boar questions across previews and direct calls. **None** of the 669 reached 0.65. Of 1,198 retreat proposals, 286 reached the threshold. Of 1,103 proposals to close in, 246 reached it. Matching observations further reduced the accepted set. The raw counts include preview situations that might never occur. We kept the cutoff fixed throughout the experiment.

We also checked the actor's hourly memories for a strike by the **same species** and participation in a successful hunt of that species. In the 476 boar pairs we found 73 versus 81 windows with a boar strike and 108 versus 126 with a successful boar hunt. In the 39 unscheduled pairs across species, the same-species tallies matched in both branches (one wound and six successful hunts). Animal identity is not recorded in these memories. Both branches can encounter different individuals of the same species.

The direct call for Raka on island 7949 (hour 113923, actor 63) illustrates a risk of counting injuries. Raka withdrew with advice and pursued without it. Eighteen hours later the latter branch recorded a fall while collecting wood. Neither branch recorded a strike from the boar.

## What changes in D and E

- **Food and conflict.** Visitors can report a surplus held in an on-site cache. Requests may start earlier. With no food in camp an emergency route is limited to 24 travel steps. The donor retains a reserve. Aid affects a pair's obligation only when a gift actually reaches the recipient. Reverse gifts repay the balance, which decays with a one-year half-life. Violence breaks credit. Barter stays separate. Travel, refusal, spoilage and loss still matter.
- **Contact and birth spacing.** An adult with no eligible unrelated local partner may revisit after 42 rather than 90 days on the annual calendar, subject to care duties, health, food, route knowledge and camp limits. Recent contacts can guide a return trip. A successful daily fertility draw can remain available for a later in-person encounter that same day. Familiarity, kinship, postpartum interval and food checks still apply. The model creates no partner, remote conception or extra hourly fertility draw.
- **Learning from outcomes.** At most once every two days per actor we sample a choice. We assess changes after 7 and 30 days, weighting observations by 0.4 and 0.6. For people the condition measure combines health, satiety and energy. Councils use stores of food, wood and water. A local estimate compares two feasible alternatives in a similar context with one-year exponential decay and shrinkage. Each needs effective weight of at least two, and estimated rewards must differ by more than 0.04. A teacher answer can still supersede this preference. Estimates mix many intervening causes and miss follow-ups after death. They are descriptive signals, not causal credit.
- **Memory.** Returning travellers can convey dated route information. At dusk people report sites and recent warnings to their camp. Weekly teaching needs an awake bearer who still remembers the observation. Retelling preserves the original timestamp. A report cannot reveal the current inventory of a distant place.

## Measurement limits

The weekly observer in C, D and E records resident-weeks with empty stores at home, including on-site caches. The subset with more than two days of supplies elsewhere measures separation. Distance, hostility and transport can make that surplus inaccessible. Delivered kcal include accepted food from gifts and trades. The partner survey classifies each sampled week for women aged 18–39, first checking pregnancy or postpartum spacing, then health and hunger. Remaining weeks are split by absence of an unrelated man aged 18–53 with health above 60 anywhere on the island, familiar men nearby or far away, or unfamiliar men locally or only elsewhere. The dashboard's denominator is all sampled weeks for women in the age group. Family relationships are traced through grandparents. The survey does not predict conception. Birth intervals use successive observed births to the same mother after initialization.

An encounter count measures a decision opportunity. A single animal can be encountered again. The override count compares accepted advice to the basic tactical score. A one-answer replay is needed to compare against the full learned policy. Blanks in the CSV files indicate unavailable measurements. A negative result can reflect a demographic bottleneck, geography or other choices as well as policy quality.

## Evidence and assumptions

- [Reciprocity and food sharing in humans and other primates](https://pmc.ncbi.nlm.nih.gov/articles/PMC3757985/) reports a positive in-kind association for human foragers (r = 0.24). We use the direction of the association. That correlation does not specify a probability of granting a request.
- [Hunter-gatherer inter-band interaction rates](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0102806) supports modelling repeated contact between camps. [Demographic viability in simulated hunter-gatherer populations](https://www.jasss.org/20/4/9.html) motivates measuring partner availability and population structure. No universal minimum size or migration calendar is assumed.
- [Oral storytelling as evidence of pedagogy in forager societies](https://pmc.ncbi.nlm.nih.gov/articles/PMC5372815/) motivates testing the transmission of observations. [Reinforcement learning with replacing eligibility traces](https://www.math.s.chiba-u.ac.jp/~yasuda/open2all/Neuro/singh96reinforcement.pdf#page=1) provides background on assigning delayed outcomes to actions. Here the implementation uses two follow-ups and a running estimate.
- [The economics of hunting megafauna](https://www.sciencedirect.com/science/article/pii/S0278416516300770) motivates accounting for costs beyond meat yield. [Human fatalities resulting from wild pig attacks worldwide](https://digitalcommons.usu.edu/hwi/vol17/iss1/4/) documents hazards in modern encounters. A series of fatal incidents cannot supply an injury probability per prehistoric hunt.

Timing, tactical thresholds, memory lifetimes, reward weights and the confidence cutoff are experimental assumptions. Contemporary communities, simulations and incident records cannot directly calibrate a fictional Pleistocene island.

## Reproduce without a provider

Run from the repository root with Node 22. Use an empty results directory for each command. The first three commands run up to two centuries. The last reconstructs one encounter, then compares the next 24 ticks with the selected answer withheld.

```sh
node experiments/generations.mjs /tmp/evosim-example-C C 731 docs/generations/C-731.json
node experiments/generations.mjs /tmp/evosim-example-D D 731
node experiments/generations.mjs /tmp/evosim-example-E E 731 docs/community/E-731.json
node experiments/encounter-branch.mjs 7949 113923 63
```

Use `node experiments/encounter-branch.mjs 731 --early` for all accepted encounters through year 20 on island 731. The annual run is unchanged when an offline branch is explored.

Recordings contain only synthetic accepted choices, final learner state, seed and state digest. The public web server exposes the report and tables. The offline recordings are in the repository. Generation of the provider accounting table also requires the run's private request receipts. The published request table omits raw prompts and credentials.
