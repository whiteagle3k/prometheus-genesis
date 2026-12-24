# Living worlds

Read the [20-year decision experiment](decision-islands/README.md) or open the [interactive island comparison](decision-islands/index.html). The later [culture prototype](culture.md) has a separate one-year check.

Start in [Watch.html](../Watch.html). Let the clock run for a few hours. Open **Changes** and pick a close choice. The camera finds that person and opens **Memory** at the hour of the choice. The panel lists the selected task, an alternative, the source of the decision and relevant motives. The initial scores belong to the most recent decision. They may refer to a different hour. Open a camp to see its current priority.

Watch draws a fresh seed for every new visit. To repeat a start, substitute the number from **Changes** in `#watch/731` on the game site or `Genesis.html?launch=watch&seed=731` offline. The same seed, rules and engine give the same local run until an intervention. For the original lesson use [Hunt.html](../Hunt.html). Watch and the lesson have separate offline slots. Save a world manually before starting a new Watch session.

## How it works

The founding hour is shared with the control. After that each resident has a random stream derived from the world salt, hour and person ID. Actions still affect others through the shared environment. Extra random draws by one resident no longer directly move the next resident's random cursor.

- People near the hearth at the morning meeting weigh food, care and fuel, and exploration. Those present carry the priority for up to a day. It can affect the decision to set out on a trip. It cannot provide food or waive the departure checks.
- In close choices the person considers a goal lasting one to three days, recent practice, bonds and a fading memory of where they fled. Long-term practice for inventions is stored separately. An intention only matters when the action is feasible.
- Immediate safety, thirst, sleep, transport, combat resolution, reproduction and resource accounting stay in the local engine. The deliberation layer considers a limited set of work, care and exploration tasks within 0.18 of the initial best score. An optional teacher can rank the top pair within 0.10 after adjustments, or two camp priorities within 0.18.
- **Local choice** uses the simulation scores. **Gemini Decision 2** marks an accepted answer. **Learned locally** means the world's frequency table has at least five accepted examples in a similar context with at least 80% agreement. Its percentage is historical agreement. The teacher percentage is the provider's confidence. Neither predicts success.

The weights, thresholds and memory durations are experimental assumptions. The classifier groups tasks by pair and coarse context. It has no access to future outcomes, no global training data and no reward signal. These experiments cannot establish the psychology of prehistoric people.

## Compare decisions

Run from the EvoSim checkout with Node 22.13 or later. No credentials are needed.

```sh
node tools/decision-trial.mjs
node tools/decision-trial.mjs --seed 731 --days 7 --html example.html
node --test tests/living.test.mjs
```

The first command prints one JSON record for each of the 12 study seeds. The second writes a fresh standalone, paused 3D copy of B using the bundled Genesis.html. It refuses to overwrite a file. Rebuild Genesis.html after source changes. The trial uses the resilient island, a 365-day year, protected sleep, river access and no magic. Each seed starts with 72 people. This differs from the short-year Watch scenario.

In the [seven-day local comparison](living-trial.jsonl), A used the existing model and B enabled living worlds. In B, 1,240 of 8,259 close personal choices (15.0%) displaced the initial top score. Across both arms, actions differed in 48,108 of 145,152 matched founder-hours (33.1%). This second measure includes different random streams and downstream consequences. Successful hunts totaled 65 in A and 63 in B. All 864 founders per arm survived and neither arm invented a technique during this short window. This checks behavioral variation only. It does not measure long-term survival, historical accuracy or teacher quality.

## Optional teacher

External inference is off by default. It requires a separate Prometheus checkout with the Python environment that provides `core.decisions.Decisions`, plus operator authorization for paid calls. Use a private service environment. Never put credentials into HTML, the public API, Git or a command line.

| Variable | Purpose |
| --- | --- |
| EVOSIM_PROMETHEUS | Absolute path to the checkout containing core/ |
| EVOSIM_DECISION_PYTHON | Absolute path to its Python interpreter |
| EVOSIM_GEMINI_KEY | Dedicated credential |
| EVOSIM_DECISION_PROXY | Optional approved proxy address |
| EVOSIM_DATA | Private persistent state directory with one scheduler |
| EVOSIM_DECISION_GAME | Exact solo world UUID, or a fresh dedicated trial UUID |
| EVOSIM_DECISION_LIMIT | Maximum batch attempts for that UUID, from 1 to 128 |

For background use, pause a solo living world, provision its UUID, restart the worker with these settings and resume the world. The next season can use at most eight batches. Public Watch, bot matches, forecasts and rewinds cannot invoke this client.

For a separate operator trial, use a unique UUID and a separate state directory. With the budget provisioned, the following command compares local living decisions in A with teacher-assisted living decisions in B. This command can incur charges.

```sh
node tools/decision-trial.mjs --seed 731 --days 7 --teacher "$EVOSIM_DECISION_GAME" --html guided.html
```

One trial call has the same eight-batch ceiling as one season. Up to 16 questions share a request, so the attempt cap differs from a monetary cap. The operator should set a provider spending limit separately. Each attempt reserves a private marker before dispatch. Timeouts count. Interrupted dispatches are never retried automatically. Do not share a trial UUID with a running worker. Zero accepted answers produce exit code 2 and should be excluded from teacher comparisons.

The worker makes a provisional hourly pass, sends only coarse observations, reasons and two feasible labels per question, then applies matching answers during the authoritative pass. Names, IDs, positions, custom text and world snapshots stay local. The bridge rejects malformed batches. Confidence below 65%, changed observations, changed targets and service failures fall back to local evaluation. The client cannot create a task or edit the world.

Accepted answers live in the checkpoint. Rewind reconstructs the local policy up to the reviewed hour. A branch made in the past excludes later examples. **Changes** links to recent teacher decisions even after they leave the four-entry personal history. The standalone viewer continues locally beyond the recorded frontier.

The optional client integration test uses in-memory HTTP. Run it in the Prometheus Python environment with both checkouts on the import path.

```sh
PYTHONPATH="$EVOSIM_PROMETHEUS:." "$EVOSIM_DECISION_PYTHON" -B tests/decision_bridge_test.py
```

## Public replay

A provisioned trial can publish decisions for a synthetic, two-day island. Run the operator trial with `--seed 731 --days 2` and `--demo /private/new-demo.json` in place of the HTML option. Set `EVOSIM_DECISION_USAGE=1` for aggregate per-request question counts, reported input tokens and timing. After the trial verifies replay, publish only the generated JSON as `gemini-demo-v1.json` by atomic rename in the web service data directory. Keep the attempt ledger in a separate private directory.

The web service reconstructs the island locally and hides the link if the file is absent or does not reproduce the accepted decisions. Both sites offer **Gemini decision replay** at `#gemini` when available. It opens a resident's Memory at a recorded decision, preferring the first time a resident took the alternative. **Latest** goes to the end of day two of the experiment. Continue locally from there. No visitor can send a model request through this route. Run `node web/gemini-browser.mjs` for a synthetic test or add `--live` for a read-only check after publication.
