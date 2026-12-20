import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'

const url = new URL('../docs/calories/index.html', import.meta.url)
const report = JSON.parse(readFileSync(new URL('summary.json', url), 'utf8'))
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 940 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(7500)
  const q = (id) => page.locator('#' + id)
  const capture = async (name) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + name + '.jpg' })
  }
  await page.goto(url.href)
  await q('camps').locator('article').first().waitFor()
  assert.equal(await q('camps').locator('article').count(), 6)
  assert.match(await q('camps').innerText(), /Meat 64\.7%/)
  await capture('summary')
  await q('jump').locator('[data-year="5"]').click()
  assert.match(await q('note').innerText(), /people killed 27, wolves killed 15/)
  await q('campYear').selectOption('100')
  assert.equal(await q('camps').locator('article').count(), 4)
  await q('story').locator('button').last().click()
  assert.match(await q('date').innerText(), /156/)
  await q('jump').locator('[data-year="172"]').click()
  assert.match(await q('note').innerText(), /cold/)
  await q('all').click()
  assert.equal(+(await q('slider').inputValue()), report.years)
  assert.equal(await q('life').locator('div').count(), 10)
  for (const [i, s] of report.wildlife.entries())
    assert.equal(
      await q('life')
        .locator('div')
        .nth(i)
        .innerText()
        .then((x) => x.replace(/\s/g, '')),
      s.name.replace(/\s/g, '') + s.final,
    )
  await capture('long')
  await q('slider').press('Home')
  assert.match(await q('date').innerText(), /Year 0$/)
  await q('slider').press('ArrowRight')
  assert.match(await q('date').innerText(), /Year 1$/)
  await q('early').click()
  assert.equal(await q('islands').locator('tr').count(), 9)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(100)
    for (const id of ['early', 'all']) {
      await q(id).click()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (width === 390 && id === 'early') await capture('summary-mobile')
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'Report passed',
    report.years,
    'years, camp filters, events, full census and mobile widths',
  )
} finally {
  await browser.close()
}
