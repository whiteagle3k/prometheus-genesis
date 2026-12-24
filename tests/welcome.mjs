import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Advance the render clock only. The actual decisions, camera, handoff,
// discoveries and timeline below come from the bundled Watch now world.
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--window-size=1440,1120', '--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width:1280, height:800 }, hasTouch:true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(9000)
  await page.addInitScript(() => {
    let now = 0, frame
    performance.now = () => now
    requestAnimationFrame = cb => { frame = cb; return 1 }
    window.runFrames = n => {
      for (let i=0; i<n; i++) frame(now += 150)
    }
  })
  const run = n => page.evaluate(count => window.runFrames(count), n)
  const el = s => page.locator(s)
  const click = s => el(s).click()
  const at = () => el('#calendar b').innerText()
  const open = '#welcome[open]'
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:92})
  }
  const go = path => page.goto(new URL('../Genesis.html'+path,import.meta.url).href)
  await page.goto(new URL('../Hunt.html',import.meta.url).href)
  await el(open).waitFor()
  await run(9)
  assert.match(await el('#welcomeGoal').innerText(),/Meiron/)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('b')
  await run(50)
  assert.equal(await at(),'08:00')
  assert.equal(await el('#album b').innerText(),'0/6')
  assert.equal(await el('#fork[open]').count(),0)
  for (const [width,height] of [[320,522],[390,798],[844,344],[1280,760]]) {
    await page.setViewportSize({width,height})
    for (const lang of ['ru','zh','ko','en']) {
      await el('#welcome [data-language]').selectOption(lang)
      assert.equal(await el('nav [data-language]').inputValue(),lang)
      assert.equal(await el('#welcome').evaluate(d => d.scrollWidth <= d.clientWidth + 1),true)
      const metrics = await el('#welcome').evaluate(d => {
        const b = d.querySelector('[data-welcome=start]').getBoundingClientRect()
        const box = d.getBoundingClientRect()
        return [b.top >= box.top, b.bottom <= box.bottom + .5]
      })
      assert.deepEqual(metrics,[true,true], [width,height,lang].join(' '))
    }
  }
  await el('#welcome [data-language]').selectOption('ru')
  await page.waitForTimeout(310)
  await shot('welcome-watch')
  await click('[data-welcome=start]')
  assert.equal(await el(open).count(),0)
  await run(2)
  await click('#guessYes')
  await run(39)
  assert.match(await el('#story strong').innerText(),/Точно!/)
  await run(160)
  await el('#firstDelivery').waitFor()
  assert.match(await el('#follow').innerText(),/Meiron/)
  assert.equal(await at(),'16:00')
  await run(15)
  assert.equal(await at(),'16:00')
  await page.waitForTimeout(310)
  await shot('welcome-home')
  assert.ok(await el('#progressButton.unread').count())
  await click('#firstDelivery')
  assert.equal(await el('#progressButton.unread').count(),0)
  await click('[data-a="pastIdea:11"]')
  await run(5)
  assert.equal(await at(),'11:00')
  assert.match(await el('#ideaCard').innerText(),/Soan/)
  await click('#ideaCard [data-a=endIdeas]')
  await click('[data-a=latest]')
  await run(3)
  assert.equal(await at(),'16:00')
  await click('#progressButton')
  await click('.worldChanges [data-a=fork]')
  assert.ok(await el('#fork[open]').isVisible())
  await page.keyboard.press('Escape')
  await el('#fork[open]').waitFor({state:'hidden'})
  await click('nav [data-a=help]')
  await click('[data-a=welcome]')
  await page.keyboard.press('Escape')
  await el(open).waitFor({state:'hidden'})
  assert.equal(await at(),'16:00')
  await click('#panel [data-a=close]')
  // pagehide writes the previous autosave. Clear just that slot on the
  // next load to make dismissal independent of auto-resuming a snapshot.
  await page.addInitScript(() => {
    localStorage.removeItem('genesis-watch-v1-0')
    if (!location.search) localStorage.clear()
  })
  await go('?launch=hunt')
  assert.equal(await el(open).count(),0)
  assert.equal(await at(),'08:00')
  for (let year=1;year<=10;year++) {
    await click('[data-a=zoomTime]')
    await click('[data-a="month:12"]')
    await run(2)
    assert.equal(await el('#seek').inputValue(),String(8+year*48*24))
  }
  await click('#progressButton')
  const report = await el('.worldChanges').innerText()
  assert.match(report,/72 → 98/)
  assert.match(report,/6 → 9/)
  assert.match(report,/5\/8/)
  assert.match(report,/36/)
  await page.waitForTimeout(300)
  await shot('welcome-decade')
  await click('.worldChanges [data-a="pastIdea:402:ash"]')
  await run(2)
  assert.equal(await el('#seek').inputValue(),'402')
  await click('#ideaCard [data-a=endIdeas]')
  await click('#progressButton')
  assert.match(await el('.worldChanges').innerText(),/1\/8/)
  await click('[data-a=newTool]')
  // The next invention now happens more than one model year after this stop.
  await run(18)
  assert.equal(await el('#seek').inputValue(),'1837')
  assert.equal(await el('#ideaCard').getAttribute('data-stage'),'invent')
  console.log('Ten years of population and inventions, then a rewind to the first technique passed.')
  console.log('Welcome, mobile layout, pause, food handoff, first word, A/B and help passed.')
  await page.setViewportSize({width:390,height:798})
  await go('')
  await el('#wizard [data-step=quick]').tap()
  await el(open).waitFor()
  assert.match(await el('#welcomeGoal').innerText(),/Kina/)
  await el('[data-welcome=start]').tap()
  await run(25)
  assert.match(await el('#follow').innerText(),/Kina/)
  assert.equal(await el('#album b').innerText(),'1/6')
  await el('#progressButton').tap()
  assert.match(await el('.worldChanges').innerText(),/365 days/)
  await el('.worldChanges [data-a=album]').tap()
  assert.equal(await el('.folio button').count(),6)
  assert.deepEqual(errors,[])
  console.log('Quick start opens with a live sketch. No game errors.')
} finally {
  await browser.close()
}
