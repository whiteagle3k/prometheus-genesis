import { gzipSync } from 'node:zlib'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { application } from './server.mjs'
import { database, release, scheduler } from './store.mjs'
import { advance, snapshot } from './engine.mjs'
import { create, tick, YEAR } from '../src/world.js'
import { studySeeds } from '../src/annualPersistence.js'

import { choose, tr } from './language.js'

test('Locale allowlist and parametrized labels', () => {
  for (const language of ['ru', 'zh', 'ko']) {
    assert.equal(choose(language), true)
    for (const input of [
      '52 / 72 founders',
      '1 year',
      '25 years',
      '0.25 yr / 5 yr · Balance bot',
      'Seed 731 · Subarctic · Sparse',
      'Peak 24 · 5 samples',
      'Group 2',
      '01 / Three rivers',
      'Play a bot',
      'Race to dusk · vs bot',
      'Play as Nature',
      'Play as Nature · Choices stay in this browser when storage is available',
      '03 Guest trial',
      'Fate · 10 crystals',
      'Choose who to protect. Leaving or reloading resets your progress and crystals.',
      'to compare two futures in Sandbox. In the Fate guest trial you start with 10 crystals. Earn more by completing goals and spend them on decisions without a preview. Leaving or reloading resets your progress and crystals.',
      '＋ New world',
      'Three generations',
      'Parents and children',
      'Will food reach the camp in time?',
      'Compare 200 years on 12 islands in two climates. Can stored food and help from neighbours keep a camp alive through a shortage? Follow the wolf packs, too.',
      'Follow the herds',
      'Hunting pressure',
      'Compare hunting grounds',
      'Herds and habitat',
      'Trace the food',
      'From hunt to hearth',
      'Explore food webs',
      'Compare survival',
      'Energy reserves',
      'Trips to food caches',
      'Predicting shortages',
      'Sharing food and joining camps',
      'Wolf survival',
      'Why packs disappear',
    ]) {
      assert.doesNotMatch(tr(input), /[A-Za-z]/)
      assert.deepEqual(tr(input).match(/\d+(?:\.\d+)?/g), input.match(/\d+(?:\.\d+)?/g))
    }
    assert.equal(choose('constructor'), false)
    assert.notEqual(tr('People'), 'People')
  }
  choose('en')
  assert.equal(tr('People'), 'People')
})

const config = {
  mode: 'frontier',
  seed: 731,
  years: 1,
  title: 'Example',
  geo: 'rivers',
  zone: 'temperate',
  supply: 'normal',
  innovation: true,
  camps: [0, 1, 1, 2, 0, 1].map((kind) => ({ kind, size: 12 })),
}

test('Both bot lanes retain the selected initial pedigree in the replay', () => {
  for (const households of ['generations', 'nuclear']) {
    const {blob} = advance({...config, nutrition:true, cooperation:true, households})
    for (const lane of [0, 1]) {
      const w = snapshot(blob, lane)
      assert.equal(w.replay.rules.households, households)
      const founders = w.people.slice(0, 72)
      for (let camp = 0; camp < 6; camp++) {
        const members = founders.filter(p => p.birthCamp === camp)
        assert.ok(members.some(p => p.generation === 2))
        assert.equal(members.some(p => p.generation === 3), households === 'generations')
      }
    }
  }
})

test('An older mineral checkpoint keeps its knowledge and gets a new replay base', () => {
  const w = create(6648, 12, { magic: true })
  tick(w)
  delete w.magic.inheritance
  w.people[2].methods = [1]
  const blob = gzipSync(JSON.stringify([w]))
  const restored = snapshot(blob)
  assert.deepEqual(restored.people[2].methods, [1])
  assert.equal(restored.magic.migratedAt, w.time)
  assert.equal(JSON.parse(restored.replay.base).time, w.time)
  const { before, after, blob: next } = advance({ ...config, mode: 'solo', magic: true }, blob)
  assert.equal(before[0].practitioners, 0)
  const resumed = snapshot(next)
  assert.deepEqual(resumed.magic.inheritance.alleles[2], restored.magic.inheritance.alleles[2])
  assert.equal(after[0].practitioners,
    resumed.people.filter(p => !p.died && p.crystalUses?.some(Boolean)).length)
})

test('A checkpoint resumed across seasons equals uninterrupted Genesis', () => {
  const { blob } = advance(config)
  const pair = advance(config, blob),
    actual = snapshot(pair.blob)
  const w = create(731, 12, {
    climate: true,
    demography: true,
    specialize: true,
    trace: true,
    audit: true,
    innovation: true,
    setup: { geo: config.geo, zone: config.zone, supply: config.supply, bands: config.camps },
  })
  for (let i = 0; i < YEAR / 2; i++) tick(w)
  assert.equal(actual.specialize, true)
  assert.equal(actual.replay.rules.specialize, true)
  assert.equal(snapshot(pair.blob, 1).replay.rules.specialize, true)
  assert.deepEqual(actual.counts, w.counts)
  assert.deepEqual(actual.seed, w.seed)
  assert.deepEqual(actual.innovation, w.innovation)
  const living = w.people.filter(p=>!p.died)
  assert.equal(pair.after[0].known, new Set(living.flatMap(p=>Object.keys(p.know??{}))).size)
  assert.equal(pair.after[0].signalUsers, living.filter(p=>Object.keys(p.words).length).length)
  assert.equal(pair.after[0].techniques, Object.keys(w.innovation.first).length)
  assert.equal(pair.after[0].lessons, w.innovation.lessons)
  assert.deepEqual(actual.climate, snapshot(pair.blob, 1).climate)
  assert.deepEqual(actual.setup.bands, config.camps)
  assert.deepEqual(
    snapshot(pair.blob, 1).setup.bands.map((c) => c.size),
    [15, 15, 12, 10, 10, 10],
  )
  assert.ok(
    actual.replay.rules.demography && actual.replay.rules.trace && actual.replay.rules.innovation,
  )
})

for (const prior of ['b2340f9c71d9a0e6', 'b350ca331c070c6b'])
  test(`Continue ${prior} with and without a first checkpoint, without specialization`, async () => {
    const db = database()
    const solo = { ...config, mode: 'solo' }
    const legacy = { ...solo, specialize: false }
    const first = advance(legacy)
    const expected = snapshot(advance(legacy, first.blob).blob)
    const insert = db.prepare(`INSERT INTO games
    (id,owner,title,config,state,elapsed,target,series,checkpoint,release,updated,created)
    VALUES (?,1,'Test',?,?,?,?,?,?,?,0,0)`)
    const game = (id) => db.prepare('SELECT * FROM games WHERE id=?').get(id)
    let worker
    try {
      db.exec("INSERT INTO users VALUES (1,'test','test',x'00')")
      const withSave = JSON.stringify([first.before, first.after])
      insert.run('old', JSON.stringify(solo), 'running', 1, 2, withSave, first.blob, prior)
      insert.run('queued', JSON.stringify(solo), 'paused', 0, 1, '[]', null, prior)
      insert.run('unknown', JSON.stringify(solo), 'running', 0, 1, '[]', null, 'b2340f9c71d9a0e7')
      insert.run('inactive', JSON.stringify(solo), 'archived', 1, 2, withSave, first.blob, prior)
      const original = 'b2340f9c71d9a0e6'
      insert.run(
        'chain',
        JSON.stringify({ ...solo, packs: false, sourceRelease: original }),
        'paused',
        0,
        1,
        '[]',
        null,
        prior,
      )
      worker = scheduler(db)
      assert.equal(JSON.parse(game('chain').config).sourceRelease, original)
      assert.equal(JSON.parse(game('chain').config).specialize, false)
      assert.equal(game('unknown').state, 'archived')
      assert.equal(game('inactive').state, 'archived')
      assert.equal(game('queued').state, 'paused')
      assert.equal(game('queued').release, release)
      assert.equal(game('old').release, release)
      assert.notEqual(release, prior)
      for (const id of ['old', 'queued']) {
        assert.deepEqual(JSON.parse(game(id).config), { ...legacy, sourceRelease: prior, packs: false })
      }
      await worker.close()
      assert.equal(game('queued').checkpoint, null)
      db.exec("UPDATE games SET state='running' WHERE id='queued'")
      worker = scheduler(db)
      for (let i = 0; i < 180 && ['old', 'queued'].some((id) => game(id).state === 'running'); i++)
        await wait(100)
      for (const id of ['old', 'queued']) {
        const row = game(id)
        assert.equal(row.state, 'finished')
        assert.equal(JSON.parse(row.series).length, row.target + 1)
        const restored = snapshot(row.checkpoint)
        assert.equal('specialize' in restored, false)
        assert.equal('specialize' in restored.replay.rules, false)
        assert.equal('packs' in restored, false)
        assert.equal('packs' in restored.replay.rules, false)
        const compare = id === 'old' ? expected : snapshot(first.blob)
        assert.deepEqual(restored.counts, compare.counts)
        assert.equal(restored.seed, compare.seed)
        assert.equal(restored.time, compare.time)
      }
    } finally {
      await worker?.close()
      db.close()
    }
  })

test('Only active games created before camp avoidance migrate with their old wildlife rules', async () => {
  const previous = 'b8911cf80f65d8d4'
  const options = { ...config, mode: 'solo' }
  const legacy = JSON.stringify(options)
  const { blob } = advance(options)
  const db = database()
  let worker
  try {
    db.exec("INSERT INTO users VALUES (1,'test','test',x'00')")
    const insert = db.prepare(`INSERT INTO games
      (id,owner,title,config,state,elapsed,target,checkpoint,release,updated,created)
      VALUES (?,1,'Test',?,?,?,?,?,?,0,0)`)
    const game = (id) => db.prepare('SELECT * FROM games WHERE id=?').get(id)
    insert.run('queued', legacy, 'running', 0, 1, null, previous)
    insert.run('paused', legacy, 'paused', 1, 2, blob, previous)
    insert.run('finished', legacy, 'finished', 1, 1, blob, previous)
    insert.run('unknown', legacy, 'running', 0, 1, null, 'b8911cf80f65d8d5')
    insert.run('unexpected', JSON.stringify({ ...options, avoidCamps: true }), 'paused', 0, 1, null, previous)
    worker = scheduler(db)
    assert.notEqual(release, previous)
    assert.equal(game('queued').release, release)
    assert.equal(game('paused').release, release)
    assert.equal(game('paused').state, 'paused')
    assert.equal(game('paused').config, legacy)
    assert.ok(blob.equals(game('paused').checkpoint))
    assert.equal(game('finished').release, previous)
    assert.equal(game('finished').state, 'finished')
    assert.equal(game('unknown').state, 'archived')
    assert.equal(game('unexpected').state, 'archived')
    for (let i = 0; i < 180 && game('queued').state === 'running'; i++) await wait(100)
    assert.equal(game('queued').state, 'finished')
    assert.ok(blob.equals(game('queued').checkpoint))
    const restored = snapshot(game('queued').checkpoint)
    assert.ok(!restored.avoidCamps && !restored.replay.rules.avoidCamps)
  } finally {
    await worker?.close()
    db.close()
  }
})

test('Resilience trials serve four matched histories per island inside the research sandbox', async () => {
  const app = application()
  const root = 'resilience-trials/'
  async function get(name, status = 200) {
    const headers = {}
    const response = { setHeader(k,v) { headers[k] = v }, end(content) { this.body = String(content) } }
    await app.request({method:'GET', url:'/docs/' + name, headers:{host:'localhost'},
      socket:{remoteAddress:'127.0.0.1'}}, response)
    assert.equal(response.statusCode, status, name)
    return {body:response.body, headers}
  }
  try {
    const {body, headers} = await get(root + 'index.html')
    assert.match(headers['Content-Security-Policy'], /^sandbox allow-scripts allow-downloads;/)
    assert.doesNotMatch(body, /<script\b[^>]*\bsrc\s*=|\.\.\/\.\.\/Genesis\.html/i)
    assert.match(body, /\/view\/demo\?launch=persistence&(?:amp;)?study=resilience/)
    const series = readFileSync(new URL('../docs/resilience-trials/series.js', import.meta.url), 'utf8')
    assert.match(series, /^window\.resilienceTrials = \[\[/)
    assert.ok(body.includes('<script>' + series.replace(/<\/script/gi, '<\\/script') + '</script>'))
    await get(root + 'series.js', 404)
    await get(root + 'unknown.csv', 404)
    async function readReport(json) {
      const report = await get(root + json)
      assert.match(report.headers['Content-Type'], /^application\/json/)
      return JSON.parse(report.body)
    }
    const summary = await readReport('summary.json')
    assert.deepEqual(summary.seeds, studySeeds)
    assert.equal(summary.hoursPerYear, 365*24)
    assert.equal(summary.years, 200)
    assert.equal((await readReport('condition.json')).population, 12*72)
    assert.ok(Object.keys(await readReport('sleep.json')).length)
    assert.ok(Object.keys(await readReport('recovery.json')).length)
    for (const name of ['stamina','night-rest','cache-trips','food-outlook','camp-support','wolf-resilience','pack-diagnosis',root + 'README']) {
      const doc = await get(name + '.md')
      assert.match(doc.headers['Content-Type'], /^text\/plain/)
      assert.ok(doc.body.trim(), name)
    }
    const counts = {annual:4*12*201, hourly:2*12*201, overnight:2*12*201, paired:2*12*201, sensitivity:12*6*Object.keys(summary.sensitivity).length}
    counts.unbounded=2*12*201
    counts.river=2*12*201
    assert.equal((await readReport('river-case.json')).seed,2089)
    assert.equal((await readReport('water-losses.json')).cases.length,
      summary.river.river[200].sum.thirst+summary.river.riverCold[200].sum.thirst)
    counts['recovery-year']=[summary.main,summary.unbounded].reduce((n,arm)=>
      n+arm.resilient[1].sum.recoveryDue+arm.resilientCold[1].sum.recoveryDue,0)
    if (existsSync(new URL('../docs/resilience-trials/high-strain.csv', import.meta.url))) {
      counts['high-strain'] = 2*12*201
    } else {
      assert.doesNotMatch(body, /href="high-strain.csv"/)
      await get(root + 'high-strain.csv', 404)
    }
    for (const [file, count] of Object.entries(counts)) {
      const csv = await get(root + file + '.csv')
      assert.match(csv.headers['Content-Type'], /^text\/csv/)
      const [header, ...rows] = csv.body.trimEnd().split('\n')
      assert.equal(rows.length, count, file)
      if (file !== 'annual') continue
      const expected = new Set()
      for (const variant of ['seasonal','seasonalCold','resilient','resilientCold']) {
        for (const seed of studySeeds) for (let year = 0; year <= 200; year++) {
          expected.add([variant,seed,year,year*365*24].join(','))
        }
      }
      const indices = ['variant','seed','year','hour'].map(key => header.split(',').indexOf(key))
      for (const row of rows) {
        const parts = row.split(',')
        const key = indices.map(i => parts[i]).join(',')
        assert.ok(expected.delete(key), 'Unexpected or duplicate census ' + key)
      }
      assert.equal(expected.size, 0)
    }
  } finally { await app.close() }
})

test('Seasonal trials serve all paired observations without enabling external scripts', async () => {
  const app = application()
  async function get(name,status=200) {
    const headers={}
    const response={setHeader(k,v){headers[k]=v},end(content){this.body=String(content)}}
    await app.request({method:'GET',url:'/docs/seasonal-'+name,headers:{host:'localhost'},
      socket:{remoteAddress:'127.0.0.1'}},response)
    assert.equal(response.statusCode,status,name)
    return {body:response.body,headers}
  }
  try {
    const {body,headers}=await get('trials/index.html')
    assert.match(headers['Content-Security-Policy'],/^sandbox allow-scripts allow-downloads;/)
    assert.doesNotMatch(body,/<script src=/)
    assert.match(body,/window\.seasonalTrials = \[\[/)
    assert.match(body,/\/view\/demo\?launch=persistence&study=seasonal/)
    await get('trials/series.js',404)
    const summary=JSON.parse((await get('trials/summary.json')).body)
    assert.equal(summary.closed[200].occupied,0)
    for (const contrast of ['seasonal minus closed','seasonalCold minus coldControl']) {
      const {higher,same,lower}=summary[contrast].yearsWithPeople
      assert.equal(higher+same+lower,12)
    }
    for (const name of ['climate','storage','knowledge','trials/README']) await get(name+'.md')
    for (const [file,n] of [['annual',4*12*201],['paired',4*12*10],['march',2*12],['lessons',12],
      ['sensitivity',4*12*6],['months',2*12*36],['losses',summary.closed[3].hunger+summary.seasonal[3].hunger]]) {
      const {body}=await get('trials/'+file+'.csv')
      assert.equal(body.trimEnd().split('\n').length,n+1)
    }
  } finally {await app.close()}
})

test('Island trial data and research are available to sandboxed guest copies', async () => {
  const app=application()
  async function get(name,status=200){
    const headers={}
    const response={setHeader(k,v){headers[k]=v},end(content){this.body=String(content)}}
    await app.request({method:'GET',url:'/docs/island-'+name,headers:{host:'localhost'},
      socket:{remoteAddress:'127.0.0.1'}},response)
    assert.equal(response.statusCode,status,name)
    return {body:response.body,headers}
  }
  try {
    const {body,headers}=await get('trials/index.html')
    assert.match(headers['Content-Security-Policy'], /sandbox allow-scripts allow-downloads;/)
    assert.doesNotMatch(body, /<script src=/)
    assert.match(body,/\/view\/demo\?launch=persistence&amp;study=islands/)
    await get('trials/series.js',404)
    await get('trials/README.md')
    for (const name of ['diet','visitors','hunting','herds']) await get(name+'.md')
    const {seeds,arms,columns,values}=JSON.parse(body.match(/window\.islandTrials = (.+)\n/)[1])
    assert.equal(seeds.length,12)
    assert.deepEqual(arms,['combined','closed','open','noMice'])
    assert.equal(values.length,12*4*201)
    const [labels,...rows]=(await get('trials/annual.csv')).body.trimEnd().split('\n')
    assert.equal(rows.length,values.length)
    const keys=labels.split(',')
    const order=columns.map(k=>keys.indexOf(k))
    for(const [i,row] of rows.entries()){
      const entries=row.split(',')
      assert.deepEqual(order.map(j=>entries[j]),values[i].map(v=>String(v??'')))
    }
    assert.equal((await get('trials/food.csv')).body.trimEnd().split('\n').length,1+12*5*3)
    assert.equal((await get('trials/paired.csv')).body.trimEnd().split('\n').length,1+12*3*10)
  } finally {await app.close()}
})

test('Annual comparison serves the complete matched census and wolf loss windows offline in its sandbox', async () => {
  const app=application()
  async function get(name,status=200){
    const headers={}
    let body
    const response={setHeader(k,v){headers[k]=v},end(content){body=String(content)}}
    await app.request({method:'GET',url:'/docs/annual-persistence/'+name,headers:{host:'localhost'},
      socket:{remoteAddress:'127.0.0.1'}},response)
    assert.equal(response.statusCode,status,name)
    return {body,headers}
  }
  try {
    const {body,headers}=await get('index.html')
    assert.match(headers['Content-Security-Policy'], /sandbox allow-scripts allow-downloads;/)
    assert.doesNotMatch(body, /<script src=/)
    assert.match(body,/\/view\/demo\?launch=persistence/)
    await get('series.js',404)
    await get('README.md')
    assert.match((await get('population.svg')).body,/<svg /)
    const columns=JSON.parse(body.match(/const columns = (.+)\n/)[1])
    const rows=JSON.parse(body.match(/const rows = (.+)\n/)[1])
    const history=JSON.parse(body.match(/const wolfHistory = (.+)\n/)[1])
    assert.equal(rows.length,8*201)
    const csv=lines=>lines.map(r=>r.join(',')+'\n').join('')
    assert.equal((await get('annual.csv')).body,csv([columns,...rows]))
    assert.equal((await get('wolf-history.csv')).body,csv([Object.keys(history[0]),...history.map(Object.values)]))
    for (const seed of [6648,731]) for(const variant of ['control','wolves','mobility','combined']){
      const set=rows.filter(r=>r[0]===variant && r[1]===seed)
      assert.equal(set.length,201)
      for (const [year,r] of set.entries()) {
        assert.equal(r[2],year)
        assert.equal(r[3],8760*year)
        assert.equal(r[4],rows.find(q=>q[1]===seed && q[2]===year)[4])
      }
      const [before,last]=history.filter(r=>r.variant===variant && r.seed===seed && r.mark!=='census')
      assert.equal(last.hour-before.hour,720)
      assert.equal(last.hour,set[200][columns.indexOf('wolfEnd')])
      assert.equal(last.wolves,0)
    }
  } finally {await app.close()}
})

test('The field comparison contains the same yearly observations as the published CSV', async () => {
  const app = application()
  async function get(name, expected=200) {
    const headers={}
    let body
    const response = {
      setHeader(k,v){headers[k]=v},
      end(content){body=String(content)},
    }
    await app.request({method:'GET',url:'/docs/fieldcraft/'+name,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},response)
    assert.equal(response.statusCode,expected,name)
    return {body,headers}
  }
  try {
    assert.match((await get('population.svg')).body, /<svg /)
    await get('README.md')
    const report = await get('index.html')
    assert.match(report.headers['Content-Security-Policy'], /sandbox allow-scripts allow-downloads;/)
    await get('series.js',404)
    const plots=JSON.parse(report.body.match(/<script>const observations = (.+)\n<\/script>/)[1])
    const [header,...lines]=(await get('annual.csv')).body.trim().split('\n')
    assert.equal(lines.length,4526)
    const columns=header.split(',')
    for (const line of lines) {
      const row=line.split(',')
      const [preset,seed,trial,year]=row
      const series=plots[preset][seed][trial]
      for(const field of ['people','occupied','pairs','births','hunger','trips','moves','wolves','personHours','meat']){
        const column=field==='meat' ? preset==='watch'?'meatUnits':'meatKcal' : field
        assert.equal(series[field][year],Number(row[columns.indexOf(column)]))
      }
    }
  } finally {
    await app.close()
  }
})

test('Isolated accounts, real background play, pause, restart, replay, logout and erasure', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'evosim-test-'))
  const start = () => application({ dir, production: true })
  let app = start()
  async function http(path, body, cookie, host = 'evosim.ai', origin = 'https://' + host) {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : [])
    Object.assign(req, {
      method: body ? 'POST' : 'GET',
      url: path,
      headers: {
        cookie: cookie || undefined,
        host,
        origin,
        'x-real-ip': '127.0.0.1',
        'x-forwarded-proto': 'https',
        'content-type': 'application/json',
      },
    })
    const headers = {}
    let content
    const res = {
      setHeader(k, v) {
        headers[k] = v
      },
      end(raw) {
        content = String(raw)
      },
    }
    await app.request(req, res)
    return {
      status: res.statusCode,
      headers,
      cookie: headers['Set-Cookie']?.split(';')[0],
      data: headers['Content-Type'].startsWith('application/json') ? JSON.parse(content) : content,
    }
  }
  try {
    assert.match((await http('/')).data, /data-mode="ai"/)
    assert.match((await http('/', null, null, 'evosim.dev')).data, /data-mode="dev"/)
    assert.ok((await http('/view/demo?lang=ru')).data.includes(`memory.set('evosim-language', "ru")`))
    const race = await http('/view/demo?lang=ko&launch=race')
    assert.equal(race.status, 200)
    assert.ok(race.data.includes(`memory.set('evosim-language', "ko")`))
    assert.ok(race.data.includes('Race to dusk'))
    assert.ok(race.data.includes('Persistent storage unavailable'))
    assert.match(race.headers['Content-Security-Policy'], /^sandbox allow-scripts allow-downloads;/)
    for (const host of ['evosim.ai','evosim.dev']) {
      const nature = await http('/view/demo?lang=zh&launch=nature&intro=off', null, null, host)
      assert.equal(nature.status, 200)
      assert.equal(nature.headers['Content-Security-Policy'], race.headers['Content-Security-Policy'])
      assert.ok(nature.data.includes('!/^genesis-nature-v1-[0-3]$/'))
      assert.ok(nature.data.includes(`memory.set('evosim-language', "zh")`))
      assert.ok(nature.data.includes('const checkpoint=null;'))
    }
    assert.ok(
      (await http('/view/demo?lang=invalid')).data.includes(`memory.set('evosim-language', "en")`),
    )
    const ideas = await http('/view/demo?launch=ideas&lang=ru')
    assert.equal(ideas.status, 200)
    assert.equal(ideas.headers['Content-Security-Policy'], race.headers['Content-Security-Policy'])
    assert.ok(ideas.data.includes('!/^genesis-ideas-v1-[0-3]$/'))
    const seasons = await http('/view/demo?launch=seasons')
    assert.ok(seasons.data.includes('!/^genesis-seasons-v1-[0-3]$/'))
    const annualCopy = await http('/view/demo?launch=persistence&seed=731&arm=combined')
    assert.equal(annualCopy.status,200)
    const slot = new RegExp(annualCopy.data.match(/!\/(\^genesis-persistence-v1-[^/]+)\//)[1])
    for(const arm of ['AJ','AJview','AJmemory','AJchoice','AJdiet','AJpack','AH','AHherd','AHmove','AHflora','AHstore','AHspace','AG','AGyield','AGhaul','AGdiet','AGwolf','AGaid','AF','AFdiet','AFcache','AFpressure','AFherd','AFprey','AD','AE','AEtravel','AEhunt','AEfish','AEstore','AEchild','AEcare'])
      assert.ok(slot.test('genesis-persistence-v1-731-'+arm+'-3'))
    assert.ok(!slot.test('genesis-persistence-v1-731-AEany-0'))
    assert.ok(slot.test('genesis-persistence-v1-731-wolves-3'))
    assert.ok(slot.test('genesis-persistence-v1-13883-closed-0'))
    assert.ok(slot.test('genesis-persistence-v1-2089-noMice-2'))
    assert.ok(slot.test('genesis-persistence-v1-6648-seasonalCold-1'))
    assert.ok(slot.test('genesis-persistence-v1-731-resilient-0'))
    assert.ok(slot.test('genesis-persistence-v1-731-hourly-0'))
    assert.ok(slot.test('genesis-persistence-v1-13883-hourlyCold-2'))
    assert.ok(slot.test('genesis-persistence-v1-2089-riverCold-2'))
    assert.ok(slot.test('genesis-persistence-v1-2089-river-2'))
    assert.ok(slot.test('genesis-persistence-v1-13883-resilientCold-2'))
    assert.ok(slot.test('genesis-persistence-v1-6648-L-1'))
    assert.ok(slot.test('genesis-persistence-v1-6648-P-1'))
    assert.ok(slot.test('genesis-persistence-v1-731-K-1'))
    assert.ok(!slot.test('genesis-persistence-v1-777-K-1'))
    assert.ok(!slot.test('genesis-persistence-v1-731-K-4'))
    assert.ok(slot.test('genesis-persistence-v1-731-J-1'))
    assert.ok(!slot.test('genesis-persistence-v1-731-J-4'))
    assert.ok(!slot.test('genesis-persistence-v1-777-J-1'))
    assert.ok(!slot.test('genesis-persistence-v1-6648-P-4'))
    assert.ok(!slot.test('genesis-persistence-v1-777-L-1'))
    for (const invalid of ['13883-wolves-3','731-closed-4','777-open-0','2089-unknown-1','777-resilient-0','731-resilientCold-4'])
      assert.ok(!slot.test('genesis-persistence-v1-'+invalid))
    assert.ok(annualCopy.data.includes('const checkpoint=null;'))
    for (const study of ['dynasties', 'survival', 'exchange', 'refuge', 'founders', 'generations', 'community']) {
      const report = await http('/docs/' + study + '/index.html')
      assert.equal(report.status, 200)
      assert.match(report.headers['Content-Security-Policy'], /sandbox allow-scripts allow-downloads;/)
      assert.equal((await http('/docs/' + study + '/README.md')).status, 200)
      if (['exchange', 'refuge', 'founders'].includes(study)) {
        assert.match(report.data, /<script>const observations = /)
        assert.doesNotMatch(report.data, /src="series.js"/)
        const csv = await http('/docs/' + study + '/worlds.csv')
        assert.equal(csv.data.trim().split('\n').length, {exchange:55, refuge:19, founders:73}[study])
      }
    }
    const measurements = await http('/docs/river-food/shore-fishing.jsonl')
    assert.equal(measurements.status, 200)
    assert.match(measurements.headers['Content-Type'], /^text\/plain/)
    assert.equal(measurements.data, readFileSync(new URL('../docs/river-food/shore-fishing.jsonl', import.meta.url), 'utf8'))
    assert.equal((await http('/docs/river-food/other.jsonl')).status, 404)
    for (const resource of ['README.md','census.csv','comparisons.csv'])
      assert.equal((await http('/docs/bands/'+resource)).status,200)
    const community = await http('/docs/community/index.html')
    assert.match(community.data, /\/view\/demo\?launch=scout&amp;seed=3701/)
    assert.doesNotMatch(community.data, /\/Genesis\.html|\/\*DATA\*\//)
    const series = await http('/docs/community/census.csv')
    assert.equal(series.data.trim().split('\n').length, 1 + 12 * 4 * 201)
    for (const file of ['islands', 'comparisons', 'encounters', 'requests', 'branches', 'periods'])
      assert.equal((await http('/docs/community/' + file + '.csv')).status, 200)
    assert.equal((await http('/docs/community/E-731.json')).status, 404)
    const generations = await http('/docs/generations/census.csv')
    assert.equal(generations.status, 200)
    assert.equal(generations.data.trim().split('\n').length, 1 + 12 * 3 * 201)
    for (const file of ['choices', 'islands', 'training', 'comparisons', 'checkpoints', 'requests', 'designs', 'island-9437'])
      assert.equal((await http('/docs/generations/' + file + '.csv')).status, 200)
    assert.equal((await http('/docs/generations/C-731.json')).status, 404)
    assert.equal((await http('/docs/refuge/series.js')).status, 404)
    const sources = await http('/docs/sources.json')
    assert.equal(sources.status, 200)
    assert.ok(sources.data.some(r => r.author === 'Pontzer' && r.topics.includes('Household nutrition')))
    const notes = new Set(sources.data.flatMap(r => r.usedIn))
    for (const file of notes) {
      if (/^docs\/[a-z0-9-]+(?:\/README)?\.md$/.test(file) && !file.includes('/settlements/'))
        assert.equal((await http('/' + file)).status, 200, file)
    }
    for (const name of ['README.md','annual.csv','losses.csv','worlds.csv','lineage.csv'])
      assert.equal((await http('/docs/households/' + name)).status, 200)
    for (const name of ['README.md','annual.csv','worlds.csv','pedigree.csv','summary.csv'])
      assert.equal((await http('/docs/founders/' + name)).status, 200)
    const wildPage = await http('/docs/wildlands/index.html')
    assert.ok(wildPage.data.includes('Wolf territories and prey'))
    assert.ok(wildPage.data.includes('href="/view/demo"'))
    assert.equal((await http('/docs/wildlands/census.ndjson')).data.trim().split('\n').length,528)
    assert.equal((await http('/docs/wildlands/island.json')).data.frames.length,61)
    const wildSave = await http('/docs/wildlands/year25.json')
    assert.equal(wildSave.data.time,25*8760+8)
    assert.equal(wildSave.data.links.mode,'wildlands')
    const herdPage = await http('/docs/herds/index.html')
    assert.ok(herdPage.data.includes('Herds and wolves'))
    assert.ok(herdPage.data.includes('href="/view/demo"'))
    assert.equal((await http('/docs/herds/windows.ndjson')).data.trim().split('\n').length,18)
    const herdSave = await http('/docs/herds/year25.json')
    assert.equal(herdSave.data.time,25*8760+8)
    assert.equal(herdSave.data.links.mode,'herds')
    const access = await http('/docs/access/index.html')
    assert.ok(access.data.includes('Can they reach the food?'))
    const savedAccess = await http('/docs/access/year25.json')
    assert.equal(savedAccess.data.time,25*8760+8)
    assert.equal(savedAccess.data.links.mode,'spatial')
    const networks = await http('/docs/networks/index.html')
    assert.ok(networks.data.includes('How small is too small?'))
    const packLogs = await http('/docs/networks/last-packs.ndjson')
    assert.equal(packLogs.data.trim().split('\n').map(JSON.parse).filter(row => row.last).length, 18)
    const linked = await http('/docs/networks/year50.json')
    assert.equal(linked.data.time, 50 * 365 * 24 + 8)
    assert.equal(linked.data.people.filter(p => !p.died).length, 29)
    const study = await http('/docs/seasons/index.html')
    assert.ok(study.data.includes('/view/demo?launch=seasons'))
    const saved = await http('/docs/seasons/year100.json')
    assert.equal(saved.data.time, 100 * 365 * 24 + 8)
    assert.equal(saved.data.people.filter(p => !p.died).length, 6)
    const annual = await http('/view/demo?launch=annual')
    assert.ok(annual.data.includes('!/^genesis-annual-v1-[0-3]$/'))
    const field = await http('/view/demo?launch=fieldwork')
    assert.equal(field.status, 200)
    assert.ok(field.data.includes('!/^genesis-fieldwork-v1-[0-3]$/'))
    const reportPage = await http('/docs/field-data/index.html')
    assert.ok(reportPage.data.includes('/view/demo?launch=fieldwork'))
    assert.equal((await http('/docs/field-data/summary.json')).data.rows, 5730)
    assert.equal((await http('/docs/field-data/year500.json')).data.time, 8 + YEAR * 500)
    const calories = await http('/view/demo?launch=calories')
    assert.equal(calories.status, 200)
    assert.ok(calories.data.includes('!/^genesis-calories-v1-[0-3]$/'))
    const record = await http('/docs/calories/index.html')
    assert.equal(record.status, 200)
    assert.equal(record.headers['Content-Security-Policy'], race.headers['Content-Security-Policy'])
    assert.ok(record.data.includes('/view/demo?launch=calories'))
    assert.equal((await http('/docs/calories/summary.json')).data.years, 5000)
    const report = await http('/docs/communities.html')
    assert.equal(report.status, 200)
    assert.ok(report.data.includes('/view/demo?launch=ideas'))
    assert.equal(report.headers['Content-Security-Policy'], race.headers['Content-Security-Policy'])
    const fate = await http('/view/demo?launch=fate&lang=ru')
    assert.equal(fate.status, 200)
    assert.equal(fate.cookie, undefined)
    assert.equal(fate.headers['Content-Security-Policy'], race.headers['Content-Security-Policy'])
    assert.ok(fate.data.includes('memory.set(\'evosim-language\', "ru")'))
    assert.ok(fate.data.includes('!/^(?:genesis-fate-v1-[0-3]|genesis-challenge-v1-'))
    assert.ok(!race.data.includes('!/^(?:genesis-fate-v1-'))
    assert.equal((await http('/view/demo?launch=fate', null, null, 'evosim.dev')).status, 404)
    assert.equal((await http('/api/me', null, null, 'invalid.com')).status, 400)
    assert.equal(
      (await http('/api/register', {}, null, 'evosim.ai', 'https://other.invalid')).status,
      403,
    )
    assert.equal((await http('/api/worlds')).status, 401)
    const password = randomBytes(24).toString('hex')
    const one = await http('/api/register', { handle: 'one', password })
    const two = await http('/api/register', { handle: 'two', password })
    assert.match(one.headers['Set-Cookie'], /HttpOnly.*Secure/)
    const shared = await http('/api/login', { handle: 'one', password }, null, 'evosim.dev')
    assert.equal(shared.data.user, 'one')
    assert.equal((await http('/api/login', { handle: 'one', password: password + 'a' })).status, 401)
    assert.equal(
      (await http('/api/worlds', { ...config, camps: config.camps.slice(1) }, one.cookie)).status,
      400,
    )
    assert.equal((await http('/api/worlds', { ...config, nutrition: 'false' }, one.cookie)).status, 400)
    assert.equal((await http('/api/worlds', { ...config, magic: 'false' }, one.cookie)).status, 400)
    assert.equal((await http('/api/worlds', { ...config, households: 'unknown' }, one.cookie)).status, 400)
    const { id } = (await http('/api/worlds', {...config, households:'packed'}, one.cookie)).data
    assert.ok(id)
    const path = '/api/worlds/' + id
    for (const action of ['', '/delete', '/pause', '/resume', '/snapshot', '/rival']) {
      assert.equal(
        (
          await http(
            path + action,
            ['/delete', '/pause', '/resume'].includes(action) ? {} : null,
            two.cookie,
          )
        ).status,
        404,
      )
    }
    assert.equal((await http('/view/' + id + '/snapshot', null, two.cookie)).status, 404)
    assert.deepEqual((await http('/api/worlds', null, two.cookie)).data, [])
    assert.equal((await http(path + '/pause', {}, one.cookie)).status, 200)
    await app.close()
    app = start()
    assert.equal((await http(path, null, shared.cookie)).data.state, 'paused')
    await http(path + '/resume', {}, one.cookie)
    let game
    // Stay below the normal request limit while the two worlds run.
    for (let i = 0; i < 360; i++) {
      await wait(1000)
      const poll = await http(path, null, one.cookie)
      assert.equal(poll.status, 200, poll.data.error)
      game = poll.data
      if (game.state !== 'running') break
    }
    assert.equal(game.state, 'finished')
    assert.equal(game.config.openCulture, true)
    assert.equal(game.config.adaptiveCulture, true)
    assert.equal(game.config.socialBands, 'reports')
    assert.equal(game.config.avoidCamps, true)
    assert.equal(game.config.magic, true)
    assert.equal(game.config.exchange, true)
    assert.equal(game.config.alliances, true)
    assert.equal(game.config.households, 'packed')
    assert.equal(game.config.nutrition, true)
    assert.equal(game.config.calibration, 'combined')
    assert.equal(game.config.cycle,'full')
    assert.equal(game.config.adaptation,'regional')
    assert.equal(game.config.connections,'wildlands')
    assert.ok(game.series.at(-1).every(l=>l.crossBirths>=0 && l.visits>=0 && l.wolfHunger>=0 && l.wolfKm>=0 && l.revisits>=l.misses))
    assert.ok(game.series.at(-1).every(l=>l.cachedKcal>=0 && l.campMoves>=0))
    for (const lane of game.series.at(-1)) {
      assert.ok(lane.pulses > 0 && lane.mineralStock + lane.pulses === 6 * 2400)
      assert.ok(lane.scouts>0 && lane.reunions<=lane.scouts && lane.resettled>=0)
      assert.ok(lane.plantKcal > 0 && lane.spentKcal > 0 && lane.patrols > 0)
      assert.ok(Number.isInteger(lane.storedKcal) && lane.food === undefined)
    }
    assert.equal(game.series.length, 5)
    assert.equal(game.series.at(-1).length, 2)
    for (const lane of ['snapshot', 'rival']) {
      const { data } = await http(path + '/' + lane, null, one.cookie)
      assert.equal(data.time, 8 + 365*24)
      assert.equal(data.avoidCamps, true)
      assert.equal(data.replay.rules.avoidCamps, true)
    }
    assert.match((await http('/view/' + id + '/snapshot', null, one.cookie)).data, /const checkpoint=/)
    assert.equal((await http('/view/' + id + '/snapshot?launch=annual', null, one.cookie)).status,404)
    assert.equal((await http('/view/' + id + '/snapshot?launch=persistence', null, one.cookie)).status,404)
    assert.equal((await http('/view/' + id + '/snapshot?launch=fieldwork', null, one.cookie)).status, 404)
    assert.equal((await http('/view/' + id + '/snapshot?launch=calories', null, one.cookie)).status, 404)
    assert.equal((await http('/view/' + id + '/snapshot?launch=ideas', null, one.cookie)).status, 404)
    assert.equal((await http('/view/' + id + '/snapshot?launch=fate', null, one.cookie)).status, 404)
    for (const lane of ['snapshot', 'rival'])
      assert.equal((await http('/view/' + id + '/' + lane + '?launch=nature', null, one.cookie)).status, 404)
    assert.equal((await http('/api/logout', {}, one.cookie)).status, 200)
    assert.equal((await http(path, null, one.cookie)).status, 401)
    await http('/api/delete-account', { password }, shared.cookie)
    assert.equal((await http(path, null, shared.cookie)).status, 401)
  } finally {
    await app.close()
    rmSync(dir, { recursive: true })
  }
})

for (const previous of ['50af55b929b5cc4e','674ff4648c862d7b','f0d4261e7d1bb0b0','166ffcd35db8e69d', '9accd343d3d7303b', 'c6be8014e44b22f0', 'aacadadc2482e778','1f29bfcbf7096c50','f334bb1583ee3b71','098d93a536b35b5d','a5a5e81a5c2506f9','d52151e5116e4b40','918211851382df50','46d86da17988b024','d6718ff5e4b170e4','d20510fc44ac64e4','a20dc829d8961477','f62952c1ab5ebab3','b0d16abbe4fa8c0b','3e742d6ed882f758','c90dada263403d42','0c1f3d96e118b6d1','b6c493f608581fb3','faf11b6b5d15181c','0bbdd6b87bb8b381','7b5b0ed811e7c4c9','55651eb2e137dc85','dc7322df4d743509','624601d9cb68c63b','1bace04f53e166f2','7d3ea33697cc5fc4','6576e5f67f042e7c','d1c43c1d43bf4f7c','e55bfaed4c542bc0','a7b819cb430bd7e9','c9e4d0f390cd9c98','8791420bb3a9199f','d1dab028c3fb9fe7','690ef4bc00e06733','50ac89d1157a7efa','a7fae2386eb1bba6','048cb7272986e116','4d3959aa21e8e61d','2d8e3f76be1cca48','a156aacdc71fae51','7d05c1bbe12cb3bf','8f67204d867460a3','50cedf8d44674ef0','41898f5bb2c47d98','2ac606a9100f0a87','943fff3916b389ed','863e6e1b82d8d06b','4e6e6a29341b9a96','01d1246ed4603a7c','fb0ed76cfff53252','fd712e477ba2a3f6','7b9be5f3829c38f8','0072a9f830fbf9a7','eed4bd27f5963eeb','4dff2d52ddba04fe','6ea135aedbce4df9','e623660eb4e467ab','6ef797d42612cf3b','05095e8051166471','4e30f194369580bb','8f0f8cc3a424a459','7c66242ec8f0a039','b2f375cd52326a22'])
test('Keep active saves and options from ' + previous, async () => {
  const db = database()
  const options = JSON.stringify({ ...config, mode: 'solo', specialize: true })
  const {blob} = advance(JSON.parse(options))
  let worker
  try {
    db.exec("INSERT INTO users VALUES (1,'test','test',x'00')")
    db.prepare(`INSERT INTO games
      (id,owner,title,config,state,elapsed,target,series,checkpoint,release,updated,created)
      VALUES ('paused',1,'Test',?,'paused',1,2,'[]',?,?,0,0)`).run(options, blob, previous)
    worker = scheduler(db)
    const row = db.prepare("SELECT * FROM games WHERE id='paused'").get()
    assert.equal(row.state, 'paused')
    assert.equal(row.release, release)
    assert.equal(row.config, options)
    assert.deepEqual(Buffer.from(row.checkpoint), Buffer.from(blob))
  } finally {
    await worker?.close()
    db.close()
  }
})

test('Queued pre-school simulations keep their original rules across the change', async () => {
  const db = database()
  const legacy = { ...config, mode: 'solo', magic: true, nutrition: true }
  db.exec("INSERT INTO users VALUES (1,'test','test',x'00')")
  db.prepare(`INSERT INTO games
    (id,owner,title,config,state,elapsed,target,series,checkpoint,release,updated,created)
    VALUES ('legacy',1,'Test',?,'paused',0,1,'[]',null,'3c9839b252645b52',0,0)`).run(JSON.stringify(legacy))
  const worker = scheduler(db)
  try {
    const row = db.prepare("SELECT * FROM games WHERE id='legacy'").get()
    assert.equal(row.state, 'paused')
    assert.equal(row.release, release)
    assert.deepEqual(JSON.parse(row.config), legacy)
    const w = snapshot(advance(legacy).blob)
    assert.ok(w.magic && !w.magic.society && !w.provisioning)
    const next = snapshot(advance({ ...legacy, crystalCulture: true, cooperation: true }).blob)
    assert.ok(next.magic.society && next.provisioning && !next.exchange)
    const fresh = advance({ ...legacy, cooperation: true, exchange: true })
    assert.equal(fresh.before[0].exchangeKcal, 0)
    assert.ok(snapshot(fresh.blob).replay.rules.exchange)
  } finally {
    await worker.close()
    db.close()
  }
})

test('River recovery publishes aggregate censuses and no world checkpoint', async () => {
  const app = application()
  try {
    for (const [file, count] of [['recovery.csv', 9649], ['pulse.csv', 385],
      ['follow.csv', 4801], ['access.csv', 4801], ['access-hourly.csv', 721], ['access-losses.csv', 914],
      ['access-risks.csv', 529], ['access-effort.csv', 49], ['access-closed.csv', 4777],
      ['access-families.csv', 25], ['access-sensitivity.csv', 169], ['access-validation.csv', 97],
      ['recovery-hourly.jsonl', 288], ['checkpoint.json', 0]]) {
      const res = {setHeader(){}, end(data){this.body = String(data)}}
      await app.request({method:'GET', url:'/docs/river-food/'+file, headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}}, res)
      assert.equal(res.statusCode,count ? 200 : 404,file)
      if(count)assert.equal(res.body.trim().split('\n').length,count,file)
    }
  } finally {await app.close()}
})

test('Camp study serves the paired censuses and no private simulation state',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['',4800],['-cross',4776],['-activity',4776],['-families',24],
      ['-hourly',48],['-timing',168],['-losses',null],['-risks',null],['.checkpoint',0]]){
      const file='camps'+suffix+'.csv'
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      assert.ok(res.body.startsWith('seed,arm,'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Weekly study serves the paired censuses and no private simulation state',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['',14400],['-crossings',172],['-mechanisms',72],
      ['-early',24],['-validation',504],['-paired',240],['.checkpoint',0]]){
      const file='weekly'+suffix+'.csv'
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      assert.ok(res.body.startsWith(suffix==='-paired'?'terrain,contrast,':'seed,'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Frontier study exposes only the published reports and synthetic histories',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',31200],['-summary.csv',104],['-paired.csv',900],
      ['-early.csv',672],['-mechanisms.csv',156],['-crossings.csv',null],
      ['-validation.csv',336],['-losses.csv',null],['-days.csv',null],['-budgets.csv',null],
      ['-matched.csv',null],['.ring',0],['.audit',0],['.json',0],['-checkpoint.csv',0]]){
      const file='frontier'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Routes study exposes only the published reports and synthetic histories',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',19200],['-summary.csv',64],['-paired.csv',540],
      ['-early.csv',672],['-mechanisms.csv',96],['-crossings.csv',null],
      ['-validation.csv',336],['-losses.csv',null],['-infants.csv',192],['-hours.csv',null],
      ['.observations',0],['.ring',0],['.audit',0],['.json',0],['-checkpoint.csv',0]]){
      const file='routes'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Calibration serves only checked aggregate files',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',43200],['-summary.csv',162],['-paired.csv',32],
      ['-diagnostics.csv',216],['-seasons.csv',768],['-errors.csv',192],['-validation.csv',2304],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='calibration'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Food logistics publishes only aggregate reports and excludes checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',28800],['-summary.csv',108],['-paired.csv',316],
      ['-hourly.csv',192],['-harvest.csv',96],['-transfers.csv',144],['-nursing.csv',384],['-validation.csv',96],['-camps.csv',null],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='logistics'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Clock comparisons serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',14400],['-summary.csv',60],['-paired.csv',80],
      ['-activity.csv',72],['-season.csv',864],['-errors.csv',120],['-handoff.csv',144],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='scale'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(!records)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Generation comparisons serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',28656],['-periods.csv',576],
      ['-hourly.csv',288],['-decay.csv',108],['-paired.csv',63],['-check.csv',720],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='generations'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Daily food comparisons serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',26268],['-periods.csv',528],
      ['-early.csv',288],['-exposure.csv',360],['-decay.csv',144],['-supply.csv',132],['-paired.csv',66],['-check.csv',576],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='daily'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Day one comparisons serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',28656],['-periods.csv',576],
      ['-early.csv',432],['-effects.csv',159],['-check.csv',720],['-calibration.csv',144],['-environment.csv',108],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='provision'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Food field studies serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',21492],['-check.csv',576],
      ['-fertility.csv',432],['-effects.csv',330],['-visits.csv',96],['-shortfalls.csv',108],['-rivers.csv',7164],['-summary.csv',108],['-hourly.csv',108],
      ['.observations',0],['.days',0],['.json',0],['-checkpoint.csv',0]]){
      const file='field'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Camp network studies serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',35820],['-check.csv',216],['-diagnosis.csv',72],
      ['-effects.csv',504],['-capacity.csv',36],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='network'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Clock comparisons serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',396],['-seasons.csv',1584],['-windows.csv',144],
      ['-effects.csv',1050],['-pantries.csv',360],['-density.csv',456],['.3.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='clock'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Seasonal rounds trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',100020],['-sites.csv',104],['-summary.csv',20],['-windows.csv',60],['-renewal.csv',64],['-holdout.csv',20],
      ['.1.C',0],['.1.D',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='rounds'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Resettlement trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',60012],['-islands.csv',96],['-summary.csv',12],['-windows.csv',324],['-mechanisms.csv',224],['-holdout.csv',40],['-return.csv',2],['-calibrated.csv',6],
      ['.1.5000',0],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='settlement'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Archipelago trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',44020],['-islands.csv',1680],['-summary.csv',20],
      ['.1.5000',0],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='archipelago'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Island kinship trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',63936],['-endpoints.csv',320],['-periods.csv',320],['-effects.csv',64],
      ['.1.D',0],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='kin'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Millennium trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',20776],['-checkpoints.csv',132],
      ['.1.D',0],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='millennium'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Dispersal trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',42984],['-endpoints.csv',648],['-effects.csv',234],
      ['-fit.csv',48],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='dispersal'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})

test('Range trials serve only aggregate data and exclude private calibration checkpoints',async()=>{
  const app=application()
  try{
    for(const [suffix,records] of [['.html',null],['.csv',42984],['-endpoints.csv',648],['-effects.csv',684],
      ['-check.csv',216],['-moves.csv',896],['-loss.csv',38],['.1.B',0],['.json',0],['.days',0],['-checkpoint.csv',0]]){
      const file='reach'+suffix
      const res={setHeader(){},end(data){this.body=String(data)}}
      await app.request({method:'GET',url:'/docs/river-food/'+file,headers:{host:'localhost'},
        socket:{remoteAddress:'127.0.0.1'}},res)
      assert.equal(res.statusCode,records===0?404:200,file)
      if(records===0)continue
      assert.equal(res.body,readFileSync(new URL('../docs/river-food/'+file,import.meta.url),'utf8'))
      if(records)assert.equal(res.body.trim().split('\n').length,records+1,file)
    }
  }finally{await app.close()}
})
