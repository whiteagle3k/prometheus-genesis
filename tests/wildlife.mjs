import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 800 } })
  const errors = []
  page.on('pageerror', (error) => {
    errors.push(error.message)
    console.error(error)
  })
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  const capture = async (name) => {
    if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE + '/' + name + '.jpg' })
  }
  page.setDefaultTimeout(45000)
  await page.goto(new URL('../Wildlife.html', import.meta.url).href)
  const follow = page.locator('#follow')
  await follow.getByText(/Uphill/).waitFor()
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) >= 58)
  await act('pause')
  console.log(await follow.innerText())
  await capture('deer')
  assert.match(await follow.innerText(), /Red deer/)
  await page.setViewportSize({ width: 390, height: 844 })
  await act('watchWild:deer')
  await act('pause')
  for (const language of ['ru', 'zh', 'ko', 'en']) {
    await page.locator('nav [data-language]').selectOption(language)
    const buttons = page.locator('#wildActions button:visible')
    assert.equal(await buttons.count(), 3)
    for (const button of await buttons.all()) {
      const box = await button.boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= 391)
      assert.ok(box.y + box.height <= (await follow.boundingBox()).y)
    }
  }
  await act('watchWild:wolf')
  await follow.getByText(/Pack chasing/).waitFor()
  await act('pause')
  console.log(await follow.innerText())
  await page.locator('#preyTag:visible').waitFor()
  await page.waitForTimeout(1000)
  await capture('chase')
  // A fast browser may advance beyond the hare before Pause lands.
  // Check the outcome of the encounter that was actually selected.
  const quarry=(await follow.innerText()).match(/Pack chasing ([^\n]+)/)[1]
  const outcome=new RegExp('Pack caught '+quarry+'|'+quarry+' escaped')
  for (let i = 0; i < 8 && !outcome.test(await follow.innerText()); i++) await act('step')
  await follow.getByText(outcome).waitFor()
  const result=(await follow.innerText()).match(outcome)[0]
  console.log(await follow.innerText())
  await act('eco:1')
  await page.getByText('Delivered to all camps').waitFor()
  await capture('delivery')
  await act('eco:0')
  await page.getByText('Arrivals / departures').waitFor()
  await capture('ecology')
  const time = await page.locator('#seek').inputValue()
  await page.reload()
  await page.waitForFunction((time) => document.querySelector('#seek')?.value === time, time)
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-en-v7-0')), null)
  await follow.getByText(result).waitFor()
  await act('ecology')
  await page.getByText('Arrivals / departures').waitFor()
  assert.deepEqual(errors, [])
  console.log('Wildlife verified at hour', time)
  await page.goto(new URL('../Chase.html', import.meta.url).href)
  await follow.getByText(/Pack chasing Alpine ibex/).waitFor()
  await act('pause')
  for (const language of ['ru', 'zh', 'ko', 'en']) {
    await page.locator('nav [data-language]').selectOption(language)
    const next = page.locator('#wildActions [data-a="watchWild:wolf"]')
    const box = await next.boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= 391)
    assert.ok(await next.evaluate(b => b.scrollWidth <= b.clientWidth + 1))
  }
  await act('pause')
  await page.locator('#pause').filter({ hasText: /Resume/ }).waitFor()
  assert.match(await follow.innerText(), /Alpine ibex escaped/)
  assert.equal(await page.locator('#seek').inputValue(), '13')
  await page.reload()
  await follow.getByText(/Alpine ibex escaped/).waitFor()
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-en-v7-0')), null)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('genesis-wildlife-v1-0')).time), +time)
  console.log('Offline wolf chase, mobile actions and separate saves verified')
  await page.goto(new URL('../docs/food-web.html', import.meta.url).href)
  assert.equal(await page.locator('#plot polyline').count(), 4)
  assert.match(await page.locator('#counts').innerText(), /Migrating deer\s+1\/9/)
  await capture('webReport')
  await page.selectOption('#people', '0')
  assert.equal(await page.locator('#plot polyline').count(), 3)
  assert.ok(await page.locator('#camps').isHidden())
  assert.match(await page.locator('#counts').innerText(), /Migrating deer\s+7\/9/)
  await page.selectOption('#seed', '731')
  await page.selectOption('#species', '1')
  assert.match(await page.locator('#counts').innerText(), /Migrating deer\s+Yes\s+58/)
  await page.locator('#year').press('Home')
  assert.match(await page.locator('#counts').innerText(), /Migrating deer\s+Yes\s+39/)
  for (const width of [320, 390, 1360]) {
    await page.setViewportSize({ width, height: 800 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log('Food web report verified')
} finally {
  await browser.close()
}
