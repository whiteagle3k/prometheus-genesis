// Play against the actual 3D bundle, anonymously. All writes stay in this temporary profile.
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { chromium } from 'playwright-core'
import { application } from './server.mjs'

const live = process.argv.includes('--live')
const app = live ? null : application()
const server = live ? null : createServer(app.request).listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const host = live ? 'https://evosim.ai' : 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--window-size=1540,1280','--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page = await browser.newPage({viewport:{width:1366,height:840},hasTouch:true,locale:'en-GB'})
  page.setDefaultTimeout(25000)
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  const frame = page.frameLocator('iframe')
  const el = sel => frame.locator(sel)
  const action = key => el('[data-n="'+key+'"]').first()
  const tap = async (key,hour) => {
    await action(key).tap()
    if (hour) await page.waitForFunction(h=>JSON.parse(localStorage.getItem('evosim:nature:v1')||'{}').hour===h,hour)
  }
  const bookmark = () => page.evaluate(()=>JSON.parse(localStorage.getItem('evosim:nature:v1')))
  const portions = () => el('#nCard .nr b').nth(1).innerText()
  const smoke = el('#nCard h1').filter({hasText:/Лес в огне|Последние угли/})
  await page.goto(host)
  await page.selectOption('#language','ru')
  await page.locator('[href="#nature"]').click()
  await action('delay').waitFor()
  assert.match(await el('#nCard').innerText(),/Когда пойдёт дождь/)
  assert.ok(await el('#world').evaluate(c=>!!c.getContext('webgl2')))
  for (const [width,height] of [[320,568],[844,390],[390,844],[1366,840]]) {
    await page.setViewportSize({width,height})
    for (const lang of ['zh','ko','en','ru']) {
      await el('#nLang select').selectOption(lang)
      const fits = await el('#nCard').evaluate(card=>{
        const buttons = Array.from(card.querySelectorAll('button'))
        return card.scrollWidth<=card.clientWidth+1 && buttons.length===2 &&
          buttons.every(b=>b.getBoundingClientRect().bottom<=card.getBoundingClientRect().bottom+1)
      })
      assert.ok(fits,[width,height,lang].join(' '))
    }
  }
  console.log('Both first choices fit all four languages and viewports')
  const initial = await portions()
  await tap('delay',240)
  for (const h of [250,258,263,282,287]) {
    await tap('next',h)
    if ([250,258,282].includes(h)) {
      const actor = (await el('#nActor b').innerText()).replace(' ★','')
      assert.ok((await el('#nCard h1').innerText()).startsWith(actor+' · '))
    }
  }
  const totals = (await el('#nCard p').first().innerText()).match(/\d+/g)
  assert.deepEqual(totals.slice(-2),[initial,await portions()])
  await tap('decision')
  await tap('now',288)
  await tap('next',294)
  await tap('next',300)
  await smoke.waitFor()
  const fire = await el('#nCard').innerText()
  const saved = await bookmark()
  assert.deepEqual(saved,{v:2,hour:300,choices:[1,0],person:68})
  if (process.env.NATURE_SHOTS) {
    await page.waitForTimeout(1400)
    await page.screenshot({path:process.env.NATURE_SHOTS+'/smoke.jpg',quality:94})
  }
  await tap('journal')
  await tap('go:240')
  await el('#nReturn button').waitFor()
  assert.equal(await action('now').count(),0)
  assert.deepEqual(await bookmark(),saved)
  await tap('latest')
  assert.equal(await el('#nCard').innerText(),fire)
  assert.equal(await el('#nTime [data-n=latest]').isDisabled(),true)
  await tap('family')
  assert.match(await el('#nCard').innerText(),/Meiron/)
  await page.reload()
  await smoke.waitFor()
  assert.equal(await el('#nCard').innerText(),fire)
  console.log('Rain, fire, journal, protected replay, family and reload passed')
  await page.goto(host+'/#watch')
  await el('[data-welcome=start]').click()
  await el('#progressButton').click()
  await el('.worldChanges [data-a=playNature]').click()
  await smoke.waitFor()
  await tap('journal')
  await tap('confirm')
  await tap('reset',239)
  await action('now').waitFor()
  assert.deepEqual(await bookmark(),{v:2,hour:239,choices:[],person:68})
  console.log('Watch now → Changes → Nature and confirmed reset passed')
  await page.evaluate(()=>localStorage.setItem('evosim:nature:v1',
    JSON.stringify({v:1,hour:287,choices:[1],person:68})))
  await page.reload()
  await el('#nCard h1').filter({hasText:'Две ночи спустя'}).waitFor()
  assert.match(await el('#nCard p').first().innerText(),/37.*34/)
  await tap('decision')
  await tap('now',288)
  assert.deepEqual(await bookmark(),{v:1,hour:288,choices:[1,0],person:68})
  console.log('An original decision tape resumed and stayed on its original rules')
  if (live) {
    await page.goto('https://evosim.dev/#nature')
    await action('now').waitFor()
    assert.equal(await bookmark(),null)
    await tap('now',240)
    console.log('Research-domain guest route, separate storage passed')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  if (server) {
    server.closeAllConnections()
    await new Promise(done=>server.close(done))
    await app.close()
  }
}
