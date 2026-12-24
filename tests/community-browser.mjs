import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { application } from '../web/server.mjs'

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(7500)
  const report=new URL('../docs/community/index.html',import.meta.url)
  for(const [width,height] of [[1280,790],[390,740],[320,670]]){
    await page.setViewportSize({width,height})
    await page.goto(report.href)
    await page.waitForSelector('#chart circle')
    assert.equal(await page.locator('#results tr').count(),3)
    const valid=async()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 &&
      !/undefined|NaN|Infinity/.test(document.body.innerText))
    assert.ok(await valid())
    await page.locator('#fall').click()
    assert.match(await page.locator('#cause').innerText(),/fell while collecting wood/)
    assert.equal(await page.locator('#step').inputValue(),'18')
    for(const a of await page.locator('a').all())assert.ok(existsSync(new URL(await a.getAttribute('href'),report)))
    await page.getByRole('button',{name:'0',exact:true}).click()
    assert.deepEqual(await page.locator('#legend strong').allTextContents(),Array(4).fill('864'))
    await page.selectOption('#seed','731')
    assert.deepEqual(await page.locator('#legend strong').allTextContents(),Array(4).fill('72'))
    await page.getByRole('button',{name:'20',exact:true}).click()
    for(const m of ['delivered','noMatch','retained','scoutTeacher','people']){
      await page.selectOption('#metric',m)
      assert.ok(await valid(),width+' / '+m)
    }
    await page.locator('#year').press('ArrowRight')
    assert.equal(await page.locator('#when').innerText(),'Year 21')
    if(process.env.EVOSIM_PREVIEW)await page.screenshot({path:process.env.EVOSIM_PREVIEW+'/review'+width+'.png'})
    console.log(width,'passed')
  }
  const app=application()
  const server=createServer(app.request).listen(0,'127.0.0.1')
  try {
    await once(server,'listening')
    const origin='http://127.0.0.1:'+server.address().port
    await page.setViewportSize({width:1280,height:790})
    await page.goto(origin+'/docs/community/index.html')
    await page.waitForSelector('#chart circle')
    if(process.env.EVOSIM_PREVIEW)await page.screenshot({path:process.env.EVOSIM_PREVIEW+'/top.png'})
    await page.locator('a[href="/view/demo?launch=scout&seed=3701"]').click()
    const decision=page.locator('#panel [data-a="deliberation:24:20"]').first()
    await decision.waitFor({timeout:30000})
    assert.match(await decision.innerText(),/Gemini Decision 2/)
    await page.locator('#panel a.decisionRow').click()
    await decision.waitFor({timeout:30000})
    assert.match(await decision.innerText(),/Follow at a distance/i)
    console.log('Served report → 3D encounter → withheld answer passed')
  } finally {
    server.closeAllConnections()
    server.close()
    await app.close()
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
