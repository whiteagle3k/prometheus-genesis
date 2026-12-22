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
  await go('Watch')
  await el('#welcome[open]').waitFor()
  await run(9)
  await shot('welcome')
  await click('[data-welcome=cinema]')
  await run(6)
  assert.equal(await title(),'Meiron')
  assert.match(await at(),/08:15/)
  await shot('hunt')
  await run(46)
  assert.equal(await title(),'Meiron → Yaram')
  await shot('prepare')
  await run(45)
  assert.equal(await title(),'Yaram')
  assert.match(await el('#filmWords p').innerText(),/Heron/)
  await shot('carry')
  await run(28)
  assert.match(await el('#filmWords p').innerText(),/теперь в лагере/)
  await run(22)
  assert.notEqual(await title(),'Yaram')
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
  console.log('Watch now, handoff, delivery, pause, skip, CC, mobile, exit and manual camera passed.')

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
  await press('h')
  await run(14)
  assert.ok(await el('#film').isHidden())
  assert.deepEqual(errors,[])
  console.log('Offline launch, reduced motion and playable Nature decisions passed. No rendering errors.')
} finally {
  await browser.close()
}
