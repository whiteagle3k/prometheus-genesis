# Six hearths on a closed island

[Explore the 26-trait run](index.html) · [Compare the six-trait run](../settlements-six/index.html) · [Inheritance model](../inheritance.md) · [Open the simulation](../../Genesis.html)

## What changes on the island

Each scenario starts with 72 people in six groups. Flint, Pine and Reed are Homo sapiens camps. Cedar, Lake and Heron are Neanderthal camps. Each begins with 12 members, 24 food portions, 32 water units, 8 units of firewood and a lit hearth. The camps occupy both sides of the island near fresh water. The terrain, starting ages, seed 731 and initial resource stocks match across scenarios. These runs predate the new invention rules. The island receives no immigrants and no external supplies.

- A traveler can discover a clearing within nine map units and with a direct route. There are 20 possible sites including the six original locations. Scouting expands shared camp knowledge.
- Every six model days a camp above 15 residents can try to split. Two consecutive low-stock days lower that threshold to 12. New camps and parents that just sent out a group wait one year. An expedition needs able adults at home, social bonds, provisions and a known destination. The algorithm ranks nearby plant food, bank water and travel distance. It requires at least 19 map units between occupied sites and a walk of at most 45 grid steps from the parent.
- A group takes a proportional whole-unit share of the original stores. Children under 12 accompany a departing mother. Members move on foot. Group membership and the new stockpile change at departure, so supplies are available at the destination before everyone arrives. Construction and porter loads are simplified.
- A visitor can change affiliation after bonding with a host near a well-supplied hearth. The model also permits trade-offs between sharing, withdrawal, fighting and raids. Partners can come from different groups. A baby joins the mother's current camp. Its pedigree always includes both parents.
- When the daily census finds an empty camp it closes that group's record. A later group can resettle the clearing under a new ID. A camp is the model's unit of political affiliation. It has its own stores and members. It can spread or lose learned signals. It does not have a preassigned cultural identity.
- Twelve people is an initial condition. Local population can grow above 15 if nearby sites are unavailable or the conditions for departure are unmet. The birth rule also contains an explicit density penalty.

## Reading the evidence

The observer shows the first calendar year as year 1. This report uses elapsed anniversaries, starting at hour 8 of year 1. A model year contains 48 days of 24 hourly decisions. The same hourly world runs in the browser and in Node. The separate regional panel uses a different model.

A mixed pedigree means at least one ancestor from each initial population at any depth. A person's expected contribution from a given founding camp is the average of both parents' contributions. Both quantities are independent of current affiliation. They can diverge from genetic material actually inherited in a finite set of traits.

For reproductive comparisons, group people born on the island by sex and 25-year birth interval. Omit intervals without 71 further years of observation after the end of the interval. This allows for the last eligible conception before age 54, gestation and survival to age 16. Include people who die young and people who have no children. In each group of at least eight people rank by trait, breaking ties by ID. Pool the bottom and top quarters, taking equal numbers from each group. Exclude groups with no separation between the two cutoffs. The table gives mean children born and mean children reaching 16 per member of each quarter. It describes a single history. It cannot identify a causal effect of a trait.

### What could chance explain?

[Explore inheritance on the same family tree](drift.html) · [Data](drift.json)

This comparison uses the 26-trait world. First reconstruct every score and mutation in the pedigree from the original founders and the inheritance stream. Then repeat transmission 99 times, using consecutive, non-overlapping blocks of that generator. Children again receive one random copy per pair from each parent. New mutations follow the same rule as in the original run.

At each date the chart compares the actual population mean with the third through 97th ordered means from 99 repeats. It shows changes relative to the same founding mean. These are pointwise reference ranges. We examine multiple dates and traits, so unusual results can occur by chance. We keep the original family sizes, deaths and partners, which already reflect the effects of traits and their environments. The repeated draws cannot change these events. This is a conditional comparison with inheritance by chance. [An example from a pedigreed wild population](https://pmc.ncbi.nlm.nih.gov/articles/PMC6369762/) discusses the strengths and limits of this method.

Every original mutation also receives a unique label on one copy. When a child receives that copy the label travels with it. A new mutation replaces it. Counts include each living carrier once per mutation event, even when both parents passed down the same label. The six-trait run has no separate copies.

### Data files

- [Annual observations](annual.csv) include population, occupancy, cumulative event totals, six founder contributions, land species counts, adult size from age 19, and mean and standard deviation of each score among living people.
- [Camps](camps.csv) and [movements](moves.csv) use stable numeric IDs. Times are absolute model hours. Group membership changes on departure. The map shows affiliation at each anniversary.
- [Individual records](lineage.csv) include birth and last camp IDs, parents, traits and observed children. Negative birth hours indicate people present at the start. Names can recur. Recent cohorts have incomplete reproductive histories.
- [Mutation log](mutations.csv) contains each changed copy, with zero-based position and before/after values in thousandths. [Quartile comparisons](traits.csv) use completed cohorts only.
- [Summary](summary.json) includes first annual absences of land species, death causes and cumulative resource flows. Food counts refer to portions delivered to stores and exclude stolen cargo. A shortage is a day with no food or less than one unit of water at the daily camp check. These measures are approximate proxies for subsistence stress.

### Reproduction

Run these commands from the Genesis root in a fresh working directory for data. Substitute an existing temporary directory for `$WORK`. Each command writes the indicated files.

```sh
node run.mjs 5000 731 "$WORK/expanded.json" extended > "$WORK/expanded.log"
node run.mjs 5000 731 "$WORK/six.json" six > "$WORK/six.log"
node experiments/settlements.mjs "$WORK/expanded.log" "$WORK/expanded.json" "$WORK/settlements"
node experiments/settlements.mjs "$WORK/six.log" "$WORK/six.json" "$WORK/settlements-six"
node experiments/drift.mjs "$WORK/settlements"
```

The report builder checks annual headcounts from births, deaths and the movement log, including each camp separately. It verifies parental sources for transmitted copies, mutation events, founder contributions and final wildlife totals. The charts work offline. The relative navigation links follow the repository layout.
