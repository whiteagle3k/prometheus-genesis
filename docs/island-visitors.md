# Contact between camps and occasional immigration

The 365-day island experiment asks two separate questions. Can better knowledge
of nearby camps help people meet potential partners on a closed island? How
much does the outcome change if a few adults can also arrive from elsewhere?
Both switches start from the same resident population. The ordinary rules for
meeting, moving, relatedness and conception remain in force in every arm.

## What the evidence supports

* [White (2017)](https://jasss.soc.surrey.ac.uk/20/4/9.html) simulated
  demographic viability over 400 years. Under some marriage rules, even groups
  of 40–60 persisted. Around 150 people usually sufficed in that model.
  The results depend on the rules for finding partners. Here terrain, ecology
  and the age structure of each camp can further restrict the pool.
* [Hill et al. (2014)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0102806)
  documented interactions across Aché and Hadza bands. Their same-sex
  interaction measures support allowing contact beyond the home camp.
  They cannot supply a marriage rate.
* [Sikora et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/28982795/) at
  Sunghir and [Simões et al. (2024)](https://pubmed.ncbi.nlm.nih.gov/38408241/)
  in Atlantic France found low close relatedness among sampled foragers,
  consistent with wider mating networks. In France, regional forager contacts
  could maintain diversity without detectable ancestry from neighbouring
  farmers in those samples.
* [Skov et al. (2022)](https://www.nature.com/articles/s41586-022-05283-y)
  inferred predominantly female movement among the sampled Neanderthals.
  [Hill et al. (2011)](https://pubmed.ncbi.nlm.nih.gov/21393537/) found
  that both sexes can disperse across the hunter-gatherer groups studied.
  We leave both routes available and draw entrant sex with equal probability.
* [Cooke et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/34533991/) estimated
  a long-term effective population of around 1,000 for the Jomon and found
  limited evidence of subsequent continental input during that period.
  Effective population size across an archipelago cannot be read as a
  headcount for a single camp or island.

These settings are sensitivity tests. The studies do not establish numerical
travel windows, crossing probabilities or hosting thresholds for this island.

## The closed island

With `frontier.partners`, a new camp and its parent camp remember each other's
founding locations. A peaceful adult on a trek can notice an occupied hearth
within five map units along a clear line. To share the location, the traveller
must return to the same group within a year. Reports store a dated position.
A moving camp can leave visitors looking for an empty site.

On days 105 and 154 after 1 March, staggered by camp ID modulo 14, a camp
checks for at least two adults of reproductive age and at least one without
a close bond to an eligible local partner. A departure still needs a recent
route, a fit traveller, time since the last trip, and actual stores. The
traveller carries two food units and three units of water. A visit can fail
to reach the destination or lead to no relationship.

## The open island

`frontier.open` permits one island-wide opportunity on day 120 of every
tenth year. With a 50% crossing probability this gives 10 expected crossings
in 200 years **before** checking hosts. The seeded draw runs independently
of the host search. Missed opportunities expire. The setting is intended
for the generations scenario with the older `households.open` switch off.

One occupied, stationary camp is sampled uniformly from those with an adult
near home, fewer than 18 residents, at least one food unit per person plus
one spare, four water units and a river access point within 16 return steps.
The journey to that point lies outside the map. The newcomer, aged 18–32,
walks inland and receives no food grant, partner, pregnancy or protection.
An empty island remains empty.

Each arrival receives ordinary founder alleles, the receiving camp's broad
ancestry category and a distinct negative birth-camp ID. Unknown founders
are assumed unrelated. This is a simplification of genetic structure outside
the island. Children inherit traits and retain both parent IDs as usual.

## Reading the counters

* `frontier.visitors.reports` counts reports brought back home. The new
  `trips` counter is a subset of `links.trips` and counts departures.
* `attempts` counts scheduled crossing windows. `arrivals` counts admitted
  adults and is included in `households.stats.arrivals`. Census change equals
  births plus arrivals minus deaths. Use `external` to identify immigrants.
* `links.crossBirths` includes all births to parents with different birth
  camps. It includes immigrant parents in an open run. Check each child's
  parent IDs against `external` to separate those births from resident pairs.
  Neither measure alone estimates genetic diversity.
