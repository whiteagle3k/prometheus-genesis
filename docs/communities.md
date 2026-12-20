# Can we reproduce a census?

[Explore annual results](communities.html) · [Download annual data](communities.ndjson) · [Life table](calibration.md) · [Island studies](islands.md)

The best result is a warning. Starting with the measured age and sex counts on Little Andaman reduced the average error from 23.25 to 6 people. Keeping the original population fixed gives an error of 6.5 people. On the other two comparisons the simple constant forecast beats the selected scenario. These trials expose shortcomings in the model. They do not establish historical accuracy.

## Three different kinds of isolation

| Community | Start | Final record | Game ages | Structured ages | With coastal access |
| --- | ---: | ---: | ---: | ---: | ---: |
| Onge, Little Andaman, 1997–2011 | 105 | 101 | 136.5 | 98.5 (80–119) | — |
| Inughuit, Avanersuaq, 1923–1935 | 256 | 260 | 155 | 142 (122–157) | 281 (275–294) |
| Pitcairn, 1790–1808 | 28 | 35 | 40 | 44 (40–51) | — |

Entries are medians, with selected ranges across simulated histories. Half a person is the midpoint between two counts. We use 12 seeds for each island comparison and eight for the Greenland comparison after reserving four for model choice. A range across runs is sensitive to sample size. It does not account for errors in the historical record.

### Little Andaman

[Rao et al., Table 1](https://doi.org/10.1079/PHN2005761) enumerated 48 women and girls and 57 men and boys at Dugong Creek and South Bay in May–June 1997. We use all 14 published five-year bins by sex and sample integer ages within bins, capping the oldest bin at 67. The arbitrary split into two tropical camps of 53 and 52 follows a shuffle. Our later counts of 96 in 2001 and 101 in 2011 come from [Table 1.1 at the University of North Bengal, citing AAJVS](https://ir.nbu.ac.in/server/api/core/bitstreams/0d8febd2-1a7e-4525-8a03-7a09d609283a/content#page=7). Different publications give different earlier totals. We did not splice in a pre-1997 trend.

The structured median drops to 86.5 in 2001 and rebounds to 98.5. The final median number of camps is nine. The model encourages fission while actual settlement was shaped by resettlement, outside supplies and administrative decisions. The paper reports 21 infant deaths and 58 survivors to age five in 109 earlier births reported by 27 women. We observe 330/417 (79.1%) reaching one and 171/271 (63.1%) reaching five among simulated births with enough follow-up. Cohorts, observation windows and missing data differ. The historical birth histories are a separate diagnostic.

### North Greenland

[Grønnow, Table 1](https://journalhosting.ucalgary.ca/index.php/arctic/article/download/67614/51514#page=5) compiles winter counts. We use the total individuals column for each recorded winter. There is no entry for 1928 or 1932. The [settlement study](https://doi.org/10.14430/arctic4573) describes seasonal hunting around the North Water polynya, trade and frequent shifts between sites. See also [Gilberg's population study](https://doi.org/10.7146/mog.v203.147301). We initialize 12 subarctic camps with 21 or 22 people, within the reported typical count of 10–15 occupied winter sites. In the absence of ages in this table we sample a stationary structure with constant births, alternating sex, and age weights proportional to survival to each mid-year under the background life table. We shuffle people between sites.

We tried an explicitly hypothetical coastal resource in this case alone. Each original camp has a nearby departure point on a riverbank. Each starts with one day's opportunities and can accumulate three days. Daily rates are multiplied by 1, 1.25, 1 and 0.75 across the four seasons, with fractional arrivals spread over days. Capable adults aged 16+ decide whether to approach a reachable site in daylight and work for three hours. Injury risk per attempt is 0.8% in clear weather and 3% in bad weather. A skill and dexterity check follows, with lower odds in bad weather. One successful catch removes one opportunity and yields six portions. Only actual delivery within storage limits counts. This represents access to marine resources in aggregate. It does not simulate seal populations, sled dogs, ice, latitude-specific daylight, real hunting gear or a mapped coastline.

| Daily rate per site | Early error, 4 seeds | Later error, 8 other seeds |
| --- | ---: | ---: |
| 0 | 104.50 | 114.08 |
| 1 | 19.38 | 19.58 |
| 2 | 4.63 | 17.92 |
| 4 | 4.88 | 20.42 |
| 8 | 4.75 | 20.25 |
| Constant 256 | 10.75 | 4.50 |

Error is the mean absolute deviation of the median from published counts, in people. Choose the lowest error over 1924–27, with ties going to the lower rate. Evaluate on 1929–31 and 1933–35 using the remaining seeds. This retrospective comparison uses the same historical series throughout. The data were visible during development. The small differences between rates 2, 4 and 8 do not identify a real supply rate.

At rate 2 the late sample receives 650,076 of 1,184,023 stored food portions from the coast. Severe hunger falls from 4,651/54,158 monitored camp-days to 1,818/59,448. A camp-day counts once if anyone has a hunger score above 95 at the daily check. Even the smallest final population at this rate exceeds the 1935 total. The historical decline after 1927 is missing. Better early agreement alone would have overstated the benefit.

### Pitcairn

[Albert, Island Studies Journal](https://islandstudiesjournal.org/article/84701.pdf#page=4) describes nine mutineers, six Polynesian men, twelve women and a female infant. [Neill's administrative report](https://whalesite.org/pitcairn/PCDoc188.htm) gives 28 in 1790 and 35 in 1808. A [historical study](https://escholarship.org/content/qt48v4f6rb/qt48v4f6rb.pdf#page=7) describes the interval without visiting ships. [Clark's account](https://faculty.econ.ucdavis.edu/faculty/gclark/Farewell%20to%20Alms/FTA-chapter5-a.pdf#page=24) counts 27 adult founders and gives a different endpoint of 34. We use Neill for both totals and Clark for the survival of the men.

We place one camp, draw adult ages uniformly from 18–35 and use age zero for the infant. The tropical setting approximates the available warm climate options. Among the 15 founding men just one remained by 1800. The structured simulations retain a median of 13.5, range 12–15. The model lacks the particular coercion, factions, violence, crops and imported equipment of this settlement. No founder is scheduled to die to enforce a match.

## Reproduction

The same hourly engine drives all 120 histories. Start with one population of Homo sapiens on synthetic terrain, standard supply, three rivers, climate, age hazards, specialization and inventions. No outside arrivals, targeted ethnic traits, scripted discoveries or imposed census corrections. The game comparison recreates the young age rule with a separate age draw stream. It keeps the experimental camp counts and locations. A changed population can alter subsequent random draws. These are exploratory scenarios with several changes at once. Neither recent hunter-gatherers nor historical island settlers can directly validate Pleistocene development.

Use Node 20+ and a fresh working directory in `$WORK`. Each command appends complete annual rows, starting at elapsed year zero. The first four seeds are indices 0–3 of `21001 + 7919 × index`. A year has 48 days of 24 hourly steps. The report builder checks every year, seed, population balance, food bounds, cohort counts and cumulative ledger. Sampling uses elapsed years, without matching historical days or seasons.

```sh
node experiments/reconstruction.mjs andaman > "$WORK/communities.ndjson"
node experiments/reconstruction.mjs thule >> "$WORK/communities.ndjson"
for rate in 1 2 4 8
do
  node experiments/reconstruction.mjs thule 0 12 "$rate" >> "$WORK/communities.ndjson"
done
node experiments/reconstruction.mjs pitcairn >> "$WORK/communities.ndjson"
node experiments/communities.mjs "$WORK/communities.ndjson" "$WORK/communities.html"
cmp docs/communities.ndjson "$WORK/communities.ndjson"
cmp docs/communities.html "$WORK/communities.html"
```

[Inputs and assumptions](../experiments/census.mjs) · [Annual sampling](../experiments/reconstruction.mjs) · [Analysis](../experiments/communities.mjs)
