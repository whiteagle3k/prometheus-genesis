# Nature and the island

What happens to the spring, the fishing grounds or a hillside when the same weather arrives a day later? In Nature, the player can shift one event by one day within a two-day window. People and animals continue to make their own decisions. The player cannot select a destination for a fire or a victim.

These are game scenarios using the 48-day Watch now calendar. The numerical coefficients, frequency and two-day window are design choices. Use the ordinary research profiles for historical comparisons. The [design study](nature.md) covers the first rain experiment and the fire behaviour reference.

## What changes

| Episode | Immediate effect | What to watch |
| --- | --- | --- |
| First rain | The next wet day and dry day can trade places. The total number of wet days stays the same. | Compare the water in Lake's spring with the catch reaching Heron. |
| Smoke on the ridge | Lightning strikes at the same hour in either branch. The player can delay the strongest wind. | Follow smoke downwind and watch for animals fleeing. A late gust may arrive after the fire has died. |
| Rising waters | Springs recharge 35% faster before capacity limits. Adult trout can disperse between nearby reaches of the same river. | Fishing, collecting water near a bank and crossing shallow fords use more energy. Each reach participates in at most one transfer of one fish. The transfer preserves each river's adult population. |
| Cold snap | Spoilage rates drop 20% and plant growth rates drop 15%. Hearths cool faster. | People without warmth tire more quickly. Exposed adult grazers may turn toward lower forage. A pursuit or a mate can interrupt the trip. |
| Early thaw | One pulse of growth favours south-facing slopes. Plants retain their maturity, rest and capacity limits. | A warmer day also raises the rate of food spoilage by 18%. |
| Dry spell | Spring recharge drops 38%, plant growth rates fall 28% and spoilage rates fall 12%. | People get thirsty sooner. A rainy day softens the added thirst. |

The percentages apply to rates at a daily update. Stock limits, rounding, gathering and meals can change the observed totals. The river episode models a pulse in recharge, exertion and connectivity. It keeps existing crossing routes available. Thaw and dry ground can coexist with the island's normal rain draws.

## Why the fire stops

The [simulation overlay](../src/natureDynamics.js) draws a strike and wind direction using a separate seed. A strike needs at least two available units of deadwood on dry land. Candidate scores depend on wood and elevation. Neither the decision nor a person's coordinates enter those scores.

Each burning site debits its actual deadwood and a share of the edible plants once. Its remaining fuel then decreases hourly. A neighbour must have fuel and a continuous land connection. The spread score considers source heat, ground moisture, slope, wind direction, distance and available vegetation. Rain raises moisture. Strong wind dries the surface faster and gives the front more chances to advance. The episode has a gameplay limit of twelve scorched sites. Burned plants rest for at least two days before normal regrowth resumes. Deadwood recovers at its usual rate.

Smoke widens downwind. It can start a flight response in animals with a reachable clear destination. People in smoke become more alert, fearful and fatigued. Those away from a clear camp can retreat toward it. The model tracks unique exposures and flight responses. Actual movement still depends on the ordinary hourly routines. Flames and smoke cause no direct scripted casualties.

## Reproduction and limits

The [Nature runner](../src/natureRun.js) records a choice before advancing the live world. An uninterrupted episode and a replay use the same hourly weather, resource and decision logic. Revisiting an observed hour never changes the choice. The separate climatic and fire draws allow a paired timing test. Different later actions can still consume different random numbers.

For an example, start with world 6648 and let the first rain arrive on schedule. At hour 288 the strike begins at terrain coordinates (57, 51). With immediate gusts the front reaches the twelve-site limit and goes out at hour 319. Delaying the gusts gives three scorched sites and burnout at hour 305. This is one wet summer episode. A different rainfall pattern, fuel supply or terrain can change the result.

Run the offline checks from the repository root with Node 22.

```sh
node --test tests/nature-dynamics.test.mjs tests/first-rain.test.mjs
```
