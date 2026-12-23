# Neighbours, food and changing camps

A person who has visited another camp can remember how to find it. By the time a messenger arrives, the neighbours might have moved or used up their food. A small group facing a shortage of potential partners can also try to move together. Both journeys take time.

## Evidence and limits

* [Skov et al. (2022)](https://www.nature.com/articles/s41586-022-05283-y) found close relatives at Chagyrskaya and evidence consistent with female-biased migration between small Neanderthal communities. [Sikora et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/28982795/) interpreted the approximately 34,000-year-old Sunghir genomes as evidence for a wider mating network. These two sites differ in place, period and population. The trial leaves sex-specific dispersal open and uses no outside arrivals.
* [Hill et al. (2011)](https://pubmed.ncbi.nlm.nih.gov/21393537/) examined 5,067 people in 32 foraging societies. Women and men both dispersed, and unrelated adults frequently lived together. In EvoSim either sex can move and known relatives can travel together. Family formation still uses the existing pedigree checks.
* [Hunter-Gatherers Maintain Assortativity in Cooperation despite High Levels of Residential Change and Mixing](https://doi.org/10.1016/j.cub.2018.07.064) followed Hadza residence across four survey waves from 2010 to 2016. Smith and colleagues reported that on average only 21.9% of a participant’s campmates appeared in the same camp again at the next wave. The interval varied. This statistic cannot be used as an annual migration probability.
* [Hill et al. (2014)](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0102806) estimated interaction frequencies from interviews about 1,201 same-sex pairs of Aché and Hadza adults. Among the Aché, common interactions including food sharing had annual probabilities around 0.20–0.30 per pair. Hadza rates generally ran lower. Observations of contact include many contexts beyond emergency aid. The model requires a known route and an in-person encounter for a food request.
* [Smith et al. (2016)](https://pubmed.ncbi.nlm.nih.gov/27493770/) describe variation in Agta cooperation with camp stability. EvoSim retains fading memories of help and conflict and allows donors to refuse.
* [White (2017)](https://www.jasss.org/20/4/9.html) models how stochastic changes in age, sex and kinship can limit reproduction in small populations. This motivates measuring whether a camp can find an unrelated adult from another camp while residents are still of reproductive age.

These comparisons motivate the mechanisms. None estimates a precise aid timetable or merger threshold for a temperate island 75,000 years ago. The numbers below are simulation assumptions.

## Asking before a shortage

At dawn, a known camp may be approached when the hearth still has food and local reserves cover at most three days of recent demand. The forecast subtracts the expected shortfall over the next week. A messenger can leave when this remaining margin is shorter than the estimated round trip plus half a day. The planning approximation is one hour per grid step of one-way distance for the round trip, including pauses. The trip itself uses the individual's actual pace. A separate emergency rule can still trigger after supplies run low.

Only one errand can leave a camp at a time. Cache retrieval takes priority. The traveller must be healthy and ready to move. A household with children under twelve needs at least two people aged sixteen or over nearby and free of treks, expeditions and raids. Water, provisions and any barter wood come from the hearth. The route must have been observed within a model year and measure at most 52 path steps. A recent report of shortage or negative trust inhibits an early request.

A donor can offer up to four reference rations of 2,400 kcal each after retaining 1.5 per resident. Early requests may draw on the donor's own local cache. Negotiation still uses [the exchange model](exchange/README.md). Travel consumes time and energy and exposes a courier to danger. Food becomes available to the requesting camp only after the courier returns. `supportAttempts` counts early departures, `supportAsks` counts actual negotiations, `supportArrivals` counts positive deliveries and `supportDelivered` counts accepted kcal. These are subsets of the ordinary exchange totals.

## Moving together

The experimental support rule replaces the old immediate group reassignment. Once a week, a camp of eight or fewer can consider a move if it has a person of reproductive age but no potential unrelated pair among its own residents. The engine considers parents and grandparents, with unknown pedigrees treated as unrelated. Existing individual visits and hospitality still operate. The model checks physical readiness, carers, route length, and the water and food available for the walk. It favours prior contacts and retains only a dated address.

Travellers keep their original affiliation on the way. Carriers take up to four rations each. People walk using the seasonal relocation routine, drink from their flasks, eat carried provisions and rest. A destination can accept the party only if residents are present, supplies are adequate, the combined size is at most eighteen and at least one potential pair across the groups is physically present and passes the pedigree check. The host can have moved. A failed party returns, including when it fails to find a suitable match within 48 hours.

Arrival changes residence, leaving genealogy and normal partner choice intact. The host receives only carried supplies. Remaining food at the abandoned hearth follows ordinary camp closure rules. `fusionAttempts` counts departures, `fusions` counts successful moves, `fusionPeople` counts people who completed them and `fusionReturns` counts whole parties returning. Departures can remain unresolved at census time or end in the loss of all travellers.

Run `node --test tests/campSupport.test.mjs tests/exchange.test.mjs` to check physical travel, failure and return, kinship, cache draws and the conservation of food.
