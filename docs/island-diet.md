# A seasonal food calendar for the temperate island

This experiment asks whether shorter harvest windows and finite picking rates change the foods that camps actually eat. It applies only to temperate worlds with a 365-day year and `frontier.diet` enabled. The calendar starts on 1 March. The experiment sets no minimum meat intake, adds no food to a camp and changes no mortality rule.

## When food grows

The excavations at Northton on Harris found both hazelnuts and underground foods. [Bishop et al. (2023), Vegetation History and Archaeobotany](https://link.springer.com/article/10.1007/s00334-022-00882-1) discuss September–October hazel gathering, a wider window for roots and the possibility of storing food. [Kurek et al. (2024), NeoBiota](https://doi.org/10.3897/neobiota.93.128008) report a seasonal change in seeds from fleshy fruit in carnivore scats in Central Europe. Their observations support seasonality, with more frequent native seeds in June–August. They cannot establish yields for human foragers.

The following windows are scenario assumptions for new production. Weather, soil, depletion and the existing growth model still constrain production within each window.

| Food | Inclusive months |
| --- | --- |
| Strawberry | May–July |
| Raspberry | June–August |
| Blackberry | July–September |
| Seeds | July–October |
| Pear, rowan, apple | August–October |
| Hazel, walnut | September–October |
| Sloe | September–November |
| Acorn, bilberry | Existing forest model |
| Tubers, roots, rhizomes | Existing seasonal growth and winter carryover |

Outside those windows, a soft fruit patch loses one fourteenth of its capacity each day. Nuts and seeds lose 0.012 field units per day through winter, following the existing winter loss assumption. In March the faster clearance applies to them too. A dormant tree can lose its fruit and still remain in place. Browse production continues separately, so a change in edible fruit can also affect animals that consume it. Initial inventories are shared between trials and can include out-of-season food for the first days. Decay times and the transfer of modern data to a fictional prehistoric island are uncertain.

## How much someone can gather

[Blurton Jones, Hawkes and O’Connell (1999), Comparative Primate Socioecology](https://doi.org/10.1017/CBO9780511542466.009) distinguish on-site returns from returns including travel. Their [table of field estimates](https://collections.lib.utah.edu/dl_files/c2/1a/c21ac8166da4456225f31cae41f306195932a89c.pdf#page=9) includes Hadza returns of 1,615–1,955 kcal per hour for one tuber and 497–1,130 and 2,771 kcal per hour for two berries. We use 1,955 for underground foods and an exploratory 2,000 for other fruit and seeds. These are analogies across species and environments.

The [2016 Atapuerca poster by Prado-Nóvoa et al.](https://cir.cenieh.es/bitstream/20.500.12136/962/4/Energetic%20efficiency%20of%20acorn%20gathering%20for%20the%20Atapuerca%20Middle%20Pleistocene%20populations_Poster.pdf#page=1) measured gathering expenditure in nine volunteers. Its estimate of 5,805 gross kcal per hour assumes a collection rate of 1.5 kg per hour. We extend that optimistic acorn rate to all nuts. Their [2017 study in the Journal of Anthropological Archaeology](https://doi.org/10.1016/j.jaa.2016.12.002) provides related experimental context. We count this research group as one source of evidence. Travel and exertion already cost energy in the simulation. Processing costs such as shelling and leaching are unresolved.

The picker works for the existing one or two hours. Divide gross returns over that interval by the food's kcal per field unit and round down, allowing one indivisible unit on a successful visit. This can exceed the nominal rate for one hour of digging and understate returns for longer visits. For example, two hours of acorn gathering allow three 3,096 kcal units before applying the carry limit and the stock actually present. Only collection from the patch removes food. The camp ledger starts on delivery.

If a forager can also fish, hunt or collect meat, the foraging score is multiplied by the square root of the fraction of the expected basket attainable in that time. This damped adjustment is a decision heuristic. Camp learning already responds to realised returns. The change leaves work in progress, loaded travellers and the sole food option alone. An old observation may still lead to an empty patch.

## Interpreting a trial

Compare the changes in each camp's cumulative `diet.eaten` counters for plants, meat and fish between dates. Report zero consumption separately when computing proportions. Seasonal availability, trip losses and storage can move consumption away from the month of harvest. If the experiment also changes other mechanisms, use a separate diet-only comparison before attributing survival differences to gathering.

Run `node --test tests/islandDiet.test.mjs` to check the calendar, finite stocks, choice rules, JSON replay and the energy balance.
