# EvoSim web applications

Run one Node.js 22.13+ process from the repository root with `node web/server.mjs`. No package install is required. The built-in SQLite module emits an experimental API warning on Node 22. Bind is loopback only. Open http://127.0.0.1:8080/ for the simulation and http://127.0.0.1:8080/dev for the research notebook. Set PORT or EVOSIM_DATA to override the port and database directory. The default database lives under web/.data.

## Operations

Deploy a verified immutable checkout using a read-only deploy key. Keep secrets and state outside the checkout. The sample service in deploy/ expects a current symlink and one writable state directory. Caddy supplies HTTPS, preserves the Host and sets X-Real-IP. Production rejects missing HTTPS forwarding or a different host. Check /health and the returned model identifier after each restart. Use a single application process per database. Preserve the prior release for rollback. Back up the database with SQLite online backup or stop the service before copying the entire database directory, including WAL files. Before activation, run `node --test web/test.mjs tests/race.test.mjs` on the fetched revision and verify that the standalone build includes the current observer, race and Fate interfaces. Confirm that the live model matches the target or a compatible predecessor listed in `web/store.mjs`. Unfinished worlds from b2340f9c71d9a0e6 and b350ca331c070c6b resume without packs or specialization. Other unknown models are archived. Existing results remain downloadable. Rollback across a change in simulation rules requires a matching database backup to keep active jobs compatible.

## Simulation

New worlds use Seasonal camps with 365 days per year, a larger foraging area, residential moves, food caches and dispute resolution. Jobs created under the earlier calendar retain their original rules. Worker turns commit one quarter at a time (2,190 hours for a full year calendar, 288 for archived short calendars). The seasonal boundaries follow calendar months. Existing jobs keep their calendar. Restart requeues running jobs. Pausing discards any uncommitted turn. The challenge here compares two starting distributions on separate islands. Balance uses six groups of twelve. Frontier uses 15, 15, 12, 10, 10, 10. The player distributes the same 72 people over six groups. Both simulations use the same terrain and matched weather. Highest final living population wins. Server jobs have no player actions after launch. The 3D explorer gets an isolated temporary copy of a checkpoint. Changing a browser copy cannot affect a server run.

## Guest modes

New full simulations use Connected camps. The background charts track visits, births with parents from different camps and wolf starvation. The interactive study at /docs/networks/index.html includes raw observations, methods and a year 50 save. Existing games retain their original rules.

On the game site, #seasons follows a hunter in the previous seasonal model. The study at /docs/seasons/index.html compares population, wildlife, camp movements and food reserves. #annual opens the 365-day hunt and /docs/annual/index.html opens its study. #watch opens a live scene, #play opens setup and #race starts Race to dusk. The #fate trial starts with 10 crystals and awards more for completing goals. A separate in-memory ledger for each guest iframe lasts only until reload or exit. Crystals and progress never transfer to a server world. After activation verify /health on both hosts and check #seasons, #watch, #race, #play and #fate on the game site. The research site does not offer a Fate trial.

## Accounts

Each site has host-only session cookies and a shared account database. Log in separately on each domain. Passwords use Node scrypt with a random salt and N=131072, r=8 and p=1 as described by [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Session tokens expire after seven days. Only digests are stored. POST requests require matching Origin and JSON. Access checks include ownership on the server. Account deletion removes sessions and saved worlds. This pilot requests a pseudonym only. No email recovery, payment, social features or multiplayer. In-memory throttles reset on restart. Review privacy, age policy, backups, capacity, abuse controls and monitoring before broad promotion.

## Languages

The selector stores en, ru, zh or ko in local storage under `evosim-language` for the current domain. English is the default. The server validates the locale before passing it to the sandboxed viewer. The site translates its own labels, keeps user titles and handles unchanged and exports the same field names across languages. Research downloads and technical notes are in English. Switching the site language during a 3D session requires reloading the temporary copy.

## Verification

Run `node --test web/test.mjs`. For browser checks install the repository's existing Playwright development dependency. From a disposable working directory, run `node /path/to/web/browser.mjs` with CHROME pointing to Chrome. This launches an isolated loopback listener and writes screenshots in that working directory. The optional `--live` flag explicitly tests the two public domains with synthetic accounts, including account removal. Do not run it as a routine health check.

## Following knowledge

The public game homepage links to `#ideas`. The guest copy uses isolated in-memory slots. The research homepage links to the historical comparison and the hundred-year culture study. Static study pages are allowlisted individually and served under the viewer sandbox policy. Their data files contain aggregates from synthetic runs.

New personal worlds default to inventions and the [field data version](../docs/field-data/README.md) of the calorie scenario. The guest route `#fieldwork` follows a pack on day six. The [field notebook](../docs/field-data/index.html) compares cumulative measurements and census intervals. Clear either checkbox before launch to run a comparison. The calorie scenario records stored kcal, cumulative energy eaten by source, expenditure, living wolves, patrols and retreats. Legacy configurations retain the old food units. Both bot lanes use the same rules. The isolated guest route `#calories` follows a wolf pack on day nine. The research site links to the [5,000-year record](../docs/calories/index.html). The observation selector plots any series recorded from the first season, including signal users, distinct discoveries, learned techniques kept alive and successful lessons. Independent inventions include repeated discoveries. A resumed world with missing early observations shows current counts and leaves gaps in the CSV. Existing active configurations and checkpoints retain their original options.
