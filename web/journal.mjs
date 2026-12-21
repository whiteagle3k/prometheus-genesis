// SQLite owns the run and its access checks. A durable outbox bridges its
// season transaction to PostgreSQL without relying on distributed commits.
import { gunzipSync } from 'node:zlib'
import { reports } from './engine.mjs'

const schema = `
CREATE TABLE IF NOT EXISTS evo_seasons(
  game uuid NOT NULL, season integer NOT NULL, hour integer NOT NULL, checkpoint bytea NOT NULL,
  PRIMARY KEY(game,season)
);
CREATE INDEX IF NOT EXISTS evo_seek ON evo_seasons(game,hour DESC);
CREATE TABLE IF NOT EXISTS evo_events(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game uuid NOT NULL, season integer NOT NULL, lane smallint NOT NULL, hour integer NOT NULL,
  kind text NOT NULL, people integer[] NOT NULL, camps integer[] NOT NULL, detail jsonb NOT NULL,
  FOREIGN KEY(game,season) REFERENCES evo_seasons(game,season) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS evo_batch ON evo_events(game,season);
CREATE INDEX IF NOT EXISTS evo_time ON evo_events(game,lane,hour DESC,id DESC);
CREATE INDEX IF NOT EXISTS evo_kind ON evo_events(game,lane,kind,hour DESC,id DESC);
CREATE INDEX IF NOT EXISTS evo_people ON evo_events USING gin(people);
CREATE INDEX IF NOT EXISTS evo_camps ON evo_events USING gin(camps);`

export async function connectJournal() {
  const [{ default: pg }, { default: Redis }] = await Promise.all([import('pg'), import('ioredis')])
  const pool = new pg.Pool({ max: 3, connectionTimeoutMillis: 3000, statement_timeout: 20000 })
  pool.on('error', (e) => console.error('Journal database', e.code))
  let cache
  if (process.env.EVOSIM_REDIS_SOCKET) {
    cache = new Redis({
      path: process.env.EVOSIM_REDIS_SOCKET,
      enableOfflineQueue: false,
      commandTimeout: 200,
      connectTimeout: 1000,
      maxRetriesPerRequest: 0,
      retryStrategy: () => 2000,
    })
    cache.on('error', () => {}) // Reads fall through to PostgreSQL.
  }
  const key = (game, lane) => 'evosim:recent:v1:' + game + ':' + lane
  let initialized
  function ready() {
    return (initialized ??= pool.query(schema).catch((err) => {
      initialized = null
      throw err
    }))
  }
  async function commit({ game, season, hour, checkpoint, entries }) {
    await ready()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const added = await client.query(
        'INSERT INTO evo_seasons VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [game, season, hour, checkpoint],
      )
      if (added.rowCount) {
        for (const [lane, rows] of entries.entries()) {
          for (let offset = 0; offset < rows.length; offset += 1000) {
            await client.query(
              `INSERT INTO evo_events(game,season,lane,hour,kind,people,camps,detail)
              SELECT $1,$2,$3,(e->>'at')::integer,e->>'type',
                ARRAY(SELECT jsonb_array_elements_text(e->'ids')::integer),
                ARRAY(SELECT jsonb_array_elements_text(e->'camps')::integer),e
              FROM jsonb_array_elements($4::jsonb) AS e`,
              [game, season, lane, JSON.stringify(rows.slice(offset, offset + 1000))],
            )
          }
        }
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
    await evict(game)
  }
  async function evict(game) {
    if (cache?.status === 'ready') await cache.del(key(game, 0), key(game, 1)).catch(() => {})
  }
  async function remove(game) {
    await ready()
    await pool.query('DELETE FROM evo_seasons WHERE game=$1', [game])
    await evict(game)
  }
  async function list(game, lane, season, { person, camp, kind, before, until } = {}) {
    await ready()
    const recent = !kind && person == null && camp == null && !before && until == null
    if (recent && cache?.status === 'ready') {
      const value = await cache.get(key(game, lane)).catch(() => null)
      if (value) {
        try {
          const page = JSON.parse(value)
          if (page.season === season) return page
        } catch {
          /* Rebuild a corrupt or expired page. */
        }
      }
    }
    const args = [game, lane, season]
    const clauses = ['game=$1', 'lane=$2', 'season<=$3']
    if (kind) clauses.push('kind=$' + args.push(kind))
    if (person != null) clauses.push('people @> ARRAY[$' + args.push(person) + '::integer]')
    if (camp != null) clauses.push('camps @> ARRAY[$' + args.push(camp) + '::integer]')
    if (until != null) clauses.push('hour<=$' + args.push(until))
    if (before) {
      const [at, id] = before.split('.')
      clauses.push('(hour,id)<($' + args.push(at) + ',$' + args.push(id) + ')')
    }
    const { rows } = await pool.query(
      'SELECT id,detail FROM evo_events WHERE ' +
        clauses.join(' AND ') +
        ' ORDER BY hour DESC,id DESC LIMIT 51',
      args,
    )
    const page = {
      season,
      rows: rows.slice(0, 50),
      next: rows.length > 50 ? rows[49].detail.at + '.' + rows[49].id : null,
    }
    if (recent && page.rows.length && cache?.status === 'ready')
      await cache.set(key(game, lane), JSON.stringify(page), 'EX', 180).catch(() => {})
    return page
  }
  async function recent(game, lane, season) {
    await ready()
    const { rows } = await pool.query(
      `SELECT detail FROM evo_events
      WHERE game=$1 AND lane=$2 AND season<=$3 ORDER BY hour DESC,id DESC LIMIT 1200`,
      [game, lane, season],
    )
    return rows.reverse().map((r) => r.detail)
  }
  async function scene(game, lane, season, id) {
    await ready()
    const args = [game, lane, season]
    const {
      rows: [row],
    } = await pool.query(
      'SELECT detail FROM evo_events WHERE game=$1 AND lane=$2 AND season<=$3 AND id=$4',
      [...args, id],
    )
    if (!row) return null
    const event = row.detail
    const {
      rows: [prior],
    } = await pool.query(
      'SELECT checkpoint FROM evo_seasons WHERE game=$1 AND hour<=$2 ORDER BY hour DESC LIMIT 1',
      [game, event.at - 2],
    )
    const { rows } = await pool.query(
      `SELECT detail FROM evo_events WHERE game=$1 AND lane=$2 AND season<=$3
      AND hour BETWEEN $4 AND $5 ORDER BY hour DESC,id DESC LIMIT 400`,
      [...args, event.at - 24, event.at + 24],
    )
    return { event, prior: prior?.checkpoint, reports: rows.reverse().map((r) => r.detail) }
  }
  return {
    ready,
    commit,
    remove,
    list,
    recent,
    scene,
    async close() {
      cache?.disconnect()
      await pool.end()
    },
  }
}

export function outbox(db, storage, wake) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS event_queue(
      seq INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT NOT NULL, season INTEGER NOT NULL,
      hour INTEGER, entries TEXT, checkpoint BLOB, UNIQUE(game,season)
    );
    CREATE TABLE IF NOT EXISTS event_cursor(game TEXT PRIMARY KEY REFERENCES games(id) ON DELETE CASCADE, season INTEGER NOT NULL);
    CREATE TRIGGER IF NOT EXISTS purge_events AFTER DELETE ON games BEGIN
      DELETE FROM event_queue WHERE game=OLD.id;
      INSERT OR IGNORE INTO event_queue(game,season) VALUES(OLD.id,-1);
    END;
    INSERT OR IGNORE INTO event_queue(game,season,checkpoint)
      SELECT id,elapsed,checkpoint FROM games WHERE elapsed>0 AND checkpoint IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM event_cursor WHERE game=games.id AND season>=games.elapsed);
  `)
  let stopped = false,
    flushing,
    retry
  const head = db.prepare('SELECT * FROM event_queue ORDER BY (season=-1) DESC,seq LIMIT 1')
  const ack = db.prepare('DELETE FROM event_queue WHERE seq=?')
  const cursor = db.prepare('INSERT OR REPLACE INTO event_cursor SELECT id,? FROM games WHERE id=?')
  const add = db.prepare(
    'INSERT INTO event_queue(game,season,hour,entries,checkpoint) VALUES(?,?,?,?,?)',
  )
  async function flush() {
    const store = await storage
    await store.ready()
    while (!stopped) {
      const item = head.get()
      if (!item) break
      if (item.season === -1) await store.remove(item.game)
      else {
        if (item.entries) item.entries = JSON.parse(item.entries)
        else {
          // Existing runs have one retained checkpoint and a partial history.
          const worlds = JSON.parse(gunzipSync(item.checkpoint))
          item.entries = worlds.map((w) => reports(w, 8))
          item.hour = worlds[0].time
        }
        await store.commit(item)
        cursor.run(item.season, item.game)
      }
      ack.run(item.seq)
      wake()
    }
  }
  function kick() {
    if (stopped || flushing || retry) return
    flushing = flush()
      .catch((e) => {
        console.error('Event journal retry', e.code || e.name)
        if (!stopped)
          retry = setTimeout(() => {
            retry = null
            kick()
          }, 3000)
      })
      .finally(() => {
        flushing = null
      })
  }
  queueMicrotask(kick)
  return {
    add: (game, season, result) =>
      add.run(game, season, result.hour, JSON.stringify(result.entries), result.blob),
    full: () => db.prepare('SELECT COUNT(*) AS n FROM event_queue WHERE season>0').get().n >= 8,
    kick,
    async close() {
      stopped = true
      clearTimeout(retry)
      await flushing
      await (await storage).close()
    },
  }
}
