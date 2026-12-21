import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { application } from './server.mjs'
import { advance } from './engine.mjs'
import { connectJournal, outbox } from './journal.mjs'
import { database } from './store.mjs'
import { archive } from '../src/chronicle.js'

const config = {
  mode: 'frontier',
  seed: 731,
  years: 1,
  title: 'Journal test',
  geo: 'rivers',
  zone: 'temperate',
  supply: 'normal',
  innovation: true,
  camps: [0, 1, 1, 2, 0, 1].map((kind) => ({ kind, size: 12 })),
}
const enabled = process.env.EVOSIM_TEST_JOURNAL === '1'

test('Event collection leaves the model results and both compressed lanes identical', () => {
  const base = advance(config)
  const log = advance(config, null, true)
  assert.deepEqual(log.blob, base.blob)
  assert.deepEqual(log.after, base.after)
  assert.equal(log.entries.length, 2)
  for (const lane of log.entries) {
    assert.ok(lane.some((e) => e.type === 'camp' && e.at === 8))
    assert.ok(lane.some((e) => e.at > 8))
  }
  const next = advance(config, base.blob, true)
  assert.ok(next.entries.flat().every((e) => e.at > log.hour))
})

test('Hourly archive survives rollover of both the display and save buffers', () => {
  const latest = { time: 0, tribes: [], events: [] },
    timeline = { latest },
    batch = []
  for (let at = 1; at <= 2500; at++) {
    latest.time = at
    latest.events.unshift({ at, type: 'life', text: String(at) })
    latest.events.length = Math.min(160, latest.events.length)
    archive(timeline, [], batch)
  }
  assert.equal(batch.length, 2500)
  assert.equal(batch[0].text, '1')
  assert.equal(batch[2499].text, '2500')
})

test('Unacknowledged writes survive restart and deletion of an account purges its archive', async () => {
  const db = database()
  const game = randomUUID()
  db.exec("INSERT INTO users(handle,salt,verifier) VALUES('sample','salt',X'00')")
  db.prepare(
    "INSERT INTO games(id,owner,title,config,state,target,release,updated,created) VALUES(?,1,'Test','{}','paused',4,'test',1,1)",
  ).run(game)
  const actions = []
  const storage = Promise.resolve({
    async ready() {},
    async close() {},
    async commit(item) {
      actions.push(item.season)
    },
    async remove(id) {
      actions.push(id)
    },
  })
  const queue = outbox(db, storage, () => {})
  queue.add(game, 1, { entries: [[]], hour: 300, blob: Buffer.from('test') })
  await queue.close()
  assert.equal(db.prepare('SELECT count(*) n FROM event_queue').get().n, 1)
  const next = outbox(db, storage, () => {})
  await wait(10)
  assert.deepEqual(actions, [1])
  db.exec('DELETE FROM users')
  next.kick()
  await wait(10)
  assert.deepEqual(actions, [1, game])
  await next.close()
  db.close()
})

test(
  'PostgreSQL idempotency, same-hour cursors, filters, Redis expiry and erasure',
  { skip: !enabled },
  async () => {
    const { default: Redis } = await import('ioredis')
    const redis = new Redis({ path: process.env.EVOSIM_REDIS_SOCKET })
    const store = await connectJournal(),
      game = randomUUID()
    const key = 'evosim:recent:v1:' + game + ':0'
    try {
      const lane = Array.from({ length: 501 }, (_, n) => ({
        at: 28,
        type: n % 2 ? 'birth' : 'death',
        camps: [n % 3],
        ids: [n],
      }))
      const batch = {
        game,
        season: 1,
        hour: 280,
        checkpoint: Buffer.from('test'),
        entries: [lane, []],
      }
      await store.commit(batch)
      await store.commit(batch)
      assert.equal((await store.list(game, 1, 1)).rows.length, 0)
      const page = await store.list(game, 0, 1)
      assert.equal(page.rows.length, 50)
      assert.ok((await redis.ttl(key)) > 0)
      assert.deepEqual(await store.list(game, 0, 1), page)
      let next = page,
        ids = new Set()
      while (next) {
        for (const row of next.rows) ids.add(row.id)
        next = next.next ? await store.list(game, 0, 1, { before: next.next }) : null
      }
      assert.equal(ids.size, 501)
      assert.equal(
        (await store.list(game, 0, 1, { camp: 0, person: 0, kind: 'death' })).rows.length,
        1,
      )
      assert.equal((await store.list(game, 0, 1, { until: 27 })).rows.length, 0)
      await store.remove(game)
      assert.equal(await redis.exists(key), 0)
      assert.equal((await store.list(game, 0, 1)).rows.length, 0)
    } finally {
      await store.remove(game)
      await store.close()
      redis.disconnect()
    }
  },
)

test(
  'Private background history, isolated lanes, 3D replay, world and account deletion',
  { skip: !enabled, timeout: 180000 },
  async () => {
    const app = application({ journal: true })
    const server = createServer(app.request).listen(0, '127.0.0.1')
    await once(server, 'listening')
    const host = 'http://127.0.0.1:' + server.address().port
    const http = async (path, cookie = '', data) => {
      const res = await fetch(host + path, {
        method: data ? 'POST' : 'GET',
        headers: { cookie, origin: host, 'content-type': 'application/json' },
        body: JSON.stringify(data),
      })
      return {
        status: res.status,
        cookie: res.headers.get('set-cookie')?.split(';')[0],
        data: res.headers.get('content-type').includes('json')
          ? await res.json()
          : await res.text(),
      }
    }
    const store = await connectJournal()
    const password = randomUUID()
    let game
    try {
      const one = (await http('/api/register', '', { handle: 'journal1', password })).cookie
      const two = (await http('/api/register', '', { handle: 'journal2', password })).cookie
      game = (await http('/api/worlds', one, config)).data.id
      assert.ok(game)
      const url = '/api/worlds/' + game
      assert.equal((await http(url + '/events', two)).status, 404)
      assert.equal((await http(url + '/events?person=-1', one)).status, 400)
      assert.equal((await http(url + '/events?before=oops', one)).status, 400)
      let page
      for (let i = 0; i < 600; i++) {
        page = (await http(url + '/events', one)).data
        if (page.rows?.length) break
        await wait(500)
      }
      assert.equal(page.rows.length, 50)
      const { id, detail } = page.rows[1]
      console.log('Read committed page', page.season, detail.at)
      assert.equal((await http('/view/' + game + '/snapshot', one)).status, 200)
      const url3d = '/view/' + game + '/snapshot?event=' + id
      assert.equal((await http(url3d, two)).status, 404)
      assert.equal((await http('/view/' + game + '/rival?event=' + id, one)).status, 404)
      const view = await http(url3d, one)
      assert.equal(view.status, 200)
      assert.ok(view.data.includes('const checkpoint='))
      if (process.env.EVOSIM_TEST_BROWSER === '1') {
        const { chromium } = await import('playwright-core')
        const browser = await chromium.launch({
          executablePath:
            process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
        })
        try {
          const tab = await browser.newPage()
          const errors = []
          tab.on('pageerror', (e) => errors.push(e.message))
          await tab.context().addCookies([{ url: host, name: 'evosim', value: one.split('=')[1] }])
          await tab.goto(host + '/#world/' + game)
          await tab.locator('a[href^="#archive/"]').first().click()
          await tab.locator('.eventArchive article a[href^="#view/"]').first().click()
          const frame = tab.frameLocator('iframe')
          await frame.locator('#reviewBar button').waitFor({ timeout: 45000 })
          await frame.locator('#pause.stopped').waitFor({ timeout: 45000 })
          await frame.locator('#reviewBar button').click()
          await frame.locator('.incident').waitFor()
          await frame.locator('[data-a="latest"]').click()
          assert.deepEqual(errors, [])
          console.log('Archive → pinned 3D replay → linked report → latest passed')
          await tab.close()
        } finally {
          await browser.close()
        }
      }
      assert.equal((await http(url + '/delete', one, {})).status, 200)
      assert.equal((await http(url + '/events', one)).status, 404)
      for (let i = 0; i < 50 && (await store.list(game, 0, 100)).rows.length; i++) await wait(100)
      assert.equal((await store.list(game, 0, 100)).rows.length, 0)
      assert.equal((await http('/api/delete-account', one, { password })).status, 200)
    } finally {
      await new Promise((resolve) => server.close(resolve))
      await app.close()
      if (game) await store.remove(game)
      await store.close()
    }
  },
)
