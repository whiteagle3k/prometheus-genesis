import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { shiftMonth } from '../src/chronicle.js'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 } })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  const checkAt = async (t) => {
    await page.waitForFunction(
      (t) =>
        Number(document.querySelector('#seek').value) === t &&
        !!document.querySelector('#pause.stopped'),
      t,
    )
    assert.equal(await page.locator('#seek').inputValue(), String(t))
  }
  const shot = async (n) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + '/' + n + '.jpg', quality: 90 })
  }
  await page.goto(new URL('../Annual.html', import.meta.url).href)
  await act('pause')
  await act('home')
  const h = Number(await page.locator('#seek').inputValue())
  await act('zoomTime')
  await act('month:3')
  const end = shiftMonth({ yearDays: 365 }, h, 3)
  await checkAt(end)
  console.log('Arrived at', end)
  await act('month:-1')
  await checkAt(shiftMonth({ yearDays: 365 }, end, -1))
  await act('latest')
  await checkAt(end)
  await act('stock:debt')
  assert.match(await page.locator('#panel').innerText(), /Food deficit/)
  await act('close')
  assert.equal(await page.locator('#camp5 .netChange').innerText(), '-3')
  await shot('world')
  await act('camp:5')
  await act('journal:camp:5')
  await page.locator('.dropLink').filter({ hasText: '11 → 9' }).waitFor()
  await act('past:filter:drop')
  assert.equal(await page.locator('.historyEntry').count(), 2)
  await shot('drop')
  await page.locator('.eventLink').first().click()
  const incident = page.locator('.incident')
  assert.match(await incident.innerText(), /Igai.*Hunger/i)
  assert.match(await incident.innerText(), /24 h before/)
  await shot('incident')
  await act('past:person:66')
  assert.match(await page.locator('.historyTitle').innerText(), /Igai/)
  await act('past:back')
  await page.locator('.playEvent').click()
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) === 2194)
  await checkAt(2196)
  await act('returnHistory')
  assert.match(await incident.innerText(), /Igai/)
  await act('latest')
  await checkAt(end)
  await page.reload()
  await checkAt(end)
  await act('stock:camps')
  await act('past:camp:5')
  await act('past:filter:death')
  assert.equal(await page.locator('.eventLink').count(), 3)
  await page.locator('.eventLink').first().click()
  assert.match(await incident.innerText(), /24 h before/)
  await act('close')
  const recent = page.locator('#recent .event').first()
  const at = Number((await recent.getAttribute('data-a')).split(':')[1])
  await recent.click()
  await page.waitForFunction((at) => Number(document.querySelector('#seek').value) === at - 2, at)
  await checkAt(at)
  await act('latest')
  await checkAt(end)
  await act('month:1')
  await act('pause')
  const interrupted = Number(await page.locator('#seek').inputValue())
  assert.ok(interrupted < shiftMonth({ yearDays: 365 }, end, 1))
  await checkAt(interrupted)
  assert.deepEqual(errors, [])
  console.log('Census, replay, time jumps, return to present, interruption and reload passed.')
  await page.close()
} finally {
  await browser.close()
}
