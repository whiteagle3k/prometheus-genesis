# How long does a camp sleep?

A hunter who sleeps for three hours, fetches water and sleeps for three more has slept six hours. Their longest stretch was three hours. Those two numbers answer different questions.

EvoSim tests whether adults can sleep for **six consecutive hours** and children aged 3–17 for **eight**. Routine chores can wait. An immediate danger, such as a predator approaching the sleeper, can interrupt sleep. These targets are scheduling assumptions for an hourly simulation. People can sleep longer. The targets do not prescribe how much sleep anyone needs.

## What field studies measured

Wrist sensors estimate sleep from movement. A quiet person can be awake, and a sleeper can move. A sleep period runs from first falling asleep to final waking. Estimates of time asleep exclude time scored awake within that period.

* [Yetish et al. (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4720388/) studied Hadza and San foragers and Tsimané forager-horticulturalists. Across samples, mean sleep periods spanned 6.9–8.5 hours, with 5.7–7.1 hours of estimated sleep. Long spells awake in the middle of the night were uncommon. Bedtimes varied more than waking times.
* [Kilius et al. (2021)](https://doi.org/10.1038/s41598-021-92816-6) found that BaYaka adults averaged 8.95 hours in bed and 5.94 hours asleep during their main sleep period. Including naps brought the daily mean to 6.95 hours.
* [Kretschmer et al. (2025)](https://doi.org/10.1038/s41598-024-81326-w) estimated about eight hours of sleep per day from 150 person-days of recordings in 51 Mbendjele BaYaka children and adolescents. Older children tended to fall asleep later. The algorithm allowed gaps of up to an hour inside a sleep window. Children under three were excluded.

These studies put the targets in context. None establishes a universal length of uninterrupted sleep or measures sleep in a Pleistocene camp.

## Who wakes in the night?

Among Hadza participants, [Samson et al. (2017)](https://doi.org/10.1098/rspb.2017.0967) found only 18 minutes over 20 days when the sensors classified everyone as asleep at once. People of different ages kept different hours. The readings could include light sleep and cannot establish that anyone was deliberately standing guard.

Young children may need care at night. In interviews reported by [Konner (2016, p. 126)](https://www.melvinkonner.com/wp-content/uploads/2009/02/Hunter-Gatherer-Childhood-2016.pdf), 20 of 21 !Kung mothers nursing children up to age three recalled waking to feed them every night. They also described feeds during which they stayed asleep. [Crittenden et al. (2018)](https://doi.org/10.1016/j.sleh.2018.10.005) found no association between breastfeeding and shorter maternal sleep in their Hadza sample. Charging a whole waking hour for every feed would overstate what those observations show.

## Can a nap make up the difference?

[Samson et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/28063234/) found naps averaging 47.5 minutes in a Hadza sample. Across participants, the mean share of days with a nap was 54%. Yetish and colleagues found fewer possible naps among the San, with estimates changing by season and scoring method.

To evaluate a simulated night, compare the longest stretch of sleep, total sleep over 24 hours, daytime naps and causes of waking. Brief arousals can fall within one hourly step. A nap can increase the daily total while leaving a broken night visible. The [stamina model](stamina.md) explains how hours of rest affect recovery.

## Why did they keep getting up?

The old rule scored sleep alongside other activities every hour. A typical person could regain about 19 energy points in a single turn. Ordinary food collection, a conversation or a newly attractive destination could then win the next decision. The 3D view also interpolated towards the next action before the final hour of sleep had finished.

In [nightRest.js](../src/nightRest.js), sleep at a bed has a start and an exclusive end hour. Walking to bed does not start the timer. At a hearth the preferred bedtime starts between 20:00 and 21:00 for children and 21:00 and 23:00 for adults. The offset uses each person's ID. People can finish a trip, deliver a load, eat or drink first. Sleep at the home or hunting shelter lasts at least six or eight hours and normally extends to 05:00 when it begins in the evening. Someone arriving at 02:00 can sleep past sunrise. Energy restoration by itself can never end that interval.

The engine still updates expenditure, thirst, disease, injury, care and mortality every hour. It checks immediate pursuit or retreat, thirst at 90 or above, hunger above 95 and displacement from the bed. These can interrupt a bout. An ordinary conversation, an offer to carry supplies and a full energy gauge cannot. Travel stops are separate. A person on an expedition can still pause briefly on the trail. Children under three retain the caregiver model. Scheduled sleep is distinct from the [sleep deficit used for stamina](stamina.md), which has a higher reference of nine hours for ages 3–11 and 6.5 for adults.

New Watch and Cinema starts, ordinary wizard worlds, new account simulations and the B variants of the resilience trial opt in. Previously created worlds and historical controls keep their own rules through replay. The comparison labelled **Sleep only** uses the earlier hourly decision model as A. A person's panel shows time awake, recovery hours outstanding, time remaining in a planned bout and recent emergency waking causes.

## What if someone stays awake for two days?

The simulation keeps two clocks. A rolling deficit builds over successive short nights. A separate counter tracks consecutive waking hours. After hour 16, maximum stamina falls linearly from 100 to 35 by hour 48. A short nap breaks the waking streak but leaves a rolling deficit. Even an idle person who is eating well cannot recover full stamina just by standing still through the second night.

At 48 waking hours the person owes 12 hours of sleep. They head for a bed or, if far from home, rest where it is safe. Immediate threats, displacement, hunger or thirst can delay recovery. Each actual hour asleep counts once. After a three-hour sleep interrupted by thirst, nine hours remain. The stamina limit lifts gradually as those hours are paid. The clock reads the same sleeping pose as the viewer before the next hour's camp moves can remove a bed. The recorded history and a branch from it keep the remaining obligation.

The first version allowed severe hunger or thirst to defer sleep indefinitely. In a replay of the first year, 42 of 393 obligations ended at death. All 42 people were already severely hungry at onset. The engine assigned 41 deaths to hunger and one to thirst. One person stayed awake for another 172 hours. The scheduling error was treating a persistent unmet need as if the person could keep doing useful work to meet it.

In the revised rule a person can spend up to **three additional waking hours** on needs or travel during the entire recovery. If no bed is reachable they rest on the trail. Evading immediate danger still takes precedence. Energy expenditure, hunger, dehydration and injury continue to accrue during sleep. This limit is a simulation assumption. Both variants are preserved in the [first-year records](resilience-trials/recovery-year.csv).

| First year across both climates | Unbounded deferral | Limited deferral |
|---|---:|---:|
| Recovery episodes | 393 | 381 |
| Completed within year one | 327 | 372 |
| Still owed at the census | 24 | 4 |
| Deaths before completion | 42 | 5 |
| Of those, attributed to hunger / thirst | 41 / 1 | 4 / 1 |
| Longest additional waking time during an obligation | 172 h | 3 h |

These are episodes, so one individual can appear more than once. Both sets of runs use the same starting conditions. Decisions and subsequent events diverge, so the difference in deaths cannot be interpreted as a count of individual lives saved. No one hunted while owing recovery time in these first-year observations.

The threshold, slope and twelve hours of actual sleep are modelling choices. [Lo et al. (2012)](https://doi.org/10.1371/journal.pone.0045987) gave adults 12 hours in bed after 39 or 41 hours awake. The two groups slept an average of 10.86 and 11.19 hours. [Yamazaki et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/33274389/) measured different recovery trajectories for different outcomes. Neither experiment establishes a universal minimum, particularly for children. The simulation has no automatic death at 48 hours or guaranteed full recovery at hour 12.

## A fourteen-day observation

Run `node experiments/sleep-observations.mjs` to reproduce [sleep.json](resilience-trials/sleep.json). We observed 336 hourly transitions per world in the Watch opening with seed 6648 and on all twelve mild islands. The table compares hourly decisions with full B. The file also includes the intermediate arm with protected nights alone. Watch uses its original 48-day calendar and magic. The island trial uses 365 days and no magic. Sleep is measured from the staging predicate for an actual sleeping position. Walking towards the shelter is excluded. The audit is independent of frame rate. It does not record rendered frames.

| Measurement | Watch before | Watch after | Twelve islands before | Twelve islands after |
|---|---:|---:|---:|---:|
| Overnight shelter bouts lasting one or two hours | 343 | 0 | 3,073 | 0 |
| Completed shelter bouts touching the night | 1,219 | 905 | 13,042 | 10,575 |
| Short awake gaps between shelter bouts | 306 | 0 | 2,615 | 1 |
| Person-nights with at least one full shelter bout | 38.0% | 90.1% | 44.3% | 95.9% |
| Person-nights without visible sleep | 62 | 59 | 616 | 348 |
| Person-nights with trail rest only | 38 | 40 | 145 | 100 |
| Mean sleep in 24 hours | 6.17 h | 6.71 h | 6.48 h | 7.21 h |

Night observations cover 21:00 through 05:59. An overlapping bout can extend past dawn. The night-rate denominators are 1,005 and 1,004 in Watch and 11,081 and 11,016 on the islands. Death, crossing the sample boundary and incomplete observation affect the denominators. A zero in the first row does not mean everyone got enough sleep. The model still permits nights spent working away from shelter. The counters for the full [200-year experiment](resilience-trials/README.md) also include daytime commitments and reveal interruptions over a much longer period.

## Following extended wakefulness

The [30-day audit](resilience-trials/recovery.json) compares protected nights alone with full B. Across 570,136 eligible person-hours on the twelve mild islands, an independent counter based on the visible sleep state agreed with the simulation every hour. Seven adults reached two days awake in B. None hunted after crossing the threshold while still awake. The longest observed waking stretch was 50 hours, down from 62 in the intermediate arm. No child reached the threshold. In Watch, nobody reached it in either run.

Four people completed their recovery inside the window. Three slept for twelve consecutive hours and one paused to drink before finishing. On island 6648 three more were asleep at the final census, with 30 hours still owed between them. The 30-day count includes 54 of 84 hours due. Keeping the time boundary explicit avoids treating an unfinished recovery as a failure.

The separate follow-up on island 6648 found that those three finished their remaining 9, 11 and 10 hours without a break. Within 11 additional hours all seven people had completed their twelve hours of sleep. Run `node experiments/wake-pressure.mjs` to reproduce both the audit and the follow-up.
