# EvoSim

**EvoSim is a 3D simulation of early human life and evolution in the Late Pleistocene.**

[Watch now](https://evosim.ai/#watch) · [Set up a world](https://evosim.ai/#play) · [Play as Nature](https://evosim.ai/#nature) · [Follow a wolf pack](https://evosim.ai/#guide/wolves) · [Explore the research](https://evosim.dev/) · [Field guide](docs/field-guide.md)

The opening scenario imagines life about 75,000 years ago. On a fictional island, 72 people in six camps of Homo sapiens and Neanderthals make their own decisions. You control the camera and time. Follow a hunt, rewind a winter or trace a family across generations. Optional game modes let you influence the weather or compete with a bot.

[![The Genesis island in the morning with six riverside camps, 72 people and a timeline for exploring their history](docs/screenshots/island.jpg)](https://evosim.ai/#play)

## Your first five minutes

Open [Watch now](https://evosim.ai/#watch) or **Watch.html** offline for a fresh world. After a few hours, open **Changes** beside the clock. Select a close decision to see what a resident chose, what else they could have done and which needs influenced the choice. **Latest** returns to the present.

For a repeatable first hunt, choose **Guided hunt** or open [Hunt.html](Hunt.html). Follow Meiron and see who brings dinner home.

**Read the map.** People, wildlife, vegetation and shelters share the region’s distance scale. The ruler estimates metres or kilometres at the centre of the view. At island scale, select a camp marker and choose **Explore surroundings**. Click a coloured dot to follow a resident, or turn on activity labels to find workers. Press `V` while following someone to look through their eyes. Terrain and decorative plants are procedural, even in Earth regions.

**Move the camera on a phone.** Drag with one finger to pan. While following a subject, use two fingers to keep them in frame. Twist or slide sideways to orbit, slide up or down to tilt, and pinch to zoom. You can combine these gestures. In first person, drag to look around and pinch to adjust the field of view.

**Walk through a forest.** Zoom in on the dark patches of woodland to see individual conifers and broadleaf trees. The map and the 3D view share a [procedural density field](src/woodland.js). Camera distance controls the detail of branches and foliage. Trunk positions stay fixed when you rewind or switch observers. The simulation tracks available wood separately from the decorative trees.

**Listen to the island.** Click or tap inside the world to start audio. Zoom out for a soft instrumental score or move closer to hear footsteps, rivers, fire and voices. The music note and speaker switch music and world sounds independently. The browser remembers both settings when storage is available. At 25× and above, individual actions go quiet. At 100× and above, the background stays steady as days pass.

**Watch a live documentary.** Choose **Cinema** in the opening dialog or press `H` in the world. Offline, open **Cinema.html** to start straight away. The camera follows real events, including the handoff from hunter to carrier. To watch one person's day, choose **Follow in cinema** on their profile or press `P` to pin whoever is in frame. Use `Space` to pause, `→` to change the angle (or switch scenes when unpinned) and **CC** to hide the captions. In **Play as Nature** the film waits for your weather decisions. **Exit**, `Esc` or `H` returns to your view at the current time. Use `Shift+H` in the regular world to hide the interface and keep manual camera control.

In [Play as Nature](https://evosim.ai/#nature) or **Nature.html**, decide when the rain should fall. Will Heron have more food after two nights? Follow the catch, check the ledger, then decide when the wind picks up after a lightning strike. Each season allows one optional 24-hour shift. Open **Family** to follow a person or revisit a discovery. Open **Journal** to revisit past decisions or skip ahead with natural weather.

This separate story lasts up to 100 game years of 48 days each. Its [weather and fire rules](docs/nature-dynamics.md) are experimental. The browser remembers the choices and reconstructs the story on return, which can take time after many years.

For a different start, choose **Quick start** in **Genesis.html** and follow Tar gathering plants. New Watch worlds and Quick start open at **1×**. A second on your clock is a second in the world. Select **60×** for one simulated minute per second. New automatic camps favor freshwater banks. Existing saves retain their original placements and simulation rules. Open the **Field journal** with `J` and choose **Watch now**. Follow a scene for two seconds at 1× or slower to collect a sketch. Each sketch takes you back to the moment you first saw it.

| Kina aims for a trout | A wolf closes in on a deer |
| --- | --- |
| ![Kina spearfishing near camp in the morning](docs/screenshots/spearfishing.jpg) | ![A wolf chasing deer at night with all six field journal sketches collected](docs/screenshots/field-journal.jpg) |

### What happened at Heron?

On day 92 of [the annual scenario](https://evosim.ai/#annual), the camp drops from 11 people to 9. You can reconstruct that day yourself.

1. Open the scenario in a fresh session. Pause, return to the island view and choose **Time → +3 mo**.
2. Select **Heron → Camp history → Largest drop**. Pick an entry and check the food supply 24 hours earlier.
3. Choose **Watch event** to replay the preceding two hours. **Latest** takes you back to the present.

### Three more ways to play

- **Investigate an invention.** Open **Field guide → Invention stories** or **Real finds** in hosted Watch. Compare dated evidence, try the quiz and [test a prototype](docs/inventions.md) in a pair of simulated worlds.
- **Follow a family.** Select a person and press `G` to trace their relatives. Press `E` to explore inherited traits and inventions.
- **Change one thing.** Pause in Sandbox and press `B` to split the world into two branches. Compare the outcomes, then choose which history to keep.
- **Play against the bot.** In [Race to dusk](https://evosim.ai/#race), choose whose deliveries will score double. The hunter might leave the carrying to someone else.

Play in English, Russian, Simplified Chinese or Korean. Ordinary guest sessions end when you leave the viewer. The Nature bookmark is local to your browser profile and site when storage is available.

## Run locally

Clone the repository and open **Genesis.html** in a WebGL 2 browser. The game runs offline without a server, an account or API keys.

```sh
git clone https://github.com/whiteagle3k/prometheus-genesis.git
cd prometheus-genesis
```

For development, use **Node.js 22.13+** and npm. The tests also call `python3` to verify the source register. Edit [src/](src/) and rebuild `Genesis.html` after changes.

```sh
npm ci
npm test
npm run build
```

For accounts and background worlds, run `node web/server.mjs` and open `http://127.0.0.1:8080/`. The local research site is at `http://127.0.0.1:8080/dev`. See [web setup](web/README.md) for storage and [the development guide](docs/field-guide.md#development) for browser tests.

## Reproduce an experiment

**Can better food storage make up for less water?** In [five paired runs](docs/paired-research.md), A kept the original rules. B halved the food spoilage rate and made springs refill 20% more slowly. Each camp counted once per day if anyone there was severely hungry. In the first pair, B recorded 12 such days across the camps and A recorded 8. In the other four pairs, B recorded fewer. Try changing each factor separately in **Research.html**.

On macOS or Linux, replay the experiment and compare the output with the [reference CSV](docs/storage-study.csv). A successful `cmp` prints nothing.

```sh
node experiments/reproduce.mjs docs/storage-study.json | cmp - docs/storage-study.csv
```

To run without graphics, simulate one year with seed 731 and then resume through year two.

```sh
node run.mjs 1 731 year-1.json wildlands
node run.mjs 2 731 year-2.json wildlands year-1.json
```

The first argument is the **target year**. Each command prints annual measurements and saves a checkpoint. To compare runs, record the code revision, seed, rules and calendar.

| Starting point | Rules | Year length | Magic |
| --- | --- | ---: | --- |
| Watch now | [Living world with AJ ecology and wildlife avoidance](docs/living.md) | 365 days | On |
| Quick start | [Three generations](docs/founders/README.md) | 365 days | On by default |
| Command line | [Wildlands](docs/wildlands/README.md) | 365 days | Off |
| Storage experiment | [Foragers with inventions](docs/paired-research.md) | 48 days | Off |
| [Wolves and seasonal migration](docs/annual-persistence/README.md) | Four scenarios on each of two islands | 365 days | Off |
| [Small prey and island communities](docs/island-trials/README.md) | Four scenarios on each of twelve islands | 365 days | Off |
| [Seasonal foraging and climate](docs/seasonal-trials/README.md) | Two sets of rules in two climates on the same twelve islands | 365 days | Off |
| [Food access, stamina and wolf packs](docs/resilience-trials/README.md) | Matched 200-year runs in both climates, with a separate fatigue pilot | 365 days | Off |

Open [Who survives the lean years?](docs/resilience-trials/index.html) to compare the same island with and without a reserve of body energy at the start. Follow hunger deaths, journeys to food stores and the fate of wolf packs. In the B world, select a person to see how chasing prey, carrying food and sleeping affect stamina. The [controlled workload check](docs/stamina.md) separates fatigue from the effects of a food shortage.

Select **Sleep only** to compare hourly decisions with [protected sleep](docs/night-rest.md). New Watch, Cinema and ordinary custom worlds also use these rules. Follow a person overnight to see how long they stay awake, why they wake up and how much recovery sleep they still need after two days awake. Saved worlds keep their original rules.

Select **Water only** to see how access to a river affects survival. [Follow Kiran on the way home](docs/resilience-trials/README.md#what-happened-to-kiran) for a replay of the same journey with and without a drink. New worlds use the revised drinking rule.

In the [seasonal comparison](docs/seasonal-trials/index.html), pick a climate and island, follow a population through a shortage and open the two starting worlds in 3D. The [first March](docs/seasonal-trials/march.csv) shows what people brought back for each hour spent gathering and carrying food.

The [twelve-island experiment](docs/island-trials/index.html) tracks individual islands for 200 years. Compare each island with and without wood mice, inspect young wolves' catches and see how a few arrivals affect the next generation. The [annual observations](docs/island-trials/annual.csv) and [paired differences](docs/island-trials/paired.csv) are available as CSV.

Open the [interactive island comparison](docs/annual-persistence/index.html) locally with its adjacent `series.js`. Follow the last wolf pair, inspect the final 30 days of feeding, then compare how the camps moved and grew over 200 years.

## How residents decide

[Living worlds](docs/living.md) add short-term goals, remembered danger, personal experience and shared camp priorities. Watch and Random use this model. Custom worlds can enable it on the launch screen. Research presets and previous saves keep their original rules.

Hosted Watch runs on a WebSocket worker with Prometheus utility entities and inter-agent messages. The offline edition uses a portable policy. Public seed 78 reuses recorded advice for matching observations. In a designated private experiment, the simulation worker can consult the Prometheus Decisions client in batches. The world records accepted choices for replay and learns from recurring cases. [Run the paired experiment](docs/living.md#compare-decisions) with no API key.

[Hunting pressure](docs/pressure/index.html) Compare prey detection, the memory of danger, choice of prey, diets and wolf responses across twelve islands. [Methods and findings](docs/pressure/README.md)

[Herds and habitat](docs/habitat/index.html) Compare annual births with hunting and natural losses, then trace the consequences for people and wolves. [Methods and findings](docs/habitat/README.md)

[From hunt to hearth](docs/chain/index.html) Trace losses from a kill to a meal and compare five changes in hunting, diet and food sharing on twelve islands. [Methods and findings](docs/chain/README.md)

[Island food webs](docs/trophic/index.html) Follow complete birth cohorts, hunting pressure, stores and dietary choices on twelve paired islands. [Methods and findings](docs/trophic/README.md)

[Food and survival](docs/bottlenecks/index.html) Compare six individual changes and their combined effects across twelve islands. [Methods and findings](docs/bottlenecks/README.md)

[Sharing a valley](docs/recovery/index.html) Compare nursing, shared fishing gear, seasonal wolf routes and deer refuges. Test the consequences of ending human deer hunting. [Methods and findings](docs/recovery/README.md)

[Families on the move](docs/passage/index.html) Follow a household between camps, test nursing after reunion and compare deer recruitment, wolf foraging and fishing skills. [Methods and findings](docs/passage/README.md)

[Who gets the next meal?](docs/field-trial/index.html) Compare shared hunting grounds across twelve islands. Separate hunting, wolf avoidance and carcass access, then follow one infant hour by hour. [Methods and findings](docs/field-trial/README.md)

[Who survives winter?](docs/winter-balance/index.html) Trace individual deer and boar losses, compare food and milk delivery and inspect a ten-year digging-cost experiment. [Methods and findings](docs/winter-balance/README.md)

[What does a meal cost?](docs/foraging-returns/index.html) Compare food returns, child care and wolf routes on the same twelve islands. Inspect digging costs separately and browse the monthly boar census. [Results and sources](docs/foraging-returns/README.md).

[Who can reach the food?](docs/food-access/index.html) Compare fishing, food exchange, nursing, gathering, hunting and wolf search across twelve paired islands. [Results and sources](docs/food-access/README.md).

[Investigate food shortfalls](docs/shortfalls/index.html) with individual 30-day histories, net foraging returns and wildlife controls. [Study notes and replication](docs/shortfalls/README.md).

[Compare winter diets](docs/winter-diet/index.html) on twelve matched islands. [Results, parameter sources and replication](docs/winter-diet/README.md).

[Compare river fishing, hunting and wolf survival](docs/river-food/index.html) on twelve islands with and without people. [Study methods and paired controls](docs/river-food/README.md).

[Follow food from harvest to consumption and spoilage](docs/stewardship/index.html) across twelve matched island pairs. [Evidence, results and replication](docs/stewardship/README.md).

[Compare survival by age and trace the birth gap](docs/lean-years/index.html) over 200 years on the same twelve islands. [Study notes, calibration and replication](docs/lean-years/README.md).

[Investigate winter food access](docs/winter-access/index.html) with the 30-day individual records, seasonal mortality rates and carcass accounting from a second 200-year series. [Methods and reproducible analysis](docs/winter-access/README.md).

[Compare 200 years of camp cooperation](docs/cooperation/index.html) on the same twelve islands. The [study notes](docs/cooperation/README.md) separate field evidence from model assumptions and explain how to reproduce the runs.

Explore the [migration map](docs/range/index.html) to follow a camp along the Danube, Seine or Rhine. Compare two island sizes at the same census year and inspect a [200-year study of seasonal hunger, travel and food sharing](docs/range/README.md).

The [camp study](docs/bands/README.md) compares three sets of social rules on the same twelve islands over 50 years. It tracks adults settling after visits, children whose parents came from different camps, camp mergers and changes of leadership.

In [two wild boar encounters](docs/community/index.html), replay the same hour with and without a single piece of advice. The [community study](docs/community/README.md) compares food sharing, family ties, local learning and individual decisions across twelve islands. The replays work offline after building the viewer.

The [200-year comparison](docs/generations/README.md) follows twelve closed islands under earlier rules, adaptive culture and teacher-assisted decisions. Open the [interactive report](docs/generations/index.html) locally to compare survival and knowledge across generations. See [evidence and assumptions](docs/adaptation.md) for the calibration.

The [20-year Gemini trial](docs/decision-islands/README.md) compares twelve matched islands, including a third arm that stops using learned decisions after the first year. Download the [interactive report](docs/decision-islands/index.html) and open it locally to inspect an island or year.

## How much of this is history?

Every simulated hour, people [score possible actions](src/mind.js) using their needs, mood, previous actions and seeded randomness. The 3D scene animates the time between decisions. The model includes 26 inherited traits. In new worlds, [local techniques and signals](docs/culture.md) develop through practice and contact. People combine woodworking operations and learn sounds for shared situations. The material properties, actions and perceptible cues are model assumptions.

The island is fictional. Its starting conditions draw on [Stone Age tools](https://humanorigins.si.edu/evidence/behavior/stone-tools/middle-stone-age-tools), [Neanderthal archaeology](https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis) and [evidence from Chagyrskaya Cave](https://www.mpg.de/19367938/1014-evan-meet-the-first-neandertal-family-150495-x). We chose a starting population of twelve per camp as an experiment. The same applies to starting without shared words, given the [limits of the evidence for speech](https://www.nhm.ac.uk/discover/who-were-the-neanderthals.html).

The [family lesson](docs/field-guide.md#follow-a-family) draws on [DNA from Denisova Cave](https://www.nature.com/articles/s41586-018-0455-x). [Research on sharing](https://pmc.ncbi.nlm.nih.gov/articles/PMC9277280/) informs questions about cooperation.

For historical comparisons, turn off [Magic](docs/field-guide.md#optional-magic) in world setup. It adds fictional minerals that store sunlight and an inherited ability to use them. Read the [calibration limits](docs/calibration.md) before interpreting results.

[Hunting and camp mobility trials](docs/fieldcraft/README.md) · [Source register](docs/references.md) · [Inheritance and mutation](docs/inheritance.md) · [Wolf ecology](docs/wolves.md) · [Experiment data](https://evosim.dev/#data)

## Working on EvoSim

Start with the [hourly simulation](src/world.js), [decision rules](src/mind.js) or [world setup](src/wizard.js). For a reproducible bug report, include the seed, rules, game time and steps. For a model change, explain the assumption, cite the source and compare both versions on the same seeds.

## License and credits

The original score, ambience, effects and two sets of vocal syllables were generated with OpenAI Sound. The voices illustrate signals learned in each simulated world. Their pronunciation is fictional.

This repository has no project-wide license yet. Third-party components retain their own terms. See the [Three.js license](THREE-LICENSE.txt), [MakeHuman asset credits](docs/art.md#mesh-sources-and-reproduction) and [terrain and map sources](docs/earth.md#sources-and-rebuild).
