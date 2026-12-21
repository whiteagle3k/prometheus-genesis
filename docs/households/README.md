# Who eats through the lean season?

**The new rules have not earned a change to the default.** On the full calendar, more food delivered per work hour did not reliably translate into better survival. The main diagnostic is the location and accessibility of food at each death. The 48-day screen and the 365-day comparisons give different answers.

[Source register](../references.md) · [Worlds](worlds.csv) · [Annual observations](annual.csv) · [Hunger cases](losses.csv) · [Immigrant lineages](lineage.csv)

[Shared childcare, nursing and learning](care.md)

## Field references and assumptions

- [Pontzer et al. (2012), Hunter-Gatherer Energetics and Human Obesity](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0040503) measured mean total expenditures of 2,649 and 1,877 kcal/day at 50.9 and 43.4 kg in Hadza men and women. Walking accounted for about 11% and 6.7%. We reuse the spatial model's deduction for walking and 35 kcal of other work before adding simulated activity, body size, pregnancy and cold. The short calendar now uses 0.22 km per map unit as a scenario estimate. Neither calendar forces individual daily totals to match the means.
- [Kraft et al. (2021), The energetics of uniquely human subsistence strategies](https://gurven.anth.ucsb.edu/sites/default/files/sitefiles/papers/kraft%20et%20al.%202021.pdf) informs the distinction between time, effort and returns. [Sorensen and Leonard (2001)](https://pubmed.ncbi.nlm.nih.gov/11371151/) and a [comparative table of foraging returns](https://edwebcontent.ed.ac.uk/sites/default/files/atoms/files/neanderthal_diets.pdf#page=15) give context for the wide variation in acquired kcal per hour. The table includes 780 for Efe and 1,200 for Aché. We measure loads delivered after spill divided by hours on collection, pursuit, butchery, fishing and loaded returns. General exploration and off-site meals are outside this metric. Skilled collectors can finish a small patch in an hour. The skill and size thresholds are hypotheses.
- [Morgan (2012), Modeling Modes of Hunter-Gatherer Food Storage](https://doi.org/10.7183/0002-7316.77.4.714) describes seasonal storage and dispersed caches. The test allows local stores for one winter (12 or 90 reference days) and raises autumn effort when stores are low. This is a capacity limit. Food still has to arrive, be processed at a cost and survive spoilage. A cache left behind after a move is inaccessible from the new camp.
- [FAO/WHO/UNU, infant energy](https://www.fao.org/4/y5686e/y5686e05.htm) and [child and adolescent energy](https://www.fao.org/4/y5686e/y5686e06.htm) guide the age schedule. The first six months use a simplified 500–570 kcal/day curve. From age two we use sex-specific mass equations plus 25 kcal/day as a growth allowance. Daily totals include activity. Winter multipliers remain scenario assumptions.
- [Dewey and Brown (2003), complementary feeding estimates](https://media.tghn.org/articles/FNB_2003.pdf#page=7) and [WHO, Guiding principles for feeding non-breastfed children 6–24 months of age](https://www.who.int/publications-detail-redirect/9241593431) inform the 6–8, 9–11 and 12–23 month totals of 615, 686 and 894 kcal/day. Milk targets for these age bands are 413, 379 and 346 kcal/day. The remaining 202, 307 and 548 kcal/day are close to the 200, 300 and 550 kcal/day in [PAHO and WHO, Guiding principles for complementary feeding of the breastfed child](https://www.paho.org/sites/default/files/GuidingPrinciples.pdf#page=18). These are modern population estimates. [FAO/WHO/UNU, lactation](https://www.fao.org/4/y5686e/y5686e0b.htm) uses 80% efficiency. We charge the nursing person 1.25 kcal per kcal of milk. No direct solid food before six months. Milk declines linearly from age two to three in this scenario. [Crittenden and Zes (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4494808/) describe Hadza nursing and weaning around two to three years. The shape of the decline, a cap of 30 milk kcal/hour, household priority and optional nursing by another lactating adult are modeling assumptions.
- [Hill et al. (2011), co-residence in 32 foraging societies](https://pubmed.ncbi.nlm.nih.gov/21393537/) found dispersal in both sexes. [Skov et al. (2022), Neanderthal communities](https://pmc.ncbi.nlm.nih.gov/articles/PMC9581778/) inferred female-biased movement in a specific Altai community. We allow adult movement in either direction. A visitor can prefer a recently contacted camp, stay for up to 36 hours at the destination and be more likely to settle after mutual ties and kinship checks. The open variant tests contact outside the island separately. A contact opportunity every five years and at most six arrivals are sensitivity settings. Neither source establishes these rates or universal marriage customs.

## Matched trials

Each island starts with 72 people in six camps. The **screen** uses four temperate islands with 48-day years. It is an accelerated stress test. The **pilot** uses one subarctic island with a full 365-day year, wildlife territories, regional travel and seasonal mobility. These reproduce the [prior experiment](../persistence/README.md), including magic. Both use the same seed across arms. Behaviour changes the sequence of later decisions, so equal starting conditions do not guarantee identical events. The **noMagic** check compares the control, packed, foster, protected and shared variants on three full-calendar islands without magic. It covers the first ten years only. These groups differ in several ways, so compare treatments within each group.

| Arm | Parent arm | Change |
| --- | --- | --- |
| control | Previous release | The caregiver takes over unmet toddler hunger directly |
| care | control | Age budgets, paid milk, complementary feeding and child priority |
| energy | care | Adult costs, travel and collection time |
| stores | energy | Seasonal storage capacity and autumn effort |
| local | stores | Contact preferences, longer visits and reciprocal settlement |
| open | local | Limited arrivals from outside the population |
| family | local | Share the caregiver's carried rations, avoid optional scouting while lactating, try to return for a hungry child |
| packed | family | A dependent aged six months to three years can take a small ration when the pantry exceeds one reference day per resident plus 1,200 kcal |
| foster | packed | A nearby adult can become a regular guardian and share food at their own hearth after maternal loss. Tested in the no-magic follow-up only |
| protected | foster | Reserve a turn at the breast for the youngest infant under six months before older dependents. This is the interactive **Child meals and foster care** option |
| shared | protected | Nursing by a second lactating adult when the mother is present, shared supervision and skill practice at the hearth |

In **packed**, the allowance is 300, 550 or 1,000 kcal depending on age. Packing withdraws actual stock. Unused portions can come back at weaning. In every new variant, children aged six months to under 18 within six map units can receive a share before adults and an emergency meal before hunger damage. An adult or adolescent aged at least 14 with energy to work must be present to open the camp cache. Milk costs are tracked separately from food inventory. Maternal energy debt rises immediately, while replacement meals depend on access to food. This is a simplified physiological model. A well-stocked pantry cannot create milk for an orphan.

### Short-calendar screen

Counts sum the four islands. The rate divides deaths labelled Hunger before age 18 by observed person-years under 18, times 1,000. The columns for children under three are subsets of the under-18 counts. Starting populations include children aged five and six. Older children may be providers. Control runs ended at extinction by year 200, even though their original limit was 5,000 years. All other runs stop at extinction or year 200. Small groups of survivors may have no reproductive pair.

| Arm | Alive at 100 | Alive at 200 | Births | Hunger under 18 | Under 3 | Rate | Delivered kcal/work hour |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| control | 77 | 0 | 740 | 63 | 8 | 7.05 | 424 |
| care | 71 | 0 | 701 | 85 | 42 | 10.86 | 423 |
| energy | 91 | 8 | 840 | 43 | 24 | 4.35 | 427 |
| stores | 142 | 17 | 1,033 | 58 | 25 | 4.76 | 430 |
| local | 127 | 6 | 953 | 66 | 33 | 6.22 | 453 |
| open | 107 | 16 | 1,093 | 75 | 44 | 6.11 | 447 |
| family | 71 | 3 | 863 | 70 | 29 | 7.18 | 451 |
| packed | 103 | 5 | 862 | 44 | 21 | 4.50 | 439 |

All 63 control cases occurred with no food in the home pantry or local cache. In 49 cases a different occupied camp held at least one reference day of food per member. In the packed arm 14 of 44 cases occurred away from a stocked home. No packed case occurred with pantry food within reach. The drop from 70 to 44 compared with family is exploratory. The number under age three still exceeded the control.

The open boundary admitted 24 adults over four islands. Of those, 21 became parents, with 77 parent–child links. Of those links, 41 led to a child observed reaching 18. Two newcomers can be parents of the same child. Births to parents from different origins were 494 of 953 in local and 646 of 1,093 in open. Origins refer to birth camps, including distinct origins assigned to outsiders. The allele mismatch statistic in the annual file is a rough proxy across model traits, already near its ceiling. These observations show integration into pedigrees. They do not establish an increase in real genetic diversity or long-term viability.

### Full-calendar pilot

One 25-year pair per contrast on seed 6648. Storage columns show cumulative million kcal. The stored amount is net of processing losses. Retrieval plus decay can be smaller than storage because some food remains in caches.

| Arm | Alive at 25 | Hunger, all ages | Under 18 | Under 3 | Rate | Delivered kcal/work hour | Stored | Retrieved | Decayed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| control | 61 | 58 | 8 | 7 | 9.33 | 784 | 167.74 | 55.55 | 107.24 |
| care | 55 | 56 | 24 | 12 | 36.57 | 808 | 157.03 | 57.92 | 94.88 |
| energy | 61 | 73 | 26 | 21 | 31.50 | 814 | 160.60 | 67.64 | 89.78 |
| stores | 53 | 66 | 33 | 14 | 47.87 | 820 | 169.11 | 59.71 | 105.98 |
| local | 48 | 72 | 26 | 17 | 38.45 | 852 | 161.92 | 51.97 | 105.70 |
| open | 48 | 72 | 26 | 17 | 38.45 | 852 | 161.92 | 51.97 | 105.70 |
| family | 56 | 63 | 27 | 13 | 34.97 | 827 | 163.10 | 57.88 | 101.44 |
| packed | 60 | 58 | 27 | 7 | 36.69 | 886 | 169.90 | 52.93 | 111.03 |

No external contact opportunity met the admission conditions in this pilot. The local and open histories coincide. In packed, adult male and female mean expenditure was 3,147 and 2,373 kcal/day at 69.0 and 58.2 kg. These totals exclude the separately logged milk transfer. The reference population has different masses and lives in a different climate. Food delivered per counted work hour rose, but the model still returns far less energy per hour of fishing than gathering. Larger storage capacity did little to keep food available. About 65% of all packed-arm deposits decayed within the observation period.

The control and packed arms each recorded seven cases below age three. The excess in packed was concentrated at ages 3–17, with eight cases at ages ten and eleven. In 24 of 27 packed cases, both local stores were empty. In the other three the child was far from the stocked hearth. Every case had some other camp with a day's reserves. A surplus elsewhere cannot feed the child instantly. In care, three children aged 10, 7 and 4 died in succession at a camp with substantial cached food but an empty pantry. This highlights the keeper rule as a failure mode. Hunger is an end-of-life label based on deficit at death. Injury, illness and cold can also contribute. These runs cannot establish a single medical cause.

### Full-calendar check without magic

We paired seeds 307, 731 and 6648 for ten years. Each arm started with 216 people across three islands. The packed arm changed several mechanisms together. In five of its seven child hunger cases the mother was already dead. Four of those children were far from a home camp holding food. The follow-up foster treatment uses the same seeds and therefore serves as an exploratory test on observations used to design the intervention. A guardian must be within five units, alive, adult and outside a raid. Infants under six months prefer a lactating adult. A guardian may try to return when a child needs food and may serve complementary food from the host camp when both are there. Pedigrees stay intact.

| Rules | Alive at 10 | Births | Hunger, all ages | Under 18 | Under 3 | Rate | Births across origins | Delivered kcal/work hour |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| control | 298 | 167 | 3 | 2 | 2 | 1.97 | 69 | 923 |
| packed | 290 | 158 | 15 | 7 | 7 | 6.90 | 94 | 1,059 |
| foster | 285 | 161 | 23 | 11 | 11 | 10.76 | 93 | 1,034 |
| protected | 270 | 157 | 28 | 16 | 14 | 15.74 | 92 | 1,029 |
| shared | 296 | 176 | 19 | 10 | 10 | 9.79 | 83 | 1,018 |

In the shared arm, hunger deaths under 18 changed from 2 to 3 on seed 307, from 5 to 6 on 731 and from 9 to 1 on 6648 relative to protected. One island accounts for the aggregate improvement. In all ten shared cases the home pantry and its local cache were empty. Other lactating adults contributed 294,019 of 44,362,805 milk kcal, including 7,193 with the mother close. This experiment bundles milk sharing, supervision and skill practice. It does not isolate a causal grandmother effect. No genealogical grandmother supervision was recorded in the first decade.

Only two of the eleven foster cases involved maternal loss. There were more deaths among children with living mothers. The simulations diverge after care choices change. Comparing these counts does not establish that a specific child was saved or harmed. This small, exploratory sample does not support a survival benefit. All experimental profiles remain optional.

### A death at a stocked hearth

In the foster run on seed 307, child 95 died at hour 34,833 with 49,617 kcal in the pantry and the mother nearby. The last three days had food in the pantry throughout. The mother produced the model maximum of 720 kcal/day in that interval. The infant received an estimated 536 kcal/day against 624 kcal/day of demand. Earlier dependents were using milk before the younger infant's turn. The camp had also experienced periods with an empty pantry earlier in the child's life.

For a matched [hourly replay](feeding.csv), we kept the foster rules until the birth at hour 33,978, then protected the youngest milk-only infant's turn before children old enough for complementary food. The infant received 624 kcal/day over the matching three days and was alive with full health at hour 34,833. Starting protected rules at year zero produces a different family even under the same seed. The two replays share the actual pre-birth history. This case demonstrates how allocation can matter at a stocked camp. It cannot establish a population-wide improvement.

### Sixty-year comparison across generations

Three more pairs used 48-day years without magic. In protected, the final populations on seeds 307, 731 and 6648 were 77, 69 and 27. In shared they were 50, 68 and 56. The combined totals were 173 and 174. Deaths labelled Hunger under 18 went from 10 to 31, or 1.73 to 5.39 per 1,000 child-years. The corresponding counts under age three were one and zero. Shared supervision did not resolve scarcity for older children.

Shared recorded 101,615 supervision events, of which 1,194 involved a recorded grandmother and 62,667 involved helpers under 18. Grandmothers gave 50 of the 8,214 skill increments associated with these events. Other lactating adults supplied 70,142 of 18,914,772 model milk kcal, including 10,927 when the mother was close. Missing founder pedigrees, age structure, mortality, distance and the eligibility rules affect every count. The model makes younger helpers available much more often than grandmothers. These are simulation outcomes, not empirical frequencies.

### Reproduction

Run these commands from the repository root with Node.js 22 and Python 3, using an empty working directory for raw files. The final step validates the cohorts against the prior controls and writes the five CSV files. Each annual record checks headcount, the food ledger and outstanding transfers. The published dataset uses 61 distinct histories, plus a replay of the four open-boundary screens to verify identical annual records and loss events while collecting lineages.

```bash
set -e
raw=$(mktemp -d)
mkdir "$raw/historical" "$raw/recheck" "$raw/generations"
for arm in control care energy stores local open family packed; do
  for seed in 307 731 6648 6908; do
    n=200
    if [ "$arm" = control ]; then n=5000; fi
    name="$raw/$seed-$arm-48"
    node experiments/households.mjs "$seed" "$arm" "$n" 48 >"$name.jsonl" 2>"$name.loss"
    if [ "$arm" = open ]; then
      repeat="$raw/recheck/$seed-open-48"
      EVOSIM_LINEAGE="$raw/recheck/$seed.csv" node experiments/households.mjs "$seed" open 200 48 >"$repeat.jsonl" 2>"$repeat.loss"
      cmp "$name.jsonl" "$repeat.jsonl"
      cmp "$name.loss" "$repeat.loss"
    fi
  done
  name="$raw/6648-$arm-365"
  node experiments/households.mjs 6648 "$arm" 25 365 >"$name.jsonl" 2>"$name.loss"
done
for seed in 307 731 6648; do
  for arm in control packed foster protected shared; do
    name="$raw/historical/$seed-$arm-365"
    EVOSIM_NO_MAGIC=1 node experiments/households.mjs "$seed" "$arm" 10 365 >"$name.jsonl" 2>"$name.loss"
  done
  for arm in protected shared; do
    name="$raw/generations/$seed-$arm-48"
    EVOSIM_NO_MAGIC=1 node experiments/households.mjs "$seed" "$arm" 60 48 >"$name.jsonl" 2>"$name.loss"
  done
done
for arm in foster protected; do
  (
    if [ "$arm" = protected ]; then export EVOSIM_PROTECT_FROM=33978; fi
    EVOSIM_NO_MAGIC=1 EVOSIM_CHILD=95 EVOSIM_TRACE="$raw/$arm.csv" node experiments/households.mjs 307 foster 4 365 >"$raw/$arm.replay" 2>"$raw/$arm.events"
  )
done
python3 experiments/compare-households.py "$raw"
```

- [Worlds](worlds.csv) has one final observation per run. Empty population fields are beyond the horizon. Zero denotes observed or prior extinction. No recolonisation is possible once all camps disappear.
- [Annual measurements](annual.csv) are cumulative. Exposure, under18, adults and work are measured in person-hours. Divide total adult energy by the corresponding adult hours and multiply by 24 for kcal/day. Divide cumulative mass by hours for mean kg. Child meals only count the new priority and travel pathways. Rescued counts emergency threshold crossings and can count a person more than once. Joins count successful visits with mutual ties. The women and daughters columns count females born within 25 years who reached 18 and their daughters observed reaching 18.
- [Deaths labelled Hunger before age 18](losses.csv) record whole years of age, distance from home in map units, pantry stock in kcal, local pantry plus matching cache in kcal, and the number of other occupied camps with at least one 2,400 kcal day per person. The no-magic follow-up adds completed months, living mother, nearby mother and presence of a keeper. Missing observations are blank.
- [Outside arrivals](lineage.csv) records each direct immigrant in the open screen and their children. Sex is coded 0 for male and 1 for female. Origin is an individual negative identifier. Children include those who died. Right censoring affects the count reaching adulthood.

- [Feeding trace](feeding.csv) shows up to the first 855 hours of child 95 on seed 307. Here protected denotes the switch at birth, separate from the population-wide treatment. The milk column estimates intake from the change in energy debt after applying the hunger ceiling and adding that hour's expenditure. The child was exclusively nursing throughout this interval. The motherMilk column counts all milk the mother supplied that hour. Hunger is a simulation index with 48 kcal per point. Stocks are end-of-hour observations. A separate four-year replay of the foster arm was used to collect the original trace. Its yearly outcomes and first loss matched the ten-year run.

Shared childcare columns are cumulative. OtherMilk counts kcal supplied by someone other than the mother. WithMother is the subset supplied while the mother was alive and within five units. Helpers counts supervision events, peers counts those with a helper under 18 and grandmothers counts those with a recorded maternal or paternal grandmother. Lessons and grandLessons count skill increments during supervision. Drinks counts camp water units used. The generation screen and the noMagic comparison disable magic.
