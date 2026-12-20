import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (s) => page.locator(s).first()
  const act = (a) => q('[data-a="' + a + '"]:visible').click()
  const shot = async (n) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg' })
  }
  page.setDefaultTimeout(20000)
  await page.goto(new URL('../docs/annual/index.html', import.meta.url).href)
  await q('#chart polyline').waitFor()
  assert.match(await q('#totals').innerText(), /56,337/)
  await shot('annual')
  await q('#span').selectOption('100')
  assert.match(await q('#sample').innerText(), /731 only/)
  await q('#cursor').press('Home')
  assert.match(await q('#sample').innerText(), /731 only/)
  await q('#mode').selectOption('empty')
  assert.equal(await q('#span').inputValue(), '25')
  await q('#span').selectOption('1')
  assert.match(await q('#wolves').innerText(), /9 of 9/)
  await q('#deer').click()
  await q('#cursor').press('Home')
  assert.match(await q('#stamp').innerText(), /Day 30 · Red deer/)
  await q('#mode').selectOption('full')
  await q('#people').click()
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 760 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390) await shot('annual-phone')
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  await q('nav a').click()
  await page
    .locator('#follow')
    .getByText(/Pack chasing/)
    .waitFor()
  await act('pause')
  const time = await q('#seek').inputValue()
  console.log('Chase at', time, await q('#follow').innerText())
  await act('eco:3')
  const view = q('.fieldReadings')
  await view.scrollIntoViewIfNeeded()
  assert.match(await view.innerText(), /5,210 kcal/)
  assert.match(await view.innerText(), /1,540 kcal/)
  await q('.annualStats').waitFor()
  assert.match(await view.innerText(), /365 days/)
  await shot('annual-panel')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 })
    const labels = new Set()
    for (const lang of ['ru', 'zh', 'ko', 'en']) {
      await q('nav [data-language]').selectOption(lang)
      await view.waitFor()
      labels.add((await view.innerText()).split('\n')[0])
      assert.ok(await q('#panel').evaluate((n) => n.scrollWidth <= n.clientWidth))
    }
    assert.equal(labels.size, 4)
  }
  await page.reload()
  await page.waitForFunction((t) => document.querySelector('#seek')?.value === t, time)
  await act('ecology')
  await view.waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-calories-v1-0')), null)
  assert.deepEqual(errors, [])
  console.log('Annual chart, controls, 3D launch, hunger panel, localization and reload passed')
} finally {
  await browser.close()
}
