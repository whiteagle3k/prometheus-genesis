# Genesis

A small, observable world with two groups of hunter-gatherers. Follow a person, watch a convention spread, and branch a snapshot to see which outcomes depend on chance.

[Open the offline build](Genesis.html) · [A closer look](docs/follow.jpg) · [Wildlife and encounters](docs/ecology.md) · [Regional model](docs/history.md) · [Research review](docs/literature.md) · [Island studies](docs/islands.md) · [Archived five millennia](docs/evolution/index.html) · [Archived first prototype](docs/experiment.md)

![An island with two camps, three rivers and forested slopes](docs/island.jpg)

## First observation

Open **Genesis.html** directly in a WebGL 2 browser. No installation, account, API key or internet connection is needed. The world runs while the tab is active.

1. Choose **Homo sapiens** or **Neanderthals** on the island. Select a person from the list to follow them. Look at **Memory** and **Kinship** alongside their needs.
2. Run at **25×** to follow a day or **1000×** to explore generations. Press **Space** to pause and **→** to advance one hour. The fastest rates depend on the machine. At **1×** an hour lasts three seconds. The year has 48 simulated days in four equal seasons.
3. Return with **Esc**. Select a camp and open **Culture** to compare signals and techniques. The book opens the chronicle. **Milestones** preserves first occurrences by group even after recent events roll off.
4. Save a snapshot, observe an outcome, then branch from the same snapshot. **Load** preserves the random sequence. **Branch** changes future random draws while retaining the past. Manual snapshots stay in their slots. The active world replaces the autosave.

5. Use the paw button to follow a wild animal and check stock levels, hunting attempts, injuries and spoilage. Open **Chronicle → Encounters** to pause automatically when one group attacks a member of the other. Enable **Pause on predator pursuit** to follow a targeted person. See [the observation guide](docs/ecology.md).
6. Choose **Population → Regional history** or the layers button to compare 5,000 years of migration scenarios. The regional panel has a separate time scale and population. It does not change the local world.

Scroll or pinch to zoom. Drag to pan. Double-click terrain to approach it. Right-drag or Shift-drag to orbit. While following a person, ordinary dragging also orbits. The compass resets north.

### Rewind and replay

After a fast run, open **Chronicle** and press the clock beside a dated event. The simulation pauses one hour before the event and sets playback to 1×. Follow the person involved, examine their memory, then press **→** to see what changed. For a birth, the camera can follow the mother before the child appears.

![Reviewing a clash nine hours behind the latest state](docs/replay.jpg)

| Control | Effect |
| --- | --- |
| Drag the timeline | Pause at a past hour |
| **←** and **→** | Step one hour backward or forward |
| **Shift + ←** and **Shift + →**, or **−1d** and **+1d** | Move one day within recorded time |
| **R** or double left triangle | Play backward at the selected rate. Press again to stop |
| **Space** | Pause, play forward or cancel a long seek |
| Speed button | Play forward at that rate |
| **Latest** or **End** | Return to the latest hour and pause |

Replay pauses on reaching the latest hour. Press play again to simulate new events. Reviewing the past keeps the latest state intact, including on autosave and reload. An explicit manual save or JSON export captures the hour on screen. To try a different outcome, save the latest state in a separate manual slot, save the earlier hour, then choose **Branch** on that earlier slot.

New islands can rewind to their first hour. A branch begins its own timeline at the fork. This version keeps a separate browser save area for the new terrain and rules. Existing slots are left untouched. Use the original build at its original path to access earlier saves. The simulation restores checkpoints and recomputes intervening decisions using the same random sequence. Older checkpoints are thinned to limit memory use. A long jump, especially after reloading the page, can take time. Change the slider or choose **Latest** to interrupt it. The model resolves individual hours. Camera movements and cosmetic animation are independent of replay.

### Local data

The browser stores one autosave and three manual snapshots. IndexedDB holds manual snapshots when available. Autosave uses local storage every 30 seconds during play and on page exit. Browser policies, private mode, storage limits and moving the HTML file can affect availability. Save before closing. JSON export is for analysis. Reloading an exported file in the UI is outside this version.

## What the simulation models

- Each person has their own physiology, mood, small episodic memory, bonds, learned skills and observations. A local utility function scores available actions with persistence and seeded variation. Hunger, danger, illness and confidence affect decisions. The groups use the same rules and starting trait distributions.
- Hunting, spearfishing, foraging, shared supplies, care, limited knowledge of food patches, discovery, childbirth, inheritance and death interact with weather and seasons. Food spoils and plant growth stops in winter. Animals move, reproduce and face predation. The scene uses a stylized scale. Camera distance has no effect on the simulation.
- Ten terrestrial species breed through local encounters, seasonal mating, pregnancy and dependent young. Finite resources include harvestable plants, fresh water, trout, fuel and carcasses. See [species references, model limits and results](docs/ecology.md).
- Scouts can offer aid, retreat, fight or raid a known camp. Grievances, hunger, fear, kinship and trust influence decisions. The chronicle separates attacks within groups from attacks between groups.
- The model supplies **situations**, including water, prey and fire. People can invent one- or two-syllable signals in these situations. Nearby listeners can adopt a sound or retain a competing one. Agreement facilitates a joint hunt and can transmit a remembered location. Vocabulary can diverge or disappear. This is a model of conventions with a finite set of meanings, without syntax or full language acquisition.
- The default world has no fictional minerals or magical effects. The previous behavior is retained for headless comparisons via `create(731, 15, { magic: true })`.
- One hour is one decision step. Motion is interpolated. The chronicle retains 160 recent events, the population plot up to 240 annual records, and each individual eight recent memories. Family records persist after death.

## Evidence and assumptions

The island uses a simplified Late Pleistocene tool set. The separate European demographic experiment focuses on **45,000–40,000 years ago**. The [Smithsonian overview of Middle Stone Age tools](https://humanorigins.si.edu/evidence/behavior/stone-tools/middle-stone-age-tools) describes the range of toolkits, and its [Neanderthal profile](https://humanorigins.si.edu/evidence/human-fossils/species/homo-neanderthalensis) discusses fire, shelter, plant foods and spear hunting. The two labels identify populations on a fictional island. No particular archaeological site is reconstructed.

The starting size of 15 is a scenario choice motivated by [evidence from Chagyrskaya Cave](https://www.mpg.de/19367938/1014-evan-meet-the-first-neandertal-family-150495-x). A single community cannot establish a universal band size. [Ethnographic work on sharing and mobility](https://pmc.ncbi.nlm.nih.gov/articles/PMC9277280/) informs questions about local cooperation. Present-day groups have their own histories. Their practices cannot be directly projected onto the Paleolithic.

[Evidence for Neanderthal speech is indirect](https://www.nhm.ac.uk/discover/who-were-the-neanderthals.html). Starting without shared words is an experimental condition. Names, costumes, banners and colored clothing are observer aids. The ecology, compressed calendar, fertility, demographic constraints, learning rates and abstract heritable traits are modeling choices. The two camps have fixed locations, simplified kinship and shared access to stores. Long-term population growth slows according to a programmed density penalty. The model has no calibration against historical census data. Numerical results describe this implementation only.

## Development

The standalone extension contains its own simulation and a procedural Three.js scene. The lightweight entity design adapts Prometheus mood decay and intention selection for an hourly clock. The browser does not initialize Python BaseEntity, a conversational model, paid services or persistent Prometheus memory.

With Node.js 20 and npm, run the following in this directory.

```sh
npm ci
npm test
npm run build
npm run test:browser
node run.mjs 10 731
```

Set `CHROME` to the browser executable if Chrome is outside the default macOS path. The browser test uses a disposable profile. The headless runner takes years, seed and an optional output JSON file. It writes one summary per year to standard output. Seed 731 is the default.

From the Prometheus root, inspect an exported JSON snapshot or a headless output with the optional read-only Python bridge.

```sh
python -B -m extensions.genesis.observer world.json
```

The bridge maps each living person to an in-memory Prometheus MoodState, GoalManager and active Goal, with separate recent memories. The reported priority summarizes physiological urgency at export. Timestamps use an artificial epoch. No bot or product service needs to run.

Three.js is distributed under its [MIT license](THREE-LICENSE.txt).
