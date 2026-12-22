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
  for(const [width,height,web] of [[1280,950,false],[375,812,true],[320,760,true]]) {
    await page.setViewportSize({width,height})
    const link=web?'http://localhost/docs/annual-persistence/index.html':
      new URL('../docs/annual-persistence/index.html',import.meta.url).href
    await page.goto(link)
    assert.equal(await page.locator('#keys button').count(),4,errors.join('\n'))
    assert.equal(await page.locator('#metric option').count(),30)
    assert.equal(await page.locator('#seed option').count(),2)
    assert.equal(await page.locator('#scrub').inputValue(),'2')
    assert.match(await page.locator('#events').innerText(),/970 d 0 h/)
    assert.match(await page.locator('#energy').innerText(),/53\.4%/)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(process.env.STUDY_SCREENSHOTS)
      await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'study-'+width+'.png'),fullPage:true})
    await page.locator('#scrub').press('Home')
    assert.equal(await page.locator('#year').textContent(),'Year 0')
    await page.locator('#scrub').press('ArrowRight')
    assert.equal(await page.locator('#year').textContent(),'Year 1')
    await page.locator('#travel').click()
    assert.equal(await page.locator('#metric').inputValue(),'frequency')
    await page.locator('#centuries').click()
    assert.equal(await page.locator('#metric').inputValue(),'people')
    assert.equal(await page.locator('#year').textContent(),'Year 200')
    assert.match(await page.locator('#rows').innerText(),/15\.9/)
    await page.selectOption('#seed','731')
    for(const key of await page.locator('#metric option').evaluateAll(options=>options.map(o=>o.value))){
      await page.selectOption('#metric',key)
      assert.doesNotMatch(await page.locator('#report').innerText(),/undefined|NaN|Infinity/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.locator('#decline').click()
    assert.equal(await page.locator('#year').textContent(),'Year 2')
    const index=web?2:1, arm=web?'mobility':'wolves'
    await page.locator('#keys button').nth(index).click()
    const live=new URL(await page.locator('#live').getAttribute('href'))
    assert.equal(live.searchParams.get('seed'),'731')
    assert.equal(live.searchParams.get('arm'),arm)
    assert.equal(live.searchParams.get('launch'),'persistence')
    if(web)assert.equal(live.pathname,'/view/demo')
    if(width>320) {
      await page.locator('#live').click()
      await page.waitForURL(live.href)
      await page.locator('#world').waitFor({state:'visible'})
      assert.ok(!await page.locator('#wizard').isVisible())
      assert.match(await page.locator('#notice').textContent(),/Annual study · 731 · [BC] /)
      await page.keyboard.press('c')
      await page.waitForFunction(()=>Number(document.querySelector('#world').dataset.boxes)>0)
    }
    console.log('Verified '+width+'px '+(web?'sandboxed web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
