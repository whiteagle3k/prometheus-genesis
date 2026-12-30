import {recordQuarters} from './report.mjs'
import { DatabaseSync } from 'node:sqlite'
import { outbox } from './journal.mjs'
import { Worker } from 'node:worker_threads'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const code = createHash('sha256')
for (const name of readdirSync(new URL('../src/', import.meta.url)).sort()) {
  if (
    /^(access|adaptation|affinity|alliances|ancestry|annual|atlas-data|bands|cacheTrips|calibration|campNetwork|campSupport|community|craft|crystalCulture|demography|disturbance|drinking|dynamics|earth|epochs|entities|encounters|exchange|field|fieldCooperation|foodOutlook|foodWeb|founders|gathering|handSpear|fieldCamp|harvest|herds|households|huntingCamp|innovation|inventionTrial|island|islandDiet|islandHerds|islandVisitors|leanSeason|living|woodMice|magic|mind|names|networks|natureDynamics|nightRest|nutrition|placement|predators|provisioning|recessive|reserves|resources|routeStudy|riverAccess|riverRecovery|riverbank|running|scenarios|sceneScale|scouting|seasonalKnowledge|seasonalMoves|seasonalStorage|seasons|settlements|signals|species|stamina|stewardship|riverFood|winterDiet|subsistence|territory|timeline|traits|walking|winterAccess|wolfResilience|wolves|world)\.js$/.test(
      name,
    )
  )
    code.update(readFileSync(new URL('../src/' + name, import.meta.url)))
}
export const release = code
  .update(readFileSync(new URL('../src/inventions.json', import.meta.url)))
  .update(readFileSync(new URL('../src/utility.json', import.meta.url)))
  .update(readFileSync(new URL('participants.mjs', import.meta.url)))
  .update(readFileSync(new URL('../entities/participant.py', import.meta.url)))
  .update(readFileSync(new URL('pedigree.mjs', import.meta.url)))
  .update(readFileSync(new URL('frontier.mjs', import.meta.url)))
  .update(readFileSync(new URL('weekly.mjs', import.meta.url)))
  .update(readFileSync(new URL('corridor.mjs', import.meta.url)))
  .update(readFileSync(new URL('settlement.mjs', import.meta.url)))
  .update(readFileSync(new URL('rangeStudy.mjs', import.meta.url)))
  .update(readFileSync(new URL('clock.mjs', import.meta.url)))
  .update(readFileSync(new URL('weeklyLogistics.mjs', import.meta.url)))
  .update(readFileSync(new URL('provisioningStudy.mjs', import.meta.url)))
  .update(readFileSync(new URL('fieldDiet.mjs', import.meta.url)))
  .update(readFileSync(new URL('catchment.mjs', import.meta.url)))
  .update(readFileSync(new URL('relief.mjs', import.meta.url)))
  .update(readFileSync(new URL('dailyFood.mjs', import.meta.url)))
  .update(readFileSync(new URL('islandContact.mjs', import.meta.url)))
  .update(readFileSync(new URL('weeklyStores.mjs', import.meta.url)))
  .update(readFileSync(new URL('weeklyScale.mjs', import.meta.url)))
  .update(readFileSync(new URL('weeklyCalibration.mjs', import.meta.url)))
  .update(readFileSync(new URL('weeklyFamilies.mjs', import.meta.url)))
  .update(readFileSync(new URL('seasonalCamps.mjs', import.meta.url)))
  .update(readFileSync(new URL('seasonalAccess.mjs', import.meta.url)))
  .update(readFileSync(new URL('seasonalRiver.mjs', import.meta.url)))
  .update(readFileSync(new URL('seasonal.mjs', import.meta.url)))
  .update(readFileSync(new URL('engine.mjs', import.meta.url)))
  .update(readFileSync(new URL('decisions.mjs', import.meta.url)))
  .update(readFileSync(new URL('../tools/decision_bridge.py', import.meta.url)))
  .digest('hex')
  .slice(0, 16)

export function database(dir) {
  if (dir) mkdirSync(dir, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(dir ? join(dir, 'evosim.sqlite') : ':memory:')
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS users(
      id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL, verifier BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions(
      token TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS expire ON sessions(expires);
    CREATE TABLE IF NOT EXISTS games(
      id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL, config TEXT NOT NULL, state TEXT NOT NULL,
      elapsed INTEGER NOT NULL DEFAULT 0, target INTEGER NOT NULL,
      series TEXT NOT NULL DEFAULT '[]', checkpoint BLOB, release TEXT NOT NULL,
      updated INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS census(
      game TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      quarter INTEGER NOT NULL, sample TEXT NOT NULL, ms INTEGER NOT NULL,
      PRIMARY KEY(game,quarter)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS library ON games(owner,created);
    CREATE INDEX IF NOT EXISTS queue ON games(state,updated);
  `)
  return db
}

// Only these two releases predate specialization and both ran without
// packs. Keep existing checkpoints intact. Queued jobs need explicit rules
// too, since they will create their world for the first time on resume.
const beforePacks = 'b2340f9c71d9a0e6'
const beforeSpecialization = 'b350ca331c070c6b'
const beforeCampAvoidance = 'b8911cf80f65d8d4'
function upgradeCompatibleWorlds(db) {
  // Both fieldcraft and the annual persistence experiments are opt-in.
  // Resume previous worlds with the same configuration and checkpoint.
  db.prepare("UPDATE games SET release=? WHERE release IN ('50af55b929b5cc4e','674ff4648c862d7b','f0d4261e7d1bb0b0') AND state IN ('running','paused')").run(release)
  // This release never wrote avoidCamps. Both queued games and checkpoints
  // keep their original wildlife rules when the flag is absent.
  db.prepare(
    `UPDATE games SET release=?
    WHERE release=? AND state IN ('running','paused')
      AND CASE WHEN json_valid(config) THEN
        json_type(config)='object' AND json_type(config,'$.avoidCamps') IS NULL END`,
  ).run(release, beforeCampAvoidance)
  // The new engine observes the same ticks. It does not change model rules.
  db.prepare("UPDATE games SET release=? WHERE release='d687582fa1ebe6b7'").run(release)
  // The research census, food web and resilience trials require opt-in rules.
  const compatible = [
    'c9e4d0f390cd9c98', // Metric walking only applies to newly created worlds
    'a7b819cb430bd7e9', // Existing games retain their original camps and fishing rules
    'e55bfaed4c542bc0', // Passing people trigger avoidance only in new Watch worlds
    'd1c43c1d43bf4f7c', // Only opt-in island studies use the new food and hunting rules
    '6576e5f67f042e7c', // Only study W enables winter food access
    '7d3ea33697cc5fc4', // The five new rules apply only to study arm T
    '1bace04f53e166f2', // Research-only geography and sharing rules
    '624601d9cb68c63b', // New social rules are opt-in per world
    'dc7322df4d743509', // Community rules apply only to new worlds
    '55651eb2e137dc85', // Older worlds keep open culture without adaptation
    '7b5b0ed811e7c4c9', // Open culture is enabled only on newly created worlds
    '0bbdd6b87bb8b381', // Bridge usage reporting leaves the simulation unchanged
    'faf11b6b5d15181c', // Living decisions require new explicit world settings
    'b6c493f608581fb3', // Optional viewer-only speech observation
    '166ffcd35db8e69d',
    '9accd343d3d7303b',
    'c6be8014e44b22f0',
    'aacadadc2482e778',
    '1f29bfcbf7096c50',
    'f334bb1583ee3b71',
    '098d93a536b35b5d',
    'a5a5e81a5c2506f9',
    'd52151e5116e4b40',
    '918211851382df50',
    '46d86da17988b024',
    'd6718ff5e4b170e4',
    'd20510fc44ac64e4',
    'a20dc829d8961477',
    'f62952c1ab5ebab3',
    '3c9839b252645b52',
    'b0d16abbe4fa8c0b',
    '3e742d6ed882f758',
    'c90dada263403d42',
    '0c1f3d96e118b6d1',
    '8791420bb3a9199f',
    '7c66242ec8f0a039', // Same physics, progress reports now include legacy jobs.
    'b2f375cd52326a22',
    'd1dab028c3fb9fe7', // Research-only craft and apprenticeship rules.
    '690ef4bc00e06733', // Optional mainland craft experiment.
    '50ac89d1157a7efa', // Research-only shared plant catchments.
    'a7fae2386eb1bba6', // Optional continental field trials.
    '048cb7272986e116', // Optional field and mobility trials.
    '4d3959aa21e8e61d', // Optional seasonal rounds.
    '2d8e3f76be1cca48', // Optional local harvest and household study.
    'a156aacdc71fae51', // Optional archipelago projection.
    '7d05c1bbe12cb3bf', // Island pedigree experiment is opt-in.
    '8f67204d867460a3', // Opt-in millennium continuation.
    '50cedf8d44674ef0', // Opt-in exterior food and dispersal trials.
    '41898f5bb2c47d98', // Range study is opt-in.
    '2ac606a9100f0a87', // Clock comparison is opt-in.
    '943fff3916b389ed', // Research-only catchment and relief policies.
    '863e6e1b82d8d06b', // Field study opt-in only.
    '4e6e6a29341b9a96', // New Watch openings opt in. Saved origins retain their own rules.
    '01d1246ed4603a7c', // Only explicit research runs use daily food and sea crossings.
    'fb0ed76cfff53252', // Experimental generation and inventory rules are opt-in.
    'fd712e477ba2a3f6', // Scale calibration is opt-in.
    '7b9be5f3829c38f8',
    '0072a9f830fbf9a7', // Weekly calibration is opt-in.
    'eed4bd27f5963eeb', // Opt-in search and relocation trials.
    '4dff2d52ddba04fe', // Frontier studies are opt-in.
    '6ea135aedbce4df9', // Weekly continuations are opt-in.
    'e623660eb4e467ab', // The camp network experiment is opt-in.
    '6ef797d42612cf3b', // Access and local food projections are opt-in.
    '05095e8051166471', // Legacy river cohorts.
    '4e30f194369580bb', // Old configurations retain two-step spear fishing.
    '8f0f8cc3a424a459', // Autonomous scouts retire completed trips before choosing again.
  ]
  db.prepare(
    `UPDATE games SET release=? WHERE release IN (${compatible.map(() => '?').join(',')})
     AND state IN ('running','paused')`,
  ).run(release, ...compatible)
  db.prepare(
    `UPDATE games SET release=?,
      config=json_set(config,
        '$.sourceRelease',coalesce(json_extract(config,'$.sourceRelease'),release),
        '$.packs',json('false'),'$.specialize',json('false'))
    WHERE release IN (?,?) AND release<>? AND state IN ('running','paused')`,
  ).run(release, beforePacks, beforeSpecialization, release)
}

// One SQLite writer. A projection commits a bounded batch of seasons atomically.
// Pause, deletion and shutdown can only discard uncommitted calculations.
export function scheduler(db, onCommit = () => {}, storage) {
  upgradeCompatibleWorlds(db)
  db.prepare(
    "UPDATE games SET state='archived' WHERE release<>? AND state IN ('running','paused')",
  ).run(release)
  const next = db.prepare(
    "SELECT id,config,elapsed,target,series,checkpoint FROM games WHERE state='running' ORDER BY updated,rowid LIMIT 1",
  )
  const save = db.prepare(`UPDATE games SET elapsed=elapsed+?,series=?,checkpoint=?,updated=?,
    state=CASE WHEN target<=elapsed+? THEN 'finished' ELSE 'running' END
    WHERE id=? AND elapsed=? AND state='running'`)
  let worker,
    busy,
    deadline,
    stopped = false
  const queue = storage && outbox(db, storage, wake)
  function fail(job) {
    db.prepare("UPDATE games SET state='failed' WHERE id=? AND state='running'").run(job.id)
    console.error('Worker failed processing a season', job.id)
  }
  function wake() {
    if (stopped || busy || queue?.full()) return
    const job = next.get()
    if (!job) return
    job.started=Date.now()
    busy = job
    if (!worker) {
      worker = new Worker(new URL('engine.mjs', import.meta.url), {
        resourceLimits: { maxOldGenerationSizeMb: 384 },
      })
      worker.on('error', (e) => console.error('Simulation worker', e.name))
      worker.on('exit', () => {
        clearTimeout(deadline)
        if (!stopped && busy) fail(busy)
        worker = busy = null
        setImmediate(wake)
      })
      worker.on('message', (result) => {
        if(result.advanced===true){
          if(!stopped && busy)deadline.refresh()
          return
        }
        clearTimeout(deadline)
        if (stopped) return
        const current = busy
        busy = null
        if (result.error) fail(current)
        else {
          const series = JSON.parse(current.series)
          if (!series.length) series.push(result.before)
          if(current.target>200)series.length=1
          const samples=result.samples??[result.after]
          if(current.target>200)series.push(result.after)
          else series.push(...samples)
          db.exec('BEGIN IMMEDIATE')
          let saved
          try {
            saved = save.run(samples.length,JSON.stringify(series), result.blob, Date.now(), samples.length,current.id, current.elapsed).changes
            if(saved && current.target>200){
              const ms=Math.max(1,Date.now()-current.started)/samples.length
              recordQuarters(db,current,samples,result.before,ms)
            }
            if (saved && !result.samples) queue?.add(current.id, current.elapsed + 1, result)
            db.exec('COMMIT')
          } catch (error) {
            db.exec('ROLLBACK')
            throw error
          }
          if (saved) {
            queue?.kick()
            onCommit(current.id)
          }
        }
        setImmediate(wake)
      })
    }
    deadline = setTimeout(() => worker.terminate(), job.target>200?600000:120000)
    const config=JSON.parse(job.config)
    // Once everyone has died out the remaining wildlife can advance without Python.
    const empty=job.elapsed>0 && JSON.parse(job.series).at(-1)[0].population===0
    const quarters=config.resolution==='seasonal'?Math.min(empty?2000:100,job.target-job.elapsed):1
    worker.postMessage({ id: job.id, config, blob: job.checkpoint, journal: !!queue, quarters })
  }
  wake()
  return {
    wake,
    flush: () => queue?.kick(),
    async close() {
      stopped = true
      clearTimeout(deadline)
      await worker?.terminate()
      await queue?.close()
    },
  }
}
