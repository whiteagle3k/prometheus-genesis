# EvoSim field guide

[Back to EvoSim](../README.md) · [Play online](https://evosim.ai/#play) · [Research sources](references.md)

Start with [a person at work](#watch-the-island) or [a sudden loss at Heron](#investigate-a-change-in-population). To follow a different question, jump to a section below.

| I want to… | Start here |
| --- | --- |
| Choose terrain, camps and rules | [World setup](#set-up-a-world) · [Earth](earth.md) · [Optional magic](#optional-magic) |
| Track a family or a discovery | [Family tree](#families-and-food) · [Evolution](#observe-change-over-generations) · [First words and ideas](#watch-an-idea-spread) |
| Follow food through the island | [Wolf territories](#predators-and-prey) · [Camp supplies](#where-did-the-food-go) · [Sharing](#food-between-camps) |
| Play a challenge | [Fate crystals](#fate-crystals) · [Race to dusk](#race-to-dusk) |
| Test a hypothesis | [Branch a world](#one-island-two-ways-to-decide) · [Evidence](#evidence-and-assumptions) · [Run experiments](#development) |
| Revisit an event | [Time controls](#time-zoom-and-observation) · [Rewind](#rewind-and-replay) · [Local saves](#local-data) |

Open the linked HTML files from a local checkout. Run commands from the repository root unless a section specifies another directory. Older scenarios keep their original rules and calendars.

## Watch the island

Open [Watch now](https://evosim.ai/#watch) or launch [Watch.html](../Watch.html) offline. Each start uses a new seed. Open **Changes** to find the ecology profile, seed and recent close decisions. Follow a wild animal to see when it moves away from a camp or a passing person. Pick a decision to return to the exact hour and open that person's **Memory**. The first visit starts on pause. See [Living worlds](living.md) for seeded links and the optional experiment.

For a repeatable introduction, choose **Guided hunt** or launch [Hunt.html](../Hunt.html). Select **Follow Meiron** to track a hunt and follow the food if someone carries it home. The guided scene pauses at delivery. Close the introduction to watch freely, or reopen it under **? → How to play**. The offline shortcut has its own save slots.

**Caught** and **Escapes** are optional quiz answers. A guess never changes the hunt and costs nothing. Select the face beside a name for details or **Portrait** for a close-up.

In a saved short-year Watch world, open **Resources and wildlife → Risks**. Choose **Follow a hunting party** or **Follow the next camp move**. The clock advances for up to one model year, then slows when a traveller sets out. Watch what reaches home. Select **Real finds** during the trip to compare the scene with [archaeological evidence](field-mobility.md). Older saves keep their original rules.

Open **Changes** beside the clock to compare the starting population and camps with the hour on screen. The button lights up for a new signal or invention. Choose a recorded discovery to revisit it, then use **Latest** to return. **Find the next invention** runs the simulation forward until a new technique appears or 20 model years pass. Pause to stop the search. Running it from the present advances your world.

For a different start, open [Genesis.html](../Genesis.html) and choose **Quick start**. Follow Kina by the river to collect your first sketch.

- **J** opens the illustrated field journal. Choose **Watch now** to follow a live scene at ¼×. Stay close for two seconds during playback at 1× or slower to collect the sketch.
- **Find · up to 7 days** runs the simulation until that scene actually happens or the time limit is reached. Pause to cancel. Searching through recorded history stops at the present. A search from the present advances the world and can affect ongoing challenges.
- Select a collected sketch to return to its first observed hour with the same subject in view, paused at ¼×. **Latest** goes back to the present. Bookmarks are saved with the world, separate from the model and its random streams. A manual save in the past excludes later sketches.
- The close-up map on larger screens shows occupied camps, camera position and direction. Click or drag it to leave a subject and pan. Use **Shift+H** for a clear view with manual camera control.

### Watch a live documentary

Choose **Cinema** when you open **Watch now**, press **H** in the world, or launch [Cinema.html](../Cinema.html) offline. Try following the boar hunt. If someone else takes the meat, the camera follows the carrier home. The captions name both people at the handoff.

![Cinema follows Meiron and a wild boar in Watch now](screenshots/cinema.jpg)

The simulation keeps running. The camera slows down for a chase and moves on to another story when the action ends. In **Play as Nature**, the film waits for you at each weather decision.

**Follow one day.** Choose **Follow in cinema** on a person's profile or tap **Pin** beside the name in the film. Try pinning a hunter before a handoff. The camera stays with that hunter even if someone else takes the meat. It changes angle automatically. The ring marks 24 hours of simulation time from the moment you pin, then the film keeps rolling. The camera resumes choosing stories when the subject is gone or you unpin.

- **P** toggles the pin. **→** changes the angle while pinned and switches scenes otherwise. Both work while paused.
- Press **Space** to pause or resume.
- Tap the picture or move the pointer to bring the controls back. **CC** toggles the captions.
- Choose **Exit** in the top right or press **H** or **Esc**. You return to your original view at the current time. Your usual speed setting applies again.
- The system setting for reduced motion disables camera sweeps and dissolves.

## Investigate a change in population

Open [Annual.html](../Annual.html) in a fresh session. Pause, return to the island view and choose **Time → +3 mo**. Select a camp with a population loss, then choose **Camp history → Largest drop**. The archived Heron example below shows two deaths in one day. Select a person or camp in an incident to follow that thread. Related events indicate a shared participant or a nearby event at the same camp. They do not establish causation.

- The number beside each camp's population is the net change over the last calendar month. The top strip opens population, camps, wildlife, stores and food deficit. Deficit measures the energy needed to satisfy current hunger across all living people, even when the camp has food in storage.
- Select a recent event or **Watch event** to replay the previous two simulated hours at 1×. The replay pauses at the event. Use its caption to return to the investigation, or **Latest** (End) to return to the latest simulated hour.
- Use **[** and **]** to jump by one month. **Time** also offers three-month and one-year jumps. Beyond recorded time the simulation runs every step at full speed until it reaches the target. Pause interrupts the run.
- At 100× or faster and during calendar fast-forward, the display holds steady daylight and still water. Weather, darkness and all biological effects continue in the model.
- Drag with the left mouse button to pan and detach the camera. Right-drag or Shift-drag to rotate and tilt. Automatic turning only operates at close range at 1× or slower.

Demographic events are reconstructed from people and movements. Saves keep up to 1,200 additional recent reports when storage permits. Older saves can lack reports and measurements of camp stores from the day before a death.

![The history of Heron showing the two losses on day 92 behind the drop from 11 residents to 9](screenshots/heron.jpg)

## Families and food

[Source register](references.md) · [Three-generation trials](founders/index.html) · [Household nutrition and mobility trials](households/README.md)

The public **Sources** page on both sites reads [the same register](sources.json). Add a Markdown link in the relevant research note for every external study, dataset or reference used. State which measurement or decision it supports and identify assumptions separately. Run `python3 tools/sources.py` from this directory. You can enrich an entry in the JSON file with a reviewed title, first author, year or DOI and rerun the tool. Commit both generated files. The check `python3 tools/sources.py --check` runs offline and fails on uncatalogued changes. Link counts include multiple access points for some papers.

New worlds can opt into household experiments under **Rules** or **Household nutrition**. Choose **Nursing and camp visits** to test a closed island, **Camp visits and outside arrivals** for limited migration, or **Shared childcare** for [wet nursing, supervision and skill sharing](households/care.md). New standard worlds start with **Three generations**. Use **Parents and children** for a matched census with unrelated elders. Legacy saves and scripted demos keep their existing rules.

Open [**Family tree**](founders/world-tree.jpg) from the island population, a camp or a person's **Kinship** tab. Press **G** to open it for the current subject. The simulation holds its current time and camera until you close the tree. Switch between Person, Camp and World, search by name or #ID, drag to pan and pinch or scroll to zoom. Select a person and choose **Open profile** to follow them. The world groups people by current or last camp, with dashed links between camps. A camp also includes emigrants born there and immediate relatives from other camps. A dagger marks someone who died. Family records come from the current point in the timeline.

## Predators and prey

[Explore the island](../Genesis.html) · [Wolf territories and prey](wildlands/index.html) · [Research and reproducible runs](wildlands/README.md)

The **Three generations** preset includes the wolf territories and prey model. In **Food & packs**, follow a wolf hunting alone or a young animal dispersing. Search circles respond to encounters. The dashboard tracks edible kilograms by season, pack reunions and first births in recolonised areas. The previous rules remain available and saved worlds retain their original settings.

[Watch a herd alarm in 3D](../Genesis.html) · [Herds and wolves](herds/index.html) · [Methods, data and papers](herds/README.md)

The earlier experiment used **Herds and wolves**. Choose **Quick start → Food & packs → Follow a herd alarm** to follow a real escape. The seasonal counts compare red deer groups in warm and cold months. Select **Foraging routes** in the wizard to use the previous ecology. Existing saves keep their original rules.

[Follow foraging routes in 3D](../Genesis.html) · [Can they reach the food?](access/index.html) · [Methods, data and papers](access/README.md)

The earlier experiment used **Foraging routes**. Look under **Food & packs** for daily wolf travel, attack success and return visits to remembered food patches. In nine paired histories, wolves travelled farther and the prey population fell faster. More people survived to year ten on seven islands. See the report for the costs and the limits of these comparisons.

[Explore Connected camps in 3D](../Genesis.html) · [How small is too small?](networks/index.html) · [Methods, data and sources](networks/README.md)

The earlier experiment used **Connected camps**. Follow Shamar spearfishing in Quick start, then open **Food & packs → Follow the next visitor** to watch someone travel between camps. Each trip uses supplies. A visitor can return, stay or fail to make contact. **Wooded valleys** adds productive herbivore habitat and movement towards visible forage.

The study compares 81 island histories and 3,600 annual population projections. After ten years, 174 of 409 births in Connected camps had parents born in different camps. Median population fell from 72 to 62. Wolves still disappeared even on islands without people.

[Follow a camp in 3D](../Seasons.html) · [Beyond the first winter](seasons/index.html) · [Methods, evidence and paired comparisons](seasons/README.md)

The previous study used **Seasonal camps** with 365 days per year. Open **Food & packs → Follow the next camp move** to watch the group leave. Rings mark food caches and dashed lines trace recent moves. That study compares 63 histories. People survived ten years on all nine islands. At year 100 the only island followed that far had one family left.

![Flint leaves camp on day 99](seasons/first-move.jpg)

[Watch the pack in 3D](../Annual.html) · [The first winter](annual/index.html) · [365-day methods, data and controls](annual/README.md)

The earlier calendar study uses **Foragers · 365 days**. In **Food & packs**, inspect tracks, group hunts, carcass deliveries, spoilage, drying and wolf families. The first 63 runs cover 975 island-years. All nine islands with the full rules lost their people in the first winter. The historical examples below keep their earlier time scales.

[Follow the field model in 3D](../Fieldwork.html) · [Where did the meat go?](field-data/index.html) · [Field studies, calibration and replication](field-data/README.md)

[Follow the wolf hunt in 3D](../Calories.html) · [The last hearth — 5,000 years](calories/index.html) · [Calorie model, controls and data](calories/README.md)

[Watch a wolf chase an Alpine ibex](../Chase.html) · [Follow a deer herd in 3D](../Wildlife.html) · [Where did the wolves go?](food-web.html) · [Food web methods](food-web.md)

[Watch the first signal and invention](../Discoveries.html) · [A century of living knowledge](living-knowledge.html) · [Historical counts](communities.html) · [Methods](communities.md)

[Start a Fate game](../Fate.html) · [Play Race to dusk](../Play.html) · [Run a paired study](../Research.html) · [Study notes and data](paired-research.md) · [Watch the hunt and delivery](first-hunt.mp4)

Who will bring home the most food by dusk? Follow one of six camps, cheer for someone by name and see which choices matter. Long histories and experiments are available separately.

![Picking a player in the opening match](race.jpg)

## From forest to hearth

Open **Fieldwork.html** to follow a pack chasing a wild boar on the seventh day. Open **Food & packs** and scroll below the territory map for cumulative expenditure, intake and forest production. This archived experiment uses **Foragers · Field data**. This version draws on modern field studies. The [interactive notebook](field-data/index.html) compares the model with observations, earlier runs and islands without humans. The reference series spans nine seeds to year 200 and seed 731 to year 500. The model still loses its human populations.

## Where did the food go?

Open **Calories.html** to follow a wolf chase on island 731 on the ninth morning. This shortcut has independent local saves. Open **Food & packs** or the paw menu for the island diet, then select a camp for its actual meals and recent food returns per hour of work. The map shows fading scent marks, current pack locations and camps. Select a pack to follow it. Click a person to see the current food deficit and last hour’s energy expenditure. Rewind to compare the changes.

The [annual record](calories/index.html) follows the entire island for 5,000 model years. The last person died in year 172. Explore the final 24 hours of hunger cases, select a discovery or compare nine islands under different plant yields. The [methods](calories/README.md) explain why this version still needs calibration.

## Follow the herd

Wildlife now tends to avoid occupied camps. Watch where a hunt begins and how long each load takes to get home. The [camp distance trials](ecology.md#how-close-does-game-come-to-camp) compare both models and explain the assumptions.

Open **Wildlife.html** for an experimental world with its own local save, or choose **World setup → Launch → Foragers · Food web**. Start in the spring migration, select **Wolf chase** to follow a pack and click the prey label to switch sides. In **Ecosystem → Wildlife**, either scene button can advance the simulation by up to a year if the action is missing. **Resources** shows what reached camp and who scavenged another hunter’s kill. The experiment retains inventions and the regular replay controls. The original modes keep their existing rules.

## Watch an idea spread

Open **Discoveries.html** next to Genesis.html. It has its own local save. In an existing island with inventions, choose **Ideas** to inspect the most recent milestone. **Next event** advances the actual simulation and stops the camera at the next event. Use **←** for a previous moment and **Latest** to return. You can stop early. Each search covers at most 20 model years. An older save without invention rules keeps its history. Its offline shortcut opens a separate demonstration.

<img src="first-word.jpg" alt="Tasha and the first sound in Reed" width="270"> <img src="first-idea.jpg" alt="Erai twists bark into cord" width="270">

The pictures show the archived run. In a new run on island 6648, Tar tries “to” for prey in Flint. Veya learns it from Dala, then Tar recognises Erma’s signal. Four people now know it. Sonar discovers how to bank embers in Cedar. Later, Oya makes cord in Flint. It raises carrying capacity from five branches to six, but she finds only one on her first trip.

The [100-year record](living-knowledge.html) follows the archived opening island and seed 1146. Tasha's form disappeared from the annual greeting counts by year three. At year 100, 132 people in ten camps on her island could make cord. Elsewhere, Tanar was the last practitioner of a bound spear point. Compare years 92 and 93.

Each person can learn one form for each of six contexts. People coin sounds from syllables, imitate, recognise and sometimes replace them. The current model gives recognition a social effect. It has no grammar, spoken audio or evidence about prehistoric pronunciation. Interaction happens before the next hourly action, so the activity under a name may already be different. See [who still knows a technique](living-knowledge.html) and [compare work and survival over a century](work-century.html).

## Test a historical claim

[Three community studies](communities.html) compare published counts against 120 simulated histories. Check the starting ages and the effect of finite coastal harvest. The model misses the decline in Greenland and the loss of nearly all founding men on Pitcairn. [Sources and limitations](communities.md).

[Explore 5,000 years](foragers/index.html) · [Compare random inheritance](foragers/drift.html) · [Six and 26 traits](settlements/README.md). These long histories focus on demography and inheritance. Inventions are disabled in those runs.

## Population persistence

[Compare the 36 island histories](persistence/index.html) · [Study design, cohorts and reproducible runs](persistence/README.md)

Compare a real encounter later in the day, a change in energy per plant load, their combination, a learned digging technique and shared feeding. The tests use optional research rules. Ordinary games retain the alliance model.

## Alliances and refuge

[Compare 18 population histories](refuge/index.html) · [Study design, outcomes and reproduction](refuge/README.md)

Open **Encounters → Alliances** to see temporary guests, hunting parties, reports and camp mergers in new calorie-enabled worlds. Select a guest to follow the journey. Older saves continue with their original rules.

## Collision inspection

Press **C** or use **Field guide → Camera → Collision boxes**. Green outlines show people, blue outlines show wildlife and amber outlines show solid obstacles. A red outline indicates a body for which no clear spawn was found. Press C again to hide the overlay.

The 3D view checks moving ground footprints between frames against other walkers, trees, rocks, shrubs, wood piles, carcasses, mineral outcrops, hearths, racks and shelters. A resident can enter their assigned shelter during the doorway animation. The solver uses approximate boxes for whole bodies and solid props. Hands, tools, foliage, grass, particles and decorative fish are outside the contact model. The projected box heights help inspect the scene. The separation test runs on the ground plane. Seeking or jumping over hours rebuilds placement. Camera tracking and picking use the resolved poses. This local movement layer leaves hourly decisions, harvests and saved histories unchanged.

## Food between camps

[Follow requests and compare island histories](exchange/index.html) · [Calibration, scientific sources and limits](exchange/README.md)

In a new calorie-enabled world, open **Encounters** in the island chronicle. **Food between camps** shows who is on the road, how much food has arrived and which requests failed. Select a traveler to follow the trip. A camp can offer firewood, receive help, refuse or protect its own reserves. Favorable exchanges can make a raid less likely. The earlier survival study below uses the previous rules.

## Island survival

[Compare the same islands under both rule sets](survival/index.html) · [Study design, results and limitations](survival/README.md)

New worlds with calorie accounting share meals at the hearth, preserve food and let people build a limited energy reserve from surplus meals. Small groups can walk to a known host camp. Inspect **Body energy reserve** in a person's vitals and **Shared at the hearth** in the food panel. Existing saves keep their rules.

## Optional magic

**Magic** starts on in the new world wizard. Switch it off on the first screen for a historical comparison. Quick start, Random and the launch screen respect the switch. New background runs offer the same choice for both sides of a bot match. Restore and rewind keep the world's original rules. The research runner, field lessons and fixed race use their existing rules. The low-level simulation API stays historical unless you pass `{ magic: true }` to `create`.

Open the paw menu, choose **Explore crystals**, then **Watch the next pulse**. This advances the current world for up to seven days. The observer follows whoever actually triggers the next pulse and slows the clock. Select a numbered deposit to see its remaining stock, last user and people who know that technique. Select a glowing outcrop directly in the 3D view to return to its record.

These are fictional material properties. An outcrop starts with 2,400 shards and half a charge. An activation consumes a shard and 36% of full capacity. Daylight from 07:00 through 17:00 adds 2.4 percentage points per hour, or 0.5 in rain. Exhausted rock stays exhausted. Each trial costs seven energy points. Testing with water also increases thirst. Experimenters remember which stimuli failed. Rain hinders friction and helps water release heat. Poor control of a highly charged spark or heat deposit can cause a burn, drain charge and slow the experimenter for eight hours. A successful discharge does not guarantee learning.

### Schools and mediators

Open a deposit to see its active schools, teachers and pupils. A specialist needs two local pupils who have each successfully repeated the same method. An adult teacher with the most practicing pupils can become the camp mediator. Trust and distance determine whether an intervention helps. A child can succeed a parent only by earning support independently. The family view highlights three or more consecutive generations of specialists in one effect.

### Inherited sensitivity

Open a person's **Vitals** to see inherited sensitivity, teachers and successful repeats. **Traits** shows the two inherited values for each effect. The pale mark on each bar is the activation threshold. These fictional scores are separate from the 26 historical traits and draw from an independent random stream.

- A founder gets two independent values from 0 to 100 for each effect. A child gets one randomly selected copy from each parent. Each transmitted value can mutate by 1–12 points, with the simulation's mutation rate (default 0.2% per copy). Neither methods nor practice pass to newborns.
- A mean below 55 makes activation impossible for that effect, even after a lesson. At or above the threshold, the correct stimulus can still fail. Control depends on sensitivity, dexterity, weather and practice.
- Experimentation and instruction start at age 12. A teacher needs two successful repetitions after learning. Teaching requires an encounter and is less likely between camps. Losing the last practiced teacher ends instruction until someone develops the skill again.
- Eight successful repeats of the same technique mark a specialist. Experienced users range farther to reach a suitable deposit and handle it more reliably. Known heat techniques are reserved for winter evenings and nights.
- Earlier magic saves keep their knowledge and resume at the loaded hour with deterministic sensitivities. That hour becomes the earliest rewind point. Historical worlds keep their existing replay.

Run `node experiments/affinity.mjs temperate 6648` or `node experiments/affinity.mjs subarctic 6648` to trace a full year of learning and check inheritance and resource accounting. The thresholds are game settings. [See the two first-year runs](affinity.md).

| Stimulus | Effect in this model |
| --- | --- |
| Impact | An ember lasts eight hours. Bringing it back adds five units of fire time. A cold hearth still requires wood. |
| Friction | The carrier can see as far at night as during the day for nine hours. |
| Water | The carrier avoids the winter cold penalty for twelve hours. |

Mineral stock and skills belong to the simulation. They never add currency to the player's Fate balance.

## Fate crystals

Open [Fate.html](../Fate.html) alongside Genesis.html to play a local Challenge with inventions. The shortcut keeps its own save slots in your browser. In the temporary guest trial on the game site, leaving or reloading resets progress. The opening hunt is a good time to tap **☆** and give someone a name. Naming adds them to **Population → My people**. You can also mark a favourite on a person's card without changing the name. The camera stays with a person you name while watching. Their card keeps up to twelve recent life events. Select one to rewind. Earlier records keep the name at the time. Saving while following a living favourite also saves who the camera follows. The diary includes crystal rewards, injuries and first aid.

<img src="earned.jpg" alt="Kai earns a crystal on a successful hunt" width="270"> <img src="danger.jpg" alt="The clock stops after a boar injures Kai" width="270">

[Who hunts?](work.md) · [Archaeology and field studies](hunting-research.md). See how strength, prior training and infant care influence work across 18 islands. The numbers are model outcomes. No census from 75,000 years ago tells us these shares.

The game starts with ten crystals and holds up to twenty. Tap **◆** for the goals and balance. **Earn crystals** shows when each completed goal becomes available again. Select one of the six most recent rewards to follow the person from one hour before they earned it. Each row pays at most once per period across all favourites. Only the space left in the pouch is filled. A new period opens another opportunity. Waiting alone earns nothing.

| Event for a favourite | Income | Period |
| --- | ---: | --- |
| Join a successful hunt | 1 | Quarter of a year |
| Bring food that enters camp stores | 1 | Quarter of a year |
| Teach an invention to another person | 2 | One year |
| Live to see a child turn 15 | 2 | One year |

Teaching requires the inventions rules. A paid lesson does not count as passing on an invention. These are game objectives, separate from the demographic model.

During forward play the clock stops when a favourite enters danger or dies. The choice is yours. Leaving the decision open costs nothing. Death is final. A sudden death can happen before help is possible.

| Cost | Decision | Consequence |
| ---: | --- | --- |
| 1 | Environmental trade-off | Change the island's rates for a year. |
| 2 | Lesson in spear use or gathering | A more skilled adult in the same camp can teach someone aged six or older once per skill. Gain up to 15 points within the teacher's skill level. |
| 3 | First aid | Once per life, treat injury, fever or acute need, with health restored to at least 65%. |
| 4 | Volcanic ashfall | Once per camp, put out the fire and spoil half the stored food. Lose half the available fruit within nine cells, including patches shared with neighbours. |

Ashfall is a scenario effect with falling ash for twelve hours. There is no lava or terrain deformation. The challenge has no preassigned enemies. Crystal income and spending share one local history. Replaying a good hunt, renaming a person or loading an earlier save cannot earn the same reward again. Run `node tests/fate.mjs` to check the mobile story, emergency pause, spending and reload.

## Race to dusk

Open **Play.html** beside Genesis.html or choose **Race to dusk** in the setup screen or activity list. Pick a camp. Your opponent takes the other one. Each portion of food added to the camp's stores earns one point. Choose someone at 08:00, 12:00 and 16:00. Their deliveries score double until the end of the round. Both sides can choose triple once per match. A delivery at exactly 12:00, 16:00 or 20:00 belongs to the round that just ended.

Look at what the candidates are doing and how far they are from home in a straight line. The one who lands the spear may leave the carrying to someone else. Tap a score to switch cameras. The rival picks by load, distance and current activity. Neither side gives orders. The match has its own island and leaves your saved world untouched.

The higher score at 20:00 wins. The two sides can tie. Open any round on the results screen for a list of deliveries, points and bonuses. Pick a delivery to watch it again. **New match** draws from 27 islands without replacement until the list is exhausted. The opening pairing uses seed 12173. In the last round, see how far Mali has to carry her fish and how far the two meat carriers still have to walk. We tested the possible choices for each side in advance to find games where a final decision can swing the result. Earlier mistakes can still cost you the match. The bot uses only the situation on screen. The streak lasts until you lose, draw or leave.

## How we design a new activity

Start with the view a player gets on a phone. Make it possible to spot a goal, follow a named person, see the work up close and recognize success or failure in the world. Check the hands, tools, load, destination and camera through a whole attempt. Give the player a reason to care about the outcome. Keep evidence one tap away and the long-term charts optional. The simulation decides what happens. The camera, score and replay must leave that history intact.

Run `node --test tests/race.test.mjs` to check the score against the stores and the untouched simulation. Run `node tests/race.mjs` with Chrome to play a match and check replay, mobile controls and camera restoration.

[Open the offline build](../Genesis.html) · [Faces and evidence](art.md) · [Settlement history](settlements/index.html) · [Inheritance and growth](inheritance.md) · [Field trials and EvoSim review](evosim.md) · [Wildlife and encounters](ecology.md) · [Can we compress three days?](hunger-risk.md) · [Regional model](history.md) · [Research review](literature.md) · [Island studies](islands.md)

## Watch a story

Choose **Quick start** or open the [live viewer](https://evosim.ai/#watch). The opening camera looks for someone already at work. In the default Quick start, look for Kina spearfishing. During a hunt you can predict the outcome. It has no effect on the hunt. The result comes from a participant's memory. If the hunter changes prey or abandons the hunt, the prediction ends without a score.

![A group hunting a wild boar](watch.jpg)

Follow the same animal from the stalk to the hearth. The camera can switch from a hunter to the person who actually cut a load from that carcass. **Stay with** pins the current person. In the original Watch example, Yaram carries seven portions to Heron. The calorie scenario can have a different outcome. In Fate you can mark Meiron with a star to find out what happens on his next day. A failed strike, an interrupted task or an empty carcass can end a story early. Selecting **Hunting**, **Deliveries**, **At work** or **Shelters** follows someone doing that activity now at 1×. The counts come from the current world.

![Yaram taking meat to Heron](carry.jpg)

![The delivery beside the fire](unload.jpg)

Residents heading home stay upright until they arrive. Inside a camp, the renderer expands shared destinations into individual sleeping mats, a fire circle and a supply rack. The shelter layout and hand gestures illustrate work between hourly decisions. Sleep on a long expedition can still happen on the trail. The number of shelters is a visual approximation. The model does not yet charge construction materials or track an inventory for each shelter. Delivered quantities can exceed free storage space. Surplus is discarded.

Choose **Portrait** beside a person's name. Turn their face to compare its profile with the [fossil evidence](art.md). The card explains which details are speculative. Close it to return to the same action.

Tap **Real finds** to freeze the scene and see archaeological evidence with a source. The people and events on this island are fictional. Swipe up or left on the question or use the next button beside the name to switch people. Tap a name for details. Closing a panel keeps the camera in place. Use the island icon to see all camps. A restored local save stays paused until you choose **Resume** or **Watch a person**.

The viewer can switch between English, Russian, Simplified Chinese and Korean without changing the world. The website language applies to new views. Its embedded copy stays separate from a running server simulation.

## Observe change over generations

Press **E** or open **Population → Evolution**. **Quick start**, the manual wizard on a fresh install and **Random** use **Three generations**. The Watch, Fate, Race, Ideas and earlier research examples retain their original rules. An existing save keeps its original rules. To switch, open World setup and select a rule set on the Launch page.

- **Foragers · Wolf packs** adds joint hunts, dispersal and competition at carcasses. Open **Ecosystem → Resources** to see who took the meat. [Compare nine paired islands](competition.html) or [read the study notes and limitations](wolves.md).
- **Inheritance** plots any of the 26 inherited scores. **Watch for a new mutation** runs until the next such birth or 20 years. Follow a changed copy through living carriers, or go back to the birth. One unusual family can shift the mean of a whole camp.
- **Evidence** compares survival to ages 15 and 45 and the ages of parents at birth with published observations. The denominator excludes founders and anyone whose birth is too recent. [Read the calibration results and limitations](calibration.md).
- **Inventions** is active in new default islands. Choose **Foragers · Demography** to turn it off. People try new uses for materials, spend fuel and energy, fail, learn by contact and sometimes lose techniques. Follow a first discovery or a teaching event. The eight possible techniques, their effects and their discovery rates are assumptions.

![A birth with a changed copy and the population history](inheritance.jpg)

## Set up a world

![World setup with a terrain preview and six camps](wizard.jpg)

The setup wizard opens on the first visit. Use **Quick start** for the displayed configuration or **Choose camps → Review** to customize it. Open the mountain button or **World snapshots → New world wizard** later. The current simulation stops while you edit. Cancelling leaves it unchanged. Starting replaces the autosave, so keep important worlds in manual slots.

In **World snapshots** you can repeat a custom setup with the same seed or draw another seed while keeping your terrain, starting groups and rules in the sandbox. At the last human death the clock stops. You can inspect the cause, rewind one day and follow that person, or continue watching the wildlife.

**Random** immediately launches a river location with two to six groups of 10–15 people, Homo sapiens and Neanderthals (plus Denisovans from three groups onward) and a random resource level. Reopen setup to edit that exact start. **Return to previous world** restores the world from just before the most recent random launch while the page remains open.

**Earth** opens a rotating globe. Center the view, choose the width and use **View terrain**. In **Camps**, select a group and tap the map, or type the desired coordinates and press **Place**. The map uses modern coastlines, major waterways and approximate elevation. Read [Earth data and model limits](earth.md) before interpreting the results.

![Choosing a region on Earth](earth.jpg)

1. **Island** offers Three rivers, High range and Deep inlets. The preview samples the terrain used for 3D rendering and travel. All three profiles retain the same six riverbank starting locations. The seed affects the inhabitants, resources and events. It does not redraw the coastline.
2. **Latitude** selects an illustrative tropical, temperate or subarctic seasonal cycle. Each controls rainfall, water demand, plant growth, spoilage, cold exposure and winter food demand. These are presets, with approximate latitude labels. Day length and the species roster remain fixed. A tropical scenario with northern animals is an ecological experiment.
3. **Resource abundance** scales plant patch and deadwood counts, initial wildlife and fish stocks and the rate at which drinking water refills. Stocks remain finite and subject to capacity limits. Starting camp provisions still scale with residents.
4. **Camps** allows one to six starting groups of 4–30 people each. Type a hometown in **Camp name** or leave the field blank for the suggested name. Select the numbered button to position the camp. Choose Homo sapiens, Neanderthals or Denisovans independently. The default experiment uses three Homo sapiens and three Neanderthal camps of 12 people each. Animal resources and residents can differ across configurations because setup also uses the seeded random stream.
5. **Launch** sets the seed, play mode and rules. Pick Foragers · Field data with seed 731 for the 500-year experiment or Foragers · Calories for the earlier 5,000-year run. Standard island reproduces the older baseline. For a paired comparison pick Matched weather and run Control and Field trial with the same seed, starting camps and landscape. The [experiment notes](evosim.md) explain the costs and observed results.

## One island, two ways to decide

[Research.html](../Research.html) opens a [five-pair example](paired-research.md) on its first visit. Does slower food spoilage offset a reduction in spring water? Try the combined change, each component on its own and an unchanged control. The shortcut keeps its own saves.

**Sandbox** is the default, including Quick start and Random. Pause at any completed hour and press **B** or **A/B**. Choose a change and a comparison period from one day to five model years. **A** continues unchanged. **B** tries one condition for the first year. Both copies start from the same random state. Select **Repeat the control** to check that identical branches match. Choose matched weather at launch to keep weather on a separate random stream shared by both branches.

Choose one, five or ten pairs. Extra pairs vary future random draws at the same fork. Inspect a pair by selecting its number below the graph. The median and range summarize within-pair differences. CSV contains all sampled measurements. JSON also includes the full starting world for replication, including names and locations.

![Five paired observations of severe hunger over one model year](comparison.jpg)

In pair 1, choose **Keep A** or **Keep B** to continue at the end of the interval. This replaces any later history beyond the fork. You can still rewind through the fork. **Return to fork**, stopping midway and Escape all preserve the complete original timeline, including any previously observed future. Each pair is a single observation. Try another seed before drawing conclusions.

**Challenge** is available under **Launch → Play mode**. Each new game starts with ten crystals. Press **B** or the crystal counter at the latest hour to see the current stocks and three possible trade-offs. Declining costs nothing. An environmental choice costs one crystal immediately. Observe the consequences by playing on. There is no preview, reroll or refund. At zero crystals the world keeps running.

![A challenge decision before its consequences are known](challenge.jpg)

Each environmental choice changes rates for the next model year across the island. A new condition replaces the previous one. These trade-offs are game rules. They represent hypothetical changes in environmental conditions, with no claim that prehistoric people could control those rates. The decision history lives in this browser, shared by all saves of the same game. Loading an older snapshot replays committed decisions at their original hours. Rewinding is free. The local prototype assumes one active tab and trusted storage. It has no purchases or server-side competitive enforcement.

## Follow a family

Open **Field lab** from setup or Population, or press **L** in the world. Predict what happens when someone moves, follow the family, and compare the evidence with [DNA from Denisova Cave](calibration.md#comparisons-and-limits). The lesson uses a separate world with a deliberately selected seed. The simulation produces the events. Predictions only change the notebook. Use **Return to my world** to resume your previous timeline, paused.

![Two parents and their child's family tree in the investigation](lab2.jpg)

A camp is a community. Family shares give each parent half the weight, regardless of migration. They describe a simplified pedigree, separate from the inherited trait scores. The three groups together on one island are an experiment. We use the common founder distributions for Denisovans and assign no special abilities based on ancestry. The separate regional model and the five-millennium comparison still use two populations.

## Recognizing people

![Following a hunting party](hunting.jpg)

A person's build follows their simulated height and mass. Nearby people use an articulated skeleton, individual facial shapes and hair that changes with age. The model uses a few population-level shape cues from fossils. Hair, colouring and clothing vary independently of ancestry. The observer simplifies distant figures and cuts away objects that obscure a close-up. Shelters and garments are illustrative.

## First observation

Open **Genesis.html** directly in a WebGL 2 browser. No installation, account, API key or internet connection is needed. The world runs while the tab is active.

1. Choose any camp banner. **Flint**, **Pine** and **Reed** start with Homo sapiens. **Cedar**, **Lake** and **Heron** start with Neanderthals. Select a person from the list to follow them. Open **Vitals** for height, mass, food demand and hunting strength. Check **Traits** for inherited scores and new mutations. **Kinship** shows parents, children and changes of camp. **Memory** shows up to three candidates from the last scored decision.
2. Run at **25×** to follow a day or **1000×** to explore generations. Press **Space** to pause and **→** to advance one hour. The fastest rates depend on the machine. At **1×** an hour lasts three seconds. A full year has 365 days. The earlier presets have 48 days in four equal seasons.
3. Return with **Esc**. Select a camp and open **Culture** to compare signals and techniques. The book opens the chronicle. **Milestones** preserves first occurrences by group even after recent events roll off.
4. In Sandbox, save a snapshot, observe an outcome, then branch from the same snapshot. **Load** preserves the random sequence. **Branch** changes future random draws while retaining the past. Manual snapshots stay in their slots. The active world replaces the autosave.
5. Use the paw button to follow a wild animal and check stock levels, hunting attempts, injuries and spoilage. Open **Chronicle → Encounters** to pause automatically when one group attacks a member of the other. Enable **Pause on predator pursuit** to follow a targeted person. See [the observation guide](ecology.md).
6. To change the name of an occupied camp during a run, select its banner and use **Rename camp** at the latest hour. The simulation pauses while the dialog is open. The new name appears on the map and in future records. Rewinding to an earlier hour restores the previous name. No other decisions change.
7. Open **Population → Settlement history** to see a group leave its camp or a visitor join a new one. Use the rewind button to review the previous hour. Each new camp has its own name, members, fire and stockpile.
8. Choose **Population → Regional history** or the layers button to compare 5,000 years of migration scenarios. The regional panel has a separate time scale and population. It does not change the local world.

Scroll or pinch to zoom. Drag to pan. Double-click terrain to approach it. Right-drag or Shift-drag to orbit. While following a person, ordinary dragging also orbits. The compass resets north.

### Time zoom and observation

Press **T** or the **Time** button at the left of the timeline. Drag the dial or use the wheel over it. The six stops range from **Real time** to a target of **5 years per second**. Each label is the model time requested per wall-clock second. **Actual** shows the measured rate. Large populations slow the simulation. The engine still processes every hour, including at the fastest setting.

![A population trace above the live controls](time-zoom.jpg)

- **Real time** aims for one model second per real second while the tab is visible. The calendar displays seconds. **1×** on the original transport advances one hour in three seconds.
- **Hunt**, **Firewood** and **Delivery** locate an active task or run forward until one occurs, up to one simulated year. A match follows the worker in real time. **Pause** cancels the search. Use **Watch in real time** in a person's Vitals to follow anyone. **Show activities on the map** adds clickable labels for a subset of visible tasks with space for a label.
- Vitals shows the worker's cargo, hours of effort, prey or work site and shortest route length to the hearth in grid steps. Wood comes from dead branches. Gestures are illustrative. Decisions, injuries, catches, changes of ownership and stock accounting remain hourly. At the slowest speeds a copy of the world advances one hour to interpolate visible movement on clear paths. Other paths may change discretely. This preview consumes no random draws in the active world.
- **Scan** plays a population preview from existing birth and death records with the world paused. The overview runs at up to five recorded years per second. Gold ticks mark new camps. Drag the graph and choose **Year** or **Day** to narrow the window around the selected time. **Open hour** reconstructs the exact state and pauses at that hour. **Latest** goes back to the frontier. The graph can move much faster than the 3D world.

![Following a worker as she carries water back to the hearth](delivery.jpg)

### Rewind and replay

After a fast run, open **Chronicle** and press the clock beside a dated event. The simulation pauses one hour before the event and sets playback to 1×. Follow the person involved, examine their memory, then press **→** to see what changed. For a birth, the camera can follow the mother before the child appears.

![Reviewing a clash nine hours behind the latest state](replay.jpg)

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

New islands can rewind to their first hour. A branch begins its own timeline at the fork. This version keeps a separate browser save area for the new terrain and rules. Existing slots are left untouched. Use the earlier build at its original path to access earlier saves. The simulation restores checkpoints and recomputes intervening decisions using the same random sequence. Older checkpoints are thinned to limit memory use. A long jump, especially after reloading the page, can take time. Change the slider or choose **Latest** to interrupt it. The model resolves individual hours. Camera movements and cosmetic animation are independent of replay.

### Local data

The browser stores one autosave and three manual snapshots. IndexedDB holds manual snapshots when available. Autosave uses local storage every 30 seconds during play and on page exit. Browser policies, private mode, storage limits and moving the HTML file can affect availability. Save before closing. JSON export is for analysis. Reloading an exported file in the UI is outside this version.

## What the simulation models

- Six camps of 12 people share a closed island. An explorer can discover a new clearing. Under pressure, a group can move with supplies to a known site near fresh water. Visitors can join other camps after repeated contact. Children keep their ancestry when the family moves. [Review the experiment](settlements/README.md).
- Each person has their own physiology, mood, small episodic memory, bonds, learned skills and observations. A local utility function scores available actions with persistence and seeded variation. Hunger, danger, illness and confidence affect decisions. The groups use the same rules and starting trait distributions.
- Hunting, spearfishing, foraging, shared supplies, care, limited knowledge of food patches, discovery, childbirth, inheritance and death interact with weather and seasons. Food spoils and plant growth stops in winter. Animals move, reproduce and face predation. The scene uses a stylized scale. Camera distance has no effect on the simulation.
- Ten terrestrial species breed through local encounters, seasonal mating, pregnancy and dependent young. Finite resources include harvestable plants, fresh water, trout, fuel and carcasses. See [species references, model limits and results](ecology.md).
- Scouts can offer aid, retreat, fight or raid a known camp. Grievances, hunger, fear, kinship and trust influence decisions. The chronicle separates attacks within groups from attacks between groups.
- The model supplies **situations**, including water, prey and fire. People can invent one- or two-syllable signals in these situations. Nearby listeners can adopt a sound or retain a competing one. Agreement facilitates a joint hunt and can transmit a remembered location. Vocabulary can diverge or disappear. This is a model of conventions with a finite set of meanings, without syntax or full language acquisition.
- Use the reference rules to reproduce the five-millennium comparison.
- One hour is one decision step. Motion is interpolated. The chronicle retains 160 recent events, the population plot up to 240 annual records, and each individual eight recent memories. Family records persist after death.

## Evidence and assumptions

See [evidence behind the starting conditions](../README.md#how-much-of-this-is-history) and [comparisons with field observations](calibration.md). The island uses simplified Late Pleistocene tools. The separate European demographic experiment focuses on **45,000–40,000 years ago**. The two labels identify founder groups on the chosen terrain. No particular archaeological site is reconstructed.

Starting without shared words is an experimental condition. Names, costumes, banners and colored clothing are observer aids. The ecology, compressed calendar, fertility, demographic constraints, learning rates and abstract heritable traits are modeling choices. Settlements occupy fixed clearings, with simplified kinship and local access to stores. New bands can split off and reuse deserted sites. The [26-trait inheritance experiment](inheritance.md) includes illustrative growth curves and mutation rates. Long-term population growth slows according to a programmed density penalty. The age model has a preliminary comparison with recent foragers. The synthetic island has no direct archaeological validation. The historical comparisons use other populations with substantial differences in habitat and technology. Numerical results describe this implementation only.

## Development

The standalone extension contains its own simulation and a procedural Three.js scene. The lightweight entity design adapts Prometheus mood decay and intention selection for an hourly clock. The browser does not initialize Python BaseEntity, a conversational model, paid services or persistent Prometheus memory.

Use Node.js 22.13 or later, npm and Python 3. The browser tests also require Chrome. Run these commands from the repository root.

```sh
npm ci
npm test
npm run build
npm run test:browser
node tests/wildlands-view.mjs
node tests/wildlands-report.mjs
node tests/herd-view.mjs
node tests/herd-report.mjs
node tests/access.mjs
node tests/networks.mjs
node tests/research.mjs
node tests/race.mjs
node tests/fate.mjs
node tests/ideas.mjs
node tests/field-notes.mjs
node tests/welcome.mjs
node tests/cinema.mjs
node experiments/reproduce.mjs docs/storage-study.json | cmp - docs/storage-study.csv
node tests/annual.mjs
node tests/seasons.mjs
node run.mjs 10 731
node run.mjs 5 6648 first-five-years.json specialized
```

Set `CHROME` to the browser executable if Chrome is outside the default macOS path. The browser test uses a disposable profile. The headless runner takes years, seed and an optional output JSON file. It writes one summary per year to standard output. Seed 731 is the default. The optional fourth argument selects `wildlands` (default, wolf territories and prey), `herds` (herds and wolves), `spatial` (foraging routes), `linked` (connected camps), `valley` (wooded valleys), `regional` (seasonal camps), `annual` (previous 365-day model), `calories`, `wildlife`, `extended` (26 traits), `six` (earlier continuous inheritance), `no-mutations` (26 traits with independent assortment only), `control` or `field` (matched climate), `forager` (age model), `culture` (inventions alone), `combined` (age model plus inventions), `packs` (pack experiment) or `specialized` (Fate with the new division of labour). For reproducibility the older command-line modes keep their original work rules. An output file receives a replacement checkpoint every 100 years and at the final year. The fifth argument can point to a compatible checkpoint. When resuming, pass the final target year and append new annual rows after the checkpoint year.

If this repository is installed as `extensions/genesis` in the larger Prometheus checkout, run the following from the Prometheus root to inspect an exported JSON snapshot or a headless output with the optional read-only Python bridge.

```sh
python -B -m extensions.genesis.observer world.json
```

The bridge maps each living person to an in-memory Prometheus MoodState, GoalManager and active Goal, with separate recent memories. The reported priority summarizes physiological urgency at export. Timestamps use an artificial epoch. No bot or product service needs to run.

Three.js is distributed under its [MIT license](../THREE-LICENSE.txt).
