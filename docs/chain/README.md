# From hunt to hearth

[Interactive comparison](index.html) · [Annual observations](annual.csv) · [Totals](summary.csv) · [Paired differences](paired.csv) · [Hunger deaths](losses.csv) · [Wolf search records](windows.csv)

## Findings at year ten

**The largest observed human population was in AGaid. The most consistent change across maps was better recovery from kills. No treatment sustained a wolf pack.** All 84 populations retained people, but all seven totals ended below the opening 864. The results leave substantial uncertainty about survival. Keep these rules experimental.

| Rules | People | Births | All deaths | Hunger deaths | Under 15 from hunger | Hunger deaths per 100 person-years | Deer | Boar | Wolves |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| AF reference | 765 | 412 | 511 | 277 | 188 | 3.30 | 145 | 3,165 | 1 |
| AGyield | 771 | 416 | 509 | 302 | 207 | 3.64 | 92 | 2,346 | 0 |
| AGhaul | 786 | 409 | 487 | 251 | 192 | 3.09 | 152 | 2,989 | 0 |
| AGdiet | 741 | 410 | 533 | 299 | 186 | 3.68 | 87 | 2,421 | 0 |
| AGwolf | 786 | 421 | 499 | 253 | 184 | 3.05 | 107 | 2,826 | 0 |
| AGaid | 805 | 419 | 478 | 247 | 173 | 2.93 | 61 | 3,053 | 0 |
| AG combined | 787 | 444 | 521 | 291 | 201 | 3.53 | 57 | 2,656 | 0 |

AGaid had fewer hunger deaths on seven islands, more on four and the same number on one. Its mean paired difference was −2.50 per island (95% bootstrap interval −8.17 to +3.00). The difference in people was +3.33 (−2.50 to +9.50). Omitting each island in turn left a mean difference between −4 and −1 hunger deaths for the other eleven. The full bootstrap still includes zero. Of 2,029 tagged relief trips, 973 delivered 13.51 million kcal in total. Food was already being shared under AF. Some new trips may have replaced ordinary requests. In 192 of the 247 deaths a stocked neighbour was within 10 km by the recorded estimate.

AG ended with 22 more people through 32 more births and ten more deaths. The mean paired difference in hunger deaths was +1.17 (−5.00 to +7.42) and in people +1.83 (−4.75 to +8.58). Every ten-year interval for these two outcomes, including the single changes, spans zero.

### Losses and food choice

| Rules | Field yield / live mass | Collected / own yield | Delivered / collected | Meal kcal / delivered kcal | Protein share of meals |
|---|---:|---:|---:|---:|---:|
| AF | 68.10% | 42.15% | 98.48% | 67.28% | 7.27% |
| AGyield | 53.26% | 44.77% | 98.49% | 67.38% | 7.12% |
| AGhaul | 68.54% | 50.67% | 98.40% | 66.08% | 7.75% |
| AGdiet | 68.04% | 48.07% | 98.27% | 65.66% | 7.51% |
| AGwolf | 68.16% | 42.38% | 98.44% | 67.63% | 7.43% |
| AGaid | 68.34% | 42.75% | 98.50% | 67.77% | 7.38% |
| AG | 53.42% | 52.57% | 98.07% | 65.27% | 7.30% |

* Of 420,109 kg available from human kills under AF, 231,979 kg spoiled in the field. AGhaul improved recovery on eleven islands, with a mean gain of 8.03 percentage points (5.45 to 10.40). There were 13,369 repeat and 5,330 helper loads. Of 5,931 hunting expeditions, 5,926 established shelters and 4,636 used them overnight. The very high construction success warrants a terrain and labour check.
* AGhaul raised meat eaten from 186.67 to 252.24 million kcal while pantry meat spoilage rose from 79.32 to 114.05 million kcal. Under-15 hunger deaths rose from 188 to 192. The higher retrieval share in AG occurred with a smaller yield and only 185.19 million meat kcal eaten.
* AGdiet raised the mean paired protein share by 0.23 percentage points (0.07 to 0.41). The rolling share was below 15% on 94.60% of sampled camp-days. Only 0.15% exceeded 35%. The cap rarely engaged. In AF the meat share fell from 14.02% in year one to 1.43% in year ten. In AG it fell from 14.98% to 1.00%. Investigate prey recruitment, spatial access, plant composition and preservation before drawing historical conclusions.

### Wolves before local extinction

Under AGwolf the mean observed persistence was 2.56 years versus 3.42 under AF. The mean difference was −0.87 years (−2.39 to +0.18), with the surviving AF island censored at ten years. Adults moved 21.01 km/day and all wolves averaged 2.19 kg of carcass intake per wolf-day. The model recorded 0.407 kills per pack-day and 0.060 deer or boar per wolf-day. The field comparisons below use different prey and group definitions.

All twelve AGwolf islands had a matched terminal observation. The share of wolf-hours near a 10–35 kg boar fell from 30.1% to 10.7%. Attacks rose from 0.404 to 0.527 per wolf-day and success declined from 18.6% to 16.0%. Intake covered 100.8% of recorded expenditure in the prior observation and 40.0% at the end. In AG the analogous boar exposure fell from 36.9% to 3.6% and energy coverage from 93.4% to 52.6%. Examine prey size, energy per kill and seasonal access alongside attack frequency. Terminal samples cannot identify the cause of the decline on their own.

## Time course

The combined rules ended year one with 880 people and 13 hunger deaths, against 889 and zero under AF. In the emergency aid arm all 14 first-year hunger deaths were concentrated in two camps, nine in camp 5 on island 9437 and five in camp 1 on island 13883. These are zero-based camp identifiers from the event file. By year five the combined rules had 824 people and 170 cumulative hunger deaths versus 839 and 119 under AF. Even omitting any one island left the mean five-year excess between 3.00 and 6.27 deaths per remaining island.

## Design

The reference is [AF, the previous combined island food web](../trophic/README.md). Each map starts with 72 people in six camps, eight wolves, 294 deer and 315 boar. The same twelve seeds run once under each of seven rule sets for ten full years of 365 days. Each world takes 87,600 hourly steps. This experiment uses local decisions, closed populations and no supernatural effects. The new rules are available as research variants. Existing saves keep their original rules.

Each single change is compared with AF. AG combines all five. AGhaul, AGdiet and AGaid each change several linked decisions, so the comparison cannot separate the effects within those packages. Island pairs share starting conditions. Different choices can change the order of later random draws. Reuse of maps, one trajectory per map and many outcomes make these exploratory comparisons. No rule enforces a target population or a guaranteed rescue.

## What the evidence supports

### AGyield · Field dressing

[Hungarian red deer carcass measurements](https://pubmed.ncbi.nlm.nih.gov/37531899/) put dressed mass with skin at 53.72–65.66% of live mass for young farmed deer. [Dressed and undressed wild boar in Italy](https://www.pngp.it/sites/default/files/documenti/Pubblicazioni/ibex_journal_mountain_ecology/67-242-1-PB.pdf#page=1) and [Québec farmed wild boar yields](https://www.agrireseau.net/documents/Document_112890.pdf#page=110) illustrate how the definition affects the result. The latter reports unpublished local data of 58% skinned and 78% with hide. [Dressing and cutting yield](https://www.agrireseau.net/documents/Document_112897.pdf#page=61) describe distinct stages.

For human kills of deer and boar the working estimate is 50% of live mass available for transport, rounded to whole kg with a 1 kg minimum. This is a conservative sensitivity value. Species, age, season, bones, organs and fat warrant separate estimates. Live weights retain the existing growth model. Other prey retain their existing yield, so the aggregate can exceed 50%. The estimate affects both prey choice and the resulting carcass. The remainder is excluded from that carcass, including for scavengers. Wolves retain their own yield model for their kills.

### AGhaul · Transport and temporary shelters

[Hadza butchery and transport](https://in-africa.org/wp-content/uploads/2012/12/OConnell-JF-et-al-1988-JAR-Hadza-hunting-butchering-and-bone-transport.pdf#page=18), a [reanalysis of Hadza transport](https://www.sciencedirect.com/science/article/pii/030544039090025Z) and [variation in Hadza hunting returns](https://pubmed.ncbi.nlm.nih.gov/1685582/) motivate testing group retrieval, distance and uncertainty. These observations cannot fix prehistoric party size or trip timing.

AF already passes reports to nearby allies. AGhaul recruits available helpers aged 16 or older, considering health, loads, previous commitments and carrying capacity. Healthy carriers give more weight to a fresh report during daylight. Travel, cutting time, spoilage and competing needs still apply. The report can be stale. Tracked helper loads are deliveries from a reported site. Repeat loads require consecutive meat deliveries by the same person from that site. These two counters can overlap and are instrumented only for AGhaul and AG.

A returning witness may report prey 19–42 map units (about 5–11 km) from home. A two-person hunting party can leave after a dawn check of supplies, staffing and a recent sighting. The site needs a passable route. Each party takes wood, food and water, builds a shelter and has at most 36 hours before withdrawal. The four-day launch interval, range, thresholds and timing are model choices. Trip counts include unsuccessful trips. A loaded hunter must still deliver at the home hearth. No new food is created.

### AGdiet · Meal composition

[Estimated hunter-gatherer macronutrient shares](https://pubmed.ncbi.nlm.nih.gov/10702160/) use indirect dietary reconstructions and a [modelled upper protein share](https://www.direct-ms.org/wp-content/uploads/2018/01/E10965-Cordain.pdf#page=8). [A study of protein leverage](https://pubmed.ncbi.nlm.nih.gov/22634200/) concerns contemporary adult Filipino women. It motivates testing food choice without assuming a universal target for everyone.

The camp remembers meals with a daily retention factor of 6/7. Below 15% protein or 18% fat by energy, feasible actions get extra weight, especially cutting an existing carcass. Above 25% protein the preference for animal foods declines. Only increases in the whole-kcal excess over 35% protein are discounted from energy available to relieve hunger or replenish reserves. The thresholds are experimental. A camp average cannot diagnose a person's deficiency. There is no direct mortality penalty. Food accounts record gross withdrawals. Milk and directly eaten field foods are outside the meal composition denominator.

### AGwolf · Hunting, intake and travel

[Field observations in Białowieża](https://ibs.bialowieza.pl/g2/pdf/1356.pdf#page=1) report 0.513 prey per hunting group per day, 0.116 ungulates per wolf-day and estimated daily intake of 5.58 kg per wolf. [Wolf movement and territory use](https://cdm17556.contentdm.oclc.org/digital/api/collection/uwspcoll151/id/124/download#page=1) describe a mean pack route of 23 km per day. [Wolf feeding ecology](https://www.docgordillopetnutrition.com.ar/wp-content/uploads/bibliografia/Mech_2003_Wolves_Behavior_Ecology_and_Conservation_Cap_4.pdf#page=151) includes an observation of 9 kg of stomach contents.

Test a larger short-term buffer and daily meal cap for wolves aged at least one year. Multiply the reference of 9 kg by the body factor and round, capped at 9 kg. AF uses a scaled 7 kg reference. A large individual meal motivates a test of the upper range. Population averages can be much lower. Maintenance, travel costs, prey abundance and attack outcomes retain the AF rules.

Pack-days count distinct pack identifiers with a living wolf at least one year old at daily observation. A lone adult qualifies. The kill numerator includes all recorded prey kills, including hares, excluding mouse pounces. Individual kill rates use only deer and boar and all ages of wolves. Carcass intake includes scavenging and excludes mice and milk. Daily distance uses individual adult hourly fixes. Group composition, prey range and observation methods differ from the field study. These are checks on scale.

### AGaid · Emergency food sharing

[Ju/’hoansi partnerships and risk sharing](https://www.nationalacademies.org/read/18822/chapter/9) document visits to partners during local shortages. [Agta camp stability and cooperation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4968462/) motivate attention to social history. Neither source specifies a fixed radius or response delay.

With less than a day forecast and recent coverage below 90%, a camp can request urgent help before a member reaches the usual hunger trigger. A trusted contact seen within 30 days and within 10 km by the route estimate may be revisited after one day. A negative report stands for at least two days while current. A messenger must travel, find the camp, obtain consent and return. Donors retain the usual 1.5-day reserve. The emergency counts refer only to trips tagged as trusted relief. A stocked camp near a death is a diagnostic observation, with no guarantee that the people knew of it or could reach it.

## Accounting and uncertainty

* Human kills split into cuts, spoilage in the field, other consumers and meat still present. Cuts from other carcasses join the transport ledger. A kilogram collected can be carried, delivered, spoiled or stranded. These quantities have different denominators.
* Each kg reaching the hearth is valued at the existing 1,540 kcal after fixed edible-energy conversions. The ledger separates overflow, preparation losses, pantry and cache spoilage, other losses, stock including portable rations, and meals. Processing and spoilage reduce gross food only once. The existing model tracks food categories after mixing. An individual meal cannot be traced back to a named carcass.
* The delivered share of aid is measured per outbound trip. The residual between sent, delivered and lost kcal is reported as outstanding. Aid changes the holder of food and is never added a second time to island production.
* For local wolf extinctions the viewer compares the final 720 hours with a 720-hour window ending closest to one year earlier, within 360 hours. It excludes surviving populations and unmatched intervals. The raw final window can overlap the preceding calendar window, so do not sum overlapping rows. A nearby boar is within 13 map units with a clear path, outside its escape cooldown and 10–35 kg live. A packmate must be within eight units along an open path. The endpoint comparison selects collapsing populations and cannot establish causation.
* Year zero is the opening census. Stocks and populations are snapshots. Flows accumulate from the start except for the explicitly labelled single-year group. Pooled ratios weight by exposure. Mean differences and percentile intervals use 10,000 resamples of twelve paired islands at years 1, 5 and 10. Undefined rates stay blank. The comparisons omit a rate when any pair lacks exposure. The same maps informed earlier tuning. The intervals are unadjusted for multiple comparisons.
* Each annual census checks people, prey, caches and energy accounts. The analysis checks every shared historical AF measure at all 132 reference censuses. This release adds AF world hashes at years 0, 1 and 10. Earlier AF results did not record these hashes. A separate ten-year AF replay of island 731 using the previous `limits` observer matched all shared measures and hashes at start, year one and year ten.

## Reproduction

Use Node 22.23.4 and Python 3 from the repository root. Set WORK to a new empty directory and REPORT to an output directory. Each simulation runs in a fresh process. To view a new report, place index.html next to series.js.

```sh
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in AF AGyield AGhaul AGdiet AGwolf AGaid AG
  do
    node experiments/river-food.mjs "$WORK" "$arm" "$seed" settled 10 chain
  done
done
python3 -B experiments/chain.py "$WORK" "$REPORT"
```
