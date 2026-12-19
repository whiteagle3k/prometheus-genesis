# Two scales of survival

[Open Genesis](../Genesis.html) · [Local annual data](local.ndjson) · [Regional results](region.csv) · [Literature](literature.md) · [Island studies](islands.md)

**The eastern camp finished larger in all ten local trials.** Both populations occupied the east in different runs. Site, resources, founder composition and actor order remain confounded. Two seeds cannot identify a causal advantage for either population.

## The local island

This section records an earlier two-camp experiment. The [current observer](calibration.md) starts with six camps and draws stature and build from shared founder distributions. The two-camp results remain here for comparison.

Each cell is an abstract unit. Dry, traversable cells increased from 13,492 to 23,757. Each hearth has a direct 7.62-cell path to a fresh bank, compared with 10.63 and 10.77 before the change. Walkers retain their detour while crossing a valley. Visible plants are ranked by portable yield over travel, collection and an estimated return time. The return estimate counts shortest walkable grid steps to the hearth, including fords. Local agents still have limited memory and can change goals.

The two populations use the same distributions for learning, strength, dexterity, curiosity, empathy and immunity. Both can make fire, hunt, fish and share skills. The [Smithsonian account](https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis) informs the shorter, broader Neanderthal representation. A [walking-cost reconstruction](https://pubmed.ncbi.nlm.nih.gov/24485350/) motivates a small, uncertain difference in absolute locomotion cost. A fully Neanderthal adult incurs an extra 0.010 hunger units per map unit walked for males or 0.003 for females, with distance capped at three units per hour. This is a sensitivity assumption in arbitrary units. The equal-cost control removes it. No population has a built-in fertility, cognition, aggression or survival bonus.

The founding camp gives each person an initial Neanderthal ancestry score of zero or one. Children take the mean of their parents' scores and belong to the mother's camp. This is a pedigree expectation. The island has no external migration. The camp panel counts possible pair combinations among living women aged 18–39 and men aged 18–53 with health above 60 for the man. It excludes parent–child and sibling pairs. Actual conception additionally requires proximity, a bond, adequate food and maternal health, and an interval since the last birth. A pair count is neither a count of couples nor a fertility estimate.

### After 25 years

All cells show **west / east** head counts. The 250 annual records include births, death labels, potential pairs, food sources, shortage spells, predator exposure, attacks, wildlife and contacts. Year 1 ends one year after the initial 08:00 state. The same seeds start each comparison. As choices diverge, the shared random sequence is consumed in different orders.

| Starting condition | 731 | 331 |
| --- | ---: | ---: |
| Sapiens in west, Neanderthals in east | 18 / 29 | 0 / 35 |
| Affiliations and ancestry exchanged at fixed sites | 16 / 24 | 25 / 34 |
| Equal travel costs, original placement | 18 / 29 | 0 / 28 |
| Fifteen adults per camp, ages 18 through 32 | 21 / 29 | 16 / 27 |
| Five families per camp, each with a child | 24 / 25 | 14 / 29 |

The standard setup has three children and twelve older founders in each camp. The adult and family variants keep the same resource layout. The family variant records parental links, bonds and ages. Founder trait scores are still sampled independently. The scenarios change age structure and kinship together. See the [island comparison](islands.md) for the motivation and limitations.

- In 331 the original western camp was empty by census 13. Its 15 founders and three children died from eight hunger events, eight human clashes and two predator attacks, using the model's assigned causes. The longest interval with less than one stored portion per resident lasted 23 model days. Its eastern neighbor survived with 35 people. No mixed birth occurred in any of the ten runs.
- In 731 the two camps received 922 and 306 fish portions. The west recorded four predator attacks, the east 25. Two deaths in the east were attributed to attacks. Predator exposure is measured only during eligible decisions. The numerator and denominator use different radii.
- **Calibration remains open.** Wolves disappeared by year 25 in every trial. They survived to census 13 in the 731 baseline and census 10 in 331. The observed diet is dominated by plant portions. Energy per portion, mortality, habitat, prey renewal, human birth intervals, climate, social ties and predator behavior need independent validation. Rain and variable annual productivity are synthetic. Each model year contains only 48 days. There is no permanent abundance or imposed famine target.

## The regional experiment

![Regional scenario and migration controls](region.jpg)

Choose **Population → Regional history**. This is an independent stochastic model inspired by [Kolodny and Feldman](https://www.nature.com/articles/s41467-017-01043-z) and [Shultz and colleagues](https://doi.org/10.1098/rspb.2019.0907). The [archaeological chronology](https://www.nature.com/articles/nature13621) motivates the 45,000–40,000 years ago comparison window. The island does not feed its births or resources into this calculation.

Initially 90 contiguous positions on a ring hold Neanderthal bands and ten hold sapiens bands. Each 25-year generation has 12 sequential turnover events at uniformly selected positions. Each vacancy is filled by an external band with probability 0.10 in the influx case. Otherwise the donor is equally likely to be either neighbor or drawn uniformly from all 99 other sites, depending on the network. The closed case excludes external settlement. The reversed case admits Neanderthal arrivals. The same seeds produce the same arrival events across networks. Every site stays occupied. Outside supply is unlimited.

Affiliation follows the donor. At 10% of turnovers a simplified mixing rule retains 1/30 of the previous site's mean ancestry. The fraction represents one parental contribution among 15 individuals. It does not simulate chromosomes or determine affiliation. A mixed boundary is a neighboring pair of sites with different affiliations. No calendar date forces a disappearance.

### 12,000 trials

Each row uses the same seeds 1–1,000 for each network and spans 200 generations. Counts are trials with zero Neanderthal-affiliated bands at the final census. The linked CSV includes both populations' absence counts, quantiles, ancestry and boundary counts.

| Scenario | Whole region | Neighbors |
| --- | ---: | ---: |
| Sapiens influx | 369 / 1,000 | 118 / 1,000 |
| Closed | 1 / 1,000 | 0 / 1,000 |
| Reversed influx | 0 / 1,000 | 0 / 1,000 |
| Sapiens influx reduced to 5% | 66 / 1,000 | 0 / 1,000 |
| Six turnovers per generation | 6 / 1,000 | 0 / 1,000 |
| No mixing, standard influx | 369 / 1,000 | 118 / 1,000 |

In the closed control the mean number of Neanderthal bands remained near the neutral expectation of 90 (89.28 and 90.33). Under standard influx it fell to 7.50 and 8.07. Very similar averages concealed a large difference in the frequency of complete local replacement. The 95% Wilson intervals for those frequencies are about 34.0–39.9% and 9.9–13.9%. These intervals describe sampling variation under the chosen rules only. The starting split, turnover, immigration and mixing rates are experimental. The runs demonstrate sensitivity to assumptions. They do not measure a prehistoric extinction probability.

### Reproduce

```sh
node experiments/region.mjs
for seed in 731 331
do
  for variant in base swap equal adults families
  do
    node experiments/local.mjs "$seed" 25 "$variant"
  done
done
```

The [archived 5,000-year island runs](evolution/index.html) used the earlier terrain, navigation and active fictional materials. Only the regional experiment in this revision spans 5,000 years.
