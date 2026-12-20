import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1240, height: 980 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (id) => page.locator('#' + id)
  await page.goto(new URL('../docs/herds/index.html', import.meta.url).href)
  assert.match(await q('stocks').innerText(), /178/)
  assert.match(await q('signals').innerText(), /5,065/)
  assert.match(await q('sites').innerText(), /13.6%/)
  assert.match(await q('windows').innerText(), /35.1%/)
  assert.match(await q('caption').innerText(), /0 of 9/)
  assert.equal(await q('controls').locator('tbody tr').count(), 5)
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/herds.jpg' })
  await q('year').press('Home')
  assert.match(await q('stocks').innerText(), /378/)
  assert.match(await q('age').innerText(), /—/)
  await q('year').press('End')
  assert.match(await q('stocks').innerText(), /181/)
  await q('mode').selectOption('Wild')
  await q('year').press('End')
  assert.match(await q('stocks').innerText(), /221/)
  assert.match(await q('windows').innerText(), /29.8%/)
  assert.equal(await q('when').innerText(), '25')
  await q('mode').selectOption('')
  assert.equal(await q('when').innerText(), '10')
  await q('long').press('Home')
  assert.match(await q('island').innerText(), /73 people/)
  await q('long').press('End')
  assert.match(await q('island').innerText(), /Year 25/)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 820 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.ok(
      await page
        .locator('article')
        .evaluateAll((nodes) => nodes.every((n) => n.scrollWidth <= n.clientWidth)),
    )
  }
  assert.deepEqual(errors, [])
  console.log('Report passed at desktop and mobile widths')
} finally {
  await browser.close()
}
