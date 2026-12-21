import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  page.setDefaultTimeout(45000)
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  await page.locator('#wizard [data-step="quick"]').click()
  await act('pause')
  await act('ecology')
  await act('eco:3')
  await act('watchWild:alarm')
  await page
    .locator('#follow')
    .getByText(/fleeing together/)
    .waitFor()
  await act('pause')
  console.log(await page.locator('#follow').innerText())
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/alarm.jpg' })
  for (const [lang, alarm] of [
    ['ru', 'Тревога'],
    ['zh', '兽群预警'],
    ['ko', '무리 경보'],
    ['en', 'Herd alarm'],
  ]) {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('nav [data-language]').selectOption(lang)
    assert.ok((await page.locator('#follow').innerText()).includes(alarm))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
