// Run with Node 22 after building Genesis.html and the seasonal series.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const [head, ...annual] = readFileSync(new URL('../docs/seasonal-trials/annual.csv', import.meta.url),
  'utf8').trimEnd().split('\n')
const columns = head.split(',')
const readings = annual.map(s => s.split(','))
assert.equal(readings.length,9648)
function value(arm,seed,year,key) {
  const match=readings.find(r=>r[0]===arm && Number(r[1])===seed && Number(r[2])===year)
  return Number(match[columns.indexOf(key)])
}

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
const app=application()
try {
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route(/^https?:/, async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://localhost') return route.abort()
    const headers={}
    const response={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
    await app.request({method:'GET',url:url.pathname+url.search,headers:{host:url.host},
      socket:{remoteAddress:'127.0.0.1'}},response)
    return route.fulfill({status:response.statusCode,headers,body:response.body})
  })
  for(const [width,height,web] of [[1280,920,false],[375,812,true],[320,760,true]]) {
    await page.setViewportSize({width,height})
    const link=web?'http://localhost/docs/seasonal-trials/index.html':
      new URL('../docs/seasonal-trials/index.html',import.meta.url).href
    await page.goto(link+'?seed=6648&year=3')
    assert.equal(await page.locator('#grid button').count(),12,errors.join('\n'))
    assert.equal(await page.locator('#seed option').count(),12)
    assert.equal(await page.locator('#slider').getAttribute('max'),'200')
    assert.equal(await page.locator('#months button').count(),12)
    const readMonth=()=>page.locator('#breakdown tbody tr').first().locator('td').allTextContents()
    assert.deepEqual(await readMonth(),['108','92'])
    await page.locator('#foodYears button').first().click()
    await page.locator('#months button').last().click()
    assert.deepEqual(await readMonth(),['87','0'])
    await page.selectOption('#foodIsland','13883')
    assert.match(await page.textContent('#focusMonth'),/February · Year 1 · Island 13883/)
    if(process.env.STUDY_SCREENSHOTS){
      await page.goto(link+'?seed=6648&year=3')
      await page.locator('#foodCalendar').screenshot({path:join(process.env.STUDY_SCREENSHOTS,'monthly-'+width+'.png')})
    }
    const measures=await page.locator('#measure option').evaluateAll(options=>options.map(o=>o.value))
    assert.ok(measures.length>=28)
    for(const climate of ['mild','cold']) {
      const [a,b]=climate==='mild'?['closed','seasonal']:['coldControl','seasonalCold']
      await page.locator('[data-climate="'+climate+'"]').click()
      for(const seed of [6648,13883]){
        await page.selectOption('#seed',String(seed))
        await page.selectOption('#measure','people')
        await page.locator('#range button').last().click()
        for (const year of [0,3,200]) {
          await page.locator('#slider').evaluate((el,n)=>{
            el.value=n
            el.dispatchEvent(new Event('input',{bubbles:true}))
          },year)
          for(const [selector,arm] of [['#base',a],['#test',b]]) {
            assert.equal(await page.textContent(selector),String(value(arm,seed,year,'people')))
          }
        }
        await page.selectOption('#measure','inhabited')
        for(const [selector,arm] of [['#base',a],['#test',b]]) {
          const years=value(arm,seed,200,'humanEnd')/8760||200
          assert.equal(await page.textContent(selector),years.toLocaleString('en-US',{maximumFractionDigits:1}))
        }
        await page.selectOption('#measure','recent')
        assert.equal(await page.textContent('#test'),String(value(b,seed,200,'births')-value(b,seed,190,'births')))
        for(const [selector,arm] of [['#oldRun',a],['#newRun',b]]){
          const href=new URL(await page.locator(selector).evaluate(el=>el.href))
          assert.equal(href.searchParams.get('study'),'seasonal')
          assert.equal(href.searchParams.get('arm'),arm)
          assert.equal(href.searchParams.get('seed'),String(seed))
          if(web)assert.equal(href.pathname,'/view/demo')
        }
      }
      for(const k of measures) {
        await page.selectOption('#measure',k)
        assert.doesNotMatch(await page.innerText('#report'),/undefined|NaN|Infinity/)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+k)
      }
    }
    await page.goto(link+'?seed=6648&year=3&climate=cold')
    await page.locator('#next').click()
    assert.equal(await page.textContent('#date'),'Year 4')
    if(process.env.STUDY_SCREENSHOTS)
      await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'trial-'+width+'.png')})
    if (width>320) {
      const live = await page.locator('#newRun').evaluate(el=>el.href)
      await page.locator('#newRun').click()
      await page.waitForURL(live)
      await page.waitForLoadState('load')
      await page.locator('#world').waitFor({state:'visible'})
      assert.deepEqual(errors,[])
      assert.ok(!await page.locator('#wizard').isVisible())
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
      assert.match(await page.textContent('#notice'),/Annual study · 6648 · B · Seasonal foraging · Cold/)
      if (!web) {
        await page.locator('nav [data-a="ecology"]').click()
        await page.locator('[data-a="eco:3"]:visible').last().click()
        await page.getByText('Patches spared / reused',{exact:true}).first().waitFor({state:'visible'})
      }
    }
    console.log('Verified '+width+'px '+(web?'sandboxed web':'offline')+' · '+measures.length+' metrics')
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
