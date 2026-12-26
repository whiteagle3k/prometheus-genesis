import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    let frame,
      now = 0
    performance.now = () => now
    window.requestAnimationFrame = (cb) => {
      frame = cb
      return 1
    }
    window.advance = (ms) => {
      now += ms
      frame(now)
    }
  })
  const advance = async (n) =>
    page.evaluate((n) => {
      for (let i = 0; i < n; i++) window.advance(150)
    }, n)
  const tap = (key) =>
    page
      .locator('[data-a="' + key + '"]:visible')
      .first()
      .tap()
  const balance = async (n) => assert.equal(await page.locator('#forkButton').innerText(), '◆ ' + n)
  const accept = () => page.locator('#heroBox [type=submit]').tap()
  const profile = () => page.locator('#panel .profile').innerText()
  await page.goto(new URL('../Fate.html', import.meta.url).href)
  await page.locator('#nameHero').waitFor()
  await advance(5)
  await balance(10)
  await tap('nameHero')
  await page.locator('#heroBox input').fill('<img>')
  await accept()
  assert.ok(await page.locator('#heroBox[open] [role=alert]').innerText())
  await page.locator('#heroBox input').fill('Nara')
  await accept()
  await advance(35)
  await balance(11)
  assert.match(await page.locator('#earned').innerText(), /Nara/)
  await tap('fork')
  await page.locator('#fork .pouch summary').tap()
  assert.match(await page.locator('#fork .pouch').innerText(), /✓ Nara/)
  assert.match(await page.locator('#fork .pouch').innerText(), /Available again · Year 1 · Day 13/)
  await page.locator('#fork .credit').first().tap()
  await advance(2)
  assert.ok(!(await page.locator('#fork').isVisible()))
  assert.match(await page.locator('#calendar b').innerText(), /08:00/)
  await balance(11)
  await tap('latest')
  await advance(2)
  await balance(11)
  await tap('speed:1200000')
  await advance(45)
  assert.match(await profile(), /Nara/)
  assert.match(await page.locator('#panel .hurt').innerText(), /Wild boar strike/)
  await balance(11)
  await tap('fate:rescue:68')
  await page.locator('#heroBox [type=button]').tap()
  await balance(11)
  await tap('fate:rescue:68')
  await accept()
  await balance(8)
  await page.reload()
  await advance(2)
  assert.match(await page.locator('#follow').innerText(), /Nara/)
  await tap('fork')
  await page.locator('#fork [data-fork=cancel]').tap()
  assert.match(await page.locator('#follow').innerText(), /Nara/)
  await tap('people')
  await tap('person:68')
  assert.match(await profile(), /Nara/)
  await tap('toggleDetails')
  await page.locator('#panel .diary summary').tap()
  assert.match(await page.locator('.diary').innerText(), /First aid/)
  await tap('step')
  await tap('fate:spear:68')
  await accept()
  await balance(6)
  await tap('step')
  await tap('people')
  await page.locator('#panel [data-a="camp:3"]').tap()
  await tap('toggleDetails')
  await tap('fate:ashfall:3')
  await accept()
  await balance(2)
  await advance(5)
  await tap('fork')
  await page.locator('#fork details:not(.pouch) summary').tap()
  const history = await page.locator('#fork details:not(.pouch)').innerText()
  assert.match(history, /Nara/)
  assert.match(history, /Volcanic ashfall/)
  await page.locator('#fork [data-fork=cancel]').tap()
  await tap('previous')
  await advance(4)
  await balance(2)
  await tap('latest')
  await advance(3)
  await balance(2)
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-en-v7-0')), null)
  assert.deepEqual(errors, [])
  console.log(
    'Fate passed. Earn, name, injury pause, decline, rescue, save, lesson, ash, history, rewind, isolated storage.',
  )
} finally {
  await browser.close()
}
