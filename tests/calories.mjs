import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } })
  const errors = []
  page.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  const capture = async (name) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + name + '.jpg' })
  }
  page.setDefaultTimeout(25000)
  await page.goto(new URL('../Calories.html', import.meta.url).href)
  await page
    .locator('#follow')
    .getByText(/Pack chasing/)
    .waitFor()
  await act('pause')
  const time = await page.locator('#seek').inputValue()
  console.log('Chase at', time)
  await page.waitForTimeout(900)
  await capture('hunt')
  await act('eco:3')
  const panel = page.locator('#panel')
  await panel.getByText('Energy from meals').waitFor()
  assert.equal(await panel.locator('.campDiets button').count(), 6)
  assert.match(await panel.innerText(), /Hunting/)
  assert.ok((await panel.locator('.scentMap circle').count()) > 8)
  await capture('nutrition')
  await panel.locator('.scentMap').scrollIntoViewIfNeeded()
  await capture('ranges')
  await act('camp:3')
  await panel.getByText('Current focus').waitFor()
  assert.match(await panel.innerText(), /Recent returns per hour of work/)
  await capture('pantry')
  await act('eco:3')
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 })
    for (const lang of ['ru', 'zh', 'ko', 'en']) {
      await page.locator('nav [data-language]').selectOption(lang)
      await panel.locator('.campDiets button').first().waitFor()
      assert.ok(await panel.evaluate((n) => n.scrollWidth <= n.clientWidth))
      if (lang === 'ru' && width === 390) await capture('mobile')
    }
  }
  await page.reload()
  await page.waitForFunction((t) => document.querySelector('#seek')?.value === t, time)
  await act('ecology')
  await panel.getByText('Energy from meals').waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-wildlife-v1-0')), null)
  assert.deepEqual(errors, [])
  console.log('Calorie panel, territory map, localization and reload passed')
} finally {
  await browser.close()
}
