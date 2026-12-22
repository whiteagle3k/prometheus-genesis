// Run after building Genesis.html and the annual study files.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
import {join} from 'node:path'

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
const app=application()
try {
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(15000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route(/^https?:/, async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://localhost') {
      errors.push(url.origin)
      return route.abort()
    }
    const headers={}
    const response={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
    await app.request({method:'GET',url:url.pathname+url.search,headers:{host:url.host},
      socket:{remoteAddress:'127.0.0.1'}},response)
    return route.fulfill({status:response.statusCode,headers,body:response.body})
  })
  const end=Number(process.env.TRIAL_YEARS||200)
  for(const [width,height,web] of [[1280,950,false],[375,812,true],[320,760,true]]) {
    await page.setViewportSize({width,height})
    const link=web?'http://localhost/docs/island-trials/index.html':
      new URL('../docs/island-trials/index.html',import.meta.url).href
    await page.goto(link)
    assert.equal(await page.locator('#cards button').count(),4,errors.join('\n'))
    assert.equal(await page.locator('#island option').count(),13)
    assert.equal(await page.locator('#seeds button').count(),12)
    assert.equal(await page.locator('#slider').inputValue(),String(end))
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.STUDY_SCREENSHOTS)
      await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'islands-'+width+'.png')})
    await page.locator('#slider').press('Home')
    assert.equal(await page.locator('#date').textContent(),'Year 0')
    assert.equal(await page.locator('#diff').textContent(),'0')
    await page.locator('#slider').press('ArrowRight')
    assert.equal(await page.locator('#date').textContent(),'Year 1')
    await page.locator('[data-key="huntsYear"]').click()
    assert.equal(await page.locator('#cards strong').nth(1).textContent(),'272.08')
    assert.equal(await page.locator('#contrast').inputValue(),'0')
    if (end===200) {
      await page.locator('[data-key="recentPair"]').click()
      assert.equal(await page.locator('#contrast').inputValue(),'1')
      assert.equal(await page.locator('#cards strong').nth(1).textContent(),'0')
      assert.equal(await page.locator('#cards strong').nth(2).textContent(),'0.5')
      assert.equal(await page.locator('#split').textContent(),'6 / 6 / 0')
      await page.selectOption('#measure','birthsDecade')
      assert.match(await page.locator('#cards button small').nth(2).textContent(),/^7 of 12 /)
    }
    await page.locator('[data-key="pupMice"]').click()
    assert.equal(await page.locator('#date').textContent(),'Year 5')
    assert.equal(await page.locator('#cards button:disabled').count(),2)
    assert.equal(await page.locator('#split').textContent(),'0 / 12 / 0')
    await page.selectOption('#island','6648')
    await page.locator('#slider').press('Home')
    await page.locator('#next').click()
    assert.equal(await page.locator('#cards strong').nth(1).textContent(),'35')
    await page.locator('[data-key="arrivals"]').click()
    assert.equal(await page.locator('#contrast').inputValue(),'1')
    await page.selectOption('#island','13883')
    for(const key of await page.locator('#measure option').evaluateAll(options=>options.map(o=>o.value))){
      await page.selectOption('#measure',key)
      assert.doesNotMatch(await page.locator('#report').innerText(),/undefined|NaN|Infinity/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),key+' '+width)
    }
    await page.locator('[data-key="people"]').click()
    await page.locator('#cards button').nth(1).click()
    const live=new URL(await page.locator('#live').getAttribute('href'))
    assert.equal(live.searchParams.get('seed'),'13883')
    assert.equal(live.searchParams.get('arm'),'closed')
    assert.equal(live.searchParams.get('launch'),'persistence')
    assert.equal(live.searchParams.get('study'),'islands')
    if(web)assert.equal(live.pathname,'/view/demo')
    if(width>320) {
      await page.locator('#live').click()
      await page.waitForURL(live.href)
      await page.locator('#world').waitFor({state:'visible'})
      assert.ok(!await page.locator('#wizard').isVisible())
      assert.match(await page.locator('#notice').textContent(),/Annual study · 13883 · B /)
      await page.keyboard.press('c')
      await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.boxes)>0)
      await page.keyboard.press('c')
      if(!web){
        await page.locator('nav [data-a="ecology"]').click()
        await page.locator('[data-a="eco:3"]:visible').last().click()
        await page.locator('[data-a="watchWild:mouse"]').waitFor({state:'visible'})
        if(process.env.STUDY_SCREENSHOTS)
          await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'live-island.png')})
      }
    }
    console.log('Verified '+width+'px '+(web?'sandboxed web':'offline'))
  }
  if (process.env.WATCH_PUP) {
    await page.setViewportSize({width:1100,height:755})
    await page.goto(new URL('../Genesis.html?launch=persistence&seed=6648&arm=closed&study=islands',import.meta.url).href)
    await page.locator('nav [data-a="ecology"]').click()
    await page.locator('[data-a="eco:3"]:visible').last().click()
    await page.locator('[data-a="watchWild:mouse"]').click()
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Stalking a wood mouse'),null,{timeout:420000})
    assert.match(await page.locator('#calendar').innerText(),/Year 1 · Day 162/)
    if(process.env.STUDY_SCREENSHOTS){
      await page.waitForFunction(()=>/20:1[1-7]/.test(document.querySelector('#calendar').innerText))
      await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'stalking.png')})
    }
    await page.getByText('Missed a wood mouse',{exact:true}).first().waitFor({state:'visible'})
    console.log('Verified a real unsuccessful pounce on day 162')
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
