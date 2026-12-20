import { chromium } from 'playwright-core'
import { csv, repeat } from '../src/study.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  page.setDefaultTimeout(90000)
  const q = (s) => page.locator(s).first()
  await page.goto(new URL('../Research.html', import.meta.url).href)
  await q('#fork[open]').waitFor()
  assert.equal(await q('#intervention').inputValue(), 'dry')
  assert.equal(await q('#pairs').inputValue(), '5')

  await q('[data-fork=start]').click()
  await q('[data-fork=b]').waitFor()
  assert.equal(await q('#metric').inputValue(), 'hungryDays')
  assert.match(await q('#pairSummary').innerText(), /Median B − A · -1/)
  await q('[data-pair="4"]').click()
  assert.equal(await q('[data-pair-label]').innerText(), 'Pair 5')
  assert.match(await q('.studyReading').innerText(), /A\s*15\s*B\s*2/)
  assert.match(await q('#fork table').innerText(), /People\s+76\s+75\s+-1/)
  assert.ok(await q('[data-fork=b]').isHidden())
  await q('#metric').selectOption('people')
  assert.equal(await q('[aria-pressed=true][data-pair]').getAttribute('data-pair'), '4')
  assert.match(await q('.studyReading').innerText(), /A\s*76\s*B\s*75/)
  await q('[data-fork=primary]').click()
  assert.ok(await q('[data-fork=b]').isVisible())
  assert.match(await q('.studyReading').innerText(), /A\s*74\s*B\s*76/)
  const files = {}

  for (const k of ['csv', 'json']) {
    const ready = page.waitForEvent('download')
    await q('[data-fork=' + k + ']').click()
    const file = await ready
    const chunks = []
    assert.ok(file.suggestedFilename().endsWith('-1152h-5.' + k))
    for await (const chunk of await file.createReadStream()) chunks.push(chunk)
    files[k] = Buffer.concat(chunks).toString()
  }
  const record = JSON.parse(files.json)
  assert.equal(csv(repeat(record)), files.csv)
  await page.setViewportSize({ width: 320, height: 640 })

  assert.ok(await q('#fork').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await q('[data-fork=cancel]').click()
  assert.equal(await q('#seek').inputValue(), '128')
  await act('step')
  await page.reload()
  await q('#fork[open]').waitFor()
  assert.equal(await q('#seek').inputValue(), '129')
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-en-v7-0')), null)
  console.log('First launch, five pairs, JSON/CSV, reload and independent slots verified')
  await page.setViewportSize({ width: 1440, height: 900 })
  page.setDefaultTimeout(18000)
  const url = new URL('../Genesis.html', import.meta.url).href
  await page.goto(url)
  const next = () => q('#wizard [data-step=next]').click()
  await q('#wizard [value=ridge]').click()
  await q('#wizard [value=scarce]').click()
  await next()
  await q('#numberBands').selectOption('3')
  await q('[data-kind="0"]').selectOption('2')
  await q('[data-name="0"]').fill('Science 1')
  await q('[data-size="0"]').fill('10')
  await next()
  await q('#worldSeed').fill('7802')
  assert.equal(await q('#ruleSet').inputValue(), 'calibrated')
  await q('#ruleSet').selectOption('combined')
  await next()
  await act('pause')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('genesis-en-v7-0')))
  const first = await saved()
  await act('save')
  await act('restart:7802')
  await act('yes')
  const repeated = await saved()
  assert.equal(first.origin, 7802)
  assert.deepEqual(repeated.setup, first.setup)
  assert.equal(repeated.tribes[0].name, 'Science 1')
  assert.deepEqual(first.people, repeated.people)
  assert.deepEqual(first.replay, repeated.replay)
  await act('save')
  await act('restart')
  await act('yes')
  const random = await saved()
  assert.deepEqual(random.setup, first.setup)
  assert.ok(random.innovation && random.specialize)
  assert.notEqual(random.origin, first.origin)
  console.log('Custom map, names, population, rules and restart passed')
  const { Timeline } = await import('../src/timeline.js')
  const { create } = await import('../src/world.js')
  const { zoneAt } = await import('../src/earth.js')
  const { defaultSetup } = await import('../src/scenarios.js')
  const { suggest } = await import('../src/placement.js')
  const setup = {
    ...defaultSetup(),
    geo: 'earth',
    zone: zoneAt(28.3),
    region: { lat: 28.3, lon: -16.55, km: 140 },
  }
  setup.sites = suggest(setup)
  const t = Timeline.fresh(
    create(10, 12, {
      climate: true,
      specialize: true,
      demography: true,
      trace: true,
      innovation: true,
      audit: true,
      setup,
    }),
  )
  assert.equal(t.current.springs.length, 0)
  await page.addInitScript(
    (s) => localStorage.setItem('genesis-en-v7-0', s),
    JSON.stringify(t.snapshot()),
  )
  await page.reload()
  await act('fork')
  await q('#intervention').selectOption('water')
  assert.match(await q('#effects').innerText(), /No springs/)
  await q('[data-fork=cancel]').click()
  await act('speed:1000')
  await q('[data-a=continueWild]').waitFor()
  assert.match(await q('#panel .fateBox').innerText(), /Thirst/)

  const end = await saved()
  assert.equal(end.counts.deaths, end.people.length)
  assert.equal(Math.max(...end.people.map((p) => p.died)), end.time)
  await act('lastDay:' + end.people.reduce((a, b) => (a.died >= b.died ? a : b)).id)
  await page.waitForTimeout(1000)
  assert.equal(Number(await q('#seek').inputValue()), end.time - 24)
  await act('latest')
  await act('people')
  await act('continueWild')
  await page.waitForFunction((t) => Number(document.querySelector('#seek').value) > t, end.time)
  console.log('Actual last death pause, rewind, wildlife continuation passed')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
