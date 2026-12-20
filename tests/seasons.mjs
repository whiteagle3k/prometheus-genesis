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
  await page.goto(new URL('../docs/seasons/index.html', import.meta.url).href)
  await q('#chart polyline').waitFor()
  assert.match(await q('#people').innerText(), /70/)
  assert.match(await q('#wolves').innerText(), /0 of 9/)
  await shot('seasons')
  await q('#horizon').selectOption('10')
  assert.match(await q('#comparison').innerText(), /ends in year 5/)
  await q('#island').selectOption('731')
  await q('#horizon').selectOption('100')
  assert.match(await q('#stamp').innerText(), /Year 100/i)
  await q('#horizon').selectOption('50')
  assert.match(await q('#stamp').innerText(), /Year 50/i)
  await q('#horizon').selectOption('25')
  assert.match(await q('#people').innerText(), /40/)
  await q('#island').selectOption('all')
  await q('#horizon').selectOption('1')
  await q('#control').selectOption('compact')
  assert.match(await q('#comparison').innerText(), /73 vs 14/)
  await q('#control').selectOption('wild')
  await q('#wolves').click()
  assert.match(await q('#stamp').innerText(), /Wolves/i)
  await q('#cursor').press('Home')
  assert.match(await q('#stamp').innerText(), /Day 30/i)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 780 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390) await shot('seasons-phone')
  }
  await q('#century').click()
  assert.match(await q('#stamp').innerText(), /Year 100 · People/i)
  assert.match(await q('#people b').innerText(), /^6$/)
  await page.setViewportSize({ width: 1280, height: 900 })
  await q('nav a').click()
  await page
    .locator('#follow')
    .getByText(/Spear hunting/)
    .waitFor()
  await act('pause')
  const time = await q('#seek').inputValue()
  if (!(await q('[data-a="eco:3"]:visible').count())) await act('ecology')
  await act('eco:3')
  const view = q('.seasonStats')
  await view.scrollIntoViewIfNeeded()
  assert.match(await view.innerText(), /655 km²/)
  assert.match(await view.innerText(), /0.110/)
  await shot('seasons-panel')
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
  await page.setViewportSize({ width: 1280, height: 900 })
  await act('watchMove')
  await page.waitForFunction(() => +document.querySelector('#seek').value >= 2352, null, {
    timeout: 90000,
  })
  await act('pause')
  assert.ok(+(await q('#seek').inputValue()) < 2357)
  if (!(await q('[data-a="eco:3"]:visible').count())) await act('ecology')
  await act('eco:3')
  await q('line.campMove').waitFor({ state: 'attached' })
  assert.ok((await page.locator('circle.cache').count()) > 0)
  await q('.scentMap').scrollIntoViewIfNeeded()
  await shot('camp-move')
  assert.deepEqual(errors, [])
  console.log('Seasonal chart, controls, 3D launch, food caches, localization and reload passed')
} finally {
  await Promise.all(browser.contexts().map((c) => c.close()))
  await browser.close()
}
