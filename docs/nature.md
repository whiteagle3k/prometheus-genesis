# First rain

**Play as Nature. You have one rainy day. Which night should it start?**

[Play as Nature](https://evosim.ai/#nature) now includes the first rain and five further [weather events](nature-dynamics.md). The Journal saves a compact decision history in this browser when storage is available. You can also start from **Changes** in Watch now. The ordinary research rules are unchanged.

The notes below describe the original offline design experiment. The English prototype uses the regular 3D renderer and hourly decisions. It stops at six moments that you can revisit. A new run starts from the same world.

## Try it before reading the results

From the repository root with Node 22 and dependencies installed, choose a new output file.

```sh
node experiments/first-rain/build.mjs FirstRain.html
```

Open the file locally. At 23:00 Meiron is already carrying fish. The spring at Lake has 33 of its 110 units left. Heron has four units of firewood and 37 food portions. Rain refills springs faster, but wet weather makes fishing and keeping a fire lit harder. Can Heron finish the next two nights with more food than it has now?

Let tonight's rain fall, or delay it by one day. Follow Meiron and then Bani. Revisit an earlier scene and open **Where did the food go?** at the end. You can play through in text mode if WebGL 2 is unavailable. The prototype keeps no personal data or saves.

## A role that fits EvoSim

The player can move an existing weather event within a short window. Only the timing changes. The same weather affects six camps, prey and predators. The game never asks you to pick who gets hurt, survives, learns a skill or brings back dinner.

In a full game I would keep the present hunt as the first story. Offer **Follow this family** after the delivery. Let people try Nature in a separate copy. Give them one optional opportunity per season at most, with no penalty for watching. Let an unattended world continue on the natural path. Keep the existing Fate game separate. Scientific worlds stay untouched by default.

| What the player cares about | What to show | Why come back |
| --- | --- | --- |
| The next meal | Follow a familiar face into a difficult choice. Show water rising and the actual job a person chooses. | Did the catch reach camp before night? |
| The next season | Bookmark the camp and mark the first lean day or first recovery. Return to that moment in one click. | Did the camp keep enough food through winter? |
| The next generation | Trace a real teaching event from the first inventor to a learner. Follow the last known user of a technique. | Did the skill outlive its inventor? |
| The other valley | Link the same storm to a second camp. Show each camp's state when the rain began. | Who benefited from the same weather, and why? |

A concrete reward is a new page in the field journal with the names, a sketch, the actual decision and a playable memory. A failed hunt can be just as revealing. Avoid streaks, wagers and real-time countdowns. The first online version keeps a local bookmark with the decisions needed to replay a story.

### How the second episode evolved

**Smoke over the ridge.** A fire has started naturally near a grazing route. A wet front is already approaching. Let it arrive as forecast or move it a little earlier, with a matching dry interval later. Another possible choice, only in a model that supports it, is a small shift in the timing of an existing wind change. Show the wind direction and damp ground. Follow one herd, a gatherer and one camp's route to water. A shower may help without putting the fire out.

The offline pilot had camp hearths and island-wide daily rain. The released Nature scenario adds a wind shift and a limited fire front with fuel, moisture, slope, burnout and recovery. The [National Park Service guide to wildland fire behavior](https://www.nps.gov/articles/wildland-fire-behavior.htm) describes those interacting controls on fire spread. A calibrated fire model would need additional evidence. Never expose a button to ignite a chosen camp.

## What informed the design

| Reading or lesson | Evidence and limits | Design choice to test |
| --- | --- | --- |
| Sid Meier, [Interesting Decisions](https://www.gdcvault.com/play/1015756/interesting) and the [GDC session report](https://www.gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions) | A designer's account of trade-offs, information, pacing and feedback. | Explain the cost of each choice. Withhold the future. Show one immediate physical result before jumping ahead. |
| MIT OpenCourseWare, [Iterative Design](https://ocw.mit.edu/courses/cms-608-game-design-fall-2010/resources/mitcms_608f10lec02_mp4/) | A method for testing how a rule produces play. | Start with one choice. Keep the rest of the world intact. Observe what a newcomer can explain. |
| Ryan, Rigby and Przybylski, [The Motivational Pull of Video Games](https://selfdeterminationtheory.org/wp-content/uploads/2020/10/2006_RyanRigbyPrzybylski_MandE.pdf) | Perceived autonomy and competence were linked to enjoyment. Social connection mattered in the multiplayer survey. | Give people ownership of a small choice and the tools to understand it. Attachment to a simulated family is a separate hypothesis. |
| Kao and colleagues, [How does Juicy Game Feedback Motivate?](https://hcirxiv.org/2024.chi.757/) | In an action RPG experiment, curiosity predicted voluntary playtime. Amplifying visual feedback did not reliably help. | Leave one question open at each step. Let the player see the water gauge rise, then choose to follow a person. |
| Andersen and colleagues, [The Impact of Tutorials on Games of Varying Complexity](https://grail.cs.washington.edu/wp-content/uploads/2015/08/andersen2012tio.pdf) | The benefits of instruction varied across three games. Contextual guidance helped most in the complex game. | Explain the weather when the front arrives. Put the food ledger behind a question at the end. |
| Habgood and Ainsworth, [Motivating Children to Learn Effectively](https://tca2.education.illinois.edu/docs/librariesprovider23/default-document-library/j-of-the-learning-sc-2011-habgood.pdf) | Embedding arithmetic in play helped in a specific educational game with children aged 7 to 11. The free-choice trial was small. | Put ecology inside the decision itself. Ask what the player noticed after playing. Test separately with teenagers. |
| Ascarza, Netzer and Runge, [Personalized game design for improved user retention and monetization in freemium games](https://www.columbia.edu/~on2110/Papers/Personalized_games.pdf) | A randomized trial in one mobile game found that easier progression increased engagement and retention. Its game and business model differ substantially from EvoSim. | Make the first complete story easy to reach. Keep the island's survival difficulty identical across interface tests. |

## Did timing matter in the model?

The [paired runner](../experiments/first-rain.mjs) uses the [same experiment](../experiments/first-rain/weather.js) as the prototype. Reproduce the featured world and the batch separately.

```sh
node experiments/first-rain.mjs
node experiments/first-rain.mjs --sample
node --test tests/first-rain.test.mjs
node tests/first-rain.mjs FirstRain.html
```

We used the Watch now preset from release 19c915a, including inventions, the optional mineral rules, the 48-day year and the old food units. These are portions in a game scenario. They do not measure calories or historical human behaviour.

In each world we took the first adjacent wet and dry days, in that order, entirely within the first spring. At 23:00 before the pair, copy the world. The control keeps the natural weather. The other branch exchanges only the order of the next two independent climate draws. Both use the same hourly simulation and finish with the same climate generator state. The number of rainy days is conserved. Runoff, available water and food are free to differ. Later choices can consume different random numbers. The game explains direct effects separately from events observed afterwards.

### Spoilers for world 6648

| From day 10 at 23:00 | Rain tonight | Delay one day |
| --- | ---: | ---: |
| Lake spring at the first midnight | 96 / 110 | 60 / 110 |
| Lake spring at the second midnight | 110 / 110 | 110 / 110 |
| Fish delivered to Heron on day 11 | 2 | 12 |
| Food stored at Heron on day 11 at 23:00 | 27 | 36 |
| Fish delivered on day 12 | 10 | 2 |
| Bani's load on day 12 at 18:00 | Meat | Water |
| Plant and meat deliveries across both days | 12 + 2 | 9 + 0 |
| Spoilage across both days | 3 | 4 |
| Other net use, calculated as the balance | 21 | 22 |
| Food stored at Heron on day 12 at 23:00 | 39 | 34 |

Meiron was already on the way home with the first two fish portions before the choice. Neither branch gets credit for catching them. In one history Bani hunted a hare. In the other Bani carried water. Those are observations from two histories. The experiment cannot isolate why a specific person made each decision.

### Paired results

We included the demonstration seed in 64 consecutive seeds, 6600 through 6663. Six lacked this weather window and received no intervention (6606, 6616, 6644, 6650, 6653 and 6658). Each row compares the delayed branch with its own control in the remaining 58 worlds. Fish counts are cumulative deliveries from the fork. Food is the stock at the stated hour. The last column sums signed differences in portions over all pairs.

| Measure | More | Same | Less | Total difference |
| --- | ---: | ---: | ---: | ---: |
| Heron fish at 24 h | 22 | 18 | 18 | +14 |
| Heron food at 24 h | 26 | 4 | 28 | −17 |
| Island fish at 24 h | 40 | 7 | 11 | +146 |
| Island food at 24 h | 30 | 2 | 26 | +119 |
| Heron fish at 48 h | 19 | 18 | 21 | −24 |
| Heron food at 48 h | 21 | 3 | 34 | −99 |
| Island fish at 48 h | 30 | 8 | 20 | +42 |
| Island food at 48 h | 22 | 2 | 34 | −383 |

In 40 pairs, more fish reached the camps on the first day when the front was delayed. In **23 of those 40**, the island ended the second day with less food than its control. A good morning at the river can mislead you about the next night.

The natural branches held 13,018 food portions at 48 hours. The sum of the absolute stock differences was 1,075 portions, or **8.3%** of that total. The net difference was −383, or **−2.9%**. These are ratios of totals across pairs. Opposing effects can cancel in the net figure.

A full island-wide day may already be a large lever. Before wider play, test shorter shifts with an hourly moisture model and review whether a visible clue can help a player reason about the trade-off. This small, exploratory batch cannot establish balance, long-term resilience or player retention.

## Next playtest

1. Show new players the existing hunt. Observe without coaching. Ask what they think they can change and who decides what to do. Test whether anyone still expects betting or direct orders.
2. Randomly assign the same optional follow-up to observation only or a weather choice. Match starting worlds, pace, story stops and available information. Count everyone assigned, including early exits. Report who chose to start a second story without prompting as the primary measure.
3. Separately check understanding. Ask what changed immediately, what the people decided, and whether more fish always means more food. Record missed controls, mobile scrolling, confusion and time to the first understood result.
4. Only after a return path exists, measure voluntary returns to the same saved story on day 1 and day 7. Check whether players revisit a named person or a causal event. Keep research opt-in and collect no names or free text from the simulation. Define the minimum effect and sample size before drawing conclusions.

No player study or new tracking has been run as part of this prototype.
