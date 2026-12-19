import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { application } from './server.mjs'
import { advance, snapshot } from './engine.mjs'
import { create, tick, YEAR } from '../src/world.js'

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
      '＋ New world',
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

test('A checkpoint resumed across seasons equals uninterrupted Genesis', () => {
  const { blob } = advance(config)
  const pair = advance(config, blob),
    actual = snapshot(pair.blob)
  const w = create(731, 12, {
    climate: true,
    demography: true,
    trace: true,
    audit: true,
    innovation: true,
    setup: { geo: config.geo, zone: config.zone, supply: config.supply, bands: config.camps },
  })
  for (let i = 0; i < YEAR / 2; i++) tick(w)
  assert.deepEqual(actual.counts, w.counts)
  assert.deepEqual(actual.seed, w.seed)
  assert.deepEqual(actual.innovation, w.innovation)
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
    assert.ok(
      (await http('/view/demo?lang=invalid')).data.includes(`memory.set('evosim-language', "en")`),
    )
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
    const { id } = (await http('/api/worlds', config, one.cookie)).data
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
    for (let i = 0; i < 180; i++) {
      await wait(100)
      game = (await http(path, null, one.cookie)).data
      if (game.state === 'finished') break
    }
    assert.equal(game.state, 'finished')
    assert.equal(game.series.length, 5)
    assert.equal(game.series.at(-1).length, 2)
    assert.equal((await http(path + '/snapshot', null, one.cookie)).data.time, 8 + YEAR)
    assert.match((await http('/view/' + id + '/snapshot', null, one.cookie)).data, /const checkpoint=/)
    assert.equal((await http('/api/logout', {}, one.cookie)).status, 200)
    assert.equal((await http(path, null, one.cookie)).status, 401)
    await http('/api/delete-account', { password }, shared.cookie)
    assert.equal((await http(path, null, shared.cookie)).status, 401)
  } finally {
    await app.close()
    rmSync(dir, { recursive: true })
  }
})
