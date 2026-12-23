# Remembering a lean season

A camp that ran short last March can prepare in late February. In its first year, it can only respond to recent experience. The [resilience trial](resilience-trials/README.md) records both kinds of warning.

## Evidence and assumptions

[Woodward et al.](https://onlinelibrary.wiley.com/doi/10.1111/j.1442-8903.2011.00622.x) describe using local seasonal knowledge in northern Australia. The [Ngan’gi seasons calendar](https://www.csiro.au/en/research/indigenous-science/indigenous-knowledge/calendars/ngangi) connects observable ecological signs to gathering and fishing. [Morgan](https://doi.org/10.7183/0002-7316.77.4.714) describes different ways to arrange food stores across a landscape. These are examples of knowledge and planning in particular places. The EvoSim population has no assigned cultural calendar or inherited knowledge of future weather. Twelve month bins are an approximation to recurring cues in a simulated year.

## What the residents know

At 05:00 the [outlook calculation](../src/foodOutlook.js) reads changes in the camp's cumulative food deliveries and expenditure. It estimates daily kcal per person with a 20% weight on the latest day. It does the same for the ratio of deliveries to demand, capped at two. It skips days with no recorded expense.

At the end of a month with at least fourteen recorded days, residents remember the ratio of total deliveries to expenditure. The next observation of that month gets equal weight with the stored estimate. The model looks up the month containing the day one week ahead. When a record exists, the prediction uses 40% of the remembered ratio and 60% of the recent ratio. Otherwise the recent ratio stands alone. A harvest below half of demand predicts more than 3.5 missing days of food over the next week.

The camp can count food on hand and in its own local cache. It subtracts the predicted shortfall when deciding whether to [send a carrier](cache-trips.md), [seek help](camp-support.md) or consider moving. A margin between one day on hand and one day plus the predicted shortfall increases gathering priority. The counters `warningDays` and `memoryWarnings` count camp-days, with the latter restricted to warnings that included a prior observation. An ongoing emergency can still trigger the existing low-food rules.

## Moving towards a remembered store

A [migration candidate](../src/seasons.js) must meet route, water and territorial checks. A dated cache report loses half its estimated value every 60 days and expires in a year. A camp with under two projected ration-days gives more weight to a remembered store. It may reconsider a site surveyed over 90 days ago if the report is less than a year old and at least two ration-days are still expected. The bonus is capped at fourteen days. `cacheDestinations` counts proposals for sites with a remembered cache, including proposals that do not result in a move. A migrant can arrive to find an empty store.

The seven-day horizon, weights, distance limits and expiry periods are simulation choices. The counters do not measure causation. The combined comparison changes several decisions together, and actual supply depends on what residents find, carry and consume.
