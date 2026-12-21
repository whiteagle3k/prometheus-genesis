import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 920 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (s) => page.locator(s).first()
  const act = (a) => q('[data-a="' + a + '"]:visible').click()
  const shot = async (n) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg' })
  }
  page.setDefaultTimeout(45000)
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  await q('[data-step="quick"]').click()
  await act('pause')
  await act('ecology')
  await act('eco:3')
  assert.match(await q('.seasonStats').innerText(), /Herds and wolves/i)
  assert.match(await q('.seasonStats').innerText(), /Visits started/)
  assert.match(await q('.seasonStats').innerText(), /Travel per wolf aged 1/)
  assert.match(await q('.seasonStats').innerText(), /Successful attacks · hunters/)
  for (const lang of ['ru', 'zh', 'ko', 'en']) {
    await page.setViewportSize({ width: 390, height: 844 })
    await q('nav [data-language]').selectOption(lang)
    await q('[data-a=watchVisit]').waitFor()
    assert.ok(await q('#panel').evaluate((n) => n.scrollWidth <= n.clientWidth))
  }
  await page.setViewportSize({ width: 1280, height: 920 })
  await act('watchVisit')
  await page.waitForFunction(() => +document.querySelector('#seek').value > 2184)
  await page.waitForFunction(() =>
    document.querySelector('#follow').innerText.includes('Visiting another camp'),
  )
  await act('pause')
  assert.ok(+(await q('#seek').inputValue()) < 8768)
  assert.match(await q('#story').innerText(), /→/)
  await shot('visit')
  if (!(await q('[data-a="eco:3"]:visible').count())) await act('ecology')
  await act('eco:3')
  assert.match(await q('.seasonStats').innerText(), /Visits started\s+[1-9]/)
  console.log('Visitor followed at hour', await q('#seek').inputValue())
  await page.goto(new URL('../docs/networks/index.html', import.meta.url).href)
  assert.match(await q('#result').innerText(), /6 \/ 82 \/ 98/)
  await shot('networks')
  await q('#rate').selectOption('.5')
  assert.match(await q('#result').innerText(), /2 \/ 23 \/ 73/)
  await q('#metric').selectOption('young')
  await q('#years').selectOption('100')
  await q('#period').selectOption('10')
  assert.match(await q('#bands').innerText(), /174/)
  await q('#scenario').selectOption('growthWild')
  assert.match(await q('#wolfnote').innerText(), /6 of 9/)
  await q('#wolfYear').press('End')
  assert.match(await q('#wolfnote').innerText(), /0 of 9/)
  await q('#time').press('End')
  assert.equal(await q('#when').innerText(), '50')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 760 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
