# Can decision advice help a camp survive?

Open [the interactive report](index.html) locally and switch the comparison to **B vs C** to isolate continued use of the learned classifier. Select an island or scrub the year. [Census](census.csv) and [paired differences](comparisons.csv) are available as CSV.

## Twenty-year trial

We started each of the 12 [study islands](../../src/annualPersistence.js) with 72 people in six camps, three generations, temperate conditions, river access, full night rest, no outside immigration and no magic. Each of the 36 runs covered 175,200 hourly steps, with 365 days per year. The simulator used the rules of commit `3ae60d5`. The open culture prototype below is a separate trial.

| At year 20, summed across islands | A · Local | B · Advice and imitation | C · Imitation stops after year one |
|---|---:|---:|---:|
| Islands with at least one resident | 12 | 12 | 12 |
| People | 282 | 296 | 347 |
| Children under 15 | 64 | 88 | 100 |
| Occupied camps | 35 | 36 | 42 |
| Person-years lived | 8,102 | 8,227 | 8,392 |
| Births | 378 | 350 | 360 |
| Deaths | 960 | 918 | 877 |
| Deaths attributed to hunger | 731 | 718 | 663 |
| Techniques discovered | 93 | 88 | 91 |
| Techniques still known | 93 | 85 | 89 |
| Living practitioners | 262 | 260 | 294 |
| Lessons between camps | 63 | 58 | 73 |

B ended ahead of A on six islands and behind on six. The median difference was zero people. The mean was +1.17 people per island, with a descriptive 95% paired bootstrap interval from −6 to +9. Against C, B averaged −4.25 people per island (−14.5 to +3.83). The excess in C is sensitive to island 8563 alone, where C had 50 residents and B had two. On 7949 the three counts were 10, 40 and 34. An inhabited island may already be demographically nonviable.

B had 28 fewer residents than A at year one, 63 more at year two and just two more at year five. In [year-one observations](food.csv), B spent more time exploring and less fishing or gathering plants. It brought back 599.7 million plant kcal vs 608.9 million in A. Hunger deaths were 30 vs eight. These counts describe the trajectories. They cannot establish why particular people died. Food and activity columns are cumulative at the four observation dates except for current stocks. Actions are sampled at the end of each hour. Food balances closed at every check.

The original experiment had eight possible techniques per island, so the ceiling was 96 across all 12. Five islands in B retained fewer techniques than A, two retained more and five tied. The old signal measure saturates as well. Every living resident in all three arms had at least one association at year 20. This says little about mutual comprehension.

## What was trained

- **A** used local scoring, personal memory and camp priorities throughout.
- **B** consulted the real Gemini Decision 2 every fifth day of the first year. A provisional local day supplied candidate pairs. Each request grouped all 12 islands and used a shared instruction. Only anonymous coarse observations and two feasible alternatives were sent. At the actual hour, the simulator rechecked the actor, camp, alternatives, observations and targets. Critical decisions stayed local.
- The [classifier](../../src/living.js) learns counts per island, choice pair and coarse context. It can act after five examples and 80% agreement. Learning starts immediately. B used this table for 59,718 decisions in year one and 816,377 more over the next 19 years. It imitates short-term choices with no reward for long-term survival. Its weights are [saved per island](students.ndjson).
- **C** replayed B through year one, including the same local training. We checked the full world hash on each island and cleared only the classifier. The residents, families, stocks, memories and cultural knowledge stayed intact. The contrast estimates the effect of keeping the table after year one. It cannot separate teacher and student effects during training.

All 73 [multi-question requests](requests.csv) succeeded, with up to 694 questions in one call. Of 7,627 answers, 3,943 met the 65% confidence threshold. Of those, 545 no longer matched. We applied 3,398 answers (405 camp priorities and 2,993 personal choices). Of these, 1,205 changed the leading local choice. The requests reported 938,885 input tokens. At the [listed paid rate](https://aistudio.google.com/docs/pricing#gemini-decision-2) that is approximately USD 0.094 before any credits. This is an estimate, not an invoice. The [Decisions API](https://aistudio.google.com/docs/decisions-api#limits) accepts up to 1,000 questions per request. It has no separate asynchronous Batch API or billable output tokens.

One draw per island and one set of teacher replies limit inference. The intervals resample complete island pairs 20,000 times with seed 731. Matching initial conditions and climate does not keep all later random draws aligned. The next controlled comparison should test whether the most common learned choices should expire when food stocks, season or group size change. Use new seeds as a holdout.

## Replay without network access

Run from the repository root with Node 22.23.4. Choose a new output directory. Set the arm to A, B or C and the horizon to an integer from 1 through 20.

```sh
node experiments/living-replay.mjs /path/to/empty-directory B 731 20
node experiments/living-food.mjs docs/decision-islands 731
node experiments/culture.mjs 731
```

[Accepted answers](accepted.ndjson) and [annual hashes](checkpoints.ndjson) let the runner verify each annual state, even after training stops. [Choice detail](choices.csv) and [daily training counts](training.csv) show uptake. The intermediate-year samples and climate checks were validated by [the report generator](../../experiments/living-report.py). Live trials use a separate operator CLI with the Prometheus client. Offline replay needs neither Prometheus nor a key.

## Separate one-year culture check

The [new model](../culture.md) was run locally for one year on the same seeds without a teacher or an inherited table. See [measurements](culture.ndjson). We measured 21–31 distinct task and process combinations per island. Across islands, 297 of 303 appeared in actual work and 192 were derived from earlier designs. Of 2,417 attempts, 1,785 failed. Multiple inventors can find the same design. These are small variants, so their count is not comparable to the old eight technology categories.

At 30 days, 15,506 of 37,084 utterances matched the listener's existing association (41.8%). By day 365 the cumulative count was 367,927 of 490,435 (75.0%). At that point 744 compound form and context pairs had at least three living speakers on the same island, counting each island independently. These are simulated conventions. Neither language evolution nor the historical pace of technology has been validated.
