import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { report,quarterPage } from './report.mjs'
import { release } from './store.mjs'

const derive = promisify(scrypt)
const digest = (value) => createHash('sha256').update(value).digest('hex')
const token = () => randomBytes(32).toString('base64url')
const lifetime = 7 * 24 * 3600
const columns = 'id,title,config,state,elapsed,target,series,release,updated,created'
const parse = (row) => ({ ...row, config: JSON.parse(row.config), series: JSON.parse(row.series) })

export class RequestError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
function check(ok, status = 400, message = 'Check the settings and try again.') {
  if (!ok) throw new RequestError(status, message)
}

function validate(data) {
  const { title, geo, zone, supply, mode, camps, years, seed, innovation } = data
  check(
    typeof title === 'string' &&
      title.trim().length &&
      title.length <= 48 &&
      !/[<>\x00-\x1f]/.test(title),
    400,
    'Choose a short world name.',
  )
  check(
    ['rivers', 'inlets', 'ridge'].includes(geo) && ['tropics', 'temperate', 'subarctic'].includes(zone),
  )
  check(['scarce', 'normal', 'rich'].includes(supply) && ['solo', 'balance', 'frontier'].includes(mode))
  check(
    [1, 5, 10, 25, 50, 100, 200, 500, 1000, 5000, 10000].includes(years) &&
      Number.isInteger(seed) &&
      seed >= 0 &&
      seed <= 4294967295 &&
      typeof innovation === 'boolean' &&
      (data.living === undefined || typeof data.living === 'boolean') &&
      (data.magic === undefined || typeof data.magic === 'boolean') &&
      (data.households === undefined || ['control','local','open','family','packed','protected','shared','generations','nuclear'].includes(data.households)) &&
      (data.nutrition === undefined || typeof data.nutrition === 'boolean'),
  )
  check(
    Array.isArray(camps) &&
      camps.length >= 1 &&
      camps.length <= 6 &&
      camps.every(
        (c) =>
          c && [0, 1, 2].includes(c.kind) && Number.isInteger(c.size) && c.size >= 10 && c.size <= 15,
      ),
  )
  check(data.resolution===undefined || ['hourly','seasonal'].includes(data.resolution))
  if(data.resolution==='seasonal'){
    check(mode==='solo' && !innovation && !data.magic && !data.living && data.nutrition!==false &&
      (!data.households || data.households==='generations'),400,'Seasonal projections require the solo demographic preset.')
    data={...data,living:false,magic:false}
  }
  if (mode !== 'solo') {
    check(
      camps.length === 6 && camps.reduce((n, c) => n + c.size, 0) === 72,
      400,
      'Bot matches require six camps and exactly 72 people.',
    )
  }
  return {
    title: title.trim(),
    target: years * 4,
    config: {
      ...(data.resolution?{resolution:data.resolution}:{}),
      geo,
      zone,
      supply,
      mode,
      seed,
      innovation,
      openCulture: true,
      adaptiveCulture: true,
      community: true,
      socialBands: 'reports',
      agency:true,
      ...(data.living !== false ? {living:true} : {}),
      riverside: true,
      handSpears: true,
      shoreFishing: data.nutrition !== false,
      riverRecovery: data.nutrition !== false,
      riverAccess: data.nutrition !== false,
      timedFishing: data.nutrition !== false,
      metricWalking: true,
      metricWildlife: true,
      avoidCamps: true,
      nightRest: true,
      deepRest: true,
      riverCare: true,
      magic: data.magic !== false,
      cooperation: true,
      exchange: data.nutrition !== false,
      alliances: data.nutrition !== false,
      crystalCulture: data.magic !== false,
      ...(data.nutrition !== false && data.households !== 'control'
        ? { households: data.households ?? 'generations' } : {}),
      yearDays:365,
      nutrition: data.nutrition !== false,
      ...(data.nutrition === false ? {} : { calibration: 'combined', cycle:'full', adaptation:'regional', connections:'wildlands' }),
      camps: camps.map(({ kind, size }) => ({ kind, size })),
    },
  }
}

export function api(db, wake, production, storage, flush) {
  const limits = new Map()
  const name = production ? '__Host-evosim' : 'evosim'
  let active = 0
  function limit(key, count, ms) {
    const now = Date.now()
    const info = limits.get(key)
    if (!info || info.until < now) {
      if (limits.size > 10000) {
        for (const [k, v] of limits) if (v.until < now) limits.delete(k)
        check(limits.size <= 10000, 429, 'Please try again later.')
      }
      limits.set(key, { until: now + ms, n: 1 })
    } else check(++info.n <= count, 429, 'Too many attempts. Please wait a few minutes.')
  }
  return async function handle({ method, path, query = new URLSearchParams(), viewer = false, body = {}, ip, cookie = '', setCookie }) {
    const post = method === 'POST'
    check(post || method === 'GET', 405, 'Method not allowed.')
    check(body && typeof body === 'object' && !Array.isArray(body))
    const session = digest(
      cookie
        .split(/; */)
        .find((item) => item.startsWith(name + '='))
        ?.slice(name.length + 1) || '',
    )
    const user = db
      .prepare(
        'SELECT users.id,handle FROM users JOIN sessions ON users.id=sessions.user WHERE token=? AND expires>?',
      )
      .get(session, Date.now())
    function set(value) {
      setCookie(
        name +
          '=' +
          value +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          (value ? lifetime : 0) +
          (production ? '; Secure' : ''),
      )
    }
    limit('all:' + ip, 300, 60000)
    if (path === '/api/me' && !post) return { user: user?.handle || null, release, journal: !!storage }
    if (post && path === '/api/logout') {
      db.prepare('DELETE FROM sessions WHERE token=?').run(session)
      set('')
      return {}
    }
    if (
      post &&
      ['/api/login', '/api/register', '/api/delete-account', '/api/password'].includes(path)
    ) {
      const register = path === '/api/register',
        changing = path === '/api/password',
        removing = path === '/api/delete-account'
      limit('auth:' + ip, 30, 600000)
      if (register) limit('register:' + ip, 6, 3600000)
      if (changing || removing) check(user, 401, 'Please log in.')
      const handle =
        changing || removing
          ? user.handle
          : typeof body.handle === 'string'
            ? body.handle.toLowerCase().trim()
            : ''
      check(
        /^[a-z][a-z0-9_-]{2,23}$/.test(handle),
        400,
        'Use 3–24 letters, numbers, dashes or underscores. Start with a letter.',
      )
      limit('handle:' + handle, 10, 300000)
      const valid = (s) => typeof s === 'string' && s.length >= 15 && s.length <= 128
      check(
        valid(body.password) && (!changing || valid(body.next)),
        400,
        'Use a passphrase of 15 to 128 characters.',
      )
      check(active < 2, 503, 'Please try again shortly.')
      active++
      try {
        const account = db.prepare('SELECT * FROM users WHERE handle=?').get(handle)
        const salt = register ? token() : account?.salt || token()
        const hash = async (p, s) =>
          derive(p, s, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 })
        const verifier = await hash(body.password, salt)
        let id
        if (register) {
          const insert = db
            .prepare('INSERT OR IGNORE INTO users (handle,salt,verifier) VALUES (?,?,?)')
            .run(handle, salt, verifier)
          check(insert.changes, 400, 'Unable to register. Try a different handle.')
          id = insert.lastInsertRowid
        } else {
          check(
            account && timingSafeEqual(account.verifier, verifier),
            401,
            'Check your handle and passphrase.',
          )
          id = account.id
          const changedSalt = changing ? token() : null
          const next = changing ? await hash(body.next, changedSalt) : null
          check(
            db.prepare('SELECT 1 FROM users WHERE id=? AND salt=?').get(id, salt),
            401,
            'Please log in again.',
          )
          if (removing) {
            db.prepare('DELETE FROM users WHERE id=?').run(id)
            flush?.()
            set('')
            return {}
          }
          if (changing) {
            db.prepare('UPDATE users SET salt=?,verifier=? WHERE id=?').run(changedSalt, next, id)
            db.prepare('DELETE FROM sessions WHERE user=?').run(id)
          }
        }
        const value = token()
        db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(session, Date.now())
        db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(
          digest(value),
          id,
          Date.now() + lifetime * 1000,
        )
        set(value)
        return { user: handle }
      } finally {
        active--
      }
    }
    check(user, 401, 'Please log in to continue.')
    if (path === '/api/worlds') {
      if (!post)
        return db
          .prepare('SELECT ' + columns + ' FROM games WHERE owner=? ORDER BY created DESC')
          .all(user.id)
          .map(parse)
      const { title, target, config } = validate(body)
      limit('new:' + ip, 20, 3600000)
      const total = db
        .prepare("SELECT count(*) n,sum(state='running') running FROM games WHERE owner=?")
        .get(user.id)
      check(
        total.n < 12 && total.running < 3,
        409,
        'Each account can keep 12 worlds and run three at once.',
      )
      check(
        db.prepare("SELECT count(*) n FROM games WHERE state='running'").get().n < 64,
        503,
        'Queue full. Try again later.',
      )
      const id = randomUUID(),
        now = Date.now()
      db.prepare(
        "INSERT INTO games(id,owner,title,config,state,target,release,updated,created) VALUES(?,?,?,?,'running',?,?,?,?)",
      ).run(id, user.id, title, JSON.stringify(config), target, release, now, now)
      wake()
      return { id }
    }
    const match = /^\/api\/worlds\/([a-f0-9-]{36})(?:\/(pause|resume|delete|snapshot|rival|events|census))?$/.exec(
      path,
    )
    check(match, 404, 'World not found.')
    const [, id, action] = match
    const game = db.prepare('SELECT ' + columns + ' FROM games WHERE owner=? AND id=?').get(user.id, id)
    check(game, 404, 'World not found.')
    if (!action && !post) return report(db,parse(game))
    if(['events','snapshot','rival'].includes(action))
      check(JSON.parse(game.config).resolution!=='seasonal',404,'Seasonal projections only have census data.')
    if(action==='census'){
      check(!post && game.target>200)
      const after=Number(query.get('after')??-1)
      check(Number.isInteger(after) && after>=-1 && after<=game.elapsed)
      return quarterPage(db,id,after)
    }
    const published = () => db.prepare('SELECT season FROM event_cursor WHERE game=?').get(id)?.season ?? 0
    const stillOwned = () => check(db.prepare('SELECT 1 FROM games WHERE owner=? AND id=?').get(user.id,id),404,'World not found.')
    if (action === 'events' && !post) {
      check(storage,404,'History unavailable.')
      limit('events:'+user.id,120,60000)
      const lane=query.get('lane') ?? '0'
      check(lane==='0' || (lane==='1' && JSON.parse(game.config).mode!=='solo'))
      const options={}
      for(const field of ['person','camp','until']){
        if(!query.has(field)) continue
        check(/^\d{1,9}$/.test(query.get(field)))
        options[field]=Number(query.get(field))
      }
      if(query.has('kind')){
        options.kind=query.get('kind')
        check(/^[A-Za-z0-9_-]{1,48}$/.test(options.kind))
      }
      if(query.has('before')){
        options.before=query.get('before')
        check(/^\d{1,9}\.\d{1,18}$/.test(options.before))
      }
      const season=published()
      const page=await (await storage).list(id,Number(lane),season,options)
      stillOwned()
      return {...page, pending:season<game.elapsed}
    }
    if (['snapshot', 'rival'].includes(action) && !post) {
      limit('download:' + ip, 30, 60000)
      check(
        game.elapsed > 0 && (action !== 'rival' || JSON.parse(game.config).mode !== 'solo'),
        409,
        'Snapshot unavailable.',
      )
      let scene
      if (viewer && query.has('event')) {
        const event=query.get('event')
        check(storage && game.release===release && /^\d{1,18}$/.test(event))
        scene=await (await storage).scene(id,Number(action==='rival'),published(),event)
        stillOwned()
        check(scene,404,'Event not found.')
      } else if (viewer && storage && published()) {
        // The latest copy still opens from SQLite during a journal outage.
        const reports=await (await storage).recent(id,Number(action==='rival'),published()).catch(()=>[])
        stillOwned()
        scene={reports}
      }
      return {
        scene,
        compressed: db.prepare('SELECT checkpoint FROM games WHERE owner=? AND id=?').get(user.id, id)
          .checkpoint,
        lane: Number(action === 'rival'),
      }
    }
    check(post, 405, 'Method not allowed.')
    if (action === 'delete') {
      db.prepare('DELETE FROM games WHERE id=? AND owner=?').run(id, user.id)
      flush?.()
      return {}
    }
    const state = action === 'resume' ? 'running' : 'paused'
    check(
      game.release === release &&
        ((action === 'pause' && game.state === 'running') ||
          (action === 'resume' && game.state === 'paused')),
      409,
      'Refresh this world to see its current status.',
    )
    if (action === 'resume') {
      check(
        db.prepare("SELECT count(*) n FROM games WHERE state='running' AND owner=?").get(user.id).n < 3,
        409,
        'Pause another world before resuming.',
      )
      check(
        db.prepare("SELECT count(*) n FROM games WHERE state='running'").get().n < 64,
        503,
        'Queue full. Try again later.',
      )
    }
    db.prepare('UPDATE games SET state=?,updated=? WHERE owner=? AND id=?').run(
      state,
      Date.now(),
      user.id,
      id,
    )
    wake()
    return { state }
  }
}
