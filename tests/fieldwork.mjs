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
  await page.goto(new URL('../docs/field-data/index.html', import.meta.url).href)
  await q('#plot polyline').waitFor()
  assert.match(await q('#diet').innerText(), /3.6%/)
  assert.equal(await page.locator('#controls tr').count(), 10)
  await shot('field-study')
  await page.getByRole('button', { name: '500', exact: true }).click()
  assert.match(await q('#sample').innerText(), /731 only/)
  assert.match(await q('#census').innerText(), /203 deer/)
  await q('#island').selectOption('307')
  assert.equal(await q('#cursor').inputValue(), '200')
  assert.match(await q('#zeros').innerText(), /still present/)
  await q('#cursor').press('Home')
  assert.match(await q('#now').innerText(), /Year 1$/)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 760 })
    await page.getByRole('button', { name: '25', exact: true }).click()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (width === 390) await shot('field-phone')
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
  await shot('field-panel')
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
