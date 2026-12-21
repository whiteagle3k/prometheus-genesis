# Can a larger group survive?

[Compare the histories interactively](index.html) · [Run summaries](worlds.csv) · [Previous food exchange study and ethnographic sources](../exchange/README.md)

## Result

At year 10 the alliance worlds had at least as many residents as their paired controls on all eight short-calendar islands. Three outlasted the controls and five ended earlier. The median of the eight differences in extinction year was −16.5 years. None of the 16 populations reached year 5,000. Each simulation stopped when everyone had died on this closed island.

| Seed | Founders | Initial camps | Exchange at 10 | Alliances at 10 | Last death with exchange | Last death with alliances |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6648 | 72 | 6 | 72 | 85 | 167 | 171 |
| 6648 | 150 | 13 | 138 | 138 | 181 | 161 |
| 6648 | 300 | 25 | 106 | 125 | 209 | 159 |
| 6648 | 500 | 42 | 85 | 119 | 222 | 191 |
| 731 | 72 | 6 | 83 | 94 | 152 | 139 |
| 731 | 150 | 13 | 157 | 181 | 153 | 209 |
| 731 | 300 | 25 | 129 | 148 | 157 | 215 |
| 731 | 500 | 42 | 108 | 126 | 200 | 165 |

The larger starts expose a severe early decline. On seed 6648, 500 founders with alliances had 89 births and 470 deaths by year 10. Hunger was the recorded cause for 265 of those deaths. From year 10 to year 25 the population went from 119 to 120. It later declined to 20 by year 100. The last birth came in year 128 and the last census with an eligible pair was in year 137.

Across eight short alliance histories there were 477 temporary moves involving 866 travelers, including repeat visitors. Of the 477 parties, 353 began a return journey, 118 settled with their hosts, and six lost all members before a decision. There were 37 early mergers, 22,913 reports returned, 120 joint hunting attempts and 52 joint kills. The longest family line of specialists in an alliance run spanned five generations on seed 731 with 300 founders. These counts are simulated events.

## Full-calendar check

A separate **25-year** pilot used subarctic Wildlands, 365 days per year, seed 6648 and 72 founders. The full calendar has different ecology and seasonal mobility. These two runs were still inhabited when observation ended. Extinction time is unknown for the new rules on this calendar.

| Through year 25 | Exchange | Alliances |
| --- | ---: | ---: |
| Population at year 10 | 93 | 88 |
| Population at year 25 | 39 | 61 |
| Occupied camps at year 25 | 5 | 7 |
| Births | 90 | 84 |
| Deaths from hunger | 71 | 58 |
| Other deaths | 52 | 37 |
| Successful raids | 109 | 103 |
| Food deliveries | 60 | 54 |

The alliance world had six fewer births and 28 fewer deaths. It had 26 stays, 10 early mergers and five joint hunting attempts. A single paired history cannot identify which mechanism contributed or predict long-run survival.

## What changed

Both sets of rules use the earlier finite exchange system, calorie accounting, demography, innovation and optional inherited abilities. Magic was enabled in these experiments. New calorie-enabled games also use the following rules. Existing saves preserve the previous model.

- **Alliances.** Adults meeting peacefully at a hearth at least a day apart within one year can form an agreement. A recent gift can qualify at the first meeting. A visit renews the one-year term. A successful raid or a fight breaks it and imposes a 14-day cooling period. Counts of agreements include renewed relationships after a lapse.
- **Shared hunting grounds.** A visitor can bring home an ally's recent sighting, which expires three days after it was observed. Hunters must then locate the prey. Nearby allied hunters can join the same hunt. There is a single animal, a single kill attempt per hour and a finite carcass available for collection. The landscape was already open to independent hunters.
- **Temporary refuge.** A visitor can bring a seven-day invitation from a partner with at least a day of food per member, adequate water and spare space. A depleted household can move one adult, prioritizing those with dependent children, along with their children under 12. The camp must have at least three adults and leave at least three residents behind. The destination must still be occupied at the reported site, within 35 route steps, with room for at most 18 people in total. Camp affiliation changes at departure. People must travel to their host, whose stored food stays at the hearth. Newborns inherit guest status. Return is attempted after the longer of 14 days or one eighth of a year, or sooner after a breach. A closed home or an unsuccessful 14-day return window can result in permanent residence. Moves and returns count departures.
- **Earlier mergers.** A camp with at most eight members and at most one potential local pair can consolidate with a larger known ally if the combined group fits within 15 people and has supplies and a route. The earlier rule for groups of up to five without an eligible pair remains available. Age and kinship restrictions still apply.

These thresholds are experimental choices. The comparison tests the whole package, including delaying requests when scouts lack information. Geography and supply settings stay fixed. Different founder counts also change camp positions, resource draws, spring placement and initial age composition. Only the two rule sets within a founder count and seed have matched initial conditions. New paths through the decision logic can change later random draws. No general minimum viable population can be inferred.

## Reproduction

Use Node.js 22 from the project root and set `out` to an empty temporary directory. Each anniversary and the final death are checked for population, energy and shipment conservation. The comparison rejects incomplete histories. The chart opens offline alongside its series file. The 48-day runs use the temperate Calories ecology. The research census uses 11–12 people per camp. Large census sizes are restricted to the experiment runner.

```sh
for rules in exchange alliance; do
  for seed in 6648 731; do
    for n in 72 150 300 500; do
      node experiments/refuge.mjs "$seed" "$n" "$rules" 5000 > "$out/$seed-$n-$rules.jsonl"
    done
  done
  node experiments/refuge.mjs 6648 72 "$rules" 25 365 > "$out/full-$rules.jsonl"
done
REFUGE_SERIES="$out/series.js" node experiments/compare-refuge.mjs "$out"/*.jsonl > "$out/worlds.csv"
```

All counts are cumulative except living population and occupied camps. Fixed-year population after extinction is zero. Empty cells indicate missing mechanisms or years beyond the pilot window. Pair counts are observed at anniversaries and can miss opportunities between them. The 3D collision layer works between simulation hours and does not change any experiment result.
