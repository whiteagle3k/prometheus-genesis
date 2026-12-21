import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 910 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (s) => page.locator(s).first()
  const act = (a) => q('[data-a="' + a + '"]:visible').click()
  page.setDefaultTimeout(75000)
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  await q('[data-step="quick"]').click()
  await act('pause')
  await act('ecology')
  await act('eco:3')
  assert.match(await q('.seasonStats').innerText(), /Solo hunting trips/)
  assert.ok(await q('[data-a="watchWild:disperse"]').isVisible())
  await act('watchWild:scout')
  await page
    .locator('#follow')
    .getByText(/Gray wolf/)
    .waitFor()
  await act('pause')
  const shot = async (n) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + n + '.jpg' })
  }
  console.log(await q('#follow').innerText())
  await shot('scout')
  await act('ecology')
  await act('eco:3')
  assert.ok((await q('.scentMap').locator('circle[stroke-dasharray="4 3"]').count()) > 0)
  assert.match(await q('.seasonStats').innerText(), /Solo hunting trips\s+[1-9]/)
  await shot('pack-map')
  for (const lang of ['ru', 'zh', 'ko', 'en']) {
    await page.setViewportSize({ width: 390, height: 844 })
    await q('nav [data-language]').selectOption(lang)
    const button = q('[data-a="watchWild:scout"]')
    assert.ok(await button.isVisible())
    const label = await button.innerText()
    assert.equal(label.includes('Follow a lone hunter'), lang === 'en')
    assert.ok(await q('#panel').evaluate((n) => n.scrollWidth <= n.clientWidth))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
