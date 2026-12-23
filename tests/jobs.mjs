import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Sample real WebGL frames on a deterministic animation clock. Never modify
// world state, the actions or the rate chosen by the game.
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(() => {
    let frame,
      now = 0
    localStorage.clear()
    performance.now = () => now
    window.requestAnimationFrame = (cb) => {
      frame = cb
      return 1
    }
    window.advance = (ms) => {
      now += ms
      frame(now)
    }
  })
  const start = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.goto(new URL('../Genesis.html?launch=watch&intro=off', import.meta.url).href)
  }
  const advance = async (count) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) window.advance(150)
    }, count)
  const click = (sel) => page.locator(sel).dispatchEvent('click')
  const text = (sel) => page.locator(sel).innerText()
  await start(1280, 800)
  await click('#guessYes')
  await advance(41)
  assert.match(await text('#story strong'), /Called it!/)
  await advance(20)
  assert.match(await text('#story strong'), /11 \/ 11/)
  await advance(40)
  // The fieldcraft Watch opener now has Meiron carry eight portions.
  // The earlier non-fieldcraft handoff is covered in film-copy.test.mjs.
  assert.match(await text('#follow'), /Meiron/)
  assert.match(await text('#story strong'), /8 × meat → Heron/)
  await advance(80)
  assert.match(await text('#story strong'), /Unloading 8 × meat/)
  assert.equal(await text('#jobPath .current'), 'Unload')
  await advance(20)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    for (const lang of ['ru', 'zh', 'ko', 'en']) {
      await page.locator('nav [data-language]').selectOption(lang)
      await advance(1)
      const { count, bad } = await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('#liveJobs button')].filter(
          (el) => !el.closest('[hidden]'),
        )
        const bad = buttons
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
          .map((b) => b.textContent)
        return { count: buttons.length, bad }
      })
      assert.ok(count > 0, width + ' ' + lang + ' missing live controls')
      assert.deepEqual(bad, [], width + ' ' + lang + ' ' + bad.join(', '))
    }
  }
  await click('[data-job=camp]')
  assert.match(await text('#story strong'), /Asleep inside/)
  await click('[data-job=delivery]')
  assert.match(await text('#story strong'), /→/)
  await advance(100)
  await click('[data-job=camp]')
  assert.match(await text('#story strong'), /Asleep inside/)
  await start(390, 844)
  await click('#jobPath')
  await advance(113)
  assert.match(await text('#follow'), /Meiron/)
  assert.ok(await page.locator('#jobPath').isHidden())
  assert.deepEqual(errors, [])
  console.log(
    'Verified the live hunt, delivery, unloading, shelter, pin and four languages on four screen sizes',
  )
} finally {
  await browser.close()
}
