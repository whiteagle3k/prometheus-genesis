import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Use the actual WebGL bundle. Drive only the wall clock so that the test
// runs through an entire hunt on machines with different frame rates.
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--window-size=1540,1280','--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport:{width:1366,height:812}, hasTouch:true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => {
    if (e.type()==='error' || /INVALID_OPERATION|feedback loop/i.test(e.text()))
      errors.push(e.text().slice(-300))
  })
  page.setDefaultTimeout(11000)
  await page.addInitScript(() => {
    let now = 0, frame
    performance.now = () => now
    requestAnimationFrame = cb => { frame = cb; return 1 }
    window.runFrames = n => { for (let i=0;i<n;i++) frame(now+=160) }
    localStorage.setItem('evosim-language','ru')
  })
  const run = n => page.evaluate(count=>window.runFrames(count),n)
  const el = s => page.locator(s)
  const click = s => el(s).click()
  const press = key => page.keyboard.press(key)
  const at = () => el('#film time').innerText()
  const title = () => el('#film h2').innerText()
  const go = file => page.goto(new URL('../'+file+'.html',import.meta.url).href)
  async function shot(name) {
    if (!process.env.SHOTS) return
    await page.waitForTimeout(540)
    await page.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:92})
  }
  async function visible(selector) {
    const ok = await el(selector).evaluate(node=>{
      const r = node.getBoundingClientRect()
      return r.width>0 && r.height>0 && r.top>=0 && r.bottom<=innerHeight &&
        r.left>=0 && r.right<=innerWidth &&
        node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
    assert.ok(ok,selector+' is on screen and tappable')
  }
  async function resize(width,height) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(280)
    await run(7)
  }
  await go('Hunt')
  await el('#welcome[open]').waitFor()
  await run(9)
  await shot('welcome')
  await click('[data-welcome=cinema]')
  await run(6)
  assert.equal(await title(),'Meiron')
  assert.match(await at(),/08:15/)
  await shot('hunt')
  await run(46)
  // In the fieldcraft opener the hunter delivers the meat himself.
  // film-copy.test.mjs also exercises a handoff with the older rule set.
  assert.equal(await title(),'Meiron')
  assert.match(await el('#filmWords p').innerText(),/Тушу делят/)
  await shot('prepare')
  await run(45)
  assert.equal(await title(),'Meiron')
  assert.match(await el('#filmWords p').innerText(),/Heron/)
  await shot('carry')
  await run(14)
  assert.match(await el('#filmWords p').innerText(),/теперь в лагере/)
  await run(22)
  assert.notEqual(await title(),'Meiron')
  await press('Space')
  await run(1)
  const paused = await at(), before = await title()
  await run(30)
  assert.equal(await at(),paused)
  assert.equal(await title(),before)
  await press('ArrowRight')
  await run(3)
  await shot('dissolve')
  await run(6)
  assert.notEqual(await title(),before)
  assert.equal(await at(),paused)
  await click('[data-film=cc]')
  assert.ok(await el('#filmWords').isHidden())
  await click('[data-film=cc]')
  assert.ok(await el('#filmWords').isVisible())
  await resize(390,798)
  await visible('#reveal')
  await visible('[data-film=play]')
  await shot('mobile')
  await press('Escape')
  await run(12)
  assert.ok(await el('#film').isHidden())
  assert.ok(paused.endsWith(await el('#calendar b').innerText()))
  await press('Shift+h')
  await run(3)
  assert.ok(await el('#film.clean').isVisible())
  assert.ok(await el('#filmLower').isHidden())
  await click('#reveal')
  await el('.filmLaunch').tap()
  await run(5)
  await visible('#reveal')
  await press('h')
  assert.ok(await el('#film').isHidden())
  console.log('Watch now, preparation, delivery, pause, skip, CC, mobile, exit and manual camera passed.')

  await page.emulateMedia({reducedMotion:'reduce'})
  await go('Cinema')
  await el('#film:not([hidden])').waitFor()
  await run(6)
  assert.ok(await el('#welcome').isHidden())
  assert.equal(await el('#filmWords').evaluate(n=>n.getAnimations().length),0)
  await el('#reveal').tap()
  await run(4)
  assert.ok(await el('#film').isHidden())
  await page.emulateMedia({reducedMotion:'no-preference'})
  await go('Nature')
  await el('[data-n=delay]').waitFor()
  await run(8)
  for (const [w,h] of [[568,320],[320,568],[390,798]]) {
    await resize(w,h)
    await visible('[data-n=cinema]')
    await shot('nature-'+w)
    await el('[data-n=cinema]').tap()
    await run(7)
    const day = await at()
    await visible('#reveal')
    await visible('[data-film=keep]')
    await visible('[data-film=delay]')
    await visible('[data-film=pin]')
    await el('[data-film=pin]').tap()
    await run(2)
    assert.equal(await el('[data-film=pin]').getAttribute('aria-pressed'),'true')
    await visible('[data-film=delay]')
    await shot('choice-'+w)
    await press('Space')
    await press('ArrowRight')
    await run(25)
    assert.equal(await at(),day)
    if (w!==390) {
      await press('Escape')
      await run(5)
    }
  }
  await el('[data-film=keep]').tap()
  await run(10)
  assert.ok(await el('#filmDecision').isHidden())
  assert.match(await at(),/00:00/)
  assert.equal(await el('[data-film=pin]').getAttribute('aria-pressed'),'true')
  await press('h')
  await run(14)
  assert.ok(await el('#film').isHidden())
  assert.deepEqual(errors,[])
  console.log('Offline launch, reduced motion and playable Nature decisions passed. No rendering errors.')

  // Follow the hunter past delivery, through sleep and into the next
  // day. Only the wall clock is accelerated. Check the actual title and
  // elapsed indicator on every frame, including automatic changes of plan.
  await page.addInitScript(()=>localStorage.removeItem('genesis-watch-v1-0'))
  await resize(1280,790)
  await page.goto(new URL('../Genesis.html?launch=hunt&intro=off&cinema=1',import.meta.url).href)
  await el('#film:not([hidden])').waitFor()
  await run(7)
  const pin = '[data-film=pin]'
  const pinned = () => el(pin).getAttribute('aria-pressed')
  const elapsed = () => el('#filmElapsed span').textContent()
  await visible(pin)
  assert.equal(await pinned(),'false')
  assert.match(await el(pin).innerText(),/Meiron/)
  await shot('before-pin')
  await click(pin)
  await run(7)
  assert.equal(await pinned(),'true')
  assert.match(await el('[data-film=next]').innerText(),/ракурс/)
  await shot('pin-hunt')
  const dayLog = []
  for (const end of [3,6,9,12,16,19,23,24,25]) {
    const trace = await page.evaluate(end=>{
      const log = []
      const read = s=>document.querySelector(s).textContent
      for (let i=0;i<100;i++) {
        window.runFrames(1)
        if (read('#film h2')!=='Meiron' ||
            document.querySelector('[data-film=pin]').getAttribute('aria-pressed')!=='true')
          throw new Error('Lost the pinned character at '+read('#film time'))
        const detail = read('#filmWords p')
        if (detail!==log.at(-1)) log.push(detail)
        if (parseInt(read('#filmElapsed span'))>=end) return log
      }
      throw new Error('Clock stalled before '+end)
    },end)
    dayLog.push(...trace)
    if (end===24) {
      assert.ok(await el('#filmNotice').isVisible())
      assert.match(await el('#filmNotice').innerText(),/Meiron/)
    }
    await shot('pin-'+end)
  }
  assert.ok(dayLog.some(text=>text.includes('шалаша')))
  assert.equal(await elapsed(),'25 ч')
  await press('Space')
  await run(12)
  const freeze = await at()
  const original = await el('#world').screenshot()
  await click('[data-film=next]')
  await run(13)
  assert.equal(await title(),'Meiron')
  assert.equal(await at(),freeze)
  assert.ok(!original.equals(await el('#world').screenshot()),'camera changes while world stays paused')
  await shot('pin-angle')
  await resize(320,568)
  await visible(pin)
  await visible('#reveal')
  await visible('[data-film=next]')
  await shot('pin-small')
  await el('[data-film=cc]').tap()
  await run(2)
  assert.ok(await el('#filmWords').isHidden())
  assert.ok(await el(pin).isVisible())
  await el('[data-film=cc]').tap()
  await press('p')
  await run(2)
  assert.equal(await pinned(),'false')
  await press('ArrowRight')
  await run(9)
  assert.notEqual(await title(),'Meiron')
  await press('Escape')
  await run(10)
  await resize(1280,790)
  await click('#follow [data-a=reopen]')
  await run(6)
  await visible('#panel [data-a=pinCinema]')
  await shot('profile')
  await click('#panel [data-a=pinCinema]')
  await run(9)
  assert.equal(await pinned(),'true')
  assert.equal(await title(),'Meiron')
  assert.equal(await at(),freeze)
  await press('Escape')
  await run(6)
  await press('h')
  await run(7)
  assert.equal(await pinned(),'false','leaving cinema releases the pin')
  assert.deepEqual(errors,[])
  console.log('Single character, full day, new angles, profile entry, phone controls and release passed.')
} finally {
  await browser.close()
}
