// Run against a standalone build. No accounts, network, or existing saves.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const file = pathToFileURL(process.argv[2]).href
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--window-size=1440,1120', '--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  for (const textMode of [false, true]) {
    const page = await browser.newPage({ viewport: {width:1366,height:840}, hasTouch:true, offline:true })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    if (textMode) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
    await page.goto(file)
    const el = s => page.locator(s)
    const text = s => el(s).innerText()
    const tap = s => el(s).tap()
    await el('[data-choice=now]').waitFor()
    assert.equal(await el('canvas').isVisible(), !textMode)
    for (const [width,height] of [[320,568],[844,390],[390,844],[1366,840]]) {
      await page.setViewportSize({width,height})
      assert.ok(await el('main').evaluate(e =>
        e.scrollWidth <= e.clientWidth+1 && e.querySelector('[data-choice=later]').getBoundingClientRect().bottom <= innerHeight))
    }
    for (const choice of ['now','later']) {
      const wet = choice === 'now'
      if (wet) await page.setViewportSize({width:390,height:844})
      else await page.setViewportSize({width:1366,height:840})
      await tap('[data-choice='+choice+']')
      assert.match(await text('main'),wet ? /96 \/ 110/ : /60 \/ 110/)
      assert.equal(await el('.steps button:disabled').count(),5)
      for (let i=1;i<=5;i++) {
        await tap('[data-next]')
        assert.equal(await el('.steps button:disabled').count(),5-i)
        if (i===4) assert.match(await text('aside'),wet ? /Carrying meat/ : /Carrying water/)
      }
      const result = await text('main .card > p')
      assert.match(result,wet ? /37 to 39/ : /37 to 34/)
      await tap('summary')
      assert.match(await text('details'),wet ? /21 portions/ : /22 portions/)
      await tap('[data-review]')
      assert.match(await text('aside'),/Meiron/)
      await tap('[data-index="5"]')
      assert.equal(await text('main .card > p'),result)
      await tap('[data-restart]')
      assert.equal(await el('[data-choice]').count(),2)
    }
    assert.deepEqual(errors,[])
    console.log(textMode ? 'Text mode passed' : 'WebGL 2 passed')
    await page.close()
  }
} finally {
  await browser.close()
}
