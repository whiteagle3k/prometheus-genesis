import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(() => {
    let frame,
      now = 0
    performance.now = () => now
    window.requestAnimationFrame = (cb) => {
      frame = cb
      return 1
    }
    window.advance = (ms) => {
      now += ms
      frame(now)
    }
    const gl = WebGL2RenderingContext.prototype
    const names = new WeakMap()
    const { getUniformLocation, uniformMatrix4fv } = gl
    gl.getUniformLocation = function (program, name) {
      const loc = getUniformLocation.call(this, program, name)
      if (loc) names.set(loc, name)
      return loc
    }
    gl.uniformMatrix4fv = function (loc, flip, values, ...rest) {
      if (this.canvas.id === 'world' && names.get(loc) === 'viewMatrix')
        window.camera = Array.from(values)
      return uniformMatrix4fv.call(this, loc, flip, values, ...rest)
    }
  })
  const advance = async (n) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) window.advance(150)
    }, n)
  const tap = (key) =>
    page
      .locator('[data-race="' + key + '"]')
      .first()
      .tap()
  const scores = () => page.locator('.versus strong').allTextContents()
  const visible = async () => {
    const failures = await page.evaluate(() =>
      [...document.querySelectorAll('#race button')]
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.left < 0 ||
            r.top < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight ||
            !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
          )
        })
        .map((el) => el.dataset.race),
    )
    assert.deepEqual(failures, [])
  }
  const snapshot = () =>
    page.evaluate(() => [
      window.camera,
      document.querySelector('#follow').innerText,
      document.querySelector('#calendar').innerText,
      JSON.stringify(localStorage),
    ])
  await page.goto(new URL('../Play.html', import.meta.url).href)
  await page.locator('#race[open]').waitFor()
  await advance(6)
  await visible()
  await tap('camp0')
  await tap('pick1')
  await tap('pick0')
  await tap('watch1')
  assert.equal(await page.locator('[data-race=watch1]').getAttribute('aria-pressed'), 'true')
  const finalScore = ['30', '28']
  for (let leg = 0; leg < 3; leg++) {
    await visible()
    if (leg === 2) {
      assert.match(await page.locator('[data-race=pick2]').innerText(), /Mali.*2 × fish/s)
      await tap('pick2')
      await tap('boost')
    }
    await tap('run')
    if (leg === 0) {
      await tap('pause')
      await advance(17)
      assert.equal(await page.locator('.versus>div b').innerText(), '08:00')
      await tap('pause')
      await tap('speed')
    }
    await advance(32)
    assert.deepEqual(
      await scores(),
      [
        ['12', '6'],
        ['20', '24'],
        finalScore,
      ][leg],
    )
  }
  await visible()
  await tap('replay')
  await advance(25)
  assert.equal(await page.locator('#race').getAttribute('data-phase'), 'replay')
  await advance(18)
  assert.deepEqual(await scores(), finalScore)
  await tap('leg2')
  const rows = page.locator('.receipts [data-race^=event]')
  assert.equal(await rows.count(), 3)
  const card = page.locator('.receipts .side0').first()
  assert.match(await card.innerText(), /Mali ×3 · Bonus \+4/)
  const comeback = rows.filter({ hasText: 'Mali' })
  assert.match(await comeback.innerText(), /19:00.*2 ×3 → \+6/s)
  await comeback.tap()
  await advance(16)
  assert.equal(await page.locator('#race').getAttribute('data-phase'), 'replay')
  await advance(28)
  assert.deepEqual(await scores(), finalScore)
  await tap('leg1')
  await page.locator('.receipts [data-race^=event]').last().tap()
  await advance(45)
  assert.deepEqual(await scores(), finalScore)
  await tap('again')
  await tap('camp1')
  await tap('leave')
  await page.goto(new URL('../Genesis.html?launch=watch&intro=off', import.meta.url).href)
  await page.locator('#pause').tap()
  await advance(24)
  for (const [lang, width, height] of [
    ['ru', 320, 568],
    ['en', 390, 844],
    ['zh', 844, 390],
    ['ko', 1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('nav [data-language]').selectOption(lang)
    await page.waitForTimeout(150)
    await advance(20)
    const previous = await snapshot()
    await page.locator('#playRace').tap()
    await advance(5)
    await visible()
    await tap('camp1')
    await advance(5)
    await visible()
    await tap('run')
    await advance(8)
    await visible()
    await tap('leave')
    await advance(2)
    const now = await snapshot()
    assert.equal(previous[0].length, 16)
    assert.ok(previous[0].every((v, i) => Math.abs(v - now[0][i]) < 0.00005))
    assert.deepEqual(now.slice(1), previous.slice(1))
  }
  assert.deepEqual(errors, [])
  console.log(
    'Race to dusk passed. Three legs, rival camera, replay, rematch, four locales, original camera, clock and save.',
  )
} finally {
  await browser.close()
}
