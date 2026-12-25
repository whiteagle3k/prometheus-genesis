# Can cooperation prevent famine?

[Interactive comparison](index.html) · [Annual censuses](annual.csv) · [Paired effects](paired.csv) · [Endpoints by seed](endpoints.csv) · [Earlier island trials](../range/README.md)

## Results

All 24 worlds completed 200 years. Every island had children at the final census in both arms. B finished with 47 more residents across the twelve islands, with gains on six islands and losses on six. The mean paired difference was +3.92 residents per island (95% bootstrap interval −8.67 to +16.33).

| Year | Residents A | Residents B | Hunger deaths per 100 person-years A | B |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 928 | 986 | 1.092 | 0.707 |
| 50 | 927 | 1,078 | 1.688 | 1.514 |
| 100 | 998 | 1,166 | 1.568 | 1.549 |
| 200 | 1,080 | 1,127 | 1.592 | 1.625 |

The early reduction in pooled hunger mortality faded. Over 200 years A recorded 3,221 hunger deaths in 202,320 person-years and B recorded 3,519 in 216,525 person-years. The mean paired rate difference was +0.039 deaths per 100 person-years (95% bootstrap interval −0.125 to +0.232). In years 101–200 alone, rates were 1.614 in A and 1.697 in B. Neither comparison establishes a sustained benefit or harm.

In B, winter and spring accounted for 3,376 of 3,519 hunger deaths (95.9%). Intercamp food deliveries rose from 58,707 to 99,751 and transferred 2.5 times as much energy. Even so, redistributed food averaged only 17.7 kcal per person per day in B, up from 7.6 in A. The share of weekly resident checks with empty home stores stayed close to 1.47% in both arms. At every such check another occupied camp on the island had over two days of food for its own residents. The checks cannot tell us whether food could reach anyone in time or whether a particular death was preventable.

Children brought home 58,307 loads in B, averaging 467 kcal per successful return. These contributed just 0.013% of delivered plant energy. Coordinated strikes accounted for 1,397 of 385,668 kills. Camps completed 11,406 early moves. The model recorded 156 local and 34 neighbouring care placements. Counts show how often rules came into play, without assigning a survival effect to them.

## Study design

Twelve matched pairs use the same seeds, river island shape, starting camps, resource stock, founding traits and family ties. Each closed world starts with 72 people in six groups of twelve and three generations. The projected dry area is 1,621.62 km². Each year lasts 365 days. Each living world advances hourly for up to 1,752,000 hours. The mild seasonal calendar, local decision learner, hunger and reserve costs, child feeding priority, hazards, finite patches, hunting odds and reproduction are shared. Magic, Gemini, external immigration and manual interventions are off. These rules are opt-in. The main game and prior studies keep their previous settings.

* **A · Q** repeats the previous quarter-hour root collection variant, including eating some tubers in the field. This is the first 200-year series with this control. We check all 132 archived censuses for years zero to ten, including stored hashes where available.
* **B · T** adds all five mechanisms below together. The letter codes preserve existing replay links. Both populations can adapt after the first changed choice. Corresponding worlds have the same seed but no guarantee of identical random events after that point.

This is a test of a combined intervention. It does not isolate a causal effect for each component. The seeds were used to develop the model, so this is not out-of-sample validation. A single shared landscape and present-day comparisons cannot reconstruct a particular population 75,000 years ago.

## What changed and why

### 1. Children can gather nearby

[Juvenile foraging among the Hadza](https://www.sciencedirect.com/science/article/abs/pii/S1090513813000457) documents age differences in foods collected, consumption while out and contributions to camp. The [field tables and focal follows](https://blackbooksdotpub.wordpress.com/wp-content/uploads/2021/11/crittenden2013.pdf#page=4) report trips by children aged 5–14 with distance estimates of 1.8 and 2.3 km by sex. The younger collectors concentrated on easily gathered foods. Counts per trip, returns per successful delivery and calories eaten in the field have different denominators.

T uses a one-way limit in walkable grid steps equivalent to 0.55 km at ages 5–7, 1 km at 8–9 and 1.35 km at 10–11. Daylight, sight, health, energy, thirst, an accessible return route and positive net energy are required. Children can collect soft fruit from age five, and generic edible tubers from eight. Work rates rise from 35% to 65% of the task rate. Young children carry one fifth of a fruit unit and older children two fifths. The tuber limit is four or five twentieths. Only one successful delivery a day is allowed before age twelve. Patch stock is debited on harvest and the pantry is credited on return. The previous activity-inclusive energy budget for children remains in place.

A one-year pilot with full units produced 498,575 kcal in 312 successful returns, about 1,598 kcal per load. This revealed that the adult accounting unit dominated the observed result. We discarded those pilot trajectories and restarted T with smaller portions. The revised first year delivered 230,882 kcal in 478 successful returns, about 483 kcal each. For scale, the paper reports totals of 107,323 and 166,556 kcal over 214 and 266 forays respectively, including older adolescents and unsuccessful searches. These do not identify a target for successful loads. The age thresholds, local plant analogues and size limits are modelling choices.

### 2. Drive and ambush

[Interpretative narratives of Neanderthal hunting](https://www.sciencedirect.com/science/article/abs/pii/S0277379116300658) examines how prey flight and terrain shape ambush opportunities. [The contexts of female hunting in Central Africa](https://s3.amazonaws.com/WCSResources/file_20110823_034544_Noss%20Contexts%20Female%20Hunting%20Central%20Africa_SfDU.pdf#page=5) describes complementary roles in cooperative forest hunts. T borrows the division of labour without introducing nets, dogs or later technology.

A hunter pursuing larger game can invite fit campmates aged 16+ who are within three cells, with line of sight to both the caller and prey. A cue lasts five hours. It raises the score for joining a visible target by 35%. A flanker tries to move beyond the animal. If a partner has joined and the driver gets near enough, the prey can spend its next movement step moving away from the driver. Obstacles and ordinary escape behaviour still apply. The actual attack still needs proximity, sufficient time, a party where required and the existing strike test. The hunt counters distinguish invitations, individual flankers joining, animal movement steps, strikes with a coordinated partner present and kills on those strikes. There may be multiple steps or participants per call.

### 3. Moving before the pantry empties

[Hunter-gatherer residential mobility and the marginal value of rainforest patches](https://pubmed.ncbi.nlm.nih.gov/28265058/) relates departure timing to declining returns and travel costs. T uses the camp's own observed recent deliveries and expenditure and the existing seasonal forecast. When recent returns are below 90% of estimated needs and the expected weekly shortfall would leave less than two days in hand, a camp with at least one current day of food and fewer than two consecutive lean days can consider moving every dawn. An early review uses the existing urgent residence window of 18 days. Reports, destination value, water, occupancy, available carriers and the cost of the trip can still veto departure. Early arrivals count completed moves and exclude cancellations.

### 4. Finding stores and help

[Caching your savings](https://www.sciencedirect.com/science/article/pii/S0278416510000681) describes storage along travel routes and reuse on return. [Hunter-gatherer multilevel sociality accelerates cumulative cultural evolution](https://pmc.ncbi.nlm.nih.gov/articles/PMC7048420/) measures contacts within and between Agta camps. We use contact as a possible route for information. The article does not measure our food couriers' delivery rates.

T includes the [earlier logistics experiment](../range/README.md) with portable cache food, earlier dispatch, load limits and longer trips to remembered stores. Travellers can update their own camp's remote cache records after a physical inspection and return. A traveller can relay one additional report of a surplus through a meeting. Its original date is preserved, it expires after seven days and second-hand leads cannot be forwarded again. For declining returns a camp can consider aid with up to five days left. A fresh surplus lead allows a request up to 60 steps away while food remains. No request creates food. The donor still protects its own reserve and may refuse. Reports count updates, not unique caches or delivered calories.

### 5. Care when parents die

[Hewlett and colleagues on hunter-gatherer family diversity](https://discovery.ucl.ac.uk/id/eprint/10204725/) and [Kakkoth and Chellan on Cholanaickan orphan care](https://doi.org/10.3828/hgr.2024.29) describe care beyond parents. [Why care for someone else's child?](https://pmc.ncbi.nlm.nih.gov/articles/PMC6858278/) links care among Agta families with relatedness and reciprocity. These studies support alternative caregivers, with substantial variation between communities.

At 06:00, 12:00 and 18:00 a dependent under twelve with no living recorded parent can be matched with an adult in person. A child without a recorded pedigree needs a camp with no adults for this check. Existing local care is favoured. Kin, proximity, adult health, competing obligations, dependency load, host supplies and hostility matter. Infants under six months need a lactating carer. If no adult remains, a child aged five or older may walk toward a recently reported hearth. Failed searches can end without a transfer. Changing homes requires physical contact, records the guardian and preserves biological parentage. These counters count placements, including possible repeat placements. The model still simplifies attachment, care work and nursing.

## Reading the files

The annual file contains 201 censuses per world including year zero. The endpoints file gives the final census for each world. In the paired file, firstYear and year are inclusive bounds. Rows starting at 101 cover the second century alone. The interactive chart uses the bundled series.js data and works offline.

Population and child counts are point-in-time. Hunger deaths, movements, food and events are cumulative. The hunger label can include concurrent illness or injury. Young hunger deaths refer to ages below 15. Their rate uses total resident exposure and must not be interpreted as a child-specific risk. The weekly empty fraction counts person-snapshots with zero local pantry and cache food. The seasonal counts group deaths by season, without adjusting for the time spent in each season. Field snacks are separate from food delivered to a pantry.

A run stops if nobody survives. Subsequent rows carry forward cumulative counts at zero population and accrue no exposure. The carried column marks these rows. The model checks energy accounting and the population identity at census time. The pooled rate divides total hunger deaths by the sum of all post-tick resident hours converted to years. The paired mean gives each island equal weight. Paired differences are T minus Q. Intervals use the percentile method with 10,000 resampled sets of twelve paired seeds and a fixed random seed of 731. A wide interval that spans zero is inconclusive.

## Reproduction

Use Node 22 and Python 3 from the project root. Supply a new directory in TRIALS. Each seed can run independently. The report builder checks all annual censuses and the earlier control data before writing results.

```sh
set -eu
: "${TRIALS:?Set TRIALS to a fresh directory}"
mkdir -p "$TRIALS"
for seed in 6648 731 2089 3701 4943 5869 7949 8563 9437 10949 12011 13883
do
  for arm in Q T
  do
    node experiments/range.mjs "$TRIALS" "$arm" "$seed" 200
  done
done
python3 -B experiments/cooperation-report.py "$TRIALS" docs/cooperation
node --test tests/field-cooperation.test.mjs
node tests/cooperation-view.mjs
```
