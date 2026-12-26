# Who hunted big game?

[Island measurements](work.md) · [Decision rules](../src/subsistence.js) · [Back to EvoSim](../README.md)

Among many documented foragers, men do most of the hunting of large mammals. Women often combine gathering and care with other work. The distribution varies with prey, technique, distance and who can look after children. We have no reliable percentage of hunters, trips or hours by sex for either Neanderthals or Homo sapiens 75,000 years ago.

## What survives from the past?

| Evidence | What it can tell us | What remains unknown |
| --- | --- | --- |
| [Gaudzinski-Windheuser et al., 2018](https://www.nature.com/articles/s41559-018-0596-1) | Two fallow deer from Neumark-Nord, Germany, about 120,000 years ago, had injuries consistent with close-range spear thrusts. The team compared scans with experiments. | The sex of the people holding the spears. |
| [Estalrrich & Rosas, 2015](https://pubmed.ncbi.nlm.nih.gov/25681013/) | Differences in tooth wear among 19 Neanderthals from three sites suggest differences by age and sex in tasks where teeth helped hold material. | Who hunted, tracked, or cared for children. |
| [Beier et al., 2018](https://pubmed.ncbi.nlm.nih.gov/30429606/) | Cranial injuries were more prevalent in males among both Neanderthals and early Upper Palaeolithic modern humans. | Which injuries resulted from hunting. The samples span different times and places. |
| [Shaw et al., 2012](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0040349) | Experimental muscle activity suggests repetitive scraping could explain aspects of Neanderthal arm asymmetry previously attributed to spear use. | A person's occupation from their arm bones alone. |
| [Haas et al., 2020](https://pubmed.ncbi.nlm.nih.gov/33148651/) and [follow-up use-wear study](https://pubmed.ncbi.nlm.nih.gov/37923759/) | A female burial at Wilamaya Patjxa in the Andes contained hunting equipment. Wear on points from the site supports their use as projectiles. | Who used each tool and how often. These people lived roughly 9,000 years ago, about 66,000 years after the game's starting period. |

[Kuhn & Stiner, 2006](https://www.journals.uchicago.edu/doi/10.1086/507197) proposed that Middle Palaeolithic Eurasian women and men may have followed more similar schedules and routes than later foragers. [Lacy & Ocobock, 2023](https://anthrosource.onlinelibrary.wiley.com/doi/10.1111/aman.13914) argue that the evidence leaves substantial room for women's hunting. Both interpretations need assumptions about activities that rarely leave direct traces. The game uses a shared starting rule for both populations. A difference between them remains a hypothesis to test.

## Why the denominator matters

[Anderson et al., 2023](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0287101) reported documentation of women hunting in 50 of 63 societies in their sample. That 79% measures the presence of a practice across the selected groups. A single occasional participant and a regular hunting party can both count as presence. The authors' [2024 correction](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0309543) details how they identified hunting activities and classified prey.

[Venkataraman et al., 2024, p. 6](https://anthro.vancouver.wsu.edu/media/documents/women_hunters_comment_2024.pdf#page=6) revisited the same entries. For women's **big-game hunting** they classified 3 as frequent, 6 as occasional, 16 as rare and 6 as never. They found insufficient evidence for the other 32. They flagged sampling bias and duplicate populations, including two labels for the same people among the nine frequent or occasional cases. Missing observations cannot be counted as zero. Neither survey estimates the proportion of large animals killed by women.

A better question for this simulation is how much time people allocate to **a particular prey species**, including failed trips. [Bliege Bird & Bird, 2008, Table 3](https://elke-u-weber.com/media/2008_currentanthroplogy_weber.pdf#page=12) recorded Martu foraging in Western Australia in 2000–2005.

| Activity | Recorded bouts by men | Recorded bouts by women | Men's share of time | Women's share of time |
| --- | ---: | ---: | ---: | ---: |
| Kangaroo hunting | 67 | 9 | 88.2% | 11.8% |
| Sand goanna hunting | 108 | 467 | 18.6% | 81.4% |
| Fruit collecting | 7 | 51 | 10.9% | 89.1% |

For kangaroos, men accounted for 96.7% of returned energy. Even in one community, time and food returns tell different stories. These observations involve modern transport and weapons. Martu prey, habitats and techniques differ from the island's. A hare and a goanna pose different challenges. These data suggest **what to measure**, without fixing a percentage for the island.

## How to interpret strength, skill and care

- [Sayre et al., 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7540945/) measured higher average male grip strength among Hadza and Pokot participants. The samples span a wide age range. [Apicella, 2014](https://www.sciencedirect.com/science/article/pii/S1090513814000816) found that upper-body strength predicted hunting reputation among Hadza men. This comparison within men cannot estimate a male-to-female ratio of hunting success. [Experimental spear trials](https://www.sciencedirect.com/science/article/pii/S2352409X16305910) also point to the importance of training.
- [Hoffman, Farquharson & Venkataraman](https://doi.org/10.3828/hgr.2023.8) studied accounts from 64 societies. Their analysis identifies childcare arrangements, hunting in groups, risk, travel and technology as relevant conditions. Driving game, tracking, striking, processing and carrying meat demand different skills.
- [Observations of 78 Agta children aged 0–6](https://pmc.ncbi.nlm.nih.gov/articles/PMC8090817/) show that help from other carers can free a mother's time. An automatic penalty for every mother of a small child misses this variation.

## Questions for the next experiment

The [sensitivity experiment](work.md#which-assumptions-drive-the-result) found the largest shift when we removed the extra spear force adjustment. Men's share of hours hunting ungulates fell from 89.3% to 73.0% across 18 islands. Adult body size already contributes to force. The additional spear multiplier may double-count part of the difference. Its value, the assumed founding skills and the three-year care threshold are scenario choices.

A further test could vary the size of each adjustment on matched islands. Track hunting time per adult, time waiting for partners, number of attacks, injuries and food delivered by prey. Distinguish the hunter striking the animal from the rest of the party. Compare founders with people born on the island, and record which adults were available to care for each child. Include camps with little big game, and report hours alongside shares so that depletion stays visible.

## How could a camp starve with 719 animals on the island?

In [year 86 of the Calibrated run on seed 6648](camp-survival/README.md#a-sudden-loss-on-seed-6648), 16 of 24 residents died of hunger. People made one successful kill. The year ended with 719 wild animals across the island. That count includes young animals and species the hunters cannot target. It tells us little about what a hungry camp could find, kill and bring home in time.

### Reading Stanislav Drobyshevsky

**Approaching prey.** In a [biomechanical study of Neanderthal locomotion](https://bulletin.antropos.msu.ru/files/v4%202010%20p%2050_56.pdf#page=7), A. N. Vlasenko and S. V. Drobyshevsky proposed that hunters could stalk prey and close the remaining gap in a short burst. The evidence comes from joint anatomy. The English abstract is on page 56 of Moscow University Anthropology Bulletin, 2010, issue 4. The journal's legacy PDF host had a certificate error during review. Independent [spear injury evidence from Neumark-Nord](https://www.nature.com/articles/s41559-018-0596-1) supports close thrusts on two fallow deer. The approach speed, success rate and frequency of this tactic remain open questions.

**Where to look for food.** In his [chapter on Neanderthal culture](https://antropogenez.ru/zveno-single/64/), Drobyshevsky suggests that herd movements and local depletion could prompt people to move. His [lecture on hunting and gathering](https://postnauka.org/video/101479) discusses the range of habitats occupied by foragers. Compare the cost of a temporary hunting camp with the cost of repeated trips from a permanent hearth. Include the time spent moving supplies and caring for dependants.

**What people ate.** In a [reader Q&A on prey choice](https://antropogenez.ru/interview/390/), Drobyshevsky distinguishes local availability, learned preferences and the uneven survival of food remains. His [book excerpt on Figueira Brava](https://nplus1.ru/blog/2024/01/17/fighting-over-lunch) describes a coastal example. The [excavation study by Zilhão and colleagues](https://pubmed.ncbi.nlm.nih.gov/32217702/) documents fish, shellfish, pine nuts and hoofed game in Portugal roughly 86,000–106,000 years ago. A species list cannot set a target percentage of meat calories. Test dietary switching separately for river, coastal and inland camps.

**Who survives a bad season.** In his [commentary on Neanderthal disappearance](https://antropogenez.ru/single-news/article/402/), Drobyshevsky asks how a demographic difference arose in the first place. The [archaeological review by Villa and Roebroeks](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0096424) questions explanations based on an assumed general advantage for modern humans. Start with equal numbers and track deaths, compatible partners, contact between camps and births. The last birth and the last death can be decades apart.

### A test that keeps wildlife wary

The original 48-day [survival comparison](camp-survival/README.md) allowed nearby hunters to work together. The [matched field trials](fieldcraft/README.md) now separate [following tracks and flanking](../src/annual.js), reports about a carcass, temporary shelters and [seasonal moves](../src/seasonalMoves.js). All runs keep the same rules for wildlife avoidance. The trials also repeat the main comparisons without crystals.

A follow-up should count visible prey, missed opportunities while waiting for partners, abandoned searches and time to the first meal. The current [annual counts](fieldcraft/annual.csv) identify deliveries, but a household can store, share or lose food before anyone eats it. [Evidence for moving camp](field-mobility.md) also leaves room for seasonal hunts from a fixed home.

## From a sighting to a meal

In new Watch worlds, a fish must come within reach before the person can strike. The model varies these opportunities with stock, weather, the spawning run and help from other fishers. For a worked example, spear skill 0.75, dexterity 0.50, average aim, 24 practice credits and clear weather give a 52% chance per opportunity. This is a test assumption. No measured success rate for Pleistocene bank spearfishing is implied. The visual clock spreads the simulated strikes across the working hour. Stocks and the catch ledger still update on the hourly tick.

[Milks, Parker and Pope on hand-thrown Pleistocene spears](https://doi.org/10.1038/s41598-018-37904-w) report contact with a stationary target in a small experiment with trained throwers. The simulation interpolates the contact rates in Table 2 between 5 and 20 metres. Skill, fatigue, weather and target size modify that estimate. A hit can still fail to bring down the animal. [Impact fractures at Maisières-Canal](https://www.nature.com/articles/s41598-023-45554-w) suggest a spear thrower around 31,000 years ago. The starting equipment at 75,000 years ago includes hand spears only.

[The Natural History Museum on mammoth habitats](https://www.nhm.ac.uk/discover/were-all-mammoths-woolly.html) informs the cold setting. The woolly mammoth replaces the straight-tusked elephant in the cold scenario. Both use the same demographic proxy and food budget. [Kraków Spadzista](https://www.sciencedirect.com/science/article/pii/S0277379118308588) provides later direct evidence of mammoth hunting. [The Neumark-Nord elephant assemblage](https://pmc.ncbi.nlm.nih.gov/articles/PMC9891704/) shows extensive processing of straight-tusked elephants about 125,000 years ago. Neither site establishes a universal hunting party size or a system of runners.

In the scenario, at least five nearby hunters must cooperate. One runs home for help. The others can establish a shelter and use fuel to preserve meat. Raw portions retain the original carcass expiry, including during transport. The model treats fat as 10% of delivered edible mass, already included in its energy value. The recoverable hide and ivory budgets (24 and 32 kg) represent work pieces. A preserved batch takes six hours and can last up to 72 hours beyond raw expiry at the site. These values, the staffing rule and the transport sequence are hypotheses for sensitivity tests.

[White Sands drag traces and human footprints](https://www.sciencedirect.com/science/article/pii/S2666033425000103) are consistent with humans dragging poles. Some associated tracks date to around 22,000 years ago. They do not date the invention, identify a standard team or establish load limits. EvoSim allows a group with weaving and woodworking experience to build a travois with two wood units and two kilograms of hide. Two to six people share one load. A conservative loading margin, weather, effort and the net climb along a clear route determine the cargo. A 240 kg payload ceiling is a simulation parameter. Try the Mammoth hunt scenario (cold island 106) to see a hunt without guaranteed transport technology. The heavy transport test supplies prior skills and a prepared load separately.
