# How a shorter growing season affects food collection

The [epoch experiment](../src/epochs.js) asks whether a late spring and an early end to autumn change what foragers can collect and what herbivores can eat. It applies to the synthetic temperate island on a 365-day calendar. The island has no assigned archaeological site. The three scenarios isolate one possible regional response to cooling.

## What changes in each run?

Here **ka** means thousands of years before present. The first two scenarios hold a climate regime fixed while the simulation advances. Their labels identify comparison periods.

| `w.foraging.epoch` | Regional analogy | Growth schedule |
| --- | --- | --- |
| `mild` | Around 75 ka, late Marine Isotope Stage 5a | Same growing season and daily weather draws as the earlier temperate model |
| `cold` | Around 65 ka, Marine Isotope Stage 4 | Five equivalent days of potential growth lost in early March and two in late November |
| `transition` | 75 to 70 ka over 5,000 simulated years | The fraction of the full seasonal effect increases with elapsed days and stays at its endpoint thereafter |

After 200 years the transition reaches 74.8 ka, just 4% of the full effect. At that point its seasonal adjustment corresponds to about 0.28 equivalent days per year. A two-century comparison of `cold` against `mild` is a comparison between two backgrounds separated by roughly ten millennia. A run under `transition` asks how a population responds as its environment gradually changes.

## What the evidence supports

[The Padul pollen record in southern Iberia](https://doi.org/10.1016/j.quascirev.2018.12.013) shows a change in forest composition between roughly 80–71 and 71–60 ka. The share of oak pollen declined from about 26% to 10% while pine increased. Those percentages describe pollen assemblages. They cannot establish an island's acorn yield, root biomass or human carrying capacity.

[Offshore sediment records from western Europe](https://doi.org/10.1016/j.gloplacha.2023.104221) place Marine Isotope Stage 4 at approximately 71–57 ka, with episodes of ice advance and retreat. [Animal teeth from Axlor in northern Iberia](https://doi.org/10.1017/qua.2023.32) point to a mosaic of habitats and broadly stable conditions across the sampled occupations. The dating and local temperature estimates carry substantial uncertainty. These records motivate comparisons across regional settings and leave room for sheltered refuges.

## How the scenario becomes a daily rule

We chose a **2 °C cooling sensitivity** for the months around spring and autumn. This value and the linear 5,000-year trajectory are experimental assumptions. No cited record supplies a measured 2 °C difference between these dates at the simulated location.

[European phenological observations by Menzel and colleagues](https://doi.org/10.1111/j.1365-2486.2006.01193.x) found average temperature responses of about 2.5 days per °C for spring and summer events and one day per °C for autumn leaf events. Autumn responses were less consistent. We reverse the direction of the modern warming response and assume it scales linearly for this small contrast. This yields a five-day delay and a two-day advance respectively. Applying these modern averages across different prehistoric plants introduces additional uncertainty.

The model represents staggered activity across plants with a daily multiplier. In the full cold case, potential growth rises from 5% to 95% of baseline over 1–10 March and falls from 87.5% to 12.5% over 27–30 November. On intervening days the multiplier is one. The existing winter already has zero new plant growth. Summing the missing fractions gives seven equivalent days. Actual kcal depend on the underlying daily growth, seasonal fruit windows, local weather, depletion and the capacity of each patch.

The multiplier applies once to new [plant foods](../src/resources.js), [browse and winter forage deposits](../src/foodWeb.js), and [oak and bilberry production](../src/calibration.js). It leaves standing stocks, stored food, fruiting months, weather probabilities, animal numbers and human metabolism untouched. The climate calculation uses the calendar alone and consumes no random draws. Choices made after supplies diverge can still change the sequence of other random decisions.

## Checks

Run `node --test tests/epochs.test.mjs` to check the full year, transition dates, replay, local weather interactions, existing stocks and paired weather draws. The daily state is available as `w.foraging.climate` with `ka`, `coldFraction` and `growth`. Compare identical seeds and behavioral settings when attributing a difference to climate. Check plant production and deliveries separately, since a camp may be unable to use much of the food growing elsewhere on the island.
