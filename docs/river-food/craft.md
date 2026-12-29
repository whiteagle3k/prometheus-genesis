# Who keeps an invention alive?

[Interactive study](craft.html) · [Annual observations](craft.csv) · [Record chains](craft-chains.csv)

A new tool can spread even when nobody remembers its inventor. A later maker could also arrive at the same design from scratch. To tell those outcomes apart we track a specific maker, time of invention and chain of demonstrations for each learned technique. Every population starts without experimental designs. The register of past designs supplies labels for the report. People cannot look up a lost recipe there.

## Why test teaching?

[Migliano et al. (2020), Hunter-gatherer multilevel sociality accelerates cumulative cultural evolution](https://pubmed.ncbi.nlm.nih.gov/32158935/) measured contacts within and between Agta camps, then simulated cultural accumulation on those networks. [Morgan et al. (2015), Experimental evidence for the co-evolution of hominin tool-making teaching and language](https://www.nature.com/articles/ncomms7029) compared how modern participants learned to produce stone flakes along transmission chains. These studies motivate separating personal trials, demonstrations and contact between camps. Neither estimates the number of lessons or the return on a fishing or carrying tool in this landscape. No specific archaeological culture or date is inferred.

## Experiment

* The frozen shared-catchment model V supplies the environment and demographic rules. Both experimental arms use the local native Prometheus Utility backend and the same individual design, material, wear and learning functions as the hourly simulation. No Gemini, historical unlock year, historical invention list or magic enters the experiment.
* **J, independent trials** permits experiments, repairs, use, forgetting and movement. **I, demonstrations** additionally permits learning craft from another person. Other social activity and ordinary fishing knowledge remain available to both. The paired comparison isolates access to these demonstrations. It does not isolate the effect of tools on survival.
* Two landscapes with two calendars each start with 168 people and run for 200 years of 365 days. We extend Danube calendar 1 to 1,000 years to inspect transmission over a longer interval. It repeats the same opening, so it is not an independent replicate. The runner compares initial family and environmental calendar hashes within each pair. The trajectories can diverge after people act.
* A working adult can run a trial when pursuing the learning goal, provided there is time, prior practice and material. A critical food shortage or urgent storage work takes precedence. A camp can devote up to four hours every four weeks to one trial or refit. Both successes and failures use a shaft, any required parts and half a worker-day. A functioning hearth is assumed. The projection recovers at most one stem and fibre bundle per week from at least one adult ration of harvested plants and one bone and hide from at least one ration of game. Each stock holds up to 16. These by-products proxy available materials. The weekly projection has no separate timber survey.
* Personal practice determines when a maker can try a change to a tool. Operations include splitting, bending, tapering, heating and weaving. A design must improve the individual's current task score. The maker can reuse prior work, including operations learned in another task. An exact sequence of operations for a particular task counts as one **variant**. Changing the order can create a new variant of the same kind of tool. These counts do not measure major historical breakthroughs.
* Gathering samples one adult per full weekly work equivalent from eligible residents. A carrying design can increase that worker's plant collection rate by up to 10% times its score within site, stock and competition limits. Use is recorded on a positive harvest. The central river fishery uses the hourly spear formula at a session with targets. Practice contributes up to 0.08 and the tool up to 0.06 to conditional accuracy, subject to the existing cap. Exterior fishing remains aggregate. No fish bonus applies there. A recorded application does not guarantee additional food.
* Successful teaching requires repeated recent demonstrations of a better technique. Each camp samples at most one local demonstration and one outbound demonstration per actual visit link each week. Weekly work and its demonstration share a timestamp. Time within a week is approximate. Young children cannot learn complex techniques. Copies of composite tools need a refit before working. A composite lasts 96 recorded applications. Knowledge can disappear with its last user or fade after three years of disuse. A simple learned method has no separate wear counter.
* **Current** counts distinct variants used in the past year by a living person who still knows them. **After the maker** counts distinct variants ever used by a learner when the inventor of that particular chain was already absent at the previous annual census. The learner must survive to the next census and retain the technique. This conservative measure misses short-lived episodes. **Chain age** spans invention to the latest sampled use by an actual learner. **Depth** counts successive teaching links. Several links can occur in one biological generation. A rediscovery gets its own origin even if the operations match an older recipe.

## Reproduce

Use the two [hourly calibration years](README.md#sharing-a-valley-for-5000-years) in the same scratch directory. Only the research runner enables these hooks. Normal games, saved worlds and Watch now keep their existing behaviour.

```sh
python3 tools/rounds-runs.py "$ROOT" mainland --basin I J --years 200 --jobs 4
python3 tools/rounds-runs.py "$ROOT" mainland --basin I J --years 1000 --sites m0 --rep 1 --jobs 2
python3 tools/craft-report.py "$ROOT"
node --test tests/valley-craft.test.mjs tests/blog.test.mjs
node tests/craft-view.mjs
```

## Results after 200 years

Each row compares independent trials (J) with access to demonstrations (I). “After maker” is cumulative for I. A new copy made independently in J cannot qualify as a transmitted line.

| Landscape | Residents J / I | Current users J / I | Current variants J / I | After maker | Longest chain in years |
|---|---:|---:|---:|---:|---:|
| Danube 1 | 337 / 548 | 186 / 297 | 110 / 37 | 8 | 173.79 |
| Danube 2 | 430 / 496 | 200 / 249 | 113 / 27 | 6 | 186.10 |
| Rhine 1 | 496 / 585 | 261 / 319 | 101 / 51 | 14 | 190.77 |
| Rhine 2 | 624 / 627 | 306 / 345 | 117 / 21 | 23 | 184.79 |

With teaching, 1,210 of 2,256 residents used a tool in the final year (53.6%). Without teaching, 953 of 1,887 did (50.5%). Fewer variants remained in use in each teaching population. There were 21,932 successful transfers, including 3,510 across camps and 4,212 from a parent. A learner became the teacher in 19,820 transfers. These categories can overlap. Sum counts across worlds treat each history separately.

The workshop devoted time to 68,623 trials and 75,259 refits with teaching, compared with 108,899 trials and 49,245 refits without it. A copied composite needs assembly before first use. That cost competes directly with independent experimentation in this model. The learning rule also favours designs with higher scores. Either mechanism could help explain convergence on a few designs. These data cannot distinguish them.

Hunger deaths totalled 836 with teaching and 765 without. The corresponding pooled rates were 2.93 and 3.10 per 1,000 person-years. The population difference ranged from 3 to 211 residents. Four related comparisons cannot establish a general survival benefit.

## The thousand-year extension

The first 201 annual observations, including year zero, matched the 200-year pair exactly. The teaching history ended with 1,190 residents, 651 recent tool users and 11 current variants. The independent history ended with 1,136 residents, 563 users and 87 current variants. Cumulative hunger mortality per 1,000 person-years was 5.59 with demonstrations and 4.48 without. An earlier population lead did not imply lower hunger risk over the full millennium.

Only 16 residents in I and 9 in J remained on the central map at year 1,000. The individual fishing opportunities therefore apply to a small subset by the end. Interpret the long-run results primarily as a test of gathering technology. The exported centre column tracks the size of the population living in the area with individual river fishing.

In the teaching history, simulated maker 205 developed a gathering method 26.19 years into the run. The last sampled application of that lineage occurred 973.79 years later. Its route contains 36 verified teacher-to-learner links and 16 distinct camp IDs. Only two of those lessons directly crossed between camps. People could move between lessons. A different path to the same design reached 62 links. The report checks both paths for continuous identities and chronological order.

One design dominates both records. It contains seven weaving operations in a sequence of 13, including four in a row at the end. The scoring function can reward these refinements while charging the same workshop time per trial. Exact copying after the learning threshold, the finite task set and a single highest-scoring tool per task can all favour long-lived solutions. These results demonstrate persistence under those assumptions. Archaeological plausibility of the sequence, the fidelity of copying and the costs of making different tools remain open questions.
